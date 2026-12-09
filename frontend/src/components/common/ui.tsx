import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import { AlertCircle, CheckCircle2, LoaderCircle, Minus, TriangleAlert } from 'lucide-react';
import type { Severity } from '../../types/models';
import { confidencePercent, formatConfidence } from '../../utils/display';

export function Button({ children, variant = 'primary', loading = false, className = '', disabled, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; loading?: boolean }) {
  const variants = {
    primary: 'bg-field-700 text-white hover:bg-field-800 shadow-sm',
    secondary: 'bg-white text-field-800 border border-line hover:bg-field-50',
    ghost: 'text-ink hover:bg-field-50',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  };
  return <button {...props} disabled={disabled || loading} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-field-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55 ${variants[variant]} ${className}`}>
    {loading ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : null}{children}
  </button>;
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6 ${className}`}>{children}</section>;
}

export function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
    <div>{eyebrow ? <p className="mb-2 text-xs font-bold uppercase tracking-[0.15em] text-field-600">{eyebrow}</p> : null}<h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[30px]">{title}</h1>{description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{description}</p> : null}</div>
    {action ? <div className="shrink-0">{action}</div> : null}
  </div>;
}

export function LoadingState({ label = 'Loading your field data…' }: { label?: string }) {
  return <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-white px-6 py-10 text-center" role="status"><LoaderCircle size={26} className="animate-spin text-field-600" aria-hidden="true" /><p className="text-sm font-medium text-muted">{label}</p></div>;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <div className="flex flex-col items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-5" role="alert"><div className="flex items-start gap-3"><AlertCircle className="mt-0.5 shrink-0 text-red-700" size={19} aria-hidden="true" /><p className="text-sm leading-6 text-red-900">{message}</p></div>{onRetry ? <Button variant="secondary" onClick={onRetry}>Try again</Button> : null}</div>;
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description: string; action?: ReactNode }) {
  return <div className="flex min-h-60 flex-col items-center justify-center rounded-2xl border border-dashed border-field-200 bg-field-50/60 px-6 py-10 text-center">
    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-field-700 shadow-soft">{icon ?? <Minus size={20} aria-hidden="true" />}</div>
    <h3 className="text-base font-bold text-ink">{title}</h3><p className="mt-2 max-w-md text-sm leading-6 text-muted">{description}</p>{action ? <div className="mt-5">{action}</div> : null}
  </div>;
}

export function Field({ label, required, hint, error, children }: { label: string; required?: boolean; hint?: string; error?: string; children: ReactNode }) {
  return <label className="block space-y-1.5"><span className="block text-sm font-semibold text-ink">{label}{required ? <span className="ml-1 text-red-600" aria-label="required">*</span> : null}</span>{children}{hint ? <span className="block text-xs leading-5 text-muted">{hint}</span> : null}{error ? <span className="block text-xs text-red-700" role="alert">{error}</span> : null}</label>;
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`min-h-11 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-field-500 focus:ring-2 focus:ring-field-100 disabled:bg-slate-50 ${props.className ?? ''}`} />;
}

export function SeverityBadge({ severity }: { severity?: Severity | null }) {
  const label = severity || 'Unknown';
  const style = label === 'High' ? 'bg-red-50 text-red-800 border-red-200' : label === 'Medium' ? 'bg-amber-50 text-amber-800 border-amber-200' : label === 'Low' ? 'bg-field-50 text-field-800 border-field-200' : 'bg-slate-50 text-slate-700 border-slate-200';
  const Icon = label === 'High' ? TriangleAlert : label === 'Medium' ? AlertCircle : label === 'Low' ? CheckCircle2 : Minus;
  return <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${style}`}><Icon size={13} aria-hidden="true" />{label}</span>;
}

export function ConfidenceMeter({ value }: { value?: number | null }) {
  const amount = confidencePercent(value);
  const tone = amount >= 80 ? 'bg-field-600' : amount >= 50 ? 'bg-amber-500' : 'bg-sky-600';
  return <div><div className="mb-2 flex items-center justify-between text-sm"><span className="font-medium text-muted">Model confidence</span><span className="font-bold tabular-nums text-ink">{formatConfidence(value)}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="Model confidence" aria-valuemin={0} aria-valuemax={100} aria-valuenow={amount}><div className={`h-full rounded-full transition-[width] duration-500 ${tone}`} style={{ width: `${amount}%` }} /></div></div>;
}

export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'success' | 'warning' }) {
  const colors = { info: 'border-sky-200 bg-sky-50 text-sky-900', success: 'border-field-200 bg-field-50 text-field-900', warning: 'border-amber-200 bg-amber-50 text-amber-900' };
  return <div className={`rounded-xl border px-4 py-3 text-sm leading-6 ${colors[tone]}`}>{children}</div>;
}
