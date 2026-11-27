import createClient from 'openapi-fetch';
import type { paths } from './schema';
import { trackedFetch } from './wakeTracker';

export const apiClient = createClient<paths>({
  baseUrl: '',
  fetch: trackedFetch,
});
