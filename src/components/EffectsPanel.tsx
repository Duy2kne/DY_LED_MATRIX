import { Cable, Mic, Music, Shuffle, Sparkles, Wand2 } from 'lucide-react';
import type { LedInfo } from '../types';
import { Card } from './ui';

const SRC_ICONS = [Sparkles, Cable, Mic, Shuffle];

export function SourcePanel({
  info,
  src,
  onSource,
}: {
  info: LedInfo;
  src: number;
  onSource: (v: number) => void;
}) {
  return (
    <Card title="Nguồn điều khiển" icon={<Music className="h-4 w-4" />}>
      <div className="grid grid-cols-2 gap-2">
        {info.src.map((name, i) => {
          const Icon = SRC_ICONS[i] ?? Sparkles;
          const sel = i === src;
          return (
            <button
              key={i}
              type="button"
              onClick={() => onSource(i)}
              className={`flex items-center gap-2 rounded-xl border px-3 py-3 text-left text-sm font-medium transition ${
                sel ? 'border-sky-500 bg-sky-500 text-white' : 'border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {name}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-zinc-500">
        "Mặc định" chạy hiệu ứng không theo nhạc. "Tự động" dùng jack khi có nhạc, không thì dùng micro.
      </p>
    </Card>
  );
}

export function EffectsPanel({
  info,
  music,
  selected,
  onSelect,
}: {
  info: LedInfo;
  music: boolean;
  selected: number;
  onSelect: (v: number) => void;
}) {
  const list = music ? info.mEff : info.iEff;
  return (
    <Card title={music ? 'Hiệu ứng theo nhạc' : 'Hiệu ứng mặc định'} icon={<Wand2 className="h-4 w-4" />}>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {list.map((name, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onSelect(i)}
            className={`rounded-xl border px-2.5 py-2.5 text-left text-sm transition ${
              i === selected
                ? 'border-sky-500 bg-sky-500 text-white'
                : 'border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
            }`}
          >
            <span className="mr-1 text-xs opacity-60">{i}.</span>
            {name}
          </button>
        ))}
      </div>
    </Card>
  );
}
