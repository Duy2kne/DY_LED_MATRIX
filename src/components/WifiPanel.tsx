import { useState } from 'react';
import { Wifi } from 'lucide-react';
import type { LedStatus } from '../types';
import { Button, Card } from './ui';

export function WifiPanel({ status, onSave }: { status: LedStatus; onSave: (line: string) => void }) {
  const [ssid, setSsid] = useState('');
  const [pass, setPass] = useState('');

  const save = () => {
    const msg = ssid.trim()
      ? `Lưu Wi-Fi "${ssid.trim()}" và khởi động lại đèn?`
      : 'Xoá Wi-Fi nhà đã lưu và khởi động lại đèn?';
    if (!confirm(msg)) return;
    onSave(`wifi=1&ssid=${encodeURIComponent(ssid.trim())}&pass=${encodeURIComponent(pass)}`);
  };

  return (
    <Card title="Wi-Fi nhà (tuỳ chọn)" icon={<Wifi className="h-4 w-4" />}>
      <p className="mb-3 text-xs text-zinc-500">
        Hiện tại:{' '}
        {status.sta ? (
          <span className="text-zinc-300">
            {status.ssid} · {status.sta} · {status.rssi} dBm
          </span>
        ) : status.ssid ? (
          <span className="text-amber-300">đang kết nối {status.ssid}…</span>
        ) : (
          'chưa cài'
        )}
        . Khi vào Wi-Fi nhà có thể mở http://ledmusic.local.
      </p>
      <input
        className="mb-2 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-sky-500"
        placeholder="Tên Wi-Fi (SSID) – để trống để xoá"
        value={ssid}
        onChange={(e) => setSsid(e.target.value)}
      />
      <input
        type="password"
        className="mb-3 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-sky-500"
        placeholder="Mật khẩu"
        value={pass}
        onChange={(e) => setPass(e.target.value)}
      />
      <Button className="w-full" onClick={save}>
        Lưu Wi-Fi & khởi động lại
      </Button>
    </Card>
  );
}
