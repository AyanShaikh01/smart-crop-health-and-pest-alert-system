import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import type { Alert } from '../types/models';
import { getAlerts, markAlertRead } from '../api/alerts';
import { friendlyError } from '../api/client';
import { AlertCard } from '../components/alerts/AlertCard';
import { Button, EmptyState, ErrorState, LoadingState, Notice, PageHeading } from '../components/common/ui';

function notifyHeader(unread: number) { window.dispatchEvent(new CustomEvent('schpas:alerts-updated', { detail: { unread } })); }

export function Alerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const unread = useMemo(() => alerts.filter((alert) => !alert.is_read).length, [alerts]);
  const load = useCallback(async () => { setLoading(true); setError(''); try { const items = await getAlerts(); setAlerts(items); notifyHeader(items.filter((item) => !item.is_read).length); } catch (reason) { setError(friendlyError(reason, 'Alerts could not be loaded.')); } finally { setLoading(false); } }, []);
  useEffect(() => { void load(); }, [load]);

  async function markRead(alert: Alert) {
    const previous = alerts;
    const next = alerts.map((item) => item.id === alert.id ? { ...item, is_read: true } : item);
    setAlerts(next); setActionError(''); setActionSuccess('Alert marked as read.'); setBusyIds((ids) => [...ids, alert.id]); notifyHeader(next.filter((item) => !item.is_read).length);
    try { await markAlertRead(alert.id); }
    catch (reason) { setAlerts(previous); notifyHeader(previous.filter((item) => !item.is_read).length); setActionSuccess(''); setActionError(friendlyError(reason, 'This alert could not be marked as read.')); }
    finally { setBusyIds((ids) => ids.filter((id) => id !== alert.id)); }
  }

  async function markAllRead() {
    const unreadAlerts = alerts.filter((alert) => !alert.is_read);
    setActionError(''); setActionSuccess('');
    setAlerts((current) => current.map((item) => ({ ...item, is_read: true }))); notifyHeader(0);
    setBusyIds(unreadAlerts.map((alert) => alert.id));
    try {
      for (const alert of unreadAlerts) await markAlertRead(alert.id);
      setActionSuccess(`${unreadAlerts.length} ${unreadAlerts.length === 1 ? 'alert' : 'alerts'} marked as read.`);
    } catch (reason) {
      setActionError(friendlyError(reason, 'Some alerts could not be marked as read. Refreshing their status.'));
      try { const refreshed = await getAlerts(); setAlerts(refreshed); notifyHeader(refreshed.filter((item) => !item.is_read).length); } catch { /* Keep the optimistic state if refresh is also offline. */ }
    } finally { setBusyIds([]); }
  }

  return <>
    <PageHeading eyebrow="Backend-generated notifications" title="Alerts" description="Alerts are created by the crop-health backend when a detection needs attention." action={unread > 0 ? <Button variant="secondary" onClick={() => void markAllRead()}><CheckCheck size={16} />Mark all read</Button> : undefined} />
    {actionSuccess ? <div className="mb-4" role="status"><Notice tone="success">{actionSuccess}</Notice></div> : null}
    {actionError ? <div className="mb-4"><Notice tone="warning">{actionError}</Notice></div> : null}
    {loading ? <LoadingState label="Loading field alerts…" /> : error ? <ErrorState message={error} onRetry={() => void load()} /> : alerts.length === 0 ? <EmptyState icon={<Bell size={21} />} title="You're all caught up" description="New crop alerts from your backend will appear here." /> : <div className="space-y-3">{alerts.map((alert) => <AlertCard key={alert.id} alert={alert} busy={busyIds.includes(alert.id)} onMarkRead={(item) => void markRead(item)} />)}</div>}
  </>;
}
