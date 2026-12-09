import type { DetectionHistoryItem } from '../types/models';
import { apiClient } from './client';

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function unwrap(value: unknown): unknown {
  const root = record(value);
  return root && 'data' in root ? root.data : value;
}

function getRows(value: unknown): unknown[] {
  const data = unwrap(value);
  if (Array.isArray(data)) return data;
  const root = record(data);
  const rows = root?.items ?? root?.history ?? root?.detections ?? root?.results;
  return Array.isArray(rows) ? rows : [];
}

function normalize(item: unknown): DetectionHistoryItem | null {
  const value = record(item);
  if (!value) return null;
  const id = value.detection_id ?? value.id ?? value._id;
  if (id == null) return null;
  const confidence = Number(value.confidence);
  return {
    ...value,
    detection_id: String(id),
    crop_id: value.crop_id == null ? undefined : String(value.crop_id),
    image_id: value.image_id == null ? undefined : String(value.image_id),
    predicted_class: typeof value.predicted_class === 'string' ? value.predicted_class : undefined,
    confidence: Number.isFinite(confidence) ? confidence : undefined,
    severity: typeof value.severity === 'string' ? value.severity : 'Unknown',
    detected_at: typeof value.detected_at === 'string' ? value.detected_at : undefined,
    status: typeof value.status === 'string' ? value.status : undefined,
  } as DetectionHistoryItem;
}

export async function getHistory(): Promise<DetectionHistoryItem[]> {
  const response = await apiClient.get<unknown>('/api/v1/history');
  return getRows(response.data).map(normalize).filter((item): item is DetectionHistoryItem => item !== null)
    .sort((a, b) => (Date.parse(b.detected_at ?? '') || 0) - (Date.parse(a.detected_at ?? '') || 0));
}

export async function getCropHistory(cropId: string): Promise<DetectionHistoryItem[]> {
  const response = await apiClient.get<unknown>(`/api/v1/history/crops/${encodeURIComponent(cropId)}`);
  return getRows(response.data).map(normalize).filter((item): item is DetectionHistoryItem => item !== null)
    .sort((a, b) => (Date.parse(b.detected_at ?? '') || 0) - (Date.parse(a.detected_at ?? '') || 0));
}
