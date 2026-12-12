import { Component, OnInit } from '@angular/core';
import { JobBoardRow } from '../models/job-board.model';
import { JobBoardService } from '../services/job-board.service';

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

  constructor(private jobBoardService: JobBoardService) {}

  ngOnInit(): void {
    this.loadJobs();
  }

  loadJobs(): void {
    this.loading = true;
    this.errorMessage = '';
    this.jobs = [];
    this.jobBoardService.getJobs(this.dateFilter || undefined, this.statusFilter).subscribe({
      next: jobs => {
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
