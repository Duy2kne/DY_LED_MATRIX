import { Cable, Mic, Moon, RotateCcw, Shuffle } from 'lucide-react';
import type { LedInfo, LedStatus } from '../types';
import { Button, Card, Hint, Slider } from './ui';

type Num = (k: string) => number;
type Set = (k: string, v: number) => void;

const SRC_ICONS = [Moon, Cable, Mic, Shuffle];
const SRC_HINTS = ['Không theo nhạc', 'Cắm dây 3.5 mm', 'Nghe âm thanh trong phòng', 'Ưu tiên jack, không có thì dùng micro'];
const eqFmt = (v: number) => `${(v / 100).toFixed(2)}x`;

export function AudioPanel({ info, status, num, set }: { info: LedInfo; status: LedStatus; num: Num; set: Set }) {
  const src = num('src');
  const heard = ['Chưa nghe thấy nhạc', 'Đang nghe từ jack', 'Đang nghe từ micro'][status.act] ?? '';
  return (
    <>
      <Card title="Nguồn âm thanh">
        <div className="grid grid-cols-2 gap-2">
          {info.src.map((name, i) => {
            const Icon = SRC_ICONS[i] ?? Shuffle;
            return (
              <button
                key={i}
                type="button"
                aria-pressed={i === src}
                onClick={() => set('src', i)}
                className={`rounded-xl bg-night p-3 text-left text-sm ring-inset ${
                  i === src ? 'ring-2 ring-coral' : 'ring-1 ring-transparent hover:ring-edge'
                }`}
              >
                <span className="flex items-center gap-2 font-semibold">
                  <Icon className={`h-4 w-4 shrink-0 ${i === src ? 'text-coral' : 'text-soft'}`} />
                  {name}
                </span>
                <span className="mt-1 block text-[13px] leading-snug text-soft">{SRC_HINTS[i]}</span>
              </button>
            );
          })}
        </div>
        <div>
          <div className="flex h-24 gap-1" aria-hidden>
            {status.bands.map((v, i) => (
              <div key={i} className="h-full flex-1 overflow-hidden rounded bg-night">
                <div
                  className="h-full origin-bottom bg-soft transition-transform duration-150"
                  style={{ transform: `scaleY(${Math.max(0.02, Math.min(1, v / 100))})` }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[13px] text-soft">
            <span>Trầm</span>
            <span className="text-ink">{heard}</span>
            <span>Bổng</span>
          </div>
        </div>
      </Card>

      <Card title="Phản ứng với nhạc">
        <Slider label="Độ nhạy" value={num('sens')} min={0} max={100} onChange={(v) => set('sens', v)} hint="Cao: tiếng nhỏ cũng nháy. Giảm nếu đèn nháy khi im lặng." />
        <Slider label="Khuếch đại" value={num('gain')} min={10} max={250} format={(v) => `${v}%`} onChange={(v) => set('gain', v)} hint="Cao: cột đèn lên cao hơn với cùng một âm lượng." />
        <Slider label="Phản hồi" value={num('fall')} min={1} max={100} onChange={(v) => set('fall', v)} hint="Cao: tắt nhanh theo nhịp. Thấp: rơi xuống mượt." />
      </Card>

      <Card
        title="Bass, Mid, Treble"
        right={
          <Button className="min-h-10" onClick={() => set('eqreset', 1)}>
            <RotateCcw className="h-4 w-4" />
            Đặt lại
          </Button>
        }
      >
        <Slider label="Bass" value={num('eqB')} min={0} max={300} step={5} format={eqFmt} onChange={(v) => set('eqB', v)} />
        <Slider label="Mid" value={num('eqM')} min={0} max={300} step={5} format={eqFmt} onChange={(v) => set('eqM', v)} />
        <Slider label="Treble" value={num('eqT')} min={0} max={300} step={5} format={eqFmt} onChange={(v) => set('eqT', v)} />
        <Hint>1.00x là giữ nguyên, 0 là bỏ hẳn dải âm đó.</Hint>
      </Card>
    </>
  );
}
