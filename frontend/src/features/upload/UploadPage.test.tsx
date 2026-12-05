import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import type { ErrorCode, ErrorResponse } from '../../api/types';
import errorInvalidValuesFixture from '../../mocks/fixtures/error-invalid-values.json';
import errorMissingColumnsFixture from '../../mocks/fixtures/error-missing-columns.json';
import { buildSampleDemoCsv } from '../../mocks/mockBatchData';
import { server } from '../../mocks/server';
import { renderWithRouter } from '../../test/renderWithRouter';

describe('UploadPage', () => {
  it('loads demo batch and navigates to review dashboard', async () => {
    const user = userEvent.setup();
    renderWithRouter(['/']);

    await user.click(screen.getByTestId('load-demo-button'));

    expect(await screen.findByText(/demo_batch\.csv/i)).toBeInTheDocument();
    expect(await screen.findByTestId('card-transactions')).toHaveTextContent(
      '10,000',
    );
  });

  it('shows live model status and a collapsible score request preview', async () => {
    const user = userEvent.setup();
    renderWithRouter(['/']);

    expect(
      await screen.findByText('LightGBM gradient boosted trees'),
    ).toBeInTheDocument();
    expect(screen.getByText('Test AP')).toBeInTheDocument();
    const preview = screen.getByText('Preview the POST /api/v1/score request');
    expect(preview.closest('details')).not.toHaveAttribute('open');

    await user.click(preview);

    expect(
      screen.getByText(/curl -X POST \/api\/v1\/score/),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/"review_cost": 5/)).toHaveLength(2);
    expect(screen.getAllByText(/"V28": 0/)).toHaveLength(2);
  });

  it('uploads a valid CSV and navigates to review dashboard', async () => {
    let sawMultipartRequest = false;
    server.use(
      http.post('/api/v1/batches', ({ request }) => {
        const contentType = request.headers.get('content-type') ?? '';
        sawMultipartRequest = contentType.includes('multipart/form-data');
        return HttpResponse.json(
          {
            batch_id: 'fx7Kq2mVd9RtYh3LwZp0Ag',
            filename: 'transactions.csv',
            row_count: 3,
            has_labels: true,
            model_version: '0.0.0-fixture',
            created_at: '2026-11-28T10:00:00Z',
            expires_at: '2026-11-28T11:00:00Z',
          },
          { status: 201 },
        );
      }),
    );

    renderWithRouter(['/']);

    const csvFile = new File([buildSampleDemoCsv()], 'transactions.csv', {
      type: 'text/csv',
    });
    const input = screen.getByLabelText(/choose csv file/i);
    fireEvent.change(input, { target: { files: [csvFile] } });

    expect(await screen.findByText(/transactions\.csv/i)).toBeInTheDocument();
    expect(await screen.findByTestId('card-flagged')).toBeInTheDocument();
    expect(sawMultipartRequest).toBe(true);
  });

  it('renders missing column details from missing_columns error', async () => {
    server.use(
      http.post('/api/v1/batches', () => {
        return HttpResponse.json(errorMissingColumnsFixture as ErrorResponse, {
          status: 400,
        });
      }),
    );

    renderWithRouter(['/']);
    const file = new File(['Time,V1\n0,1'], 'bad-cols.csv', {
      type: 'text/csv',
    });
    fireEvent.change(screen.getByLabelText(/choose csv file/i), {
      target: { files: [file] },
    });

    const alert = await screen.findByTestId('upload-error');
    expect(alert).toHaveTextContent('missing_columns');
    expect(alert).toHaveTextContent('The file is missing 2 required columns.');
    expect(alert).toHaveTextContent('V7');
    expect(alert).toHaveTextContent('Amount');
  });

  it('renders row and column details from invalid_values error', async () => {
    server.use(
      http.post('/api/v1/batches', () => {
        return HttpResponse.json(errorInvalidValuesFixture as ErrorResponse, {
          status: 400,
        });
      }),
    );

    renderWithRouter(['/']);
    const file = new File([buildSampleDemoCsv()], 'bad-values.csv', {
      type: 'text/csv',
    });
    fireEvent.change(screen.getByLabelText(/choose csv file/i), {
      target: { files: [file] },
    });

    const alert = await screen.findByTestId('upload-error');
    expect(alert).toHaveTextContent('invalid_values');
    expect(alert).toHaveTextContent('Row 12');
    expect(alert).toHaveTextContent('Amount');
    expect(alert).toHaveTextContent('Row 40');
    expect(alert).toHaveTextContent('Class');
  });

  it.each<{ code: ErrorCode; status: number; message: string }>([
    {
      code: 'invalid_file',
      status: 400,
      message: 'File could not be parsed as UTF-8 CSV.',
    },
    {
      code: 'empty_file',
      status: 400,
      message: 'The uploaded CSV file contains no data rows.',
    },
    {
      code: 'file_too_large',
      status: 413,
      message: 'File exceeds the 10 MB upload limit.',
    },
    {
      code: 'too_many_rows',
      status: 413,
      message: 'File exceeds the 20000 row limit.',
    },
    {
      code: 'not_found',
      status: 404,
      message: 'Route not found.',
    },
    {
      code: 'validation_error',
      status: 422,
      message: 'Request parameter validation failed.',
    },
    {
      code: 'internal_error',
      status: 500,
      message: 'Unexpected server error.',
    },
  ])(
    'displays clear error alert for $code',
    async ({ code, status, message }) => {
      server.use(
        http.post('/api/v1/batches', () => {
          const payload: ErrorResponse = {
            error: { code, message },
          };
          return HttpResponse.json(payload, { status });
        }),
      );

      renderWithRouter(['/']);
      const file = new File(['content'], `${code}.csv`, { type: 'text/csv' });
      fireEvent.change(screen.getByLabelText(/choose csv file/i), {
        target: { files: [file] },
      });

      await waitFor(() => {
        const alert = screen.getByTestId('upload-error');
        expect(alert).toHaveTextContent(code);
        expect(alert).toHaveTextContent(message);
      });
    },
  );
});
