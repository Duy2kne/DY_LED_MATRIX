import { useEffect, useState } from 'react';
import { Cpu, Save } from 'lucide-react';
import type { LedInfo, LedStatus } from '../types';
import { Button, Card, NumberInput, Select } from './ui';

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
    label: `${n} chân – GPIO${info.pins.slice(0, n).join(', GPIO')}`,
  }));

  return (
    <Card title="Cài đặt nâng cao (dây LED)" icon={<Cpu className="h-4 w-4" />}>
      <NumberInput label="Số thanh" value={hw.bars} min={1} max={info.maxBars ?? 32} onChange={(v) => setHw({ ...hw, bars: Math.max(1, Math.min(info.maxBars ?? 32, v || 1)) })} />
      <NumberInput label="LED mỗi thanh" value={hw.leds} min={1} max={info.maxLeds ?? 300} onChange={(v) => setHw({ ...hw, leds: Math.max(1, Math.min(info.maxLeds ?? 300, v || 1)) })} />
      <Select
        label="Mapping"
        value={hw.map}
        options={[
          { value: 0, label: 'Straight – thanh nào cũng bắt đầu cùng một đầu' },
          { value: 1, label: 'Zigzag – thanh sau chạy ngược thanh trước' },
        ]}
        onChange={(v) => setHw({ ...hw, map: Number(v) })}
      />
      <Select
        label="LED số 1 nằm"
        value={hw.first}
        options={[
          { value: 0, label: 'Phía dưới' },
          { value: 1, label: 'Phía trên' },
        ]}
        onChange={(v) => setHw({ ...hw, first: Number(v) })}
      />
      <Select label="Số chân DATA" value={hw.pins} options={pinOptions} onChange={(v) => setHw({ ...hw, pins: Number(v) })} />

      <p className={`mt-2 text-xs ${tooMany ? 'text-rose-300' : 'text-zinc-500'}`}>
        Mỗi chân nối tiếp {bpp} thanh (tối đa {bpp * hw.leds} LED). Tổng {total} LED.
        {hw.pins > hw.bars && ' Số chân nhiều hơn số thanh, đèn sẽ tự giảm.'}
        {tooMany && ` Vượt quá ${maxTotal} LED, hãy giảm bớt.`}
      </p>
      <Button variant="success" className="mt-3 w-full" disabled={tooMany || !changed} onClick={save}>
        <Save className="h-4 w-4" />
        Lưu cài đặt & khởi động lại
      </Button>
    </Card>
  );
}
