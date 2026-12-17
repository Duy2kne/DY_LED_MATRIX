import { Palette, RotateCcw, SlidersHorizontal, AudioLines } from 'lucide-react';
import type { LedInfo } from '../types';
import { Button, Card, Check, NumberInput, Select, Slider } from './ui';

type Num = (k: string) => number;
type Set = (k: string, v: number | string) => void;

const eqFmt = (v: number) => `${(v / 100).toFixed(2)}x`;

export function ControlsPanel({ num, set }: { num: Num; set: Set }) {
  const dirm = num('dirm');
  const toggleDir = (bit: number, on: boolean) => {
    let m = on ? dirm | (1 << bit) : dirm & ~(1 << bit);
    if (!m) m = 1;
    set('dirm', m);
  };
  return (
    <Card title="Điều chỉnh" icon={<SlidersHorizontal className="h-4 w-4" />}>
      <Slider label="Độ sáng" value={num('bright')} min={5} max={255} onChange={(v) => set('bright', v)} />
      <Slider label="Tốc độ" value={num('speed')} min={1} max={100} onChange={(v) => set('speed', v)} />
      <Slider label="Độ nhạy" value={num('sens')} min={0} max={100} onChange={(v) => set('sens', v)} />
      <Slider label="Khuếch đại" value={num('gain')} min={10} max={250} format={(v) => `${v}%`} onChange={(v) => set('gain', v)} />
      <Slider label="Phản hồi" value={num('fall')} min={1} max={100} onChange={(v) => set('fall', v)} />
      <p className="-mt-1 mb-2 text-xs text-zinc-500">
        Độ nhạy: im lặng thì LED tắt. Khuếch đại: âm nhỏ cũng sáng nhiều LED. Phản hồi: cao = tắt nhanh theo nhịp, thấp = rơi mượt.
      </p>

      <div className="mt-4 mb-1 flex items-center justify-between">
        <span className="text-sm text-zinc-400">Kiểu mọc (hiệu ứng dạng cột)</span>
      </div>
      <Check label="Classic – từ dưới lên" checked={!!(dirm & 1)} onChange={(v) => toggleDir(0, v)} />
      <Check label="Trung tâm – từ giữa ra" checked={!!(dirm & 2)} onChange={(v) => toggleDir(1, v)} />
      <Check label="Hai đầu – từ ngoài vào" checked={!!(dirm & 4)} onChange={(v) => toggleDir(2, v)} />
      <p className="mb-2 text-xs text-zinc-500">Chọn nhiều kiểu thì tự đổi sau mỗi "Tự đổi … giây".</p>

      <div className="mt-3 flex items-center gap-3">
        <Check label="Tự đổi hiệu ứng" checked={!!num('auto')} onChange={(v) => set('auto', v ? 1 : 0)} />
      </div>
      <NumberInput label="Thời gian đổi" value={num('autoSec')} min={3} max={600} suffix="giây" onChange={(v) => set('autoSec', Math.max(3, Math.min(600, v || 3)))} />
      <Check label="Còi bíp" checked={!!num('buzz')} onChange={(v) => set('buzz', v ? 1 : 0)} />
    </Card>
  );
}

export function EqPanel({ num, set }: { num: Num; set: Set }) {
  return (
    <Card
      title="Bass / Mid / Treble"
      icon={<AudioLines className="h-4 w-4" />}
      right={
        <Button className="px-2.5 py-1.5 text-xs" onClick={() => set('eqreset', 1)}>
          <RotateCcw className="h-3.5 w-3.5" />
          Đặt lại
        </Button>
      }
    >
      <Slider label="Bass" value={num('eqB')} min={0} max={300} step={5} format={eqFmt} onChange={(v) => set('eqB', v)} />
      <Slider label="Mid" value={num('eqM')} min={0} max={300} step={5} format={eqFmt} onChange={(v) => set('eqM', v)} />
      <Slider label="Treble" value={num('eqT')} min={0} max={300} step={5} format={eqFmt} onChange={(v) => set('eqT', v)} />
      <p className="text-xs text-zinc-500">Bass &lt; 250 Hz · Mid 250–2000 Hz · Treble &gt; 2000 Hz. 1.00x = giữ nguyên, 0 = tắt dải đó.</p>
    </Card>
  );
}

export function ColorPanel({
  info,
  num,
  set,
  color,
  color2,
}: {
  info: LedInfo;
  num: Num;
  set: Set;
  color: string;
  color2: string;
}) {
  const bcol = num('bcol');
  const duo = num('duo');
  const pick = (label: string, key: 'color' | 'col2', value: string, disabled = false) => (
    <label className={`my-2.5 flex items-center gap-3 ${disabled ? 'opacity-40' : ''}`}>
      <span className="w-28 shrink-0 text-sm text-zinc-400">{label}</span>
      <input
        type="color"
        value={`#${value}`}
        disabled={disabled}
        onChange={(e) => set(key, e.target.value.slice(1).toUpperCase())}
        className="h-9 w-16 cursor-pointer rounded-lg border border-zinc-700 bg-zinc-950"
      />
      <span className="font-mono text-xs text-zinc-500">#{value}</span>
    </label>
  );
  const swap = () => {
    set('color', color2);
    set('col2', color);
  };
  return (
    <Card title="Màu sắc" icon={<Palette className="h-4 w-4" />}>
      <Select
        label="Bảng màu"
        value={num('pal')}
        options={info.pals.map((n, i) => ({ value: i, label: n }))}
        onChange={(v) => set('pal', Number(v))}
      />
      {pick('Màu 1 (riêng)', 'color', color)}

      <div className="mt-4 border-t border-zinc-800 pt-3">
        <p className="mb-1 text-sm text-zinc-300">Hiệu ứng 2 màu (xen kẽ, sóng, đuổi…)</p>
        <Select
          label="Lấy màu từ"
          value={duo}
          options={[
            { value: 0, label: 'Màu 1 + Màu 2' },
            { value: 1, label: 'Tự đổi theo bảng màu' },
          ]}
          onChange={(v) => set('duo', Number(v))}
        />
        {pick('Màu 2', 'col2', color2, duo === 1)}
        <div className="mb-2 flex flex-wrap gap-1.5">
          {[
            ['FF0000', '0000FF', 'Đỏ – Xanh'],
            ['FF0040', 'FFFFFF', 'Hồng – Trắng'],
            ['00FF40', 'FF00C0', 'Lá – Tím'],
            ['FF8000', '00C0FF', 'Cam – Ngọc'],
            ['FFD000', '8000FF', 'Vàng – Tím'],
          ].map(([a, b, n]) => (
            <button
              key={n}
              onClick={() => {
                set('duo', 0);
                set('color', a);
                set('col2', b);
              }}
              className="flex items-center gap-1 rounded-lg border border-zinc-700 px-2 py-1 text-xs text-zinc-300 hover:border-zinc-500"
            >
              <span className="h-3 w-3 rounded-sm" style={{ background: `#${a}` }} />
              <span className="h-3 w-3 rounded-sm" style={{ background: `#${b}` }} />
              {n}
            </button>
          ))}
          <button onClick={swap} className="rounded-lg border border-zinc-700 px-2 py-1 text-xs text-zinc-300 hover:border-zinc-500">
            ⇄ Đổi chỗ
          </button>
        </div>
        <Slider label="LED mỗi khúc" value={num('seg') || 5} min={1} max={30} onChange={(v) => set('seg', v)} />
      </div>

      <div className="mt-4 border-t border-zinc-800 pt-3">
        <p className="mb-1 text-sm text-zinc-300">Cột bass cầu vồng</p>
        <Select
          label="Màu cột bass"
          value={bcol}
          options={[
            { value: 3, label: 'Chạy như Cầu vồng nhạc' },
            { value: 0, label: 'Ngẫu nhiên' },
            { value: 1, label: 'Cố định (cầu vồng từ đỏ)' },
            { value: 2, label: 'Theo Màu riêng' },
          ]}
          onChange={(v) => set('bcol', Number(v))}
        />
        {bcol === 3 ? (
          <Slider label="Dải màu" value={num('bspan')} min={10} max={200} format={(v) => `${v}%`} onChange={(v) => set('bspan', v)} />
        ) : (
          <>
            <Slider label="Số màu cột" value={num('bzone')} min={2} max={12} onChange={(v) => set('bzone', v)} />
            <Slider label="Chuyển màu" value={num('bblend')} min={0} max={100} onChange={(v) => set('bblend', v)} />
          </>
        )}
      </div>
    </Card>
  );
}
