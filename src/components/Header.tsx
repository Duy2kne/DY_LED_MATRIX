import { Bluetooth, BluetoothOff, Loader2, Power } from 'lucide-react';
import type { ConnState } from '../types';

export function Header({
  conn,
  deviceName,
  power,
  onPower,
  onDisconnect,
}: {
  conn: ConnState;
  deviceName: string;
  power: boolean;
  onPower: () => void;
  onDisconnect: () => void;
}) {
  const label =
    conn === 'connected' ? deviceName || 'Đã kết nối' : conn === 'reconnecting' ? 'Đang kết nối lại…' : 'Mất kết nối';
  return (
    <header className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-white">🎵 LED Music</h1>
          <div className="flex items-center gap-1.5 truncate text-xs text-zinc-400">
            {conn === 'reconnecting' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />
            ) : (
              <span className={`h-2 w-2 rounded-full ${conn === 'connected' ? 'bg-emerald-400' : 'bg-rose-500'}`} />
            )}
            <span className="truncate">{label}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPower}
            className={`inline-flex min-w-24 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
              power
                ? 'border-emerald-400 bg-emerald-400 text-emerald-950'
                : 'border-zinc-700 bg-zinc-800 text-zinc-200'
            }`}
          >
            <Power className="h-4 w-4" />
            {power ? 'BẬT' : 'TẮT'}
          </button>
          <button
            type="button"
            onClick={onDisconnect}
            title="Ngắt kết nối Bluetooth"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
          >
            {conn === 'connected' ? <BluetoothOff className="h-4 w-4" /> : <Bluetooth className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
