import { AlertTriangle, Bluetooth, Loader2, Smartphone, Sparkles, X } from 'lucide-react';
import type { ConnState, LogEntry } from '../types';
import { Button } from './ui';

const isIos = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent);

/** Vài dòng nhật ký gần nhất, để biết đang kẹt ở bước nào. */
export function MiniLog({ logs }: { logs: LogEntry[] }) {
  const last = logs.slice(-8);
  if (!last.length) return null;
  return (
    <div className="mt-5 w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-left font-mono text-xs leading-5">
      {last.map((l) => (
        <div key={l.id} className={l.type === 'error' ? 'text-rose-400' : l.type === 'rx' ? 'text-emerald-400' : 'text-zinc-400'}>
          <span className="text-zinc-600">{l.time} </span>
          {l.text}
        </div>
      ))}
    </div>
  );
}

export function ConnectScreen({
  conn,
  error,
  supported,
  logs,
  onConnect,
  onCancel,
}: {
  conn: ConnState;
  error: string;
  supported: boolean;
  logs: LogEntry[];
  onConnect: () => void;
  onCancel: () => void;
}) {
  const busy = conn === 'scanning' || conn === 'connecting';
  const secure = typeof window === 'undefined' || window.isSecureContext;

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-5 pb-16 pt-14 text-center">
      <div className="mb-6 flex h-24 items-end gap-2">
        {[40, 70, 100, 60, 85].map((h, i) => (
          <div
            key={i}
            className="w-4 animate-pulse rounded-md"
            style={{
              height: `${h}%`,
              background: `hsl(${i * 60}, 90%, 55%)`,
              animationDelay: `${i * 150}ms`,
            }}
          />
        ))}
      </div>
      <h1 className="text-3xl font-bold tracking-tight text-white">LED Music</h1>
      <p className="mt-2 text-zinc-400">Điều khiển đèn LED nháy theo nhạc ESP32 qua Bluetooth</p>

      <Button variant="primary" className="mt-8 w-full max-w-xs py-3.5 text-base" onClick={onConnect} disabled={busy || !supported}>
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Bluetooth className="h-5 w-5" />}
        {conn === 'scanning' ? 'Đang tìm đèn…' : conn === 'connecting' ? 'Đang kết nối…' : 'Kết nối đèn'}
      </Button>
      {conn === 'connecting' && (
        <button onClick={onCancel} className="mt-3 inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-white">
          <X className="h-4 w-4" />
          Huỷ
        </button>
      )}

      {error && (
        <div className="mt-5 flex w-full items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-left text-sm text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {(busy || error) && <MiniLog logs={logs} />}

      {!secure && (
        <div className="mt-5 w-full rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-left text-sm text-amber-100">
          Web Bluetooth chỉ chạy trên <b>HTTPS</b> (ví dụ GitHub Pages) hoặc <b>localhost</b>.
        </div>
      )}

      {!supported && (
        <div className="mt-5 w-full rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-left text-sm text-amber-100">
          <div className="mb-1 flex items-center gap-2 font-semibold">
            <Smartphone className="h-4 w-4" />
            Trình duyệt chưa hỗ trợ Bluetooth
          </div>
          {isIos ? (
            <>
              Safari trên iPhone/iPad không hỗ trợ Web Bluetooth. Hãy cài ứng dụng <b>Bluefy – Web BLE Browser</b> (miễn phí trên
              App Store) rồi mở trang này bên trong Bluefy.
            </>
          ) : (
            <>Hãy mở trang này bằng <b>Google Chrome</b> hoặc <b>Microsoft Edge</b> (máy tính hoặc Android).</>
          )}
        </div>
      )}

      <ul className="mt-8 w-full space-y-2 text-left text-sm text-zinc-400">
        <li>• Bật đèn, đứng gần (dưới 10 m). Tên Bluetooth của đèn: <b className="text-zinc-200">LED-Music-ESP32</b></li>
        <li>• Bấm <b className="text-zinc-200">Kết nối đèn</b> rồi chọn đèn trong danh sách.</li>
        <li>• Android: cần bật Bluetooth và Vị trí (Location).</li>
      </ul>

      <a href="?mock=1" className="mt-8 inline-flex items-center gap-1.5 text-sm text-sky-400 hover:text-sky-300">
        <Sparkles className="h-4 w-4" />
        Thử giao diện không cần đèn
      </a>
    </div>
  );
}
