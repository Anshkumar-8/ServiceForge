import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { API_BASE, ApiClient, ApiError } from './ApiClient';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

describe('ApiClient', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn(() => Promise.resolve(jsonResponse([])));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function lastCall(): { url: string; init: RequestInit } {
    const [url, init] = fetchMock.mock.calls[fetchMock.mock.calls.length - 1] as [string, RequestInit];
    return { url, init };
  }

  it('AC-12.1 the API base is the build-time constant http://localhost:8080/api', () => {
    expect(API_BASE).toBe('http://localhost:8080/api');
  });

  // Ported from job-board.service.spec.ts (AC12, first spec)
  it('AC12 reads the configured API base URL with date/status query parameters using GET', async () => {
    const rows = await ApiClient.getJobs('2026-07-10', 'COMPLETED');

    const { url, init } = lastCall();
    expect(url).toBe(`${API_BASE}/jobs?date=2026-07-10&status=COMPLETED`);
    expect(init.method).toBe('GET');
    expect(rows).toEqual([]);
  });

  // Ported from job-board.service.spec.ts (AC12, second spec)
  it('AC12 requests all jobs without filter parameters when filters are cleared', async () => {
    await ApiClient.getJobs(undefined, 'ALL');

    const { url, init } = lastCall();
    expect(url).toBe(`${API_BASE}/jobs`);
    expect(init.method).toBe('GET');
  });

  it('omits an empty date and sends only the status when the date is empty', async () => {
    await ApiClient.getJobs('', 'SCHEDULED');
    expect(lastCall().url).toBe(`${API_BASE}/jobs?status=SCHEDULED`);
  });

  it('passes an abort signal through to fetch for getJobs only', async () => {
    const controller = new AbortController();
    await ApiClient.getJobs(undefined, 'ALL', controller.signal);
    expect(lastCall().init.signal).toBe(controller.signal);
  });

  it('GET /technicians and GET /technicians/{id}/jobs', async () => {
    await ApiClient.getTechnicians();
    expect(lastCall().url).toBe(`${API_BASE}/technicians`);
    expect(lastCall().init.method).toBe('GET');

    await ApiClient.getJobsForTechnician(7);
    expect(lastCall().url).toBe(`${API_BASE}/technicians/7/jobs`);
  });

  it('POST /jobs sends the booking as JSON', async () => {
    const booking = { technicianId: 1, customerName: 'Acme', startTime: '2026-07-10T09:00', endTime: '2026-07-10T10:00' };
    await ApiClient.bookJob(booking);

    const { url, init } = lastCall();
    expect(url).toBe(`${API_BASE}/jobs`);
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(init.body as string)).toEqual(booking);
  });

  it('GET /parts and GET /reservations carry no query and no body', async () => {
    await ApiClient.getParts();
    expect(lastCall().url).toBe(`${API_BASE}/parts`);
    expect(lastCall().init.body).toBeUndefined();

    await ApiClient.getReservations();
    expect(lastCall().url).toBe(`${API_BASE}/reservations`);
    expect(lastCall().init.body).toBeUndefined();
  });

  it('reserve URL-encodes the sku and sends jobId and quantity', async () => {
    await ApiClient.reserve('A B/1', 3, 2);

    const { url, init } = lastCall();
    expect(url).toBe(`${API_BASE}/parts/A%20B%2F1/reservations`);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual({ jobId: 3, quantity: 2 });
  });

  it('confirm posts an empty JSON object and release sends DELETE without a body', async () => {
    await ApiClient.confirm(5);
    expect(lastCall().url).toBe(`${API_BASE}/reservations/5/confirm`);
    expect(lastCall().init.method).toBe('POST');
    expect(lastCall().init.body).toBe('{}');

    await ApiClient.release(5);
    expect(lastCall().url).toBe(`${API_BASE}/reservations/5`);
    expect(lastCall().init.method).toBe('DELETE');
    expect(lastCall().init.body).toBeUndefined();
  });

  it('a non-2xx answer rejects with ApiError carrying body.message', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Technician is busy' }, 409));

    const error = await ApiClient.bookJob({ technicianId: 1, customerName: 'A', startTime: 's', endTime: 'e' }).catch(e => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(409);
    expect(error.message).toBe('Technician is busy');
  });

  it('a non-2xx answer without a string message gives an empty message so the fallback applies', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'x' }, 500));
    const noMessage = await ApiClient.getParts().catch(e => e);
    expect(noMessage.message).toBe('');

    fetchMock.mockResolvedValueOnce(new Response('not json', { status: 502 }));
    const notJson = await ApiClient.getParts().catch(e => e);
    expect(notJson.message).toBe('');
    expect(notJson.status).toBe(502);
  });

  it('a network failure rejects with ApiError status 0 and an empty message', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const error = await ApiClient.getParts().catch(e => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
    expect(error.message).toBe('');
  });
});
