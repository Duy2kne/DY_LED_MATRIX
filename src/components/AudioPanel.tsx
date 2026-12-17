import { useEffect, useRef, useState } from 'react';
import { Activity } from 'lucide-react';
import type { LedStatus } from '../types';
import { Card } from './ui';

export function AudioPanel({ status }: { status: LedStatus }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [beat, setBeat] = useState(false);
  const lastBeat = useRef(status.beat);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const w = c.width, h = c.height, n = status.bands.length, bw = w / n;
    ctx.clearRect(0, 0, w, h);
    status.bands.forEach((v, i) => {
      const bh = (Math.max(0, Math.min(100, v)) / 100) * h;
      ctx.fillStyle = `hsl(${(i * 300) / n}, 85%, 55%)`;
      ctx.fillRect(i * bw + 2, h - bh, bw - 4, bh);
    });
  }, [status.bands]);

  useEffect(() => {
    if (status.beat !== lastBeat.current) {
      lastBeat.current = status.beat;
      setBeat(true);
      const t = setTimeout(() => setBeat(false), 100);
      return () => clearTimeout(t);
    }
  }, [status.beat]);

  const act = ['Không có (hiệu ứng mặc định)', 'Jack Line-in', 'Micro'][status.act] ?? '-';

  return (
    <Card
      title="Âm thanh"
      icon={<Activity className="h-4 w-4" />}
      right={<span className={`h-3 w-3 rounded-full transition ${beat ? 'bg-rose-500' : 'bg-zinc-700'}`} title="Nhịp" />}
    >
      <canvas ref={canvas} width={480} height={130} className="h-32 w-full rounded-xl bg-zinc-950" />
      {(['L', 'R'] as const).map((ch) => {
        const v = ch === 'L' ? status.lvL : status.lvR;
        return (
          <div key={ch} className="mt-2 flex items-center gap-2 text-xs text-zinc-500">
            {ch}
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-yellow-400 to-rose-500 transition-[width] duration-100"
                style={{ width: `${Math.min(100, v)}%` }}
              />
            </div>
          </div>
        );
      })}
      <p className="mt-3 text-xs text-zinc-500">
        Đang nghe: <span className="text-zinc-300">{act}</span>
      </p>
    </Card>
  );
}
