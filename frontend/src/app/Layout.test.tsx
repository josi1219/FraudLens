import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Health } from '../api/types';
import modelCardFixture from '../mocks/fixtures/model-card.json';
import { server } from '../mocks/server';
import { renderWithRouter } from '../test/renderWithRouter';

describe('Layout banners', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows stub model banner when health reports model_is_stub true', async () => {
    renderWithRouter(['/']);
    const banner = await screen.findByTestId('stub-model-banner');
    expect(banner).toHaveTextContent(/placeholder model active/i);
    expect(banner).toHaveTextContent(/0\.0\.0-fixture/i);
  });

  it('hides stub model banner when health reports model_is_stub false', async () => {
    server.use(
      http.get('/api/v1/health', () => {
        const body: Health = {
          status: 'ok',
          model_version: '1.0.0',
          model_is_stub: false,
        };
        return HttpResponse.json(body);
      }),
    );

    renderWithRouter(['/']);
    await screen.findByText(/v1\.0\.0/i);
    expect(screen.queryByTestId('stub-model-banner')).not.toBeInTheDocument();
  });

  it('keeps the active batch link when navigating to the model card', async () => {
    const user = userEvent.setup();
    renderWithRouter(['/batches/fx7Kq2mVd9RtYh3LwZp0Ag']);

    await screen.findByTestId('card-transactions');
    const queueLink = screen.getByRole('link', { name: 'Review Queue' });
    expect(queueLink).toHaveAttribute(
      'href',
      '/batches/fx7Kq2mVd9RtYh3LwZp0Ag',
    );

    await user.click(screen.getByRole('link', { name: 'Model Card' }));
    expect(
      await screen.findByRole(
        'heading',
        { name: 'Model Card' },
        { timeout: 10_000 },
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Review Queue' })).toHaveAttribute(
      'href',
      '/batches/fx7Kq2mVd9RtYh3LwZp0Ag',
    );
  }, 15_000);

  it('shows server waking notice when the first request takes longer than 3 seconds', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    let releaseHealth: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => {
      releaseHealth = resolve;
    });

    server.use(
      http.get('/api/v1/health', async () => {
        await gate;
        const body: Health = {
          status: 'ok',
          model_version: '1.0.0',
          model_is_stub: false,
        };
        return HttpResponse.json(body);
      }),
      http.get('/api/v1/model', async () => {
        await gate;
        return HttpResponse.json(modelCardFixture);
      }),
    );

    renderWithRouter(['/']);
    expect(
      screen.queryByTestId('server-waking-banner'),
    ).not.toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3_100);
    });

    expect(screen.getByTestId('server-waking-banner')).toHaveTextContent(
      /waking up the server, free hosting sleeps when idle/i,
    );

    releaseHealth?.();
    await waitFor(() => {
      expect(
        screen.queryByTestId('server-waking-banner'),
      ).not.toBeInTheDocument();
    });
  });
});
