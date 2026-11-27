import { apiClient } from './client';
import { toApiError } from './errors';
import type { ModelCard } from './types';

export async function fetchModelCard(): Promise<ModelCard> {
  const { data, error, response } = await apiClient.GET('/api/v1/model');
  const status = response.status;
  if (error || !data) {
    throw toApiError(status, error, 'Unable to load model card.');
  }
  return data;
}
