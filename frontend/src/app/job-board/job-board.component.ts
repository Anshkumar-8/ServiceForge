import { Component, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { JobBoardRow } from '../models/job-board.model';
import { JobBoardService } from '../services/job-board.service';

function isJobBoardRows(value: unknown): value is JobBoardRow[] {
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

@Component({
  selector: 'app-job-board',
  templateUrl: './job-board.component.html',
  styleUrls: ['./job-board.component.css']
})
export class JobBoardComponent implements OnInit {
  jobs: JobBoardRow[] = [];
  dateFilter = '';
  statusFilter = 'ALL';
  loading = false;
  errorMessage = '';
  private currentRequest?: Subscription;

  constructor(private jobBoardService: JobBoardService) {}

  ngOnInit(): void {
    this.loadJobs();
  }

  loadJobs(): void {
    this.currentRequest?.unsubscribe();
    this.loading = true;
    this.errorMessage = '';
    this.jobs = [];
    this.currentRequest = this.jobBoardService.getJobs(this.dateFilter || undefined, this.statusFilter).subscribe({
      next: (response: unknown) => {
        if (!isJobBoardRows(response)) {
          this.errorMessage = 'The jobs response was invalid.';
          this.loading = false;
          return;
        }
        const jobs = response;
        this.jobs = jobs;
        this.loading = false;
      },
      error: err => {
        this.loading = false;
        this.errorMessage = err?.error?.message || 'Could not load jobs.';
      }
    });
  }
}
