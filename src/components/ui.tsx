import type { CSSProperties, ReactNode } from 'react';

export function Card({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-panel p-4 sm:p-5">
      <header className="mb-4 flex min-h-8 items-center justify-between gap-3">
        <h2 className="text-base font-semibold">{title}</h2>
        {right}
      </header>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function Hint({ children }: { children: ReactNode }) {
  return <p className="max-w-prose text-[13px] leading-relaxed text-soft">{children}</p>;
}

export function Slider({
  label, value, min, max, step = 1, onChange, format, hint,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  hint?: string;
}) {
  const fill = `${((Math.max(min, Math.min(max, value)) - min) / (max - min)) * 100}%`;
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="font-semibold tabular-nums">{format ? format(value) : value}</span>
      </span>
      <input
        type="range"
        className="slider"
        style={{ '--fill': fill } as CSSProperties}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint && <span className="block text-[13px] leading-snug text-soft">{hint}</span>}
    </label>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm"
    >
      {label}
      <span className={`flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors ${checked ? 'bg-coral' : 'bg-edge'}`}>
        <span className={`h-5 w-5 rounded-full bg-ink transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  );
}

/** Nhóm nút chọn 1 (hoặc nhiều) mục nằm ngang */
export function Segmented({
  label, options, isOn, onPick,
}: {
  label: string;
  options: { value: number; label: string }[];
  isOn: (v: number) => boolean;
  onPick: (v: number) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-xl bg-night p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={isOn(o.value)}
          onClick={() => onPick(o.value)}
          className={`min-h-10 flex-1 rounded-lg px-2 text-sm font-medium transition-colors ${
            isOn(o.value) ? 'bg-edge text-ink' : 'text-soft hover:text-ink'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const FIELD = 'min-h-11 w-full min-w-0 rounded-xl border border-edge bg-night px-3 text-sm text-ink';

export function Select({
  label, value, options, onChange,
}: {
  label: string;
  value: number | string;
  options: { value: number | string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="block space-y-1.5 text-sm">
      <span>{label}</span>
      <select className={FIELD} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Ô số: cho gõ tự do, chỉ nhận giá trị khi rời ô hoặc nhấn Enter */
export function NumberInput({
  label, value, min, max, onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block min-w-0 flex-1 space-y-1.5 text-sm">
      <span>{label}</span>
      <input
        key={value}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        defaultValue={value}
        onBlur={(e) => {
          const v = Math.max(min, Math.min(max, Math.round(Number(e.target.value)) || min));
          e.target.value = String(v);
          if (v !== value) onChange(v);
        }}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        className={FIELD}
      />
    </label>
  );
}

export function Button({
  children, onClick, variant = 'default', className = '', disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'default' | 'primary';
  className?: string;
  disabled?: boolean;
}) {
  const look = variant === 'primary' ? 'bg-coral text-coral-ink hover:brightness-110' : 'bg-raised text-ink hover:bg-edge';
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${look} ${className || 'min-h-11'}`}
    >
      {children}
    </button>
  );
}
