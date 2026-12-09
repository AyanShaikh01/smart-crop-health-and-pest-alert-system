import type { Alert } from '../types/models';
import { apiClient } from './client';

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function unwrap(value: unknown): unknown {
  const outer = record(value);
  return outer && 'data' in outer ? outer.data : value;
}

function rows(value: unknown): unknown[] {
  const data = unwrap(value);
  if (Array.isArray(data)) return data;
  const root = record(data);
  const list = root?.items ?? root?.alerts ?? root?.results;
  return Array.isArray(list) ? list : [];
}

function normalizeAlert(value: unknown): Alert | null {
  const item = record(value);
  if (!item) return null;
  const id = item.id ?? item.alert_id ?? item._id;
  if (id == null) return null;
  return {
    ...item,
    id: String(id),
    is_read: Boolean(item.is_read ?? item.read ?? false),
    condition: typeof item.condition === 'string' ? item.condition : undefined,
    severity: typeof item.severity === 'string' ? item.severity : 'Unknown',
  } as Alert;
}

export async function getAlerts(): Promise<Alert[]> {
  const response = await apiClient.get<unknown>('/api/v1/alerts');
  return rows(response.data).map(normalizeAlert).filter((alert): alert is Alert => alert !== null)
    .sort((a, b) => (Date.parse(b.created_at ?? '') || 0) - (Date.parse(a.created_at ?? '') || 0));
}

export async function markAlertRead(alertId: string): Promise<void> {
  await apiClient.patch(`/api/v1/alerts/${encodeURIComponent(alertId)}/read`);
}
