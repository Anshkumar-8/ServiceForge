import type { JobBoardRow } from '../models/job-board.model';

// Ported from the legacy job-board.component.ts shape check (AC-4.7): an array in which every
// element is an object with the six fields and a known status.
export function isJobBoardRows(value: unknown): value is JobBoardRow[] {
  const statuses = ['SCHEDULED', 'COMPLETED', 'CANCELLED'];
  return Array.isArray(value) && value.every((row: unknown) => {
    if (row === null || typeof row !== 'object') {
      return false;
    }
    return 'id' in row &&
      typeof row.id === 'number' &&
      'customerName' in row &&
      typeof row.customerName === 'string' &&
      'technicianName' in row &&
      typeof row.technicianName === 'string' &&
      'startTime' in row &&
      typeof row.startTime === 'string' &&
      'endTime' in row &&
      typeof row.endTime === 'string' &&
      'status' in row &&
      typeof row.status === 'string' &&
      statuses.includes(row.status);
  });
}
