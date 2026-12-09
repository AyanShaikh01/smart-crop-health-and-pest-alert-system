import type { Prediction, TopPrediction } from '../types/models';
import { apiClient } from './client';

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function unwrap(value: unknown): unknown {
  const outer = record(value);
  return outer && 'data' in outer ? outer.data : value;
}

function normalizePrediction(value: unknown, fallback?: { cropId?: string; imageId?: string; imageUrl?: string }): Prediction {
  const root = record(unwrap(value)) ?? {};
  const recommendation = record(root.recommendation);
  const rule = record(recommendation?.rule_engine);
  const rawTop = Array.isArray(root.top_predictions) ? root.top_predictions : [];
  const top: TopPrediction[] = rawTop.flatMap((entry) => {
    const item = record(entry);
    if (!item || typeof item.class_name !== 'string') return [];
    const confidence = Number(item.confidence);
    return [{ class_name: item.class_name, confidence: Number.isFinite(confidence) ? confidence : 0 }];
  });

  const isRejected =
  root.accepted === false ||
  String(root.status ?? "").toLowerCase() === "rejected";

const rawConfidence = root.confidence;
const confidence =
  rawConfidence == null ? Number.NaN : Number(rawConfidence);

const validationConfidence =
  root.validation_confidence == null
    ? undefined
    : Number(root.validation_confidence);

  const detectionId = root.detection_id ?? root.id ?? root._id ?? `pending-${Date.now()}`;
  const result: Prediction = {
    ...root,
    detection_id: String(detectionId),
    image_id: String(root.image_id ?? fallback?.imageId ?? ''),
    crop_id: String(root.crop_id ?? fallback?.cropId ?? ''),
    top_predictions: top,
    severity: typeof root.severity === 'string' ? root.severity : typeof rule?.severity === 'string' ? rule.severity : 'Unknown',
    image_url: typeof root.image_url === 'string' ? root.image_url : fallback?.imageUrl,
    detected_at: typeof root.detected_at === 'string' ? root.detected_at : typeof root.created_at === 'string' ? root.created_at : undefined,
    accepted: !isRejected,
message:
  typeof root.message === "string" ? root.message : undefined,
validation_confidence:
  validationConfidence !== undefined &&
  Number.isFinite(validationConfidence)
    ? validationConfidence
    : undefined,

predicted_class: isRejected
  ? "Image rejected"
  : String(root.predicted_class ?? root.condition ?? "Unknown condition"),

confidence: isRejected
  ? 0
  : Number.isFinite(confidence)
    ? confidence
    : 0,

status: isRejected
  ? "rejected"
  : typeof root.status === "string"
    ? root.status
    : "completed",
  };
  try { window.sessionStorage.setItem(`schpas.detection.${result.detection_id}`, JSON.stringify(result)); }
  catch { /* Results remain visible for the current navigation if storage is unavailable. */ }
  return result;
}

export async function predictStoredImage(imageId: string, cropId: string, imageUrl?: string): Promise<Prediction> {
  const response = await apiClient.post<unknown>(`/api/v1/detections/${encodeURIComponent(imageId)}/predict`);
  return normalizePrediction(response.data, { imageId, cropId, imageUrl });
}

export async function getDetection(detectionId: string): Promise<Prediction | null> {
  try {
    const cached = window.sessionStorage.getItem(`schpas.detection.${detectionId}`);
    if (cached) return normalizePrediction(JSON.parse(cached) as unknown);
  } catch { /* A malformed or unavailable session cache falls through to documented history. */ }
  const response = await apiClient.get<unknown>('/api/v1/history');
  const outer = record(response.data);
  const data = outer && 'data' in outer ? outer.data : response.data;
  const root = record(data);
  const rows = Array.isArray(data) ? data : Array.isArray(root?.items) ? root.items : Array.isArray(root?.history) ? root.history : Array.isArray(root?.detections) ? root.detections : [];
  const found = rows.map(record).find((item) => String(item?.detection_id ?? item?.id ?? item?._id) === detectionId);
  return found ? normalizePrediction(found) : null;
}
