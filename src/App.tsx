import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioLines, CheckCircle2, Loader2, Palette, Settings2, Sparkles, XCircle } from 'lucide-react';
import type { ConnState, LedInfo, LedMessage, LedStatus, LogEntry } from './types';
import { bleService } from './services/bleService';
import { ConnectScreen, MiniLog } from './components/ConnectScreen';
import { Header } from './components/Header';
import { LedPreview, type Look } from './components/LedPreview';
import { AudioPanel } from './components/AudioPanel';
import { EffectsPanel } from './components/EffectsPanel';
import { ColorPanel } from './components/ColorPanel';
import { HardwarePanel } from './components/HardwarePanel';
import { StatusPanel } from './components/StatusPanel';
import { LiveConsole } from './components/LiveConsole';
import { Button, Card, Slider, Toggle } from './components/ui';

const TABS = [
  { id: 'fx', label: 'Hiệu ứng', icon: Sparkles },
  { id: 'color', label: 'Màu', icon: Palette },
  { id: 'audio', label: 'Âm thanh', icon: AudioLines },
  { id: 'setup', label: 'Cài đặt', icon: Settings2 },
] as const;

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
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('fx');
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    bleService.onStatus = setStatus;
    bleService.onInfo = setInfo;
    bleService.onConn = (s, err) => {
      setConn(s);
      setError(err ?? '');
      if (s === 'idle' || s === 'error') {
        // Không giữ dữ liệu của đèn cũ (hoặc đèn ảo) cho lần kết nối sau
        setStatus(null);
        setInfo(null);
        overrides.current.clear();
      }
    };
    bleService.onLog = (l) => setLogs((p) => [...p.slice(-150), l]);
    bleService.onMessage = (m) => {
      setToast(m);
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToast(null), 5000);
    };
    const q = new URLSearchParams(window.location.search);
    if (q.has('demo') || q.has('mock')) bleService.startDemo();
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

  const str = (k: 'color' | 'col2', def: string) => {
    const o = overrides.current.get(k);
    return o && Date.now() - o.t < HOLD_MS ? String(o.v) : status?.[k] ?? def;
  };
  const color = str('color', 'FF0040');
  const color2 = str('col2', '0040FF');

  const ready = (conn === 'connected' || conn === 'reconnecting') && status && info;

  if (!ready) {
    const waiting = conn === 'connected';
    return waiting ? (
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-4 px-5 text-soft">
        <Loader2 className="h-8 w-8 animate-spin text-coral" />
        Đang đọc trạng thái đèn…
        {!bleService.isMock && <MiniLog logs={logs} />}
        <Button onClick={() => bleService.disconnect()}>Huỷ</Button>
      </div>
    ) : (
      <ConnectScreen
        conn={conn}
        error={error}
        supported={bleService.supported}
        logs={logs}
        onConnect={() => bleService.connect()}
        onCancel={() => bleService.disconnect()}
        onDemo={() => bleService.startDemo()}
      />
    );
  }

  const demo = bleService.isMock;
  const power = !!num('power');
  const running = num('src') !== 0 && status.act !== 0; // đang nghe thấy nhạc
  const effect = running ? num('meff') : num('ieff');
  const look: Look = {
    palette: num('pal'), color, color2, duo: num('duo'), seg: num('seg') || 5, span: num('bspan'),
    zones: num('bzone'), zoneBlend: num('bblend'), bassMode: num('bcol'), dirm: num('dirm'), speed: num('speed'),
  };

  return (
    <div className="min-h-dvh pb-28 lg:pb-10">
      <Header
        conn={conn}
        deviceName={bleService.deviceName}
        demo={demo}
        power={power}
        onPower={() => set('power', power ? 0 : 1)}
        onDisconnect={() => bleService.disconnect()}
      />

      {demo && (
        <div className="mx-auto mb-3 max-w-6xl px-4">
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 rounded-2xl bg-panel px-4 py-2 text-sm">
            <span className="text-soft">Đang dùng thử: đèn và nhạc đều là giả lập.</span>
            {bleService.supported && (
              <button type="button" className="min-h-10 font-semibold text-coral" onClick={() => bleService.connect()}>
                Kết nối đèn thật
              </button>
            )}
          </div>
        </div>
      )}

      <main className="mx-auto grid max-w-6xl items-start gap-4 px-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section aria-label="Đèn" className="space-y-5 rounded-2xl bg-panel p-4 sm:p-5 lg:sticky lg:top-4">
          <LedPreview
            look={look}
            music={running}
            effect={effect}
            bars={status.bars}
            leds={status.leds}
            power={power}
            bright={num('bright')}
            audio={status}
            className={status.bars > 3 ? 'h-44 lg:h-72' : 'h-16 lg:h-28'}
          />
          <div>
            <p className="text-sm text-soft">{!power ? 'Đèn đang tắt' : running ? 'Đang chạy theo nhạc' : 'Đang chạy khi im lặng'}</p>
            <p className="text-2xl font-bold leading-tight">{(running ? info.mEff : info.iEff)[effect]}</p>
          </div>
          <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-1">
            <Slider label="Độ sáng" value={num('bright')} min={5} max={255} format={(v) => `${Math.round((v / 255) * 100)}%`} onChange={(v) => set('bright', v)} />
            <Slider label="Tốc độ" value={num('speed')} min={1} max={100} onChange={(v) => set('speed', v)} />
          </div>
        </section>

        <div className="min-w-0 space-y-4">
          <nav
            aria-label="Các mục điều khiển"
            className="fixed inset-x-0 bottom-0 z-20 flex border-t border-edge bg-panel px-2 pb-[env(safe-area-inset-bottom)] lg:static lg:rounded-2xl lg:border-0 lg:p-1.5"
          >
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-current={tab === id ? 'page' : undefined}
                onClick={() => setTab(id)}
                className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-xs font-medium lg:min-h-11 lg:flex-row lg:gap-2 lg:text-sm ${
                  tab === id ? 'text-coral lg:bg-edge lg:text-ink' : 'text-soft hover:text-ink'
                }`}
              >
                <Icon className="h-5 w-5 lg:h-4 lg:w-4" />
                {label}
              </button>
            ))}
          </nav>

          {tab === 'fx' && <EffectsPanel info={info} startMusic={num('src') !== 0} look={look} num={num} set={set} />}
          {tab === 'color' && <ColorPanel info={info} num={num} set={set} color={color} color2={color2} />}
          {tab === 'audio' && <AudioPanel info={info} status={status} num={num} set={set} />}
          {tab === 'setup' && (
            <>
              <HardwarePanel info={info} status={status} onSave={(l) => bleService.send(l)} />
              <Card title="Âm báo">
                <Toggle label="Kêu bíp khi đổi chế độ" checked={!!num('buzz')} onChange={(v) => set('buzz', v ? 1 : 0)} />
              </Card>
              <StatusPanel status={status} info={info} />
              <LiveConsole logs={logs} onSend={(l) => bleService.send(l)} />
            </>
          )}
        </div>
      </main>

      {toast && (
        <div
          role="status"
          className="fixed inset-x-0 bottom-24 z-30 mx-auto flex w-[min(92vw,28rem)] items-start gap-2 rounded-xl bg-raised px-4 py-3 text-sm shadow-2xl lg:bottom-6"
        >
          {toast.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-good" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-bad" />}
          {toast.msg}
        </div>
      )}
    </div>
  );
}
