// Trạng thái đèn gửi qua Bluetooth
export interface LedStatus {
  power: number; // 0 / 1
  src: number; // 0 = Mặc định, 1 = Jack, 2 = Micro, 3 = Tự động
  act: number; // nguồn âm thanh đang dùng: 0 = không, 1 = jack, 2 = micro
  meff: number; // hiệu ứng nhạc đang chọn
  ieff: number; // hiệu ứng mặc định đang chọn
  bright: number; // 5..255
  speed: number; // 1..100
  sens: number; // 0..100
  pal: number; // bảng màu
  color: string; // "RRGGBB"
  auto: number; // tự đổi hiệu ứng
  autoSec: number; // 3..600 giây
  buzz: number; // còi bíp
  leds: number; // LED mỗi thanh
  rev: number; // LED số 1 nằm phía trên
  bars: number; // số thanh
  pins: number; // số chân DATA
  map: number; // 0 = Straight, 1 = Zigzag
  dirm: number; // kiểu mọc: bit0 dưới lên, bit1 giữa ra, bit2 hai đầu vào
  bcol: number; // màu cột bass: 0 ngẫu nhiên, 1 cố định, 2 màu riêng, 3 như Cầu vồng nhạc
  bzone: number; // số màu cột 2..12
  bblend: number; // chuyển màu 0..100
  bspan: number; // dải màu 10..200
  col2?: string; // Màu 2 "RRGGBB" (hiệu ứng 2 màu)
  duo?: number; // 0 = Màu 1 + Màu 2, 1 = tự đổi theo bảng màu
  seg?: number; // số LED mỗi khúc xen kẽ 1..30
  eqB: number; // Bass x100 (0..300)
  eqM: number; // Mid x100
  eqT: number; // Treble x100
  gain: number; // khuếch đại 10..250
  fall: number; // phản hồi 1..100
  bands: number[]; // 16 dải tần 0..100
  lvL: number; // 0..100
  lvR: number; // 0..100
  beat: number; // bộ đếm nhịp
  lineSig: number;
  micOk: number;
  ir: string;
  fps: number;
  heap: number;
  up: number; // giây
  ble?: number;
  mtu?: number; // kích thước gói Bluetooth đã thoả thuận
}

// Danh sách tên (giống /api/info)
export interface LedInfo {
  src: string[];
  mEff: string[];
  iEff: string[];
  pals: string[];
  pins: number[];
  maxBars?: number;
  maxLeds?: number;
  maxTotal?: number;
  name?: string; // tên Bluetooth của đèn
}

export interface LedMessage {
  msg: string;
  ok: boolean;
}

export type ConnState = 'idle' | 'scanning' | 'connecting' | 'connected' | 'reconnecting' | 'error';

export interface LogEntry {
  id: number;
  time: string;
  type: 'tx' | 'rx' | 'info' | 'error';
  text: string;
}
