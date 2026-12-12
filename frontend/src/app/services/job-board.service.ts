import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { JobBoardRow } from '../models/job-board.model';

@Injectable({ providedIn: 'root' })
export class JobBoardService {
  private readonly baseUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  getJobs(date?: string, status?: string): Observable<JobBoardRow[]> {
    let params = new HttpParams();
    if (date) {
      params = params.set('date', date);
    }
    if (status && status !== 'ALL') {
      params = params.set('status', status);
    }
    return this.http.get<JobBoardRow[]>(`${this.baseUrl}/jobs`, { params });
  }
}
