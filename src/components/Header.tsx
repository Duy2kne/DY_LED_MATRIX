import { Loader2, Power } from 'lucide-react';
import type { ConnState } from '../types';

export const APP_NAME = 'DY LED Matrix';

export function Header({
  conn, deviceName, demo, power, onPower, onDisconnect,
}: {
  conn: ConnState;
  deviceName: string;
  demo: boolean;
  power: boolean;
  onPower: () => void;
  onDisconnect: () => void;
}) {
  const lost = conn === 'reconnecting';
  return (
    <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <img src="./favicon.svg" alt="" className="h-10 w-10 shrink-0" />
        <div className="min-w-0">
          <h1 className="truncate text-base font-bold leading-tight">{APP_NAME}</h1>
          <p className="flex items-center gap-1.5 text-[13px] text-soft">
            {lost ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <span className={`h-2 w-2 shrink-0 rounded-full ${demo ? 'bg-coral' : 'bg-good'}`} />
            )}
            <span className="truncate">{lost ? 'Đang kết nối lại…' : deviceName || 'Đã kết nối'}</span>
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button type="button" onClick={onDisconnect} className="min-h-11 rounded-xl px-3 text-sm text-soft hover:text-ink">
          {demo ? 'Thoát' : 'Ngắt'}
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={power}
          aria-label="Bật tắt đèn"
          onClick={onPower}
          className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition ${
            power ? 'bg-coral text-coral-ink' : 'bg-raised text-soft'
          }`}
        >
          <Power className="h-4 w-4" />
          {power ? 'Bật' : 'Tắt'}
        </button>
      </div>
    </header>
  );
}
