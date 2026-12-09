import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CalendarDays, Camera, MapPin, Sprout } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import type { Crop, DetectionHistoryItem } from '../types/models';
import { getCrop } from '../api/crops';
import { getCropHistory } from '../api/history';
import { friendlyError } from '../api/client';
import { Card, EmptyState, ErrorState, LoadingState, PageHeading, SeverityBadge } from '../components/common/ui';
import { ButtonLink } from '../components/common/ButtonLink';
import { formatConfidence, formatDate, displayText } from '../utils/display';

export function CropDetail() {
  const { cropId = '' } = useParams();
  const [crop, setCrop] = useState<Crop | null>(null);
  const [history, setHistory] = useState<DetectionHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [cropData, detections] = await Promise.all([getCrop(cropId), getCropHistory(cropId)]);
      setCrop(cropData); setHistory(detections);
    } catch (reason) { setError(friendlyError(reason, 'Crop details could not be loaded.')); }
    finally { setLoading(false); }
  }, [cropId]);
  useEffect(() => { void load(); }, [load]);

  if (loading) return <LoadingState label="Opening crop details…" />;
  if (error || !crop) return <ErrorState message={error || 'The requested crop could not be found.'} onRetry={() => void load()} />;
  const recent = history[0];
  return <>
    <div className="mb-5"><Link to="/crops" className="inline-flex items-center gap-2 text-sm font-semibold text-field-700 hover:underline"><ArrowLeft size={16} />Back to My Crops</Link></div>
    <PageHeading eyebrow="Crop record" title="Cotton crop" description={displayText(crop.variety, 'Variety not provided')} action={<ButtonLink to={`/scan?cropId=${encodeURIComponent(crop.id)}`}><Camera size={16} />Scan this crop</ButtonLink>} />
    <div className="grid gap-5 lg:grid-cols-[.9fr_1.5fr]">
      <Card><div className="flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-field-50 text-field-700"><Sprout size={22} /></span><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-field-600">Cotton</p><h2 className="font-heading text-xl font-bold text-ink">{displayText(crop.variety, 'Crop details')}</h2></div></div><div className="mt-6 space-y-4"><div className="flex items-start gap-3"><MapPin size={17} className="mt-0.5 text-field-600" /><div><p className="text-xs font-semibold text-muted">Location</p><p className="mt-1 text-sm font-semibold text-ink">{displayText(crop.location)}</p></div></div><div className="flex items-start gap-3"><CalendarDays size={17} className="mt-0.5 text-field-600" /><div><p className="text-xs font-semibold text-muted">Planting date</p><p className="mt-1 text-sm font-semibold text-ink">{formatDate(crop.planting_date, false)}</p></div></div><div className="border-t border-line pt-4"><p className="text-xs font-semibold text-muted">Crop ID</p><p className="mt-1 break-all font-mono text-xs text-slate-600">{crop.id}</p></div></div></Card>
      <div className="space-y-5"><div className="grid gap-4 sm:grid-cols-3"><Card className="!p-4"><p className="text-xs font-semibold text-muted">Total scans</p><p className="mt-2 text-2xl font-bold text-ink">{history.length}</p></Card><Card className="!p-4"><p className="text-xs font-semibold text-muted">Recent condition</p><p className="mt-2 truncate text-base font-bold text-ink">{recent?.predicted_class ?? 'No scans yet'}</p></Card><Card className="!p-4"><p className="text-xs font-semibold text-muted">Latest confidence</p><p className="mt-2 text-base font-bold text-ink">{recent ? formatConfidence(recent.confidence) : '—'}</p></Card></div>
        <Card><div className="mb-5 flex items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-field-600">Crop history</p><h2 className="mt-1 text-lg font-bold text-ink">Recent detections</h2></div><Link to={`/history/crop/${encodeURIComponent(crop.id)}`} className="text-sm font-bold text-field-700 hover:underline">View full history</Link></div>
          {history.length ? <div className="divide-y divide-line">{history.slice(0, 5).map((item) => <Link key={item.detection_id} to={`/detection/${encodeURIComponent(item.detection_id)}`} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><div><p className="font-semibold text-ink">{item.predicted_class ?? 'Condition unavailable'}</p><p className="mt-1 text-xs text-muted">{formatDate(item.detected_at)}</p></div><div className="flex items-center gap-3"><span className="text-sm font-semibold text-muted">{formatConfidence(item.confidence)}</span><SeverityBadge severity={item.severity} /></div></Link>)}</div> : <EmptyState icon={<Camera size={20} />} title="No crop scans yet" description="Upload a cotton leaf image to begin analysis." action={<ButtonLink to={`/scan?cropId=${encodeURIComponent(crop.id)}`}><Camera size={15} />Scan this crop</ButtonLink>} />}
        </Card></div>
    </div>
  </>;
}
