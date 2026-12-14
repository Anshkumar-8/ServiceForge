import { useEffect, useState } from 'react';
import type { JobBoardRow } from '../models/job-board.model';
import { ApiClient, ApiError } from '../services/ApiClient';
import { isJobBoardRows } from './isJobBoardRows';
import './JobBoardPage.css';

export function JobBoardPage() {
  const [jobs, setJobs] = useState<JobBoardRow[]>([]);
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true); // the legacy set loading in ngOnInit, before its first render
  const [errorMessage, setErrorMessage] = useState('');

  // Loads on start and on every filter change. The cleanup aborts the request in flight, so a new
  // request replaces it and a stale answer can never overwrite a newer one (AC-4.6).
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    setLoading(true);
    setErrorMessage('');
    setJobs([]);
    ApiClient.getJobs(dateFilter || undefined, statusFilter, signal).then(response => {
      if (signal.aborted) {
        return;
      }
      if (!isJobBoardRows(response)) {
        setErrorMessage('The jobs response was invalid.');
        setLoading(false);
        return;
      }
      setJobs(response);
      setLoading(false);
    }).catch((err: unknown) => {
      if (signal.aborted) {
        return;
      }
      setLoading(false);
      setErrorMessage((err instanceof ApiError && err.message) || 'Could not load jobs.');
    });

    return () => controller.abort();
  }, [dateFilter, statusFilter]);

  return (
    <main className="app-shell">
      <section className="job-board" aria-labelledby="job-board-title">
        <div className="section-head">
          <span className="step">5</span>
          <div>
            <p className="kicker">Dispatcher</p>
            <h2 id="job-board-title" className="section-title">Job Board</h2>
          </div>
        </div>

        <div className="card">
          <div className="filters" aria-label="Job filters">
            <label>
              Date
              <input type="date" value={dateFilter} name="dateFilter"
                     onChange={e => setDateFilter(e.target.value)} />
            </label>
            <label>
              Status
              <select value={statusFilter} name="statusFilter"
                      onChange={e => setStatusFilter(e.target.value)}>
                <option value="ALL">All</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </label>
          </div>

          {loading && <p className="loading" role="status">Loading jobs...</p>}
          {errorMessage && <p className="error" role="alert">{errorMessage}</p>}

          {!loading && !errorMessage && jobs.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Customer</th>
                    <th scope="col">Assigned technician</th>
                    <th scope="col">Start</th>
                    <th scope="col">End</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map(job => (
                    <tr key={job.id}>
                      <td>{job.customerName}</td>
                      <td>{job.technicianName}</td>
                      <td className="mono">{job.startTime}</td>
                      <td className="mono">{job.endTime}</td>
                      <td><span className={`pill pill-${job.status.toLowerCase()}`}>{job.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && !errorMessage && jobs.length === 0 && <p className="empty">No jobs match the selected filters.</p>}
        </div>
      </section>
    </main>
  );
}
