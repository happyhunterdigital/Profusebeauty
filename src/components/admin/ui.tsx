import React from 'react';
import { X } from 'lucide-react';

export function cx(...values: (string | false | null | undefined)[]): string {
  return values.filter(Boolean).join(' ');
}

export const inputCls =
  'w-full bg-white border border-zinc-200 rounded-md px-3.5 py-2.5 text-sm font-medium text-zinc-900 ' +
  'placeholder:text-zinc-400 focus:outline-none focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20 transition';

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cx('bg-white border border-zinc-200/80 rounded-lg shadow-sm', className)}>
      {children}
    </div>
  );
}

export function SectionTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-zinc-900">{title}</h2>
        {subtitle && <p className="text-sm text-zinc-500 mt-1 max-w-2xl">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

type BtnVariant = 'gold' | 'dark' | 'ghost' | 'danger' | 'outline';

const btnVariants: Record<BtnVariant, string> = {
  gold: 'bg-[#D4AF37] text-black hover:bg-[#e2c45c]',
  dark: 'bg-zinc-900 text-white hover:bg-black',
  ghost: 'bg-transparent text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900',
  danger: 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200',
  outline: 'bg-white text-zinc-800 border border-zinc-300 hover:border-[#D4AF37] hover:text-[#8a6d0b]',
};

export function Btn({
  children,
  onClick,
  variant = 'gold',
  type = 'button',
  disabled,
  className,
  title,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: BtnVariant;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
  title?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
        btnVariants[variant],
        className,
      )}
    >
      {children}
    </button>
  );
}

export function IconBtn({
  children,
  onClick,
  title,
  tone = 'default',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  title?: string;
  tone?: 'default' | 'danger' | 'gold';
}) {
  const tones = {
    default: 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100',
    danger: 'text-zinc-500 hover:text-red-600 hover:bg-red-50',
    gold: 'text-zinc-500 hover:text-[#8a6d0b] hover:bg-[#D4AF37]/10',
  };
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={cx('p-2 rounded-md transition-colors', tones[tone])}
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cx('block', className)}>
      <span className="block text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-1.5">
        {label}
      </span>
      {children}
      {hint && <span className="block text-xs text-zinc-400 mt-1">{hint}</span>}
    </label>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { className, ...rest } = props;
  return <input {...rest} className={cx(inputCls, className)} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className, ...rest } = props;
  return <textarea {...rest} className={cx(inputCls, 'resize-y', className)} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const { className, children, ...rest } = props;
  return (
    <select {...rest} className={cx(inputCls, 'appearance-none pr-8', className)}>
      {children}
    </select>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div>
        <div className="text-sm font-semibold text-zinc-800">{label}</div>
        {description && <div className="text-xs text-zinc-500 mt-0.5">{description}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx(
          'relative h-6 w-11 shrink-0 rounded-full transition-colors',
          checked ? 'bg-[#D4AF37]' : 'bg-zinc-300',
        )}
      >
        <span
          className={cx(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all',
            checked ? 'left-[22px]' : 'left-0.5',
          )}
        />
      </button>
    </div>
  );
}

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'green' | 'amber' | 'red' | 'gold' | 'blue';
}) {
  const tones = {
    neutral: 'bg-zinc-100 text-zinc-600',
    green: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700',
    gold: 'bg-[#D4AF37]/15 text-[#8a6d0b]',
    blue: 'bg-sky-50 text-sky-700',
  };
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider',
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
}) {
  if (!open) return null;
  const widths = {
    sm: 'max-w-md',
    md: 'max-w-2xl',
    lg: 'max-w-4xl',
    xl: 'max-w-6xl',
    full: 'max-w-[1400px]',
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6">
      <div
        className={cx(
          'flex max-h-[94vh] w-full flex-col overflow-hidden rounded-lg bg-white shadow-2xl',
          widths[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-5 py-4">
          <div>
            <h3 className="text-lg font-semibold text-zinc-900">{title}</h3>
            {subtitle && <p className="text-xs text-zinc-500 mt-0.5">{subtitle}</p>}
          </div>
          <IconBtn onClick={onClose} title="Close">
            <X className="h-4 w-4" />
          </IconBtn>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && (
          <div className="border-t border-zinc-200 bg-zinc-50 px-5 py-3 flex justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  message,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  message?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {icon && <div className="mb-3 text-zinc-300">{icon}</div>}
      <h4 className="text-sm font-semibold text-zinc-800">{title}</h4>
      {message && <p className="mt-1 max-w-sm text-xs text-zinc-500">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Stat({
  label,
  value,
  delta,
  hint,
  icon,
}: {
  label: string;
  value: React.ReactNode;
  delta?: string;
  hint?: string;
  icon?: React.ReactNode;
}) {
  const positive = delta?.startsWith('+');
  return (
    <div className="border border-zinc-200 bg-white p-5 rounded-lg">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">{label}</span>
        {icon && <span className="text-[#D4AF37]">{icon}</span>}
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900">{value}</div>
      <div className="mt-1 text-xs">
        {delta && (
          <span className={positive ? 'text-emerald-600' : 'text-red-600'}>{delta}</span>
        )}
        {hint && <span className="text-zinc-400"> {hint}</span>}
      </div>
    </div>
  );
}

export function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: string; label: string; count?: number }[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-zinc-200 pb-px">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={cx(
            'whitespace-nowrap border-b-2 px-3.5 py-2.5 text-[13px] font-semibold transition-colors',
            active === tab.id
              ? 'border-[#D4AF37] text-zinc-900'
              : 'border-transparent text-zinc-500 hover:text-zinc-800',
          )}
        >
          {tab.label}
          {typeof tab.count === 'number' && (
            <span className="ml-1.5 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-500">
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

export function Table({
  head,
  children,
  empty,
}: {
  head: React.ReactNode[];
  children: React.ReactNode;
  empty?: React.ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-200">
            {head.map((cell, i) => (
              <th
                key={i}
                className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-zinc-500"
              >
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">{children}</tbody>
      </table>
      {empty}
    </div>
  );
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-14 text-sm text-zinc-500">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-300 border-t-[#D4AF37]" />
      {label}
    </div>
  );
}

export function StatusPill({ status }: { status?: string }) {
  const value = (status || 'draft').toLowerCase();
  if (value === 'published' || value === 'active' || value === 'paid' || value === 'delivered')
    return <Badge tone="green">{value}</Badge>;
  if (value === 'draft' || value === 'paused') return <Badge tone="amber">{value}</Badge>;
  if (value === 'archived' || value === 'expired' || value === 'disabled')
    return <Badge tone="red">{value}</Badge>;
  return <Badge>{value}</Badge>;
}
