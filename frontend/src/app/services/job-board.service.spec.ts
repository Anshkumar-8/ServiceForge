import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { environment } from '../../environments/environment';
import { JobBoardRow } from '../models/job-board.model';
import { JobBoardService } from './job-board.service';

describe('JobBoardService', () => {
  let service: JobBoardService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [JobBoardService]
    });
    service = TestBed.inject(JobBoardService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('AC12 reads the configured API base URL with date/status query parameters using GET', () => {
    let response: JobBoardRow[] | undefined;
    service.getJobs('2026-07-10', 'COMPLETED').subscribe(rows => response = rows);

    const request = httpMock.expectOne(
      `${environment.apiBaseUrl}/jobs?date=2026-07-10&status=COMPLETED`
    );
    expect(request.request.method).toBe('GET');
    request.flush([]);

    expect(response).toEqual([]);
  });

  it('AC12 requests all jobs without filter parameters when filters are cleared', () => {
    service.getJobs(undefined, 'ALL').subscribe();

    const request = httpMock.expectOne(`${environment.apiBaseUrl}/jobs`);
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });
});
