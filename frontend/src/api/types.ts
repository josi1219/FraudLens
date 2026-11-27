import type { components } from './schema';

export type Health = components['schemas']['Health'];
export type ErrorResponse = components['schemas']['ErrorResponse'];
export type ErrorCode = ErrorResponse['error']['code'];
export type ErrorDetail = NonNullable<
  ErrorResponse['error']['details']
>[number];
export type Reason = components['schemas']['Reason'];
export type BatchCreated = components['schemas']['BatchCreated'];
export type ExpectedCosts = components['schemas']['ExpectedCosts'];
export type RealizedCosts = components['schemas']['RealizedCosts'];
export type BatchSummary = components['schemas']['BatchSummary'];
export type QueueItem = components['schemas']['QueueItem'];
export type QueuePage = components['schemas']['QueuePage'];
export type ModelCard = components['schemas']['ModelCard'];
export type ModelMetadata = components['schemas']['ModelMetadata'];
export type ModelMetrics = components['schemas']['ModelMetrics'];
export type PolicyId = components['schemas']['PolicyId'];
export type PolicyResult = components['schemas']['PolicyResult'];
export type SplitPart = components['schemas']['SplitPart'];
export type QueueSortBy = components['parameters']['SortBy'];
export type SortOrder = components['parameters']['Order'];
