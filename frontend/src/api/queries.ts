import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import {
  createDemoBatch,
  exportBatchCsv,
  fetchBatchQueue,
  fetchBatchSummary,
  fetchDemoSampleCsv,
  type FetchQueueParams,
  uploadBatchCsv,
} from './batches';
import { fetchHealth } from './health';
import { fetchModelCard } from './model';

export const queryKeys = {
  health: ['health'] as const,
  modelCard: ['modelCard'] as const,
  batchSummary: (batchId: string, reviewCost: number) =>
    ['batch', batchId, 'summary', reviewCost] as const,
  batchQueue: (params: FetchQueueParams) =>
    ['batch', params.batchId, 'queue', params] as const,
};

export function useHealthQuery() {
  return useQuery({
    queryKey: queryKeys.health,
    queryFn: fetchHealth,
    staleTime: 60_000,
  });
}

export function useModelCardQuery() {
  return useQuery({
    queryKey: queryKeys.modelCard,
    queryFn: fetchModelCard,
    staleTime: 5 * 60_000,
  });
}

export function useBatchSummaryQuery(batchId: string, reviewCost: number) {
  return useQuery({
    queryKey: queryKeys.batchSummary(batchId, reviewCost),
    queryFn: () => fetchBatchSummary(batchId, reviewCost),
    placeholderData: keepPreviousData,
    retry: false,
    enabled: batchId.length > 0,
  });
}

export function useBatchQueueQuery(params: FetchQueueParams) {
  return useQuery({
    queryKey: queryKeys.batchQueue(params),
    queryFn: () => fetchBatchQueue(params),
    placeholderData: keepPreviousData,
    retry: false,
    enabled: params.batchId.length > 0,
  });
}

export function useCreateDemoBatchMutation() {
  return useMutation({
    mutationFn: createDemoBatch,
  });
}

export function useUploadBatchMutation() {
  return useMutation({
    mutationFn: (file: File) => uploadBatchCsv(file),
  });
}

export function useExportBatchMutation() {
  return useMutation({
    mutationFn: ({
      batchId,
      reviewCost,
    }: {
      batchId: string;
      reviewCost: number;
    }) => exportBatchCsv(batchId, reviewCost),
  });
}

export function useDownloadDemoSampleMutation() {
  return useMutation({
    mutationFn: fetchDemoSampleCsv,
  });
}
