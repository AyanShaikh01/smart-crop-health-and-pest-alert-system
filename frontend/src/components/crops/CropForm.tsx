import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Crop } from '../../types/models';
import type { CropInput } from '../../api/crops';
import { Button, Field, TextInput } from '../common/ui';
import { friendlyError } from '../../api/client';

export function CropForm({ crop, onClose, onSubmit }: { crop?: Crop | null; onClose: () => void; onSubmit: (input: CropInput) => Promise<void> }) {
  const dialogRef = useRef<HTMLElement>(null);
  const [variety, setVariety] = useState(crop?.variety ?? '');
  const [location, setLocation] = useState(crop?.location ?? '');
  const [plantingDate, setPlantingDate] = useState(crop?.planting_date?.slice(0, 10) ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    const focusables = () => Array.from(dialog?.querySelectorAll<HTMLElement>('input:not([disabled]), select:not([disabled]), button:not([disabled])') ?? []);
    focusables()[0]?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); return; }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (!items.length) { event.preventDefault(); dialog?.focus(); return; }
      const first = items[0]; const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('keydown', onKeyDown); previousFocus?.focus(); };
  }, [onClose]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!variety.trim() || !location.trim() || !plantingDate) { setError('Please complete variety, location, and planting date.'); return; }
    if (Number.isNaN(new Date(`${plantingDate}T00:00:00`).getTime())) { setError('Choose a valid planting date.'); return; }
    setError(''); setBusy(true);
    try { await onSubmit({ variety: variety.trim(), location: location.trim(), planting_date: plantingDate }); }
    catch (reason) { setError(friendlyError(reason, 'Crop changes could not be saved. Please try again.')); }
    finally { setBusy(false); }
  }

  return <div className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-ink/45 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="crop-form-title" className="my-auto w-full max-w-lg rounded-3xl bg-white p-5 shadow-2xl focus:outline-none sm:p-7">
      <div className="mb-6 flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-field-600">Cotton crop record</p><h2 id="crop-form-title" className="mt-1 text-xl font-bold text-ink">{crop ? 'Edit crop details' : 'Add a crop'}</h2><p className="mt-1 text-sm text-muted">Crop name is set to Cotton by the backend.</p></div><button onClick={onClose} className="rounded-lg p-2 text-muted hover:bg-slate-100" aria-label="Close form"><X size={18} /></button></div>
      <form onSubmit={submit} className="space-y-4"><Field label="Variety" required><TextInput value={variety} onChange={(event) => setVariety(event.target.value)} placeholder="e.g. Bt cotton variety" required /></Field><Field label="Location" required hint="Add a village, field name, or location you recognize."><TextInput value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Field location" required /></Field><Field label="Planting date" required><TextInput type="date" value={plantingDate} onChange={(event) => setPlantingDate(event.target.value)} required /></Field>{error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p> : null}<div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>{crop ? 'Save changes' : 'Add crop'}</Button></div></form>
    </section>
  </div>;
}
