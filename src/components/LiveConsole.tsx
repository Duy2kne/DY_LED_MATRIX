import { useEffect, useRef, useState } from 'react';
import { Send, Terminal } from 'lucide-react';
import type { LogEntry } from '../types';
import { Card } from './ui';

const COLORS: Record<LogEntry['type'], string> = {
  tx: 'text-sky-300',
  rx: 'text-emerald-300',
  info: 'text-zinc-400',
  error: 'text-rose-300',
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
    <Card title="Nhật ký Bluetooth" icon={<Terminal className="h-4 w-4" />}>
      <div ref={box} className="h-48 overflow-y-auto rounded-xl bg-zinc-950 p-2.5 font-mono text-xs leading-relaxed">
        {logs.length === 0 && <div className="text-zinc-600">Chưa có dữ liệu.</div>}
        {logs.map((l) => (
          <div key={l.id} className={COLORS[l.type]}>
            <span className="text-zinc-600">{l.time} </span>
            {l.text}
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input
          value={cmd}
          onChange={(e) => setCmd(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder="Lệnh thô, ví dụ: meff=8&bright=200"
          className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs text-zinc-100 outline-none focus:border-sky-500"
        />
        <button
          type="button"
          onClick={send}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-zinc-100 hover:bg-zinc-700"
        >
          <Send className="h-4 w-4" />
          Gửi
        </button>
      </div>
    </Card>
  );
}
