import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { App } from './App';

function renderAt(initialPath: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialPath]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('App routes', () => {
  it('renders upload shell at /', () => {
    renderAt('/');
    expect(
      screen.getByRole('heading', { name: /upload transactions/i }),
    ).toBeInTheDocument();
  });

  it('renders model card shell at /model', async () => {
    renderAt('/model');
    expect(
      await screen.findByRole(
        'heading',
        { name: /model card/i },
        { timeout: 10_000 },
      ),
    ).toBeInTheDocument();
  });

  it('renders not found page for unknown routes', () => {
    renderAt('/does-not-exist');
    expect(
      screen.getByRole('heading', { name: /page not found/i }),
    ).toBeInTheDocument();
  });
});
