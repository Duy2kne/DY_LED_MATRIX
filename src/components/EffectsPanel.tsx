import { useEffect, useRef, useState } from 'react';
import { fakeAudio, pixel } from '../lib/effects';
import type { LedInfo } from '../types';
import { reducedMotion, toFrame, type Look } from './LedPreview';
import { Card, Hint, NumberInput, Segmented, Toggle } from './ui';

const THUMB_LEDS = 20;

// Lưới hiệu ứng: mỗi ô có 1 dây LED nhỏ chạy đúng hiệu ứng đó, với màu đang chọn
export function EffectsPanel({
  info, startMusic, look, num, set,
}: {
  info: LedInfo;
  startMusic: boolean; // mở sẵn danh sách "Khi có nhạc"?
  look: Look;
  num: (k: string) => number;
  set: (k: string, v: number) => void;
}) {
  const [music, setMusic] = useState(startMusic);
  const key = music ? 'meff' : 'ieff';
  const list = music ? info.mEff : info.iEff;
  const selected = num(key);
  const dirm = num('dirm');
  const grid = useRef<HTMLDivElement>(null);
  const live = useRef({ look, music });
  live.current = { look, music };

  // 1 vòng lặp chung vẽ mọi ô (20 hình/giây, chậm hơn thật để dễ nhìn)
  useEffect(() => {
    const still = reducedMotion();
    let raf = 0, last = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - last < 50) return;
      last = now;
      const t = still ? 1.1 : now / 1000;
      const a = fakeAudio(t * 0.8);
      const { look: l, music: m } = live.current;
      const f = toFrame(
        { ...l, speed: 50, seg: Math.min(l.seg, 4) },
        { t, P: t * 42, M: t * 110, n: THUMB_LEDS, s: 0, bars: 1, a },
      );
      grid.current?.querySelectorAll('canvas').forEach((c, e) => {
        const ctx = c.getContext('2d');
        if (!ctx) return;
        for (let i = 0; i < THUMB_LEDS; i++) {
          const [r, g, b] = pixel(m, e, i, f);
          ctx.fillStyle = `rgb(${Math.max(44, r)},${Math.max(38, g)},${Math.max(56, b)})`;
          ctx.fillRect(i * 8 + 1, 0, 6, 10);
        }
      });
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  const toggleDir = (bit: number) => set('dirm', dirm ^ bit || bit); // luôn còn ít nhất 1 hướng

  return (
    <>
      <Card title="Hiệu ứng">
        <Segmented
          label="Loại hiệu ứng"
          options={[
            { value: 1, label: 'Khi có nhạc' },
            { value: 0, label: 'Khi im lặng' },
          ]}
          isOn={(v) => v === Number(music)}
          onPick={(v) => setMusic(!!v)}
        />
        <div ref={grid} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {list.map((name, i) => (
            <button
              key={`${key}${i}`}
              type="button"
              aria-pressed={i === selected}
              onClick={() => set(key, i)}
              className={`flex flex-col gap-2.5 rounded-xl bg-night p-3 text-left text-sm leading-snug ring-inset transition-shadow ${
                i === selected ? 'font-semibold ring-2 ring-coral' : 'ring-1 ring-transparent hover:ring-edge'
              }`}
            >
              <canvas width={THUMB_LEDS * 8} height={10} aria-hidden className="h-2.5 w-full" />
              <span>
                <span className="mr-1.5 tabular-nums text-soft">{i}</span>
                {name}
              </span>
            </button>
          ))}
        </div>
      </Card>

      <Card title="Cách chạy">
        <Toggle label="Tự đổi hiệu ứng" checked={!!num('auto')} onChange={(v) => set('auto', v ? 1 : 0)} />
        <NumberInput label="Đổi sau mỗi (giây)" value={num('autoSec')} min={3} max={600} onChange={(v) => set('autoSec', v)} />
        <div className="space-y-1.5">
          <p className="text-sm">Hướng mọc của hiệu ứng dạng cột</p>
          <Segmented
            label="Hướng mọc"
            options={[
              { value: 1, label: 'Dưới lên' },
              { value: 2, label: 'Giữa ra' },
              { value: 4, label: 'Hai đầu vào' },
            ]}
            isOn={(v) => !!(dirm & v)}
            onPick={toggleDir}
          />
          <Hint>Chọn nhiều hướng thì đèn tự đổi lần lượt theo số giây ở trên.</Hint>
        </div>
      </Card>
    </>
  );
}
