export const MAX_UPLOAD_MB = 10;
export const MAX_UPLOAD_ROWS = 20_000;

export const REVIEW_COST_MIN = 1;
export const REVIEW_COST_MAX = 100;
export const REVIEW_COST_STEP = 1;
export const DEFAULT_REVIEW_COST = 5;

export const QUEUE_PAGE_SIZE = 25;
export const SLIDER_DEBOUNCE_MS = 250;
export const SERVER_WAKE_DELAY_MS = 3_000;

export const PCA_COLUMNS = Array.from(
  { length: 28 },
  (_, index) => `V${index + 1}`,
);
export const REQUIRED_COLUMNS = ['Time', ...PCA_COLUMNS, 'Amount'] as const;
export const OPTIONAL_COLUMNS = ['Class'] as const;
