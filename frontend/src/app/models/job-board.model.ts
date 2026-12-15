import { JobStatus } from './job.model';

export interface JobBoardRow {
  id: number;
  customerName: string;
  technicianName: string;
  startTime: string;
  endTime: string;
  status: JobStatus;
}
