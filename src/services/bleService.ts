import type { ConnState, LedInfo, LedMessage, LedStatus, LogEntry } from '../types';
import { MockDevice } from './mockDevice';

// ==========================================
// GIAO THỨC BLUETOOTH (phải trùng với firmware testingled.ino)
// ==========================================
export const SERVICE_UUID = '7a1e0001-3c4d-4b8e-9f10-6c3a2b1d0e01';
export const RX_UUID = '7a1e0002-3c4d-4b8e-9f10-6c3a2b1d0e01'; // App -> đèn (WRITE): "k=v&k=v"
export const TX_UUID = '7a1e0003-3c4d-4b8e-9f10-6c3a2b1d0e01'; // Đèn -> app (NOTIFY): JSON, kết thúc '\n'
export const NAME_PREFIX = 'LED-Music';

const FLUSH_MS = 80; // gom các thay đổi slider trong 80 ms thành 1 lệnh
const MAX_LINE = 250; // firmware nhận tối đa 255 ký tự mỗi lệnh
const OPEN_TRIES = 3; // số lần thử mở kết nối GATT (Windows hay lỗi lần đầu)

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Không để 1 bước Bluetooth treo mãi: quá thời gian thì báo lỗi, ghi rõ bước nào. */
function withTimeout<T>(p: Promise<T>, ms: number, step: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`quá ${ms / 1000} s ở bước "${step}"`)), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));

class LedBleService {
  private device: BluetoothDevice | null = null;
  private rx: BluetoothRemoteGATTCharacteristic | null = null;
  private tx: BluetoothRemoteGATTCharacteristic | null = null;
  private decoder = new TextDecoder('utf-8');
  private rxBuf = '';
  private writeChain: Promise<void> = Promise.resolve();
  private pending = new Map<string, string>();
  private flushTimer: number | null = null;
  private userDisconnect = false;
  private mock: MockDevice | null = null;
  private logId = 0;
  private state: ConnState = 'idle';
  private opening = false; // đang mở GATT: bỏ qua sự kiện ngắt do chính mình gây ra khi thử lại
  private gotInfo = false;
  private gotStatus = false;
  private handshakeTimer: number | null = null;

  onStatus: (s: LedStatus) => void = () => {};
  onInfo: (i: LedInfo) => void = () => {};
  onMessage: (m: LedMessage) => void = () => {};
  onConn: (s: ConnState, err?: string) => void = () => {};
  onLog: (l: LogEntry) => void = () => {};

  get isMock() {
    return this.mock !== null;
  }

  get supported() {
    return typeof navigator !== 'undefined' && !!navigator.bluetooth;
  }

  get deviceName() {
    return this.isMock ? 'Đèn ảo' : this.device?.name ?? '';
  }

  /** Dùng thử không cần đèn: vào thẳng bảng điều khiển với 1 đèn ảo. */
  startDemo() {
    if (this.mock || (this.state !== 'idle' && this.state !== 'error')) return;
    const m: MockDevice = new MockDevice((json) => {
      if (this.mock === m) this.handleLine(json); // bỏ gói đến muộn sau khi đã thoát dùng thử
    });
    this.mock = m;
    this.log('info', 'Dùng thử với đèn ảo.');
    this.setState('connected');
    m.start();
    this.send('get=info');
    this.send('get=status');
  }

  private stopDemo() {
    this.mock?.stop();
    this.mock = null;
    this.pending.clear();
    this.setState('idle');
  }

  private setState(s: ConnState, err?: string) {
    this.state = s;
    this.onConn(s, err);
  }

  private log(type: LogEntry['type'], text: string) {
    const d = new Date();
    this.onLog({
      id: ++this.logId,
      time: d.toLocaleTimeString('vi-VN', { hour12: false }),
      type,
      text,
    });
  }

  // ---------- Kết nối ----------
  async connect() {
    if (this.mock) this.stopDemo();
    if (!navigator.bluetooth) {
      this.setState('error', 'Trình duyệt này không hỗ trợ Web Bluetooth. Hãy dùng Chrome/Edge (máy tính, Android) hoặc Bluefy (iPhone).');
      return;
    }
    try {
      this.userDisconnect = false;
      this.setState('scanning');
      this.log('info', `Đang tìm đèn "${NAME_PREFIX}…"`);
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ services: [SERVICE_UUID] }, { namePrefix: NAME_PREFIX }],
        optionalServices: [SERVICE_UUID],
      });
      if (this.device && this.device !== device) {
        this.device.removeEventListener('gattserverdisconnected', this.handleDisconnect);
      }
      this.device = device;
      device.addEventListener('gattserverdisconnected', this.handleDisconnect);
      this.log('info', `Đã chọn: ${device.name ?? 'không tên'}`);
      await this.openGatt();
    } catch (e) {
      if (e instanceof DOMException && e.name === 'NotFoundError') {
        this.log('info', 'Đã huỷ chọn thiết bị.');
        this.setState('idle');
      } else if (this.userDisconnect) {
        this.setState('idle');
      } else {
        const msg = errText(e);
        this.log('error', `Lỗi kết nối: ${msg}`);
        this.setState(
          'error',
          `Không kết nối được: ${msg}. Thử: tắt/bật lại đèn, tắt/bật Bluetooth của máy rồi bấm Kết nối lại. ` +
            'Trên Windows: vào Cài đặt → Bluetooth, nếu thấy LED-Music-ESP32 thì "Xoá thiết bị" rồi thử lại.',
        );
      }
    }
  }

  /** Mở GATT, thử lại tối đa OPEN_TRIES lần. */
  private async openGatt() {
    const dev = this.device;
    if (!dev?.gatt) throw new Error('Thiết bị không hỗ trợ GATT');
    if (this.state !== 'reconnecting') this.setState('connecting');
    this.opening = true;
    try {
      let lastErr: unknown = null;
      for (let i = 1; i <= OPEN_TRIES; i++) {
        if (this.userDisconnect) throw new Error('Đã huỷ');
        try {
          await this.openGattOnce(dev);
          return;
        } catch (e) {
          lastErr = e;
          this.log('error', `Lần ${i}/${OPEN_TRIES} lỗi: ${errText(e)}`);
          try {
            if (dev.gatt?.connected) dev.gatt.disconnect();
          } catch {
            /* bỏ qua */
          }
          if (i < OPEN_TRIES) await sleep(1000 * i);
        }
      }
      throw lastErr;
    } finally {
      this.opening = false;
    }
  }

  private async openGattOnce(dev: BluetoothDevice) {
    this.rx = null;
    this.tx = null;
    this.log('info', '1/4 Kết nối GATT…');
    const server = await withTimeout(dev.gatt!.connect(), 15000, 'kết nối GATT');
    await sleep(500); // Windows/Android cần chút thời gian sau khi kết nối trước khi dò dịch vụ
    this.log('info', '2/4 Tìm dịch vụ LED…');
    const svc = await withTimeout(server.getPrimaryService(SERVICE_UUID), 15000, 'tìm dịch vụ LED');
    this.log('info', '3/4 Đọc đặc tính RX/TX…');
    const rx = await withTimeout(svc.getCharacteristic(RX_UUID), 8000, 'đọc đặc tính RX');
    const tx = await withTimeout(svc.getCharacteristic(TX_UUID), 8000, 'đọc đặc tính TX');
    tx.removeEventListener('characteristicvaluechanged', this.handleNotify);
    tx.addEventListener('characteristicvaluechanged', this.handleNotify);
    this.log('info', '4/4 Bật nhận dữ liệu (notify)…');
    await withTimeout(tx.startNotifications(), 8000, 'bật notify');
    this.rx = rx;
    this.tx = tx;
    this.rxBuf = '';
    this.decoder = new TextDecoder('utf-8');
    this.writeChain = Promise.resolve();
    this.log('info', 'Đã kết nối Bluetooth, đang đọc dữ liệu đèn…');
    this.setState('connected');
    this.startHandshake();
  }

  /** Hỏi info + status, chưa nhận đủ thì hỏi lại mỗi 2 s (tối đa 5 lần). */
  private startHandshake() {
    this.gotInfo = false;
    this.gotStatus = false;
    this.stopHandshake();
    let tries = 0;
    const ask = () => {
      if (this.state !== 'connected' || (this.gotInfo && this.gotStatus)) {
        this.stopHandshake();
        return;
      }
      if (++tries > 5) {
        this.stopHandshake();
        this.log('error', 'Đèn không trả lời. Kiểm tra firmware đã bật ENABLE_BLE và xem Serial Monitor.');
        this.setState('error', 'Đã kết nối nhưng đèn không gửi dữ liệu về. Tắt/bật lại đèn rồi thử lại.');
        if (this.device?.gatt?.connected) {
          this.userDisconnect = true;
          this.device.gatt.disconnect();
        }
        return;
      }
      if (!this.gotInfo) this.send('get=info');
      if (!this.gotStatus) this.send('get=status');
    };
    ask();
    this.handshakeTimer = window.setInterval(ask, 2000);
  }

  private stopHandshake() {
    if (this.handshakeTimer !== null) {
      window.clearInterval(this.handshakeTimer);
      this.handshakeTimer = null;
    }
  }

  disconnect() {
    this.userDisconnect = true;
    this.stopHandshake();
    if (this.mock) {
      this.stopDemo();
      return;
    }
    try {
      this.device?.gatt?.disconnect();
    } catch {
      /* bỏ qua */
    }
    // Đang kết nối dở: disconnect() ở trên huỷ luôn thao tác đang chờ; về màn hình đầu ngay
    if (this.state !== 'connected') {
      this.log('info', 'Đã huỷ kết nối.');
      this.setState('idle');
    }
  }

  private handleDisconnect = async () => {
    this.rx = null;
    this.tx = null;
    this.stopHandshake();
    if (this.opening) return; // ngắt do chính openGatt khi thử lại
    if (this.userDisconnect) {
      if (this.state !== 'error') {
        this.log('info', 'Đã ngắt kết nối.');
        this.setState('idle');
      }
      return;
    }
    this.log('error', 'Mất kết nối với đèn, đang thử kết nối lại…');
    this.setState('reconnecting');
    for (let attempt = 1; attempt <= 2; attempt++) {
      await sleep(1500 * attempt);
      if (this.userDisconnect) return;
      try {
        await this.openGatt();
        return;
      } catch (e) {
        this.log('error', `Kết nối lại lần ${attempt} thất bại: ${errText(e)}`);
      }
    }
    if (!this.userDisconnect)
      this.setState('error', 'Mất kết nối với đèn. Kiểm tra đèn còn bật và ở gần, rồi bấm Kết nối lại.');
  };

  // ---------- Nhận dữ liệu ----------
  private handleNotify = (ev: Event) => {
    const v = (ev.target as BluetoothRemoteGATTCharacteristic).value;
    if (!v) return;
    this.rxBuf += this.decoder.decode(v, { stream: true });
    let nl: number;
    while ((nl = this.rxBuf.indexOf('\n')) >= 0) {
      const line = this.rxBuf.slice(0, nl).trim();
      this.rxBuf = this.rxBuf.slice(nl + 1);
      if (line) this.handleLine(line);
    }
    if (this.rxBuf.length > 16000) this.rxBuf = '';
  };

  private handleLine(line: string) {
    let obj: Record<string, unknown>;
    try {
      obj = JSON.parse(line);
    } catch {
      this.log('error', `Gói lỗi: ${line.slice(0, 80)}`);
      return;
    }
    if ('mEff' in obj) {
      this.gotInfo = true;
      this.log('rx', 'RX: danh sách hiệu ứng');
      this.onInfo(obj as unknown as LedInfo);
    } else if ('msg' in obj) {
      const m = { msg: String(obj.msg), ok: !!Number(obj.ok) };
      this.log(m.ok ? 'rx' : 'error', `RX: ${m.msg}`);
      this.onMessage(m);
    } else if ('power' in obj) {
      if (!this.gotStatus) this.log('rx', 'RX: trạng thái đèn');
      this.gotStatus = true;
      this.onStatus(obj as unknown as LedStatus);
    }
  }

  // ---------- Gửi lệnh ----------
  /** Gửi 1 dòng lệnh thô, ví dụ "meff=3&bright=120". */
  send(line: string) {
    const silent = line === 'get=status';
    if (this.mock) {
      if (!silent) this.log('tx', `TX: ${line}`);
      const m = this.mock;
      setTimeout(() => m.handle(line), 30);
      return Promise.resolve();
    }
    this.writeChain = this.writeChain
      .then(async () => {
        if (!this.rx || this.state !== 'connected') return;
        if (!silent) this.log('tx', `TX: ${line}`);
        const data = new TextEncoder().encode(line);
        if (this.rx.writeValueWithResponse) await this.rx.writeValueWithResponse(data);
        else await this.rx.writeValue(data);
      })
      .catch((e) => this.log('error', `Lỗi gửi: ${e instanceof Error ? e.message : e}`));
    return this.writeChain;
  }

  /** Đổi 1 thông số. Nhiều lần gọi liên tiếp (kéo slider) được gom lại. */
  setParam(key: string, value: string | number) {
    this.pending.set(key, String(value));
    if (this.flushTimer === null) this.flushTimer = window.setTimeout(() => this.flush(), FLUSH_MS);
  }

  private flush() {
    this.flushTimer = null;
    let line = '';
    for (const [k, v] of this.pending) {
      const part = `${encodeURIComponent(k)}=${encodeURIComponent(v)}`;
      if (line && line.length + part.length + 1 > MAX_LINE) {
        this.send(line);
        line = '';
      }
      line = line ? `${line}&${part}` : part;
    }
    this.pending.clear();
    if (line) this.send(line);
  }
}

export const bleService = new LedBleService();
