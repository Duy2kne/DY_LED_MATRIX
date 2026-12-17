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

  onStatus: (s: LedStatus) => void = () => {};
  onInfo: (i: LedInfo) => void = () => {};
  onMessage: (m: LedMessage) => void = () => {};
  onConn: (s: ConnState, err?: string) => void = () => {};
  onLog: (l: LogEntry) => void = () => {};

  get isMock() {
    return this.mock !== null;
  }

  get supported() {
    return this.isMock || (typeof navigator !== 'undefined' && !!navigator.bluetooth);
  }

  get deviceName() {
    return this.isMock ? 'LED-Music-ESP32 (giả lập)' : this.device?.name ?? '';
  }

  enableMock() {
    if (!this.mock) this.mock = new MockDevice((json) => this.handleLine(json));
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
    if (this.mock) {
      this.setState('connecting');
      this.log('info', 'Chế độ giả lập: kết nối đèn ảo.');
      await new Promise((r) => setTimeout(r, 400));
      this.mock.start();
      this.setState('connected');
      this.send('get=info');
      this.send('get=status');
      return;
    }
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
      const msg = e instanceof Error ? e.message : String(e);
      if (e instanceof DOMException && e.name === 'NotFoundError') {
        this.log('info', 'Đã huỷ chọn thiết bị.');
        this.setState('idle');
      } else {
        this.log('error', `Lỗi kết nối: ${msg}`);
        this.setState('error', `Không kết nối được: ${msg}`);
      }
    }
  }

  private async openGatt() {
    if (!this.device?.gatt) throw new Error('Thiết bị không hỗ trợ GATT');
    this.setState('connecting');
    const server = await this.device.gatt.connect();
    const svc = await server.getPrimaryService(SERVICE_UUID);
    this.rx = await svc.getCharacteristic(RX_UUID);
    this.tx = await svc.getCharacteristic(TX_UUID);
    this.tx.removeEventListener('characteristicvaluechanged', this.handleNotify);
    this.tx.addEventListener('characteristicvaluechanged', this.handleNotify);
    await this.tx.startNotifications();
    this.rxBuf = '';
    this.writeChain = Promise.resolve();
    this.log('info', 'Đã kết nối Bluetooth.');
    this.setState('connected');
    this.send('get=info');
    this.send('get=status');
  }

  disconnect() {
    this.userDisconnect = true;
    if (this.mock) {
      this.mock.stop();
      this.setState('idle');
      return;
    }
    if (this.device?.gatt?.connected) this.device.gatt.disconnect();
    else this.setState('idle');
  }

  private handleDisconnect = async () => {
    this.rx = null;
    this.tx = null;
    if (this.userDisconnect) {
      this.log('info', 'Đã ngắt kết nối.');
      this.setState('idle');
      return;
    }
    this.log('error', 'Mất kết nối với đèn, đang thử kết nối lại…');
    this.setState('reconnecting');
    for (let attempt = 1; attempt <= 4; attempt++) {
      await new Promise((r) => setTimeout(r, 1500 * attempt));
      if (this.userDisconnect) return;
      try {
        await this.openGatt();
        return;
      } catch (e) {
        this.log('error', `Thử lại lần ${attempt} thất bại: ${e instanceof Error ? e.message : e}`);
      }
    }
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
      this.log('rx', 'RX: danh sách hiệu ứng');
      this.onInfo(obj as unknown as LedInfo);
    } else if ('msg' in obj) {
      const m = { msg: String(obj.msg), ok: !!Number(obj.ok) };
      this.log(m.ok ? 'rx' : 'error', `RX: ${m.msg}`);
      this.onMessage(m);
    } else if ('power' in obj) {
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
        if (!silent) this.log('tx', `TX: ${line.startsWith('wifi=') ? 'wifi=…' : line}`);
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
