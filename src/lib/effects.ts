// Mô phỏng (gần đúng) các hiệu ứng trong testingled.ino để xem trước trên web.
// Mỗi hiệu ứng là 1 hàm tính màu của LED thứ i, không lưu trạng thái, nên dùng chung cho hình lớn và hình nhỏ.

export type Rgb = [number, number, number];

export interface Audio {
  level: number; // 0..1
  left: number;
  right: number;
  bass: number;
  treble: number;
  bands: number[]; // 16 dải, 0..1
  beatN: number; // số nhịp đã đếm
  beatAge: number; // giây từ nhịp gần nhất
}

export interface Frame {
  t: number; // giây
  P: number; // pha chạy theo Tốc độ (giống biến P trong firmware)
  M: number; // pha chạy theo nhạc
  n: number; // số LED của thanh
  s: number; // thanh thứ mấy
  bars: number;
  speed: number;
  seg: number;
  span: number;
  zones: number;
  zoneBlend: number;
  bassMode: number;
  dirm: number;
  palette: number;
  c1: Rgb;
  c2: Rgb;
  duo: number;
  a: Audio;
}

const OFF: Rgb = [0, 0, 0];
const WHITE: Rgb = [255, 255, 255];

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const mod = (v: number, m: number) => ((v % m) + m) % m;
const dim = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];
const add = (a: Rgb, b: Rgb): Rgb => [Math.min(255, a[0] + b[0]), Math.min(255, a[1] + b[1]), Math.min(255, a[2] + b[2])];
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const wave = (x: number) => 0.5 + 0.5 * Math.sin((x / 256) * Math.PI * 2); // như sin8, trả 0..1
const tri = (x: number) => 1 - Math.abs(1 - mod(x, 256) / 128); // như triwave8
const pingpong = (x: number, span: number) => span - Math.abs(span - mod(x, 2 * span));

const hash = (a: number, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const noise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  const u = x - xi, v = y - yi;
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  const top = hash(xi, yi) * (1 - su) + hash(xi + 1, yi) * su;
  const bot = hash(xi, yi + 1) * (1 - su) + hash(xi + 1, yi + 1) * su;
  return top * (1 - sv) + bot * sv;
};

export const parseHex = (h: string): Rgb => {
  const v = parseInt(h.replace('#', ''), 16) || 0;
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};

/** Màu từ hue 0..255, bão hoà s 0..1 */
const hue = (h: number, s = 1): Rgb => {
  const x = (mod(h, 256) / 256) * 6;
  const f = (k: number) => 255 * (1 - s * clamp(Math.min(mod(k + x, 6), 4 - mod(k + x, 6))));
  return [f(5), f(3), f(1)];
};

const rgbHue = ([r, g, b]: Rgb) => {
  const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
  if (!d) return 0;
  const h = mx === r ? mod((g - b) / d, 6) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h / 6) * 256;
};

const PALETTES: string[][] = [
  ['FF0000', 'D58000', 'ABAB00', '00FF00', '00AB55', '0000FF', '5500AB', 'AB0055'],
  ['5500AB', '84007C', 'B5004B', 'E5001B', 'B84700', 'ABAB00', 'AB5500', 'DD2200', 'F2000E', '8F0071', '2F00D0'],
  ['191970', '00008B', '0000CD', '2E8B57', '008080', '5F9EA0', '0000FF', '008B8B', '6495ED', '7FFFD4'],
  ['200000', '800000', '8B0000', 'FF0000', 'FFA500', 'FFE0A0', 'FFA500', 'FF0000', '8B0000'],
  ['006400', '556B2F', '008000', '228B22', '6B8E23', '2E8B57', '66CDAA', '32CD32', '9ACD32'],
  ['0000FF', '00008B', '0000FF', '00008B', '87CEEB', 'ADD8E6', 'FFFFFF', 'ADD8E6', '87CEEB'],
  ['200000', '990000', 'FF3300', 'FF9900', 'FFDD00', 'FFFF99', 'FF9900', 'FF3300'],
];
const PAL_RGB = PALETTES.map((p) => p.map(parseHex));

export const paletteCss = (i: number, custom: string) => {
  const p = PALETTES[i];
  if (!p) return `linear-gradient(90deg, #${custom}, #${custom}66, #${custom})`;
  return `linear-gradient(90deg, ${[...p, p[0]].map((c) => `#${c}`).join(', ')})`;
};

const pal = (f: Frame, idx: number, bri = 1): Rgb => {
  const p = PAL_RGB[f.palette];
  if (!p) return dim(f.c1, bri * (0.35 + 0.65 * wave(idx)));
  const x = (mod(idx, 256) / 256) * p.length;
  const k = Math.floor(x) % p.length;
  return dim(mix(p[k], p[(k + 1) % p.length], x - Math.floor(x)), bri);
};

const heat = (v: number): Rgb => {
  const x = clamp(v) * 3;
  return [clamp(x) * 255, clamp(x - 1) * 255, clamp(x - 2) * 255];
};

const duo = (f: Frame): [Rgb, Rgb] => {
  if (!f.duo) return [f.c1, f.c2];
  const h = f.t * 12.5;
  return [pal(f, h), pal(f, h + 128)];
};

const segOdd = (f: Frame, i: number) => (Math.floor(Math.abs(i) / Math.max(1, f.seg)) & 1) === 1;

/** Hạt lấp lánh: mỗi LED sáng lên rồi tắt ở thời điểm ngẫu nhiên */
const sparkle = (f: Frame, i: number, rate: number, density: number) => {
  const id = i + f.s * 331;
  const x = f.t * rate + hash(id) * 10;
  const k = Math.floor(x);
  return hash(id, k) < density ? { b: (1 - (x - k)) ** 2, r: hash(id, k + 7) } : { b: 0, r: 0 };
};

/** Giọt mưa: đầu giọt sáng nhất, đuôi mờ dần phía trên */
const rain = (f: Frame, i: number, step: number, density: number): Rgb => {
  const x = i + Math.floor(step);
  const k = Math.floor(x / 10);
  const id = k + f.s * 57;
  if (hash(id, 3) >= density) return OFF;
  const d = mod(x, 10) - Math.floor(hash(id, 5) * 5);
  return d >= 0 && d < 5 ? pal(f, hash(id, 9) * 256, 1 - d * 0.2) : OFF;
};

function idle(e: number, i: number, f: Frame): Rgb {
  const { P, n, s, t } = f;
  const H = t * 62;
  switch (e) {
    case 1: return pal(f, P * 2 + s * 32 + i * 6);
    case 2: {
      const pos = P * 0.38, k = Math.floor(pos / n);
      return pal(f, (i <= mod(pos, n) ? k : k - 1) * 40);
    }
    case 3: return mod(i, 3) === Math.floor(P / 4) % 3 ? pal(f, i * 4 + H) : OFF;
    case 4: return pal(f, P / 8, 0.04 + 0.96 * wave(P * 2));
    case 5: {
      const d = Math.floor(mod(P + s * 13, n + 20)) - i;
      return d >= 0 ? pal(f, s * 32 + H, 0.81 ** d) : OFF;
    }
    case 6: {
      const k = sparkle(f, i, 1.6, 0.12 + f.speed / 400);
      return pal(f, k.r * 256, k.b);
    }
    case 7: return heat(1.15 - (i / n) * 1.35 + (noise(i * 0.35 - (P / 98) * 7, s * 9 + t * 1.5) - 0.5) * 0.9);
    case 8: return f.c1;
    case 9: {
      let c = OFF;
      for (let j = 0; j < 4; j++) {
        const pos = (0.5 + 0.5 * Math.sin((t * (4 + f.speed / 10 + j * 3) * Math.PI) / 30 + s * 0.38)) * (n - 1);
        c = add(c, pal(f, H + j * 64, clamp(1 - Math.abs(i - pos) / 2.5)));
      }
      return c;
    }
    case 10: {
      const cx = (f.bars - 1) / 2, cy = (n - 1) / 2;
      const dx = f.bars > 1 ? (Math.abs(s - cx) / cx) * 128 : 0;
      return pal(f, dx + (Math.abs(i - cy) / Math.max(1, cy)) * 128 - P * 2);
    }
    case 11: { const [a, b] = duo(f); return segOdd(f, i + Math.floor(P / 6) + s * f.seg) ? b : a; }
    case 12: {
      const [a, b] = duo(f);
      const q = mod(P * 2, 512), m = clamp(mod(q, 256) / 48), k = q >= 256 ? m : 1 - m;
      return segOdd(f, i + s * f.seg) ? mix(b, a, k) : mix(a, b, k);
    }
    case 13: {
      const c = mod(P * 3, 1200), on = Math.floor((c % 600) / 100) % 2 === 0;
      const red = i < n / 2 !== (s % 2 === 1);
      return on && red === c < 600 ? (red ? [255, 0, 0] : [0, 0, 255]) : OFF;
    }
    case 14: { const [a, b] = duo(f), k = tri(P); return mix(a, b, k * k * (3 - 2 * k)); }
    case 15: { const [a, b] = duo(f); return mix(a, b, wave((i * 256) / (f.seg * 4) + P * 2 + s * 24)); }
    case 16: {
      const [a, b] = duo(f), k = mod(i - Math.floor(P / 5), 4);
      return k === 0 ? a : k === 2 ? b : OFF;
    }
    case 17: {
      const span = Math.max(1, n - 1), x = P / 2 + s * 7, pos = pingpong(x, span);
      const behind = mod(x, 2 * span) < span ? pos - i : i - pos;
      return behind >= -0.5 ? pal(f, H + s * 20, 0.8 ** Math.max(0, behind)) : OFF;
    }
    case 18: return rain(f, i, P * 0.4, 0.55);
    case 19: return pal(f, i * 5 + s * 30 + P / 8, clamp((noise(i * 0.35 + s * 2.7, P * 0.012) - 0.55) * 3.5));
    case 20: return pal(f, noise(i * 0.09 + s * 0.4, P * 0.008) * 512 + P / 4);
    case 21: {
      const [a, b] = duo(f);
      const q = mod(P * 0.0007, 1.12), h = Math.floor(Math.min(1, q) * n);
      const fr = Math.min(1, q) * n - h, dot = Math.round(n - 1 - (n - 1 - h) * fr * fr);
      const c = segOdd(f, i < h ? i : h) ? b : a;
      if (q >= 1) return dim(c, (1.12 - q) / 0.12);
      return i < h || i === dot ? c : OFF;
    }
    case 22: {
      const x = mod(P * 2, 600), pulse = (c: number) => clamp(1 - Math.abs(x - c) / 42);
      return dim(duo(f)[0], Math.max(0.03, pulse(40), pulse(140) * 0.7));
    }
    case 23: return sparkle(f, i, 6, 0.04).b > 0.5 ? WHITE : pal(f, P * 2 + s * 16 + (i * 256) / n, 0.78);
    case 24: {
      const [a, b] = duo(f), span = Math.max(1, n - 1), x = P / 2, pos = pingpong(x, span);
      const up = mod(x, 2 * span) < span ? 1 : -1;
      const da = (pos - i) * up, db = (i - (span - pos)) * up;
      return add(da >= -0.5 ? dim(a, 0.78 ** Math.max(0, da)) : OFF, db >= -0.5 ? dim(b, 0.78 ** Math.max(0, db)) : OFF);
    }
    case 25: {
      const [a, b] = duo(f), q = mod(P * 2, 400), odd = q >= 200, r = q % 200;
      return (r < 30 || (r >= 60 && r < 90)) && segOdd(f, i) === odd ? (odd ? b : a) : OFF;
    }
    default: return pal(f, P * 2 + (i * 256) / n);
  }
}

const isBar = (e: number) => e <= 1 || (e >= 8 && e <= 12) || e === 14;

function music(e: number, i0: number, f: Frame): Rgb {
  const { n, s, bars, a, M, t } = f;
  let i = i0;
  if (isBar(e) && !(f.dirm & 1)) {
    const d = Math.abs(2 * i0 - (n - 1));
    i = f.dirm & 2 ? d : n - 1 - d;
  }
  const H = t * 62;
  const side = bars === 1 ? a.level : s < bars / 2 ? a.left : a.right;
  const lo = Math.floor((s * 16) / bars), hi = Math.max(lo + 1, Math.floor(((s + 1) * 16) / bars));
  let band = 0;
  for (let k = lo; k < hi; k++) band = Math.max(band, a.bands[k] ?? 0);
  const up = (v: number, c: Rgb) => (i < Math.round(v * n) ? c : OFF);
  const flash = Math.exp(-a.beatAge * 9);
  const mid = Math.abs(i - Math.floor(n / 2));

  switch (e) {
    case 0: return up(side, f.palette === 0 ? hue(96 - (i * 96) / n) : pal(f, (i * 240) / n));
    case 1: return up(band, pal(f, s * 32 + (i * 48) / n));
    case 2: return pal(f, a.beatN * 62, Math.max(flash, a.level * 0.35));
    case 3: return mid <= (side * n) / 2 ? pal(f, H + mid * 6) : OFF;
    case 4: return pal(f, H + a.treble * 128 + s * 8, a.bass);
    case 5: return pal(f, s * 32 + H - i * 4, clamp(0.15 + band * (0.4 + 0.6 * wave(i * 22 - M * 5))));
    case 6: return pal(f, M + s * 16 + i * 4, 0.12 + 0.88 * a.level);
    case 7: {
      const k = sparkle(f, i, 2.5, 0.1 + a.level * 0.4);
      return pal(f, k.r * 256, k.b);
    }
    case 8: {
      if (i >= Math.round(a.bass * n)) return OFF;
      if (f.bassMode === 3) return pal(f, M + s * 16 + (i * f.span * 2.56) / n);
      const z = ((i + 0.5) * f.zones) / n, zi = Math.floor(z), b = f.zoneBlend / 100;
      const k = b > 0 ? clamp((z - zi - (1 - b)) / b) : 0;
      const start = f.bassMode === 1 ? 0 : f.bassMode === 2 ? rgbHue(f.c1) : a.beatN * 70;
      return hue(start + (zi + k * k * (3 - 2 * k)) * 32);
    }
    case 9: return up(band, hue(t * 15 + (s * 256) / bars));
    case 10: return up(band, hue(t * 7.5 - 16 + (i * 40) / n, 0.92));
    case 11: return up(side, hue(a.beatN * 70));
    case 12: return up(band, hue(96 - (i * 96) / n));
    case 13: {
      const [x, y] = duo(f);
      return dim(segOdd(f, i + s * f.seg) !== (a.beatN % 2 === 1) ? y : x, Math.max(0.16 + a.level * 0.84, flash));
    }
    case 14: { const [x, y] = duo(f); return up(bars === 1 ? a.level : band, mix(x, y, i / Math.max(1, n - 1))); }
    case 15: { const [x, y] = duo(f); return mid <= (side * n) / 2 ? mix(x, y, mid / Math.max(1, n / 2)) : OFF; }
    case 16: {
      const [x, y] = duo(f), b = i < Math.round(a.bass * n * 0.6), h = i >= n - Math.round(a.treble * n * 0.6);
      return b && h ? mix(x, y, 0.5) : b ? x : h ? y : OFF;
    }
    case 17: return rain(f, i, t * 45, 0.25 + a.level * 0.6);
    case 18: {
      const r = a.beatAge * 60 * (0.4 + f.speed / 60), max = Math.max(4, n / 2);
      const d = Math.abs(Math.abs(i - hash(a.beatN) * n) - r);
      return hash(a.beatN, 4) * bars >= s && hash(a.beatN, 4) * bars < s + 1 && r < max
        ? pal(f, a.beatN * 50, clamp(1 - d / 3) * (1 - r / max))
        : OFF;
    }
    case 19: return pal(f, i * 3 + H, wave(i * 12 - M * 2 + s * 20) * (0.08 + a.level * 0.92));
    case 20: {
      const k = sparkle(f, i, 3, a.level * 0.45), best = a.bands.indexOf(Math.max(...a.bands));
      return dim(hue(best * 16 + k.r * 24, 0.86), k.b);
    }
    default: return pal(f, M + i * 4, 0.12 + 0.88 * a.level);
  }
}

export const pixel = (isMusic: boolean, effect: number, i: number, f: Frame): Rgb =>
  isMusic ? music(effect, i, f) : idle(effect, i, f);

/** Nhạc giả 120 nhịp/phút, dùng cho hình xem trước và đèn ảo */
export function fakeAudio(t: number): Audio {
  const beatN = Math.floor(t * 2), beatAge = t / 1 - beatN / 2;
  const kick = Math.exp(-beatAge * 5);
  const bands = Array.from({ length: 16 }, (_, k) =>
    clamp(k < 4 ? 0.2 + kick * (0.8 - k * 0.08) : 0.12 + noise(k * 1.7, t * 5) * (0.8 - k * 0.018)),
  );
  const treble = (bands[11] + bands[12] + bands[13] + bands[14] + bands[15]) / 5;
  const level = clamp(0.22 + kick * 0.6 + noise(3, t * 3) * 0.15);
  return { level, left: clamp(level + noise(1, t * 4) * 0.2 - 0.1), right: clamp(level + noise(9, t * 4) * 0.2 - 0.1), bass: 0.1 + kick * 0.85, treble, bands, beatN, beatAge };
}
