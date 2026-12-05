import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BatchSummary, QueueItem, QueuePage } from '../../api/types';
import batchSummaryFixture from '../../mocks/fixtures/batch-summary.json';
import queuePageFixture from '../../mocks/fixtures/queue-page.json';
import { server } from '../../mocks/server';
import { renderWithRouter } from '../../test/renderWithRouter';

const DEMO_BATCH_PATH = '/batches/fx7Kq2mVd9RtYh3LwZp0Ag';

describe('ReviewPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('displays summary cards separating expected and realized metrics', async () => {
    renderWithRouter([DEMO_BATCH_PATH]);

    expect(await screen.findByTestId('card-transactions')).toHaveTextContent(
      '10,000',
    );
    expect(screen.getByTestId('card-flagged')).toHaveTextContent('38');
    expect(screen.getByTestId('card-flagged')).toHaveTextContent(
      '0.38% of batch',
    );
    expect(screen.getByTestId('card-flagged-amount')).toHaveTextContent(
      '$14,250.90',
    );
    expect(screen.getByTestId('card-expected-savings')).toHaveTextContent(
      '$1,025.35',
    );

    const expectedPanel = screen.getByTestId('panel-expected-costs');
    expect(expectedPanel).toHaveTextContent('$2,410.55');
    expect(expectedPanel).toHaveTextContent('$1,385.20');
    expect(expectedPanel).toHaveTextContent('$1,025.35');

    const realizedPanel = screen.getByTestId('panel-realized-costs');
    expect(realizedPanel).toHaveTextContent('$1,300.25');
    expect(realizedPanel).toHaveTextContent('31.58%');
    expect(realizedPanel).toHaveTextContent('70.59%');
  });

  it('shows unlabeled state when realized is null', async () => {
    server.use(
      http.get('/api/v1/batches/:batchId/summary', () => {
        const unlabeled: BatchSummary = {
          ...(batchSummaryFixture as BatchSummary),
          realized: null,
        };
        return HttpResponse.json(unlabeled);
      }),
    );

    renderWithRouter([DEMO_BATCH_PATH]);
    const realizedPanel = await screen.findByTestId('panel-realized-costs');
    expect(realizedPanel).toHaveTextContent(/unlabeled batch/i);
    expect(realizedPanel).toHaveTextContent(/did not include a class column/i);
  });

  it('debounces review cost slider updates while keeping prior data visible', async () => {
    const requestedCosts: string[] = [];
    const baseHandler = http.get(
      '/api/v1/batches/:batchId/summary',
      ({ request }) => {
        const url = new URL(request.url);
        requestedCosts.push(url.searchParams.get('review_cost') ?? '');
        return undefined;
      },
    );

    server.use(baseHandler);
    renderWithRouter([DEMO_BATCH_PATH]);

    await screen.findByTestId('card-transactions');
    requestedCosts.length = 0;

    const slider = screen.getByRole('slider', { name: /manual review cost/i });
    fireEvent.change(slider, { target: { value: '12' } });
    fireEvent.change(slider, { target: { value: '25' } });

    expect(screen.getByTestId('review-cost-value')).toHaveTextContent('$25.00');
    expect(screen.getByTestId('card-transactions')).toHaveTextContent('10,000');

    await waitFor(() => {
      expect(requestedCosts).toContain('25');
    });
    expect(requestedCosts).not.toContain('12');
  });

  it('accepts an exact review cost in the numeric input and syncs the slider', async () => {
    const user = userEvent.setup();
    const requestedCosts: string[] = [];
    server.use(
      http.get('/api/v1/batches/:batchId/summary', ({ request }) => {
        const url = new URL(request.url);
        requestedCosts.push(url.searchParams.get('review_cost') ?? '');
        return undefined;
      }),
    );

    renderWithRouter([DEMO_BATCH_PATH]);
    await screen.findByTestId('card-transactions');
    requestedCosts.length = 0;

    const exactCost = screen.getByRole('spinbutton', {
      name: /exact review cost/i,
    });
    await user.clear(exactCost);
    await user.type(exactCost, '7.50');

    expect(screen.getByTestId('review-cost-value')).toHaveTextContent('$7.50');
    expect(
      screen.getByRole('slider', { name: /manual review cost/i }),
    ).toHaveValue('7.5');
    await waitFor(() => expect(requestedCosts).toContain('7.5'));
  });

  it('supports queue sorting and pagination across pages', async () => {
    const user = userEvent.setup();
    renderWithRouter([DEMO_BATCH_PATH]);

    await screen.findByText('#4312');
    expect(screen.getByText(/page 1 of 2/i)).toBeInTheDocument();
    expect(screen.getByText('1–25 of 38')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /next/i }));
    expect(await screen.findByText(/page 2 of 2/i)).toBeInTheDocument();
    expect(screen.getByText('26–38 of 38')).toBeInTheDocument();

    const rowHeader = screen.getByRole('columnheader', { name: /row/i });
    await user.click(within(rowHeader).getByRole('button'));

    await waitFor(() => {
      expect(rowHeader).toHaveAttribute('aria-sort', 'ascending');
      expect(screen.getByText(/page 1 of 2/i)).toBeInTheDocument();
      expect(screen.getByText('#977')).toBeInTheDocument();
    });
  });

  it('opens row detail drawer with top 5 log-odds reasons and closes on Escape', async () => {
    const user = userEvent.setup();
    renderWithRouter([DEMO_BATCH_PATH]);

    const inspectButton = await screen.findByRole('button', {
      name: /inspect row 4312/i,
    });
    await user.click(inspectButton);

    const drawer = await screen.findByTestId('row-detail-drawer');
    expect(drawer).toHaveTextContent('Transaction #4312');
    expect(drawer).toHaveTextContent('Day 2 03:16');
    expect(drawer).toHaveTextContent('$1,250.00');
    expect(drawer).toHaveTextContent('+3.41');
    expect(drawer).toHaveTextContent('-0.18');
    expect(drawer).toHaveTextContent(/log-odds scale/i);

    await user.keyboard('{ArrowRight}');
    expect(
      await screen.findByRole('heading', { name: 'Transaction #977' }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Previous flagged transaction' }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Transaction #4312' }),
    ).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByTestId('row-detail-drawer')).not.toBeInTheDocument();
    });
  });

  it('navigates to the next flagged row across queue pages', async () => {
    const user = userEvent.setup();
    const items = queuePageFixture.items as QueueItem[];
    server.use(
      http.get('/api/v1/batches/:batchId/queue', ({ request }) => {
        const url = new URL(request.url);
        const page = Number(url.searchParams.get('page') ?? 1);
        const item = items[page === 1 ? 0 : 1];
        if (!item) {
          throw new Error(`Missing queue fixture item for page ${page}.`);
        }
        const response: QueuePage = {
          batch_id: 'fx7Kq2mVd9RtYh3LwZp0Ag',
          review_cost: 5,
          total: 26,
          page,
          page_size: 25,
          items: [item],
        };
        return HttpResponse.json(response);
      }),
    );

    renderWithRouter([DEMO_BATCH_PATH]);
    await user.click(
      await screen.findByRole('button', { name: /inspect row 4312/i }),
    );
    expect(await screen.findByTestId('row-detail-drawer')).toHaveTextContent(
      'Transaction #4312',
    );

    await user.click(
      screen.getByRole('button', { name: 'Next flagged transaction' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Transaction #977' }),
    ).toBeInTheDocument();
    expect(await screen.findByText(/page 2 of 2/i)).toBeInTheDocument();
  });

  it('shows meaningful empty state when nothing is flagged', async () => {
    server.use(
      http.get('/api/v1/batches/:batchId/summary', () => {
        const emptySummary: BatchSummary = {
          ...(batchSummaryFixture as BatchSummary),
          flagged_count: 0,
          flagged_rate: 0,
          flagged_amount: 0,
          expected: {
            baseline_loss: 2410.55,
            policy_loss: 2410.55,
            net_savings: 0,
          },
        };
        return HttpResponse.json(emptySummary);
      }),
      http.get('/api/v1/batches/:batchId/queue', () => {
        const emptyQueue: QueuePage = {
          batch_id: 'fx7Kq2mVd9RtYh3LwZp0Ag',
          review_cost: 5,
          total: 0,
          page: 1,
          page_size: 25,
          items: [],
        };
        return HttpResponse.json(emptyQueue);
      }),
    );

    renderWithRouter([DEMO_BATCH_PATH]);
    const emptyState = await screen.findByTestId('empty-queue');
    expect(emptyState).toHaveTextContent(/no transactions flagged/i);
    expect(emptyState).toHaveTextContent(/lower the review cost slider/i);
  });

  it('shows expired batch state on batch_not_found', async () => {
    renderWithRouter(['/batches/expired']);

    const expired = await screen.findByTestId('expired-batch-state');
    expect(expired).toHaveTextContent(/this batch expired, upload again/i);
    expect(
      within(expired).getByRole('link', { name: /upload again/i }),
    ).toHaveAttribute('href', '/');
    expect(
      within(expired).getByRole('button', { name: /load demo data/i }),
    ).toBeInTheDocument();
  });

  it('exports flagged queue CSV on button click', async () => {
    const user = userEvent.setup();
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-export');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    renderWithRouter([DEMO_BATCH_PATH]);
    await screen.findByTestId('card-transactions');

    await user.click(screen.getByTestId('export-csv-button'));

    await waitFor(() => {
      expect(clickSpy).toHaveBeenCalledTimes(1);
    });
  });
});
