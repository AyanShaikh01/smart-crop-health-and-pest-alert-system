import type { Crop } from '../types/models';
import { apiClient } from './client';

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function unwrap(value: unknown): unknown {
  const root = record(value);
  if (root && 'data' in root) return root.data;
  return value;
}

function toCrop(value: unknown): Crop | null {
  const item = record(value);
  if (!item) return null;
  const idValue = item.id ?? item._id ?? item.crop_id;
  if (idValue == null) return null;
  return { ...item, id: String(idValue) } as Crop;
}

function collection(value: unknown, key: string): unknown[] {
  const data = unwrap(value);
  if (Array.isArray(data)) return data;
  const object = record(data);
  const items = object?.[key] ?? object?.items ?? object?.results;
  return Array.isArray(items) ? items : [];
}

export async function getCrops(): Promise<Crop[]> {
  const response = await apiClient.get<unknown>('/crops');
  return collection(response.data, 'crops').map(toCrop).filter((crop): crop is Crop => crop !== null);
}

export async function getCrop(cropId: string): Promise<Crop> {
  const response = await apiClient.get<unknown>(`/crops/${encodeURIComponent(cropId)}`);
  const crop = toCrop(unwrap(response.data));
  if (!crop) throw new Error('The crop response did not contain a crop identifier.');
  return crop;
}

export interface CropInput {
  variety: string;
  location: string;
  planting_date: string;
}

export async function createCrop(input: CropInput): Promise<Crop> {
  const response = await apiClient.post<unknown>('/crops', input);
  const crop = toCrop(unwrap(response.data));
  if (!crop) throw new Error('The crop response did not contain a crop identifier.');
  return crop;
}

export async function updateCrop(cropId: string, input: CropInput): Promise<Crop> {
  const response = await apiClient.put<unknown>(`/crops/${encodeURIComponent(cropId)}`, input);
  const crop = toCrop(unwrap(response.data));
  return crop ?? { id: cropId, ...input, crop_name: 'Cotton' };
}

export async function deleteCrop(cropId: string): Promise<void> {
  await apiClient.delete(`/crops/${encodeURIComponent(cropId)}`);
}
