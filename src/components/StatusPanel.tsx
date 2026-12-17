import type { ReactNode } from 'react';
import { Gauge } from 'lucide-react';
import type { LedInfo, LedStatus } from '../types';
import { Card } from './ui';

function fmtUp(s: number) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return `${h}h ${m}m ${s % 60}s`;
}

function Dot({ ok }: { ok: boolean }) {
  return <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${ok ? 'bg-emerald-400' : 'bg-rose-500'}`} />;
}

export function StatusPanel({ status, info }: { status: LedStatus; info: LedInfo }) {
  const rows: [string, ReactNode][] = [
    ['Jack', <><Dot ok={!!status.lineSig} />{status.lineSig ? 'Có tín hiệu' : 'Không có tín hiệu'}</>],
    ['Micro', <><Dot ok={!!status.micOk} />{status.micOk ? 'Hoạt động' : 'Lỗi / không có dữ liệu'}</>],
    ['Remote', status.ir],
    ['Bluetooth', `${info.name ?? 'LED-Music-ESP32'}${status.mtu ? ` · MTU ${status.mtu}` : ''}`],
    ['Dây LED', `${status.bars} thanh × ${status.leds} LED · ${status.pins} chân · ${status.map ? 'Zigzag' : 'Straight'}`],
    ['FPS LED', status.fps],
    ['RAM trống', `${(status.heap / 1024).toFixed(1)} KB`],
    ['Thời gian chạy', fmtUp(status.up)],
  ];
  return (
    <Card title="Trạng thái" icon={<Gauge className="h-4 w-4" />}>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-zinc-500">{k}</dt>
            <dd className="text-zinc-200">{v}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
