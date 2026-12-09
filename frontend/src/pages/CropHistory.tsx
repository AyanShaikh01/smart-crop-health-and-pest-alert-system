import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CalendarDays, Clock3 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import type { Crop, DetectionHistoryItem } from '../types/models';
import { getCrop } from '../api/crops';
import { getCropHistory } from '../api/history';
import { friendlyError } from '../api/client';
import { Card, EmptyState, ErrorState, LoadingState, PageHeading, SeverityBadge } from '../components/common/ui';
import { ButtonLink } from '../components/common/ButtonLink';
import { formatConfidence, formatDate, displayText } from '../utils/display';

export function CropHistory() {
  const { cropId = '' } = useParams();
  const [crop, setCrop] = useState<Crop | null>(null);
  const [items, setItems] = useState<DetectionHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => { setLoading(true); setError(''); try { const [cropValue, history] = await Promise.all([getCrop(cropId), getCropHistory(cropId)]); setCrop(cropValue); setItems(history); } catch (reason) { setError(friendlyError(reason, 'Crop history could not be loaded.')); } finally { setLoading(false); } }, [cropId]);
  useEffect(() => { void load(); }, [load]);
  if (loading) return <LoadingState label="Gathering this crop's history…" />;
  if (error || !crop) return <ErrorState message={error || 'The requested crop could not be found.'} onRetry={() => void load()} />;
  const recent = items[0];
  return <>
    <div className="mb-5"><Link to={`/crops/${encodeURIComponent(crop.id)}`} className="inline-flex items-center gap-2 text-sm font-semibold text-field-700 hover:underline"><ArrowLeft size={16} />Back to crop</Link></div>
    <PageHeading eyebrow="Cotton crop timeline" title="Crop History" description={`${displayText(crop.variety, 'Cotton')} · ${displayText(crop.location, 'Location not provided')}`} action={<ButtonLink to={`/scan?cropId=${encodeURIComponent(crop.id)}`}>Scan this crop</ButtonLink>} />
    <div className="mb-6 grid gap-4 sm:grid-cols-3"><Card className="!p-4"><p className="text-xs font-semibold text-muted">Total scans</p><p className="mt-2 text-2xl font-bold text-ink">{items.length}</p></Card><Card className="!p-4"><p className="text-xs font-semibold text-muted">Recent condition</p><p className="mt-2 truncate text-base font-bold text-ink">{recent?.predicted_class ?? 'No scans yet'}</p></Card><Card className="!p-4"><p className="text-xs font-semibold text-muted">Latest confidence</p><p className="mt-2 text-base font-bold text-ink">{recent ? formatConfidence(recent.confidence) : '—'}</p></Card></div>
    {items.length === 0 ? <EmptyState icon={<Clock3 size={21} />} title="No crop scans yet" description="This crop's detection timeline will appear after you analyze a cotton leaf." action={<ButtonLink to={`/scan?cropId=${encodeURIComponent(crop.id)}`}>Start a scan</ButtonLink>} /> : <Card><div className="mb-6"><p className="text-xs font-bold uppercase tracking-[0.14em] text-field-600">Detection timeline</p><h2 className="mt-1 text-lg font-bold text-ink">{items.length} {items.length === 1 ? 'analysis' : 'analyses'}</h2></div><ol className="relative ml-2 border-l border-field-200">{items.map((item) => <li key={item.detection_id} className="relative pb-7 pl-7 last:pb-0"><span className="absolute -left-[7px] top-1 h-3.5 w-3.5 rounded-full border-[3px] border-white bg-field-600 ring-1 ring-field-200" /><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-bold text-ink">{item.predicted_class ?? 'Condition unavailable'}</p><p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted"><CalendarDays size={13} />{formatDate(item.detected_at)}</p></div><div className="flex items-center gap-3"><span className="text-sm font-semibold text-muted">{formatConfidence(item.confidence)}</span><SeverityBadge severity={item.severity} /></div></div>{item.rule_actions ? <p className="mt-2 line-clamp-2 text-sm text-slate-600">{Array.isArray(item.rule_actions) ? item.rule_actions.join(' · ') : item.rule_actions}</p> : null}<Link to={`/detection/${encodeURIComponent(item.detection_id)}`} className="mt-2 inline-block text-sm font-semibold text-field-700 hover:underline">View result</Link></li>)}</ol></Card>}
  </>;
}
