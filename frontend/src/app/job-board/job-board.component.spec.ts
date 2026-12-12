import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of, Subject, throwError } from 'rxjs';
import { AppComponent } from '../app.component';
import { JobBoardRow } from '../models/job-board.model';
import { JobBoardService } from '../services/job-board.service';
import { JobBoardComponent } from './job-board.component';

@Component({ template: '' })
class RoutePlaceholderComponent {}

describe('JobBoardComponent', () => {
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

  let jobBoardService: jasmine.SpyObj<JobBoardService>;

  beforeEach(async () => {
    jobBoardService = jasmine.createSpyObj<JobBoardService>('JobBoardService', ['getJobs']);
    jobBoardService.getJobs.and.returnValue(of(jobs));

    await TestBed.configureTestingModule({
      declarations: [AppComponent, JobBoardComponent, RoutePlaceholderComponent],
      imports: [
        CommonModule,
        FormsModule,
        RouterTestingModule.withRoutes([
          { path: '', component: RoutePlaceholderComponent },
          { path: 'job-board', component: JobBoardComponent }
        ], { useHash: true })
      ],
      providers: [{ provide: JobBoardService, useValue: jobBoardService }]
    }).compileComponents();
  });

  function createBoard(): ComponentFixture<JobBoardComponent> {
    const fixture = TestBed.createComponent(JobBoardComponent);
    fixture.detectChanges();
    return fixture;
  }

  function triggerChange(element: HTMLInputElement | HTMLSelectElement, value: string): void {
    element.value = value;
    if (element instanceof HTMLInputElement) {
      element.dispatchEvent(new Event('input'));
    }
    element.dispatchEvent(new Event('change'));
  }

  it('AC1 renders the Job Board navigation destination in the application route', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const links = Array.from(fixture.nativeElement.querySelectorAll('nav[aria-label="Main"] a')) as HTMLAnchorElement[];
    const jobBoardLink = links.find(link => link.textContent?.trim() === 'Job Board');

    expect(jobBoardLink).toBeDefined();
    jobBoardLink?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/job-board');
    expect(fixture.nativeElement.querySelector('app-job-board h2')?.textContent).toContain('Job Board');
  });

  it('AC2 renders required job fields in a read-only table', () => {
    const fixture = createBoard();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('table')).not.toBeNull();
    expect(element.querySelector('tbody')?.textContent).toContain('Northwind Clinic');
    expect(element.querySelector('tbody')?.textContent).toContain('Morgan Lee');
    expect(element.querySelector('tbody')?.textContent).toContain('2026-07-10T09:00:00');
    expect(element.querySelector('tbody')?.textContent).toContain('2026-07-10T10:30:00');
    expect(element.querySelector('tbody')?.textContent).toContain('SCHEDULED');
  });

  it('AC3 sends the selected date and restores an unfiltered date when cleared', async () => {
    const fixture = createBoard();
    const dateInput = fixture.nativeElement.querySelector('input[type="date"]') as HTMLInputElement;

    triggerChange(dateInput, '2026-07-10');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(jobBoardService.getJobs.calls.mostRecent().args).toEqual(['2026-07-10', 'ALL']);

    triggerChange(dateInput, '');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(jobBoardService.getJobs.calls.mostRecent().args).toEqual([undefined, 'ALL']);
  });

  it('AC4 sends each selected status and All restores the unfiltered status', async () => {
    const fixture = createBoard();
    const statusSelect = fixture.nativeElement.querySelector('select[name="statusFilter"]') as HTMLSelectElement;

    for (const status of ['SCHEDULED', 'COMPLETED', 'CANCELLED', 'ALL']) {
      triggerChange(statusSelect, status);
      await fixture.whenStable();
      fixture.detectChanges();
      expect(jobBoardService.getJobs.calls.mostRecent().args).toEqual([undefined, status]);
    }
  });

  it('AC5 sends date and status together for a combined filter', async () => {
    const fixture = createBoard();
    const dateInput = fixture.nativeElement.querySelector('input[type="date"]') as HTMLInputElement;
    const statusSelect = fixture.nativeElement.querySelector('select[name="statusFilter"]') as HTMLSelectElement;

    triggerChange(dateInput, '2026-07-10');
    await fixture.whenStable();
    fixture.detectChanges();
    triggerChange(statusSelect, 'COMPLETED');
    await fixture.whenStable();
    fixture.detectChanges();

    expect(jobBoardService.getJobs.calls.mostRecent().args).toEqual(['2026-07-10', 'COMPLETED']);
  });

  it('AC6 shows a loading status while the request is pending without mutation controls', () => {
    const pending = new Subject<JobBoardRow[]>();
    jobBoardService.getJobs.and.returnValue(pending.asObservable());

    const fixture = createBoard();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('[role="status"]')?.textContent).toContain('Loading jobs...');
    expect(element.querySelectorAll('button, [role="button"], [data-action]').length).toBe(0);
    pending.complete();
  });

  it('AC7 displays the specified empty state when no jobs match', () => {
    jobBoardService.getJobs.and.returnValue(of([]));

    const fixture = createBoard();

    expect(fixture.nativeElement.textContent).toContain('No jobs match the selected filters.');
    expect(fixture.nativeElement.querySelector('table')).toBeNull();
  });

  it('AC8 displays API errors and rejects malformed responses without partial rows', () => {
    const fixture = createBoard();
    jobBoardService.getJobs.and.returnValue(throwError(() => ({ error: { message: 'Service unavailable' } })));

    fixture.componentInstance.loadJobs();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('Service unavailable');
    expect(fixture.nativeElement.querySelector('tbody')).toBeNull();

    const malformedRows = [
      jobs[0],
      { ...jobs[0], id: 22, status: 'UNKNOWN' }
    ] as unknown as JobBoardRow[];
    jobBoardService.getJobs.and.returnValue(of(malformedRows));

    fixture.componentInstance.loadJobs();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('response was invalid');
    expect(fixture.nativeElement.querySelector('tbody')).toBeNull();
  });

  it('AC9 exposes no job mutation controls or write-capable board action', () => {
    const fixture = createBoard();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelectorAll('button, [role="button"], [data-action]').length).toBe(0);
    expect(element.querySelectorAll('table a, table input, table select').length).toBe(0);
    expect(jobBoardService.getJobs).toHaveBeenCalledWith(undefined, 'ALL');
  });

  it('AC11 labels filter controls, scopes table headers, and exposes status as text', () => {
    const fixture = createBoard();
    const element = fixture.nativeElement as HTMLElement;
    const dateInput = element.querySelector('input[type="date"]') as HTMLInputElement;
    const statusSelect = element.querySelector('select[name="statusFilter"]') as HTMLSelectElement;

    expect(dateInput.closest('label')?.textContent).toContain('Date');
    expect(statusSelect.closest('label')?.textContent).toContain('Status');
    expect(dateInput.tabIndex).toBe(0);
    expect(statusSelect.tabIndex).toBe(0);
    expect(Array.from(element.querySelectorAll('th')).map(header => header.textContent?.trim())).toEqual([
      'Customer',
      'Assigned technician',
      'Start',
      'End',
      'Status'
    ]);
    expect(Array.from(element.querySelectorAll('th')).every(header => header.getAttribute('scope') === 'col')).toBeTrue();
    expect(element.querySelector('.pill')?.textContent?.trim()).toBe('SCHEDULED');
  });

  it('AC12 obtains rows through the injected job board service', () => {
    const fixture = createBoard();

    expect(TestBed.inject(JobBoardService)).toBe(jobBoardService);
    expect(jobBoardService.getJobs).toHaveBeenCalledWith(undefined, 'ALL');
    expect(fixture.nativeElement.querySelector('tbody')?.textContent).toContain('Northwind Clinic');
  });
});
