import { apiRequest } from './api';

export type Technician = { id: number; name: string; region: string };
export type Job = { id: number; technicianId: number; customerName: string; startTime: string; endTime: string; status: string };
export type JobRow = { id: number; customerName: string; technicianName: string; startTime: string; endTime: string; status: string };
export type Part = { id: number; sku: string; name: string; quantityOnHand: number; stock: number; available: number };

export const technicianService = {
  list: () => apiRequest<Technician[]>('/technicians'),
  jobs: (id: number) => apiRequest<Job[]>(`/technicians/${id}/jobs`),
};

export const jobBoardService = {
  list: (date?: string, status?: string) => {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (status) params.set('status', status);
    return apiRequest<JobRow[]>(`/jobs${params.size ? `?${params}` : ''}`);
  },
};

export const schedulingService = {
  book: (technicianId: number, customerName: string, startTime: string, endTime: string) =>
    apiRequest<Job>('/jobs', {
      method: 'POST',
      body: JSON.stringify({ technicianId, customerName, startTime, endTime }),
    }),
};

export const partsService = {
  list: () => apiRequest<Part[]>('/parts'),
  reserve: (jobId: number, requestId: string, items: { partId: number; quantity: number }[]) =>
    apiRequest<unknown>(`/jobs/${jobId}/reservations`, {
      method: 'POST',
      body: JSON.stringify({ requestId, user: 'api', items }),
    }),
  confirm: (id: number) => apiRequest<unknown>(`/reservations/${id}/confirm`, { method: 'POST' }),
  release: (id: number) => apiRequest<unknown>(`/reservations/${id}/release`, { method: 'POST' }),
};
