import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import modelCardFixture from '../../mocks/fixtures/model-card.json';
import { renderWithRouter } from '../../test/renderWithRouter';

describe('ModelPage', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 500,
      height: 256,
      top: 0,
      left: 0,
      bottom: 256,
      right: 500,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders average precision interval, calibration, tables, and verbatim limitations', async () => {
    renderWithRouter(['/model']);

    expect(
      await screen.findByTestId('model-ap-card', {}, { timeout: 10_000 }),
    ).toHaveTextContent('0.780');
    expect(screen.getByTestId('model-ap-card')).toHaveTextContent(
      '95% CI [0.680, 0.860]',
    );
    expect(screen.getByTestId('model-brier-card')).toHaveTextContent('0.0004');
    expect(screen.getByTestId('model-roc-card')).toHaveTextContent('0.970');
    expect(screen.getByTestId('model-roc-card')).toHaveTextContent(
      /reference only/i,
    );

    expect(screen.getByText('logistic_regression')).toBeInTheDocument();
    expect(screen.getByText('lightgbm')).toBeInTheDocument();
    expect(
      screen.getAllByText('Expected-loss rule').length,
    ).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('$6,433.32')).toBeInTheDocument();

    const limitations = screen.getByTestId('model-limitations');
    for (const line of modelCardFixture.metadata.limitations) {
      expect(limitations).toHaveTextContent(line);
    }
  });
});
