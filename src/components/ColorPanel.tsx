import { ArrowLeftRight } from 'lucide-react';
import { paletteCss } from '../lib/effects';
import type { LedInfo } from '../types';
import { Button, Card, Segmented, Select, Slider } from './ui';

const PAIRS: [string, string, string][] = [
  ['FF0000', '0000FF', 'Đỏ và xanh dương'],
  ['FF0040', 'FFFFFF', 'Hồng và trắng'],
  ['00FF40', 'FF00C0', 'Xanh lá và tím hồng'],
  ['FF8000', '00C0FF', 'Cam và xanh ngọc'],
  ['FFD000', '8000FF', 'Vàng và tím'],
];

function Swatch({ label, value, onChange, disabled }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <label className={`block min-w-0 flex-1 space-y-1.5 text-sm ${disabled ? 'opacity-45' : ''}`}>
      <span>{label}</span>
      <input
        type="color"
        value={`#${value}`}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value.slice(1).toUpperCase())}
        className="block h-12 w-full rounded-xl border-0 bg-transparent p-0"
      />
    </label>
  );
}

export function ColorPanel({
  info, num, set, color, color2,
}: {
  info: LedInfo;
  num: (k: string) => number;
  set: (k: string, v: number | string) => void;
  color: string;
  color2: string;
}) {
  const pal = num('pal'), bcol = num('bcol'), duo = num('duo');
  const pair = (a: string, b: string) => {
    set('color', a);
    set('col2', b);
  };
  return (
    <>
      <Card title="Bảng màu">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {info.pals.map((name, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === pal}
              onClick={() => set('pal', i)}
              className={`rounded-xl bg-night p-2.5 text-left text-sm ring-inset ${
                i === pal ? 'font-semibold ring-2 ring-coral' : 'ring-1 ring-transparent hover:ring-edge'
              }`}
            >
              <span className="mb-2 block h-8 rounded-lg" style={{ background: paletteCss(i, color) }} />
              {name}
            </button>
          ))}
        </div>
      </Card>

      <Card title="Hai màu riêng">
        <div className="flex items-end gap-2">
          <Swatch label="Màu 1" value={color} onChange={(v) => set('color', v)} />
          <button
            type="button"
            aria-label="Đổi chỗ hai màu"
            onClick={() => pair(color2, color)}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-soft hover:text-ink"
          >
            <ArrowLeftRight className="h-5 w-5" />
          </button>
          <Swatch label="Màu 2" value={color2} onChange={(v) => set('col2', v)} disabled={duo === 1} />
        </div>
        <div className="flex gap-2">
          {PAIRS.map(([a, b, name]) => (
            <button
              key={name}
              type="button"
              aria-label={name}
              title={name}
              onClick={() => {
                set('duo', 0);
                pair(a, b);
              }}
              className="h-11 flex-1 rounded-xl"
              style={{ background: `linear-gradient(90deg, #${a} 50%, #${b} 50%)` }}
            />
          ))}
        </div>
        <div className="space-y-1.5">
          <p className="text-sm">Hiệu ứng 2 màu lấy màu từ</p>
          <Segmented
            label="Nguồn màu của hiệu ứng 2 màu"
            options={[
              { value: 0, label: 'Màu 1 và 2' },
              { value: 1, label: 'Bảng màu, tự đổi' },
            ]}
            isOn={(v) => v === duo}
            onPick={(v) => set('duo', v)}
          />
        </div>
        <Slider label="Số LED mỗi khúc xen kẽ" value={num('seg') || 5} min={1} max={30} onChange={(v) => set('seg', v)} />
      </Card>

      <Card title="Cột bass cầu vồng">
        <Select
          label="Kiểu màu"
          value={bcol}
          options={[
            { value: 3, label: 'Chạy như Cầu vồng nhạc' },
            { value: 0, label: 'Bắt đầu ngẫu nhiên' },
            { value: 1, label: 'Cố định, bắt đầu từ đỏ' },
            { value: 2, label: 'Bắt đầu từ Màu 1' },
          ]}
          onChange={(v) => set('bcol', Number(v))}
        />
        {bcol === 3 ? (
          <Slider label="Dải màu trên cột" value={num('bspan')} min={10} max={200} format={(v) => `${v}%`} onChange={(v) => set('bspan', v)} />
        ) : (
          <>
            <Slider label="Số màu trên cột" value={num('bzone')} min={2} max={12} onChange={(v) => set('bzone', v)} />
            <Slider label="Độ chuyển màu" value={num('bblend')} min={0} max={100} onChange={(v) => set('bblend', v)} />
          </>
        )}
        {num('meff') !== 8 && <Button className="min-h-11 w-full" onClick={() => set('meff', 8)}>Chọn hiệu ứng này</Button>}
      </Card>
    </>
  );
}
