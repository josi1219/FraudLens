import { apiClient } from './client';
import { toApiError } from './errors';
import type { Health } from './types';

export async function fetchHealth(): Promise<Health> {
  const { data, error, response } = await apiClient.GET('/api/v1/health');
  const status = response.status;
  if (error || !data) {
    throw toApiError(
      status,
      error,
      'Unable to reach FraudLens health endpoint.',
    );
  }
  return data;
}
