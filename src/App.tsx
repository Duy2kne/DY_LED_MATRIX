import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import type { ConnState, LedInfo, LedMessage, LedStatus, LogEntry } from './types';
import { bleService } from './services/bleService';
import { ConnectScreen, MiniLog } from './components/ConnectScreen';
import { Header } from './components/Header';
import { AudioPanel } from './components/AudioPanel';
import { EffectsPanel, SourcePanel } from './components/EffectsPanel';
import { ColorPanel, ControlsPanel, EqPanel } from './components/ControlsPanel';
import { HardwarePanel } from './components/HardwarePanel';
import { WifiPanel } from './components/WifiPanel';
import { StatusPanel } from './components/StatusPanel';
import { LiveConsole } from './components/LiveConsole';

// Giá trị người dùng vừa chỉnh được ưu tiên hiển thị trong 1.5 s (tránh slider nhảy ngược khi đèn chưa kịp báo lại)
const HOLD_MS = 1500;

export default function App() {
  const [conn, setConn] = useState<ConnState>('idle');
  const [error, setError] = useState('');
  const [status, setStatus] = useState<LedStatus | null>(null);
  const [info, setInfo] = useState<LedInfo | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [toast, setToast] = useState<LedMessage | null>(null);
  const overrides = useRef(new Map<string, { v: number | string; t: number }>());
  const [, force] = useState(0);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('mock')) bleService.enableMock();
    bleService.onStatus = setStatus;
    bleService.onInfo = setInfo;
    bleService.onConn = (s, err) => {
      setConn(s);
      setError(err ?? '');
    };
    bleService.onLog = (l) => setLogs((p) => [...p.slice(-150), l]);
    bleService.onMessage = (m) => {
      setToast(m);
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToast(null), 5000);
    };
  }, []);

  const num = useCallback(
    (k: string): number => {
      const o = overrides.current.get(k);
      if (o && Date.now() - o.t < HOLD_MS) return Number(o.v);
      const v = status ? (status as unknown as Record<string, unknown>)[k] : 0;
      return typeof v === 'number' ? v : Number(v) || 0;
    },
    [status],
  );

  const set = useCallback((k: string, v: number | string) => {
    overrides.current.set(k, { v, t: Date.now() });
    bleService.setParam(k, v);
    force((x) => x + 1);
  }, []);

  const colorOv = overrides.current.get('color');
  const color = colorOv && Date.now() - colorOv.t < HOLD_MS ? String(colorOv.v) : status?.color ?? 'FF0040';

  const ready = (conn === 'connected' || conn === 'reconnecting') && status && info;

  if (!ready) {
    const waiting = conn === 'connected';
    return waiting ? (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-3 px-5 text-zinc-400">
        <Loader2 className="h-8 w-8 animate-spin text-sky-400" />
        Đang đọc trạng thái đèn…
        <MiniLog logs={logs} />
        <button onClick={() => bleService.disconnect()} className="mt-2 text-sm text-zinc-400 underline hover:text-white">
          Huỷ
        </button>
      </div>
    ) : (
      <ConnectScreen
        conn={conn}
        error={error}
        supported={bleService.supported}
        logs={logs}
        onConnect={() => bleService.connect()}
        onCancel={() => bleService.disconnect()}
      />
    );
  }

  const music = status.src !== 0;

  return (
    <div className="min-h-screen pb-10">
      <Header
        conn={conn}
        deviceName={bleService.deviceName}
        power={!!num('power')}
        onPower={() => set('power', num('power') ? 0 : 1)}
        onDisconnect={() => bleService.disconnect()}
      />

      {conn === 'reconnecting' && (
        <div className="mx-auto mt-3 max-w-6xl px-4">
          <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-100">
            <Loader2 className="h-4 w-4 animate-spin" />
            Mất kết nối, đang tự kết nối lại… (đèn vừa khởi động lại thì đợi vài giây)
          </div>
        </div>
      )}

      <main className="mx-auto grid max-w-6xl gap-4 px-4 pt-4 lg:grid-cols-2">
        <div className="space-y-4">
          <AudioPanel status={status} />
          <SourcePanel info={info} src={num('src')} onSource={(v) => set('src', v)} />
          <EffectsPanel
            info={info}
            music={music}
            selected={music ? num('meff') : num('ieff')}
            onSelect={(v) => set(music ? 'meff' : 'ieff', v)}
          />
          <ColorPanel info={info} num={num} set={set} color={color} />
        </div>
        <div className="space-y-4">
          <ControlsPanel num={num} set={set} />
          <EqPanel num={num} set={set} />
          <HardwarePanel info={info} status={status} onSave={(l) => bleService.send(l)} />
          <WifiPanel status={status} onSave={(l) => bleService.send(l)} />
          <StatusPanel status={status} info={info} />
          <LiveConsole logs={logs} onSend={(l) => bleService.send(l)} />
        </div>
      </main>

      {toast && (
        <div className="fixed inset-x-0 bottom-4 z-30 mx-auto flex w-[min(92vw,28rem)] items-start gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 shadow-2xl">
          {toast.ok ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          )}
          {toast.msg}
        </div>
      )}

      <footer className="mx-auto mt-8 max-w-6xl px-4 text-center text-xs text-zinc-600">
        LED Music · Web Bluetooth{bleService.isMock ? ' · chế độ giả lập' : ''}
      </footer>
    </div>
  );
}
