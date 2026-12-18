import { useEffect, useRef, useState } from 'react';
import type { LogEntry } from '../types';
import { Button } from './ui';

const COLORS: Record<LogEntry['type'], string> = {
  tx: 'text-coral',
  rx: 'text-good',
  info: 'text-soft',
  error: 'text-bad',
};

// Nhật ký truyền nhận BLE + gửi lệnh thô (ví dụ: meff=8&bright=200)
export function LiveConsole({ logs, onSend }: { logs: LogEntry[]; onSend: (line: string) => void }) {
  const [cmd, setCmd] = useState('');
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [logs]);

  const send = () => {
    const line = cmd.trim();
    if (!line) return;
    onSend(line);
    setCmd('');
  };

  return (
    <details className="rounded-2xl bg-panel p-4 sm:p-5">
      <summary className="text-base font-semibold">Nhật ký Bluetooth</summary>
      <div ref={box} className="mt-4 h-48 overflow-y-auto break-words rounded-xl bg-night p-3 font-mono text-xs leading-relaxed">
        {logs.length === 0 && <div className="text-soft">Chưa có dữ liệu.</div>}
        {logs.map((l) => (
          <div key={l.id} className={COLORS[l.type]}>
            {l.time} {l.text}
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <input
          value={cmd}
          onChange={(e) => setCmd(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          aria-label="Lệnh gửi tới đèn"
          placeholder="meff=8&bright=200"
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-edge bg-night px-3 font-mono text-xs"
        />
        <Button onClick={send}>Gửi</Button>
      </div>
    </details>
  );
}
