import createClient from 'openapi-fetch';
import type { paths } from './schema';
import { trackedFetch } from './wakeTracker';

const baseUrl =
  import.meta.env.MODE === 'test' && typeof window !== 'undefined'
    ? window.location.origin
    : '';

export const apiClient = createClient<paths>({
  baseUrl,
  fetch: trackedFetch,
});
