import type { ReactNode } from 'react';

export function Card({
  title,
  icon,
  right,
  children,
  className = '',
}: {
  title: string;
  icon?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 shadow-lg shadow-black/20 ${className}`}>
      <header className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400">
          {icon}
          {title}
        </h2>
        {right}
      </header>
      {children}
    </section>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format,
  disabled,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  disabled?: boolean;
}) {
  return (
    <label className={`my-2.5 flex items-center gap-3 ${disabled ? 'opacity-40' : ''}`}>
      <span className="w-28 shrink-0 text-sm text-zinc-400">{label}</span>
      <input
        type="range"
        className="h-2 flex-1 cursor-pointer accent-sky-500"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="w-14 shrink-0 text-right text-sm tabular-nums text-zinc-200">
        {format ? format(value) : value}
      </span>
    </label>
  );
}

export function Check({
  label,
  checked,
  onChange,
}: {
  label: ReactNode;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="my-1.5 flex cursor-pointer items-center gap-2.5 text-sm text-zinc-200">
      <input
        type="checkbox"
        className="h-4 w-4 cursor-pointer accent-sky-500"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}

export function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: number | string;
  options: { value: number | string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="my-2.5 flex items-center gap-3">
      <span className="w-28 shrink-0 text-sm text-zinc-400">{label}</span>
      <select
        className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-sm text-zinc-100 outline-none focus:border-sky-500"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Button({
  children,
  onClick,
  variant = 'default',
  className = '',
  disabled,
  title,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'default' | 'primary' | 'success' | 'danger' | 'selected';
  className?: string;
  disabled?: boolean;
  title?: string;
}) {
  const styles: Record<string, string> = {
    default: 'border-zinc-700 bg-zinc-800 text-zinc-100 hover:bg-zinc-700',
    primary: 'border-sky-500 bg-sky-500 text-white hover:bg-sky-400',
    success: 'border-emerald-500 bg-emerald-500 text-emerald-950 hover:bg-emerald-400',
    danger: 'border-rose-500/60 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25',
    selected: 'border-sky-500 bg-sky-500/90 text-white',
  };
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function NumberInput({
  label,
  value,
  min,
  max,
  onChange,
  suffix,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  suffix?: string;
}) {
  return (
    <label className="my-2.5 flex items-center gap-3">
      <span className="w-28 shrink-0 text-sm text-zinc-400">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        value={Number.isFinite(value) ? value : ''}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-28 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-sm text-zinc-100 outline-none focus:border-sky-500"
      />
      {suffix && <span className="text-sm text-zinc-500">{suffix}</span>}
    </label>
  );
}
