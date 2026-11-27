import type {
  BatchSummary,
  QueueItem,
  QueueSortBy,
  Reason,
  SortOrder,
} from '../api/types';
import { formatSignedNumber } from '../lib/format';
import batchSummaryFixture from './fixtures/batch-summary.json';
import queuePageFixture from './fixtures/queue-page.json';

const REASON_FEATURES = [
  'V14',
  'V4',
  'V12',
  'V10',
  'V17',
  'V3',
  'V11',
] as const;

function buildAdditionalMockItems(): QueueItem[] {
  const extras: QueueItem[] = [];
  for (let index = 0; index < 35; index += 1) {
    const rowId = 1000 + index * 241;
    const expectedLoss = Number((64.2 - index * 1.65).toFixed(2));
    const fraudProbability = Number(
      Math.min(0.95, Math.max(0.08, 0.85 - index * 0.02)).toFixed(2),
    );
    const amount = Number((expectedLoss / fraudProbability).toFixed(2));
    const time = 5_000 + index * 4_650;
    const mainFeature =
      REASON_FEATURES[index % REASON_FEATURES.length] ?? 'V14';
    const secondaryFeature =
      REASON_FEATURES[(index + 1) % REASON_FEATURES.length] ?? 'V4';
    const thirdFeature =
      REASON_FEATURES[(index + 2) % REASON_FEATURES.length] ?? 'V12';
    const fourthFeature =
      REASON_FEATURES[(index + 3) % REASON_FEATURES.length] ?? 'V17';

    const reasons: Reason[] = [
      {
        feature: mainFeature,
        value: Number((-7.4 + index * 0.14).toFixed(2)),
        contribution: Number((2.6 - index * 0.04).toFixed(2)),
      },
      {
        feature: secondaryFeature,
        value: Number((3.8 - index * 0.07).toFixed(2)),
        contribution: Number((1.05 - index * 0.015).toFixed(2)),
      },
      {
        feature: thirdFeature,
        value: Number((-4.1 + index * 0.08).toFixed(2)),
        contribution: Number((0.72 - index * 0.01).toFixed(2)),
      },
      {
        feature: fourthFeature,
        value: Number((-2.5 + index * 0.05).toFixed(2)),
        contribution: 0.34,
      },
      {
        feature: 'Amount',
        value: amount,
        contribution: index % 3 === 0 ? -0.14 : 0.19,
      },
    ];

    extras.push({
      row_id: rowId,
      time,
      amount,
      fraud_probability: fraudProbability,
      expected_loss: expectedLoss,
      top_reasons: reasons,
      actual_class: index < 10 ? 1 : 0,
    });
  }
  return extras;
}

export const MOCK_QUEUE_ITEMS: QueueItem[] = [
  ...(queuePageFixture.items as QueueItem[]),
  ...buildAdditionalMockItems(),
];

export function sortQueueItems(
  items: QueueItem[],
  sortBy: QueueSortBy,
  order: SortOrder,
): QueueItem[] {
  const direction = order === 'asc' ? 1 : -1;
  return [...items].sort((left, right) => {
    let primary: number;
    if (sortBy === 'row_id') {
      primary = left.row_id - right.row_id;
    } else if (sortBy === 'time') {
      primary = left.time - right.time;
    } else if (sortBy === 'amount') {
      primary = left.amount - right.amount;
    } else if (sortBy === 'fraud_probability') {
      primary = left.fraud_probability - right.fraud_probability;
    } else {
      primary = left.expected_loss - right.expected_loss;
    }

    if (primary !== 0) {
      return primary * direction;
    }
    return left.row_id - right.row_id;
  });
}

export function buildMockSummary(
  batchId: string,
  reviewCost: number,
): BatchSummary {
  const base = batchSummaryFixture as BatchSummary;
  if (batchId === base.batch_id && reviewCost === base.review_cost) {
    return base;
  }

  const flagged = MOCK_QUEUE_ITEMS.filter(
    (item) => item.expected_loss >= reviewCost,
  );
  const unflagged = MOCK_QUEUE_ITEMS.filter(
    (item) => item.expected_loss < reviewCost,
  );

  const flaggedCount = flagged.length;
  const flaggedAmount = Number(
    flagged.reduce((sum, item) => sum + item.amount, 0).toFixed(2),
  );
  const totalExpected = MOCK_QUEUE_ITEMS.reduce(
    (sum, item) => sum + item.expected_loss,
    0,
  );
  const unflaggedExpected = unflagged.reduce(
    (sum, item) => sum + item.expected_loss,
    0,
  );
  const baselineExpected = Number(totalExpected.toFixed(2));
  const policyExpected = Number(
    (flaggedCount * reviewCost + unflaggedExpected).toFixed(2),
  );
  const expectedSavings = Number(
    (baselineExpected - policyExpected).toFixed(2),
  );

  const frauds = MOCK_QUEUE_ITEMS.filter((item) => item.actual_class === 1);
  const caught = flagged.filter((item) => item.actual_class === 1);
  const missed = frauds.filter((item) => item.expected_loss < reviewCost);

  const realizedBaseline = Number(
    frauds.reduce((sum, item) => sum + item.amount, 0).toFixed(2),
  );
  const realizedMissedAmount = missed.reduce(
    (sum, item) => sum + item.amount,
    0,
  );
  const realizedPolicy = Number(
    (flaggedCount * reviewCost + realizedMissedAmount).toFixed(2),
  );

  return {
    batch_id: batchId,
    review_cost: reviewCost,
    transaction_count: base.transaction_count,
    flagged_count: flaggedCount,
    flagged_rate: Number((flaggedCount / base.transaction_count).toFixed(6)),
    total_amount: base.total_amount,
    flagged_amount: flaggedAmount,
    expected: {
      baseline_loss: baselineExpected,
      policy_loss: policyExpected,
      net_savings: expectedSavings,
    },
    realized: {
      fraud_count: frauds.length,
      caught_fraud_count: caught.length,
      missed_fraud_count: missed.length,
      precision:
        flaggedCount > 0
          ? Number((caught.length / flaggedCount).toFixed(6))
          : null,
      recall:
        frauds.length > 0
          ? Number((caught.length / frauds.length).toFixed(6))
          : null,
      baseline_loss: realizedBaseline,
      policy_loss: realizedPolicy,
      net_savings: Number((realizedBaseline - realizedPolicy).toFixed(2)),
    },
  };
}

function formatCsvReason(reason: Reason | undefined): string {
  if (!reason) {
    return '';
  }
  return `${reason.feature} (${formatSignedNumber(reason.contribution, 2)})`;
}

export function buildExportCsv(items: QueueItem[]): string {
  const header =
    'row_id,time,amount,fraud_probability,expected_loss,reason_1,reason_2,reason_3,actual_class';
  const rows = items.map((item) => {
    const r1 = formatCsvReason(item.top_reasons[0]);
    const r2 = formatCsvReason(item.top_reasons[1]);
    const r3 = formatCsvReason(item.top_reasons[2]);
    const actual = item.actual_class === null ? '' : String(item.actual_class);
    return [
      item.row_id,
      item.time,
      item.amount.toFixed(2),
      item.fraud_probability.toFixed(6),
      item.expected_loss.toFixed(2),
      r1,
      r2,
      r3,
      actual,
    ].join(',');
  });
  return [header, ...rows].join('\n');
}

export function buildSampleDemoCsv(): string {
  const pcaColumns = Array.from({ length: 28 }, (_, i) => `V${i + 1}`);
  const header = ['Time', ...pcaColumns, 'Amount', 'Class'].join(',');
  const row1 = [
    98213, -2.31, 1.95, -3.4, 4.87, -1.2, -0.7, -2.9, 0.6, -1.8, -5.2, 3.3,
    -7.05, 0.1, -9.52, 0.4, -4.1, -6.2, -2.0, 0.9, 0.3, 0.5, 0.1, -0.2, 0.0,
    0.1, -0.1, 0.4, 0.2, 1250.0, 1,
  ].join(',');
  const row2 = [
    41200, -1.85, 1.42, -8.1, 2.1, -0.9, -0.3, -2.1, 0.4, -1.2, -3.5, 2.1, -4.8,
    0.2, -11.3, 0.1, -3.2, -6.4, -1.5, 0.7, 0.2, 0.3, 0.1, -0.1, 0.0, 0.2, 0.1,
    0.3, 0.1, 89.99, 1,
  ].join(',');
  const row3 = [
    151022, 1.15, -0.45, 0.65, 0.18, -0.25, 0.12, -0.19, 0.04, 0.31, -0.52,
    0.44, -3.9, 0.15, -3.1, 0.22, -0.4, -0.6, 0.1, -0.1, 0.05, 0.02, 0.08,
    -0.04, 0.1, -0.05, 0.02, 0.01, -0.02, 310.5, 0,
  ].join(',');
  return [header, row1, row2, row3].join('\n');
}
