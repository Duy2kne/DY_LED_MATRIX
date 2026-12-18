import { useEffect, useRef } from 'react';
import { fakeAudio, parseHex, pixel, type Audio, type Frame } from '../lib/effects';

/** Các thông số của đèn cần cho hình mô phỏng */
export interface Look {
  palette: number;
  color: string;
  color2: string;
  duo: number;
  seg: number;
  span: number;
  zones: number;
  zoneBlend: number;
  bassMode: number;
  dirm: number;
  speed: number;
}

export const DEFAULT_LOOK: Look = {
  palette: 0, color: 'FF0040', color2: '0040FF', duo: 0, seg: 5, span: 100,
  zones: 6, zoneBlend: 60, bassMode: 3, dirm: 1, speed: 50,
};

export const toFrame = (l: Look, o: Pick<Frame, 't' | 'P' | 'M' | 'n' | 's' | 'bars' | 'a'>): Frame => ({
  ...o, ...l, c1: parseHex(l.color), c2: parseHex(l.color2),
});

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Âm thanh thật từ đèn (5 lần/giây) */
export interface LiveAudio {
  bands: number[];
  lvL: number;
  lvR: number;
  beat: number;
}

interface Props {
  look: Look;
  music: boolean;
  effect: number;
  bars: number;
  leds: number;
  power: boolean;
  bright: number; // 0..255
  audio?: LiveAudio; // bỏ trống = dùng nhạc giả
  className?: string;
}

// Dây đèn mô phỏng: 1-3 thanh vẽ nằm ngang, nhiều hơn thì vẽ các cột đứng như ngoài đời
export function LedPreview(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const glow = useRef<HTMLCanvasElement>(null);
  const live = useRef(props);
  live.current = props;

  useEffect(() => {
    const c = canvas.current, g = glow.current;
    const ctx = c?.getContext('2d'), gctx = g?.getContext('2d');
    if (!c || !g || !ctx || !gctx) return;
    const still = reducedMotion();
    let raf = 0, last = performance.now(), t = 0, P = 0, M = 0, beat = -1, beatAt = 0;
    const sm: Audio = { level: 0, left: 0, right: 0, bass: 0, treble: 0, bands: new Array(16).fill(0), beatN: 0, beatAge: 9 };

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const p = live.current;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!still) {
        t += dt;
        P += dt * p.look.speed * 1.95;
      }

      let a = sm;
      if (p.audio) {
        const k = 1 - Math.exp(-dt * 14); // làm mượt giữa 2 lần đèn báo
        const to = (cur: number, v: number) => cur + (v / 100 - cur) * k;
        sm.bands = sm.bands.map((v, i) => to(v, p.audio!.bands[i] ?? 0));
        sm.left = to(sm.left, p.audio.lvL);
        sm.right = to(sm.right, p.audio.lvR);
        sm.level = Math.max(sm.left, sm.right);
        sm.bass = Math.max(sm.bands[0], sm.bands[1], sm.bands[2]);
        sm.treble = (sm.bands[11] + sm.bands[12] + sm.bands[13] + sm.bands[14] + sm.bands[15]) / 5;
        if (p.audio.beat !== beat) { beat = p.audio.beat; beatAt = t; }
        sm.beatN = beat;
        sm.beatAge = t - beatAt;
      } else a = fakeAudio(t);
      if (!still) M += dt * (30 + a.level * 480) * (p.look.speed / 50);

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
      if (!w || !h) return;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      ctx.clearRect(0, 0, w, h);

      const flat = p.bars <= 3;
      const along = flat ? w : h, across = (flat ? h : w) / p.bars;
      const n = Math.max(1, Math.min(p.leds, Math.floor(along / (5 * dpr)))); // quá nhiều LED thì gộp bớt
      const step = along / n;
      const size = Math.min(step * 0.74, across * 0.74, 22 * dpr);
      const k = p.power ? 0.4 + 0.6 * (p.bright / 255) : 0;
      for (let s = 0; s < p.bars; s++) {
        const f = toFrame(p.look, { t, P, M, n, s, bars: p.bars, a });
        for (let i = 0; i < n; i++) {
          const [r, gr, b] = k ? pixel(p.music, p.effect, i, f) : [0, 0, 0];
          const x = flat ? (i + 0.5) * step : (s + 0.5) * across;
          const y = flat ? (s + 0.5) * across : h - (i + 0.5) * step;
          ctx.fillStyle = `rgb(${Math.max(44, r * k)},${Math.max(38, gr * k)},${Math.max(56, b * k)})`;
          ctx.beginPath();
          ctx.roundRect(x - size / 2, y - size / 2, size, size, size * 0.32);
          ctx.fill();
        }
      }
      g.width = 160;
      g.height = 48;
      gctx.drawImage(c, 0, 0, 160, 48);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className={`relative ${props.className ?? 'h-32'}`} role="img" aria-label="Hình mô phỏng dây đèn">
      <canvas ref={glow} aria-hidden className={`absolute inset-0 h-full w-full scale-y-150 blur-2xl transition-opacity ${props.power ? 'opacity-70' : 'opacity-0'}`} />
      <canvas ref={canvas} className="relative h-full w-full" />
    </div>
  );
}
