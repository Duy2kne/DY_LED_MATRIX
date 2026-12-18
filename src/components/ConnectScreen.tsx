import { AlertTriangle, Bluetooth, Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ConnState, LogEntry } from '../types';
import { APP_NAME } from './Header';
import { DEFAULT_LOOK, LedPreview } from './LedPreview';
import { Button } from './ui';

const isIos = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent);

/** Vài dòng nhật ký gần nhất, để biết đang kẹt ở bước nào. */
export function MiniLog({ logs }: { logs: LogEntry[] }) {
  if (!logs.length) return null;
  return (
    <div className="w-full break-words rounded-xl bg-panel p-3 text-left font-mono text-xs leading-5">
      {logs.slice(-8).map((l) => (
        <div key={l.id} className={l.type === 'error' ? 'text-bad' : l.type === 'rx' ? 'text-good' : 'text-soft'}>
          {l.time} {l.text}
        </div>
      ))}
    </div>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-xl bg-panel p-4 text-sm leading-relaxed">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-bad" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

export function ConnectScreen({
  conn, error, supported, logs, onConnect, onCancel, onDemo,
}: {
  conn: ConnState;
  error: string;
  supported: boolean;
  logs: LogEntry[];
  onConnect: () => void;
  onCancel: () => void;
  onDemo: () => void;
}) {
  const busy = conn === 'scanning' || conn === 'connecting';
  const secure = typeof window === 'undefined' || window.isSecureContext;

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-8 px-5 py-10">
      <LedPreview look={DEFAULT_LOOK} music effect={1} bars={16} leds={14} power bright={255} className="h-48 sm:h-60" />

      <div>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{APP_NAME}</h1>
        <p className="mt-3 text-lg text-soft">Chỉnh đèn LED nháy theo nhạc ngay trên trình duyệt, qua Bluetooth.</p>
      </div>

      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button variant="primary" className="min-h-13 flex-1" onClick={onConnect} disabled={busy || !supported}>
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Bluetooth className="h-5 w-5" />}
            {conn === 'scanning' ? 'Đang tìm đèn…' : conn === 'connecting' ? 'Đang kết nối…' : 'Kết nối đèn'}
          </Button>
          {conn === 'connecting' ? (
            <Button className="min-h-13 flex-1" onClick={onCancel}>Huỷ</Button>
          ) : (
            <Button className="min-h-13 flex-1" onClick={onDemo} disabled={busy}>Dùng thử không cần đèn</Button>
          )}
        </div>
        <p className="text-sm leading-relaxed text-soft">
          Bật đèn, đứng gần rồi chọn <b className="text-ink">LED-Music-ESP32</b> trong danh sách. Trên Android cần bật cả Vị trí.
        </p>
      </div>

      {error && <Notice>{error}</Notice>}
      {(busy || error) && <MiniLog logs={logs} />}
      {!secure && <Notice>Bluetooth trên web chỉ chạy khi mở trang bằng địa chỉ https.</Notice>}
      {secure && !supported && (
        <Notice>
          {isIos ? (
            <>Safari trên iPhone và iPad không hỗ trợ Bluetooth. Hãy cài <b>Bluefy</b> từ App Store rồi mở trang này trong đó.</>
          ) : (
            <>Trình duyệt này không hỗ trợ Bluetooth. Hãy mở trang bằng <b>Chrome</b> hoặc <b>Edge</b>.</>
          )}
        </Notice>
      )}
    </main>
  );
}
