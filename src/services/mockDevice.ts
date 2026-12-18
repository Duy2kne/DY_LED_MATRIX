import { fakeAudio } from '../lib/effects';
import type { LedInfo, LedStatus } from '../types';

// Đèn ảo để thử giao diện không cần phần cứng: nút "Dùng thử" hoặc mở web với ?demo=1
export const MOCK_INFO: LedInfo = {
  src: ['Mặc định', 'Jack Line-in', 'Micro', 'Tự động'],
  mEff: [
    'VU Stereo', 'Phổ 8 dải', 'Chớp theo nhịp', 'Lan từ giữa', 'Nhịp Bass', 'Dòng chảy',
    'Cầu vồng nhạc', 'Pháo hoa', 'Cột bass cầu vồng', 'Phổ đa sắc', 'Phổ đỉnh trắng',
    'Cột đơn sắc', 'VU xanh-vàng-đỏ',
    'Xen kẽ 2 màu theo nhịp', 'Cột 2 màu', 'Lan từ giữa 2 màu', 'Bass dưới + Treble trên',
    'Mưa theo nhạc', 'Gợn sóng theo nhịp', 'Sóng nhạc chạy', 'Lấp lánh theo nhạc',
  ],
  iEff: [
    'Cầu vồng chạy', 'Sóng lệch dải', 'Quét màu', 'Đuổi nhau', 'Thở', 'Sao băng',
    'Lấp lánh', 'Lửa', 'Màu tĩnh', 'Tung hứng', 'Kim cương cầu vồng',
    'Xen kẽ 2 màu chạy', 'Xen kẽ 2 màu đảo', 'Đèn cảnh sát', 'Chuyển 2 màu', 'Sóng 2 màu',
    'Đuổi 2 màu', 'Mắt quét', 'Mưa rơi', 'Đom đóm', 'Plasma',
    'Xếp chồng', 'Nhịp tim', 'Cầu vồng lấp lánh', 'Hai đầu gặp nhau', 'Chớp xen kẽ 2 màu',
  ],
  pals: ['Cầu vồng', 'Party', 'Đại dương', 'Dung nham', 'Rừng', 'Mây', 'Lửa', 'Màu tự chọn'],
  pins: [16, 17, 18, 19, 21, 22, 23, 25],
  maxBars: 32,
  maxLeds: 300,
  maxTotal: 3000,
  name: 'LED-Music-ESP32',
};

const TICK_MS = 100;

export class MockDevice {
  private status: LedStatus = {
    power: 1, src: 2, act: 2, meff: 8, ieff: 0, bright: 120, speed: 50, sens: 60, pal: 0,
    color: 'FF0040', auto: 0, autoSec: 20, buzz: 1, leds: 60, rev: 0, bars: 1, pins: 1, map: 0,
    dirm: 1, bcol: 3, bzone: 6, bblend: 60, bspan: 100, col2: '0040FF', duo: 0, seg: 5, eqB: 100, eqM: 100, eqT: 100, gain: 100,
    fall: 50, bands: new Array(16).fill(0), lvL: 0, lvR: 0, beat: 0, lineSig: 0, micOk: 1,
    ir: '-', fps: 62, heap: 152000, up: 0, ble: 1, mtu: 517,
  };
  private timer: number | null = null;
  private t = 0;
  private lastCycle = 0;

  constructor(
    private emit: (json: string) => void,
  ) {}

  start() {
    this.stop();
    this.timer = window.setInterval(() => this.tick(), TICK_MS);
  }

  stop() {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
  }

  // Nhận 1 dòng lệnh "k=v&k=v" như ESP32
  handle(line: string) {
    const q = new URLSearchParams(line);
    if (q.has('get')) {
      this.emit(JSON.stringify(q.get('get') === 'info' ? MOCK_INFO : this.status));
      return;
    }
    if (q.has('hw')) {
      const bars = Number(q.get('bars')), leds = Number(q.get('leds'));
      if (bars * leds > 3000) {
        this.emit(JSON.stringify({ msg: 'Tổng số LED vượt quá 3000. Hãy giảm số thanh hoặc LED mỗi thanh.', ok: 0 }));
        return;
      }
      Object.assign(this.status, {
        bars, leds, pins: Number(q.get('pins')), map: Number(q.get('map')), rev: Number(q.get('first')),
      });
      this.emit(JSON.stringify({ msg: 'Đã lưu cài đặt. Thiết bị đang khởi động lại… (đèn ảo)', ok: 1 }));
      return;
    }
    if (q.has('reboot')) {
      this.t = 0;
      this.lastCycle = 0;
      this.emit(JSON.stringify({ msg: 'Thiết bị đang khởi động lại… (đèn ảo)', ok: 1 }));
      return;
    }
    const s = this.status as unknown as Record<string, unknown>;
    q.forEach((v, k) => {
      if (k === 'color' || k === 'col2') s[k] = v.replace('#', '').toUpperCase();
      else if (k === 'eqreset') Object.assign(this.status, { eqB: 100, eqM: 100, eqT: 100 });
      else if (k in s && typeof s[k] === 'number') s[k] = Number(v);
    });
    this.emit(JSON.stringify(this.status));
  }

  private tick() {
    this.t += TICK_MS / 1000;
    const st = this.status;
    st.up = Math.floor(this.t);
    const music = !!st.power && st.src !== 0;
    st.act = !music ? 0 : st.src === 1 ? 1 : 2;
    st.lineSig = st.act === 1 ? 1 : 0;

    if (!st.auto) this.lastCycle = this.t;
    else if (this.t - this.lastCycle >= st.autoSec) {
      this.lastCycle = this.t;
      if (st.src !== 0) st.meff = (st.meff + 1) % MOCK_INFO.mEff.length;
      else st.ieff = (st.ieff + 1) % MOCK_INFO.iEff.length;
    }

    // Nhạc giả chịu ảnh hưởng của Khuếch đại và Bass/Mid/Treble như đèn thật
    const a = fakeAudio(this.t);
    const pct = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 100);
    const gain = st.gain / 100;
    st.bands = a.bands.map((v, i) => (music ? pct(v * gain * ((i < 4 ? st.eqB : i < 11 ? st.eqM : st.eqT) / 100)) : 0));
    st.lvL = music ? pct(a.left * gain) : 0;
    st.lvR = music ? pct(a.right * gain) : 0;
    if (music) st.beat = a.beatN;
    this.emit(JSON.stringify(st));
  }
}
