import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, MapPin, Plus, Sprout, Trash2 } from 'lucide-react';
import type { Crop } from '../types/models';
import { createCrop, deleteCrop, getCrops, updateCrop, type CropInput } from '../api/crops';
import { friendlyError } from '../api/client';
import { Button, Card, EmptyState, ErrorState, LoadingState, PageHeading } from '../components/common/ui';
import { ButtonLink } from '../components/common/ButtonLink';
import { CropForm } from '../components/crops/CropForm';
import { formatDate, displayText } from '../utils/display';

export function Crops() {
  const [crops, setCrops] = useState<Crop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Crop | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [deletingId, setDeletingId] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setCrops(await getCrops()); } catch (reason) { setError(friendlyError(reason, 'Your crop records could not be loaded.')); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function save(input: CropInput) {
    if (editing) {
      const updated = await updateCrop(editing.id, input);
      setCrops((current) => current.map((crop) => crop.id === editing.id ? { ...crop, ...updated } : crop));
    } else {
      const created = await createCrop(input);
      setCrops((current) => [created, ...current]);
    }
    setEditing(null); setFormOpen(false);
  }

  async function remove(crop: Crop) {
    if (!window.confirm(`Delete this cotton crop record${crop.location ? ` at ${crop.location}` : ''}?`)) return;
    setDeletingId(crop.id); setDeleteError('');
    try { await deleteCrop(crop.id); setCrops((current) => current.filter((item) => item.id !== crop.id)); }
    catch (reason) { setDeleteError(friendlyError(reason, 'The crop could not be deleted. Please try again.')); }
    finally { setDeletingId(''); }
  }

  return <>
    <PageHeading eyebrow="Your cotton records" title="My Crops" description="Keep your cotton fields organized and open a crop to review its health history." action={<Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={17} />Add crop</Button>} />
    {deleteError ? <div className="mb-5"><ErrorState message={deleteError} /></div> : null}
    {loading ? <LoadingState label="Loading your crop records…" /> : error ? <ErrorState message={error} onRetry={() => void load()} /> : crops.length === 0 ? <EmptyState icon={<Sprout size={22} />} title="No crops added yet" description="Add your first cotton crop to begin keeping track of leaf analyses and field history." action={<Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={16} />Add your first crop</Button>} /> : <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{crops.map((crop) => <Card key={crop.id} className="flex flex-col !p-0"><div className="flex items-start justify-between gap-4 border-b border-line p-5 sm:p-6"><div className="flex min-w-0 items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-field-50 text-field-700"><Sprout size={20} /></span><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-[0.12em] text-field-600">Cotton</p><h2 className="mt-0.5 truncate text-base font-bold text-ink">{displayText(crop.variety, 'Variety not provided')}</h2></div></div>{crop.latest_condition ? <span className="max-w-[150px] truncate rounded-full border border-field-200 bg-field-50 px-2.5 py-1 text-xs font-semibold text-field-800">{crop.latest_condition}</span> : null}</div><div className="flex-1 space-y-3 px-5 py-4 sm:px-6"><p className="flex items-start gap-2 text-sm text-slate-600"><MapPin size={16} className="mt-0.5 shrink-0 text-field-600" /><span>{displayText(crop.location, 'Location not provided')}</span></p><p className="flex items-center gap-2 text-sm text-slate-600"><CalendarDays size={16} className="text-field-600" /><span>Planted {formatDate(crop.planting_date, false)}</span></p>{typeof crop.scan_count === 'number' ? <p className="text-xs text-muted">{crop.scan_count} {crop.scan_count === 1 ? 'scan' : 'scans'} recorded</p> : null}{crop.latest_condition ? <p className="text-xs text-muted">Latest health condition: <span className="font-semibold text-ink">{crop.latest_condition}</span></p> : null}</div><div className="flex flex-wrap items-center gap-2 border-t border-line p-4 sm:px-6"><ButtonLink to={`/crops/${encodeURIComponent(crop.id)}`} variant="secondary" className="mr-auto">View details</ButtonLink><Button variant="ghost" onClick={() => { setEditing(crop); setFormOpen(true); }} aria-label={`Edit ${crop.variety ?? 'cotton crop'}`} className="!px-3">Edit</Button><Button variant="ghost" onClick={() => void remove(crop)} disabled={deletingId === crop.id} aria-label={`Delete ${crop.variety ?? 'cotton crop'}`} className="!px-3 text-red-700">{deletingId === crop.id ? 'Deleting…' : <Trash2 size={17} />}</Button></div></Card>)}</div>}
    {formOpen ? <CropForm crop={editing} onClose={() => { setFormOpen(false); setEditing(null); }} onSubmit={save} /> : null}
  </>;
}
