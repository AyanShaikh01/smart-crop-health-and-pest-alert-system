import { Bell, Check, Clock3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Alert } from '../../types/models';
import { Button, SeverityBadge } from '../common/ui';
import { formatDate } from '../../utils/display';

export function AlertCard({ alert, busy, onMarkRead }: { alert: Alert; busy: boolean; onMarkRead: (alert: Alert) => void }) {
  const title = alert.title ?? alert.condition ?? 'Crop alert';
  return <article className={`rounded-2xl border p-4 transition sm:p-5 ${alert.is_read ? 'border-line bg-white' : 'border-field-200 bg-field-50/60'}`}>
    <div className="flex items-start gap-3"><span className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl ${alert.is_read ? 'bg-slate-100 text-slate-600' : 'bg-white text-field-700'}`}><Bell size={18} /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-2"><h2 className="truncate font-bold text-ink">{title}</h2>{!alert.is_read ? <span className="h-2 w-2 shrink-0 rounded-full bg-field-600" aria-label="Unread" /> : null}</div><SeverityBadge severity={alert.severity} /></div><p className="mt-2 text-sm leading-6 text-slate-700">{alert.message ?? alert.condition ?? 'Review the detection for more information.'}</p><div className="mt-3 flex flex-wrap items-center justify-between gap-3"><span className="inline-flex items-center gap-1.5 text-xs text-muted"><Clock3 size={13} />{formatDate(alert.created_at)}</span><div className="flex items-center gap-3">{alert.detection_id ? <Link to={`/detection/${encodeURIComponent(alert.detection_id)}`} className="text-sm font-semibold text-field-700 hover:underline">View result</Link> : null}{!alert.is_read ? <Button variant="secondary" onClick={() => onMarkRead(alert)} loading={busy} className="!min-h-9 !px-3 !py-2 !text-xs"><Check size={14} />Mark as read</Button> : <span className="text-xs font-semibold text-muted">Read</span>}</div></div></div></div>
  </article>;
}
