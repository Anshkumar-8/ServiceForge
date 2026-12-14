import type { Job, BookJobRequest } from '../models/job.model';
import type { Part, PartReservation } from '../models/part.model';
import type { Technician } from '../models/technician.model';

// Build-time constant (AC-12.1). The legacy value of environment.apiBaseUrl.
export const API_BASE = 'http://localhost:8080/api';

// message is the server's body.message when present, otherwise an empty string so the
// screen's fallback text applies (legacy: err?.error?.message || '<fallback>').
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function messageOf(res: Response): Promise<string> {
  try {
    const body: unknown = await res.json();
    if (body !== null && typeof body === 'object' && 'message' in body && typeof body.message === 'string') {
      return body.message;
    }
  } catch {
    // body is empty or not JSON: no server message
  }
  return '';
}

// The one place in the app that calls HTTP. No timeout and no retry, as in the legacy.
async function request<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const init: RequestInit = { method };
  if (body !== undefined) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify(body);
  }
  if (signal) {
    init.signal = signal;
  }
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, init);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ApiError(0, '');
  }
  if (!res.ok) {
    throw new ApiError(res.status, await messageOf(res));
  }
  return (await res.json()) as T;
}

export const ApiClient = {
  getTechnicians(): Promise<Technician[]> {
    return request('GET', '/technicians');
  },

  getJobsForTechnician(technicianId: number): Promise<Job[]> {
    return request('GET', `/technicians/${technicianId}/jobs`);
  },

  bookJob(bookRequest: BookJobRequest): Promise<Job> {
    return request('POST', '/jobs', bookRequest);
  },

  // status is left out when it is empty or 'ALL'; date is left out when empty.
  // The result is unknown so the screen can run its own shape check (isJobBoardRows).
  getJobs(date?: string, status?: string, signal?: AbortSignal): Promise<unknown> {
    const params = new URLSearchParams();
    if (date) {
      params.set('date', date);
    }
    if (status && status !== 'ALL') {
      params.set('status', status);
    }
    const query = params.toString();
    return request('GET', query ? `/jobs?${query}` : '/jobs', undefined, signal);
  },

  getParts(): Promise<Part[]> {
    return request('GET', '/parts');
  },

  // quantity may be null: the legacy number input yields null when emptied and sends it as is.
  reserve(sku: string, jobId: number, quantity: number | null): Promise<PartReservation> {
    return request('POST', `/parts/${encodeURIComponent(sku)}/reservations`, { jobId, quantity });
  },

  getReservations(): Promise<PartReservation[]> {
    return request('GET', '/reservations');
  },

  confirm(id: number): Promise<PartReservation> {
    return request('POST', `/reservations/${id}/confirm`, {});
  },

  release(id: number): Promise<PartReservation> {
    return request('DELETE', `/reservations/${id}`);
  }
};
