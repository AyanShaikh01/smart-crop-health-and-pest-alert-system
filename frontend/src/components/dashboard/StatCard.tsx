import type { ReactNode } from 'react';
import { Card } from '../common/ui';

export function StatCard({ label, value, detail, icon, tone = 'green' }: { label: string; value: number | string; detail?: string; icon: ReactNode; tone?: 'green' | 'amber' | 'blue' | 'red' }) {
  const tones = { green: 'bg-field-50 text-field-700', amber: 'bg-amber-50 text-amber-700', blue: 'bg-sky-50 text-sky-700', red: 'bg-red-50 text-red-700' };
  return <Card className="!p-4 sm:!p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold text-muted sm:text-sm">{label}</p><p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-ink sm:text-[28px]">{value}</p>{detail ? <p className="mt-1 text-xs text-muted">{detail}</p> : null}</div><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>{icon}</span></div></Card>;
}
