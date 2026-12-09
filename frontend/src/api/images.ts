import type { AxiosProgressEvent } from 'axios';
import type { ImageUploadResponse } from '../types/models';
import { apiClient } from './client';
import { discoverCropUploadContract } from './openapi';

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

export async function uploadCropImage(cropId: string, file: File, onProgress?: (percent: number) => void): Promise<ImageUploadResponse> {
  const contract = await discoverCropUploadContract();
  const form = new FormData();
  form.append(contract.fieldName, file);
  const path = contract.path.replace(/\{[^}]+\}/, encodeURIComponent(cropId));
  const response = await apiClient.post<unknown>(path, form, {
    onUploadProgress: (event: AxiosProgressEvent) => {
      if (event.total && onProgress) onProgress(Math.round((event.loaded / event.total) * 100));
    },
  });
  const outer = asRecord(response.data);
  const payload = asRecord(outer?.data) ?? outer;
  const id = payload?.id ?? payload?._id ?? payload?.image_id;
  if (id == null) throw new Error('The image service did not return a stored image ID.');
  return {
    id: String(id),
    crop_id: String(payload?.crop_id ?? cropId),
    image_url: typeof payload?.image_url === 'string' ? payload.image_url : undefined,
    public_id: typeof payload?.public_id === 'string' ? payload.public_id : undefined,
    status: typeof payload?.status === 'string' ? payload.status : undefined,
  };
}
