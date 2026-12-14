import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HashRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { AppShell } from '../AppShell';
import type { JobBoardRow } from '../models/job-board.model';
import { ApiClient, ApiError } from '../services/ApiClient';
import { isJobBoardRows } from './isJobBoardRows';
import { JobBoardPage } from './JobBoardPage';

// The first eleven tests are the ported legacy Karma specs of job-board.component.spec.ts
// (same titles, same intent and assertions). The rest are new (AC-4.5 to AC-4.7).
describe('JobBoardPage', () => {
  const jobs: JobBoardRow[] = [
    {
      id: 21,
      customerName: 'Northwind Clinic',
      technicianName: 'Morgan Lee',
      startTime: '2026-07-10T09:00:00',
      endTime: '2026-07-10T10:30:00',
      status: 'SCHEDULED'
    }
  ];

  let getJobs: MockInstance<typeof ApiClient.getJobs>;

  beforeEach(() => {
    window.location.hash = '#/';
    getJobs = vi.spyOn(ApiClient, 'getJobs').mockResolvedValue(jobs);
  });

  async function createBoard() {
    const view = render(<JobBoardPage />);
    await screen.findByText('Northwind Clinic');
    return view;
  }

  function dateInput(container: HTMLElement) {
    return container.querySelector('input[type="date"]') as HTMLInputElement;
  }

  function statusSelect(container: HTMLElement) {
    return container.querySelector('select[name="statusFilter"]') as HTMLSelectElement;
  }

  function lastArgs() {
    const call = getJobs.mock.calls[getJobs.mock.calls.length - 1];
    return [call[0], call[1]];
  }

  it('AC1 renders the Job Board navigation destination in the application route', async () => {
    vi.spyOn(ApiClient, 'getTechnicians').mockResolvedValue([]);
    vi.spyOn(ApiClient, 'getParts').mockResolvedValue([]);
    vi.spyOn(ApiClient, 'getReservations').mockResolvedValue([]);
    const { container } = render(
      <HashRouter>
        <AppShell />
      </HashRouter>
    );

    const links = Array.from(container.querySelectorAll('nav[aria-label="Main"] a')) as HTMLAnchorElement[];
    const jobBoardLink = links.find(link => link.textContent?.trim() === 'Job Board');

    expect(jobBoardLink).toBeDefined();
    fireEvent.click(jobBoardLink!);

    expect(window.location.hash).toBe('#/job-board');
    expect((await screen.findByRole('heading', { name: 'Job Board' })).textContent).toContain('Job Board');
    await screen.findByText('Northwind Clinic');
  });

  it('AC2 renders required job fields in a read-only table', async () => {
    const { container } = await createBoard();

    expect(container.querySelector('table')).not.toBeNull();
    const body = container.querySelector('tbody')?.textContent;
    expect(body).toContain('Northwind Clinic');
    expect(body).toContain('Morgan Lee');
    expect(body).toContain('2026-07-10T09:00:00');
    expect(body).toContain('2026-07-10T10:30:00');
    expect(body).toContain('SCHEDULED');
  });

  it('AC3 sends the selected date and restores an unfiltered date when cleared', async () => {
    const { container } = await createBoard();

    fireEvent.change(dateInput(container), { target: { value: '2026-07-10' } });
    await waitFor(() => expect(lastArgs()).toEqual(['2026-07-10', 'ALL']));

    fireEvent.change(dateInput(container), { target: { value: '' } });
    await waitFor(() => expect(lastArgs()).toEqual([undefined, 'ALL']));
  });

  it('AC4 sends each selected status and All restores the unfiltered status', async () => {
    const { container } = await createBoard();

    for (const status of ['SCHEDULED', 'COMPLETED', 'CANCELLED', 'ALL']) {
      if (status === 'ALL') {
        // the select already shows ALL at the start, so go through another value first (as above)
        expect(statusSelect(container).value).toBe('CANCELLED');
      }
      fireEvent.change(statusSelect(container), { target: { value: status } });
      await waitFor(() => expect(lastArgs()).toEqual([undefined, status]));
    }
  });

  it('AC5 sends date and status together for a combined filter', async () => {
    const { container } = await createBoard();

    fireEvent.change(dateInput(container), { target: { value: '2026-07-10' } });
    await waitFor(() => expect(lastArgs()).toEqual(['2026-07-10', 'ALL']));
    fireEvent.change(statusSelect(container), { target: { value: 'COMPLETED' } });
    await waitFor(() => expect(lastArgs()).toEqual(['2026-07-10', 'COMPLETED']));
  });

  it('AC6 shows a loading status while the request is pending without mutation controls', () => {
    getJobs.mockReturnValue(new Promise(() => { /* never settles */ }));

    const { container } = render(<JobBoardPage />);

    expect(container.querySelector('[role="status"]')?.textContent).toContain('Loading jobs...');
    expect(container.querySelectorAll('button, [role="button"], [data-action]')).toHaveLength(0);
  });

  it('AC7 displays the specified empty state when no jobs match', async () => {
    getJobs.mockResolvedValue([]);

    const { container } = render(<JobBoardPage />);

    expect(await screen.findByText('No jobs match the selected filters.')).toBeInTheDocument();
    expect(container.querySelector('table')).toBeNull();
  });

  it('AC8 displays API errors and rejects malformed responses without partial rows', async () => {
    const { container } = await createBoard();
    getJobs.mockRejectedValue(new ApiError(503, 'Service unavailable'));

    fireEvent.change(statusSelect(container), { target: { value: 'COMPLETED' } });
    expect((await screen.findByRole('alert')).textContent).toContain('Service unavailable');
    expect(container.querySelector('tbody')).toBeNull();

    const malformedRows = [
      jobs[0],
      { ...jobs[0], id: 22, status: 'UNKNOWN' }
    ];
    getJobs.mockResolvedValue(malformedRows);

    fireEvent.change(statusSelect(container), { target: { value: 'CANCELLED' } });
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('response was invalid'));
    expect(container.querySelector('tbody')).toBeNull();
  });

  it('AC9 exposes no job mutation controls or write-capable board action', async () => {
    const { container } = await createBoard();

    expect(container.querySelectorAll('button, [role="button"], [data-action]')).toHaveLength(0);
    expect(container.querySelectorAll('table a, table input, table select')).toHaveLength(0);
    expect(getJobs).toHaveBeenCalledWith(undefined, 'ALL', expect.any(AbortSignal));
  });

  it('AC11 labels filter controls, scopes table headers, and exposes status as text', async () => {
    const { container } = await createBoard();
    const date = dateInput(container);
    const status = statusSelect(container);

    expect(date.closest('label')?.textContent).toContain('Date');
    expect(status.closest('label')?.textContent).toContain('Status');
    expect(date.tabIndex).toBe(0);
    expect(status.tabIndex).toBe(0);
    expect(Array.from(container.querySelectorAll('th')).map(header => header.textContent?.trim())).toEqual([
      'Customer',
      'Assigned technician',
      'Start',
      'End',
      'Status'
    ]);
    expect(Array.from(container.querySelectorAll('th')).every(header => header.getAttribute('scope') === 'col')).toBe(true);
    expect(container.querySelector('.pill')?.textContent?.trim()).toBe('SCHEDULED');
  });

  it('AC12 obtains rows through the ApiClient', async () => {
    const { container } = await createBoard();

    expect(getJobs).toHaveBeenCalledWith(undefined, 'ALL', expect.any(AbortSignal));
    expect(container.querySelector('tbody')?.textContent).toContain('Northwind Clinic');
  });

  // ---- new tests (not part of the legacy 13) ----

  it('AC-4.4 shows the status list options All, Scheduled, Completed, Cancelled and the title', async () => {
    const { container } = await createBoard();

    expect(Array.from(statusSelect(container).options).map(o => [o.value, o.textContent])).toEqual([
      ['ALL', 'All'], ['SCHEDULED', 'Scheduled'], ['COMPLETED', 'Completed'], ['CANCELLED', 'Cancelled']
    ]);
    expect(container.querySelector('section[aria-labelledby="job-board-title"] h2#job-board-title')?.textContent).toBe('Job Board');
  });

  it('AC-4.6 a second request aborts the first, and a stale answer cannot overwrite the newer one', async () => {
    const resolvers: Array<(rows: unknown) => void> = [];
    const signals: AbortSignal[] = [];
    getJobs.mockImplementation((_date, _status, signal) => {
      signals.push(signal!);
      return new Promise(resolve => { resolvers.push(resolve); });
    });

    const { container } = render(<JobBoardPage />);
    fireEvent.change(statusSelect(container), { target: { value: 'COMPLETED' } });

    expect(signals).toHaveLength(2);
    expect(signals[0].aborted).toBe(true);
    expect(signals[1].aborted).toBe(false);

    const newer = [{ ...jobs[0], customerName: 'Newer Row' }];
    await act(async () => { resolvers[1](newer); });
    await act(async () => { resolvers[0](jobs); }); // the stale answer arrives late

    expect(screen.getByText('Newer Row')).toBeInTheDocument();
    expect(screen.queryByText('Northwind Clinic')).toBeNull();
  });

  it('AC-4.6 leaving the screen aborts the request in flight', () => {
    let signal: AbortSignal | undefined;
    getJobs.mockImplementation((_d, _s, s) => {
      signal = s;
      return new Promise(() => { /* never settles */ });
    });

    const { unmount } = render(<JobBoardPage />);
    unmount();

    expect(signal?.aborted).toBe(true);
  });

  it('AC-4.7 an error without a server message shows "Could not load jobs."', async () => {
    getJobs.mockRejectedValue(new ApiError(0, ''));

    render(<JobBoardPage />);

    expect((await screen.findByRole('alert')).textContent).toBe('Could not load jobs.');
  });

  it('AC-4.7 a reply that is not an array shows "The jobs response was invalid."', async () => {
    getJobs.mockResolvedValue({ jobs: [] });

    render(<JobBoardPage />);

    expect((await screen.findByRole('alert')).textContent).toBe('The jobs response was invalid.');
  });

  it('AC-4.5 the three states are exclusive: loading, error and empty never show together', async () => {
    getJobs.mockRejectedValue(new ApiError(500, 'Down'));

    render(<JobBoardPage />);

    await screen.findByText('Down');
    expect(screen.queryByText('Loading jobs...')).toBeNull();
    expect(screen.queryByText('No jobs match the selected filters.')).toBeNull();
  });

  it('isJobBoardRows accepts valid rows and rejects missing fields, wrong types and unknown status', () => {
    expect(isJobBoardRows([])).toBe(true);
    expect(isJobBoardRows(jobs)).toBe(true);
    expect(isJobBoardRows(null)).toBe(false);
    expect(isJobBoardRows([null])).toBe(false);
    expect(isJobBoardRows([{ ...jobs[0], id: '21' }])).toBe(false);
    expect(isJobBoardRows([{ ...jobs[0], technicianName: undefined }])).toBe(false);
    expect(isJobBoardRows([{ ...jobs[0], status: 'UNKNOWN' }])).toBe(false);
  });
});
