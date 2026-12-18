import { useEffect, useState } from 'react';
import type { LedInfo, LedStatus } from '../types';
import { Button, Card, NumberInput, Segmented, Select } from './ui';

interface Hw {
  bars: number;
  leds: number;
  map: number;
  first: number;
  pins: number;
}

// "Cài đặt nâng cao": số thanh, LED mỗi thanh, mapping, LED số 1, số chân DATA (lưu xong đèn khởi động lại)
export function HardwarePanel({
  info,
  status,
  onSave,
}: {
  info: LedInfo;
  status: LedStatus;
  onSave: (line: string) => void;
}) {
  const [hw, setHw] = useState<Hw | null>(null);

  // Lấy giá trị đang dùng trên đèn 1 lần (không ghi đè khi đang sửa)
  useEffect(() => {
    if (!hw) setHw({ bars: status.bars, leds: status.leds, map: status.map, first: status.rev, pins: status.pins });
  }, [hw, status]);

  if (!hw) return null;
  const maxTotal = info.maxTotal ?? 3000;
  const bpp = Math.ceil(hw.bars / hw.pins);
  const total = hw.bars * hw.leds;
  const tooMany = total > maxTotal;
  const changed =
    hw.bars !== status.bars || hw.leds !== status.leds || hw.map !== status.map || hw.first !== status.rev || hw.pins !== status.pins;

  const save = () => {
    if (!confirm('Lưu cài đặt dây LED và khởi động lại đèn?')) return;
    onSave(`hw=1&bars=${hw.bars}&leds=${hw.leds}&map=${hw.map}&first=${hw.first}&pins=${hw.pins}`);
  };

  const pinOptions = [1, 2, 4, 8].map((n) => ({
    value: n,
    label: `${n} chân: GPIO${info.pins.slice(0, n).join(', GPIO')}`,
  }));

  return (
    <Card title="Dây LED">
      <div className="flex gap-3">
        <NumberInput label="Số thanh" value={hw.bars} min={1} max={info.maxBars ?? 32} onChange={(v) => setHw({ ...hw, bars: v })} />
        <NumberInput label="LED mỗi thanh" value={hw.leds} min={1} max={info.maxLeds ?? 300} onChange={(v) => setHw({ ...hw, leds: v })} />
      </div>
      <Select
        label="Cách nối các thanh"
        value={hw.map}
        options={[
          { value: 0, label: 'Straight: thanh nào cũng bắt đầu cùng một đầu' },
          { value: 1, label: 'Zigzag: thanh sau chạy ngược thanh trước' },
        ]}
        onChange={(v) => setHw({ ...hw, map: Number(v) })}
      />
      <div className="space-y-1.5">
        <p className="text-sm">LED số 1 nằm ở</p>
        <Segmented
          label="Vị trí LED số 1"
          options={[
            { value: 0, label: 'Phía dưới' },
            { value: 1, label: 'Phía trên' },
          ]}
          isOn={(v) => v === hw.first}
          onPick={(v) => setHw({ ...hw, first: v })}
        />
      </div>
      <Select label="Số chân DATA" value={hw.pins} options={pinOptions} onChange={(v) => setHw({ ...hw, pins: Number(v) })} />
      <p className={`text-[13px] leading-relaxed ${tooMany ? 'text-bad' : 'text-soft'}`}>
        Tổng {total} LED, mỗi chân nối tiếp {bpp} thanh.
        {hw.pins > hw.bars && ' Số chân nhiều hơn số thanh, đèn sẽ tự giảm.'}
        {tooMany && ` Vượt quá ${maxTotal} LED, hãy giảm bớt.`}
      </p>
      <Button variant="primary" className="min-h-11 w-full" disabled={tooMany || !changed} onClick={save}>
        Lưu và khởi động lại đèn
      </Button>
    </Card>
  );
}
