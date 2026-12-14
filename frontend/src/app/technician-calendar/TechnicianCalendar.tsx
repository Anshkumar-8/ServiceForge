import { useEffect, useState } from 'react';
import type { Job } from '../models/job.model';
import type { Technician } from '../models/technician.model';
import { ApiClient, ApiError } from '../services/ApiClient';
import './TechnicianCalendar.css';

// Sorted by the start-time text, ascending, as the legacy did (AC-1.5).
function sortByStartText(jobs: Job[]): Job[] {
  return [...jobs].sort((a, b) => a.startTime.localeCompare(b.startTime));
}

export function TechnicianCalendar() {
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [selectedTechnicianId, setSelectedTechnicianId] = useState<number | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);

  const [newCustomerName, setNewCustomerName] = useState('');
  const [newStartTime, setNewStartTime] = useState('');
  const [newEndTime, setNewEndTime] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // AC-1.8: a failed load of jobs shows nothing and sets no message (empty catch is the replicated legacy behaviour).
  function loadJobsFor(technicianId: number): void {
    ApiClient.getJobsForTechnician(technicianId)
      .then(loaded => setJobs(sortByStartText(loaded)))
      .catch(() => { /* replicated: no error handling */ });
  }

  function selectTechnician(technicianId: number): void {
    setSelectedTechnicianId(technicianId);
    setErrorMessage('');
    loadJobsFor(technicianId);
  }

  useEffect(() => {
    // AC-1.8: a failed load of technicians shows nothing and sets no message.
    ApiClient.getTechnicians()
      .then(loaded => {
        setTechnicians(loaded);
        if (loaded.length > 0) {
          selectTechnician(loaded[0].id);
        }
      })
      .catch(() => { /* replicated: no error handling */ });
  }, []);

  function bookJob(): void {
    if (selectedTechnicianId === null || !newCustomerName || !newStartTime || !newEndTime) {
      setErrorMessage('Fill in customer name, start time, and end time.');
      return;
    }

    setErrorMessage('');
    ApiClient.bookJob({
      technicianId: selectedTechnicianId,
      customerName: newCustomerName,
      startTime: newStartTime,
      endTime: newEndTime
    }).then(() => {
      setNewCustomerName('');
      setNewStartTime('');
      setNewEndTime('');
      loadJobsFor(selectedTechnicianId);
    }).catch((err: unknown) => {
      setErrorMessage((err instanceof ApiError && err.message) || 'Could not book this job.');
    });
  }

  return (
    <>
      <div className="card">
        <h2>Technicians</h2>
        <ul className="chips">
          {technicians.map(tech => (
            <li key={tech.id}>
              <button
                className={tech.id === selectedTechnicianId ? 'chip active' : 'chip'}
                type="button"
                onClick={() => selectTechnician(tech.id)}
              >
                <span className="avatar" aria-hidden="true">{tech.name.charAt(0)}</span>
                <span>{tech.name} ({tech.region})</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {selectedTechnicianId !== null && (
        <div className="card">
          <h3>Scheduled jobs</h3>
          {jobs.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Customer</th><th>Start</th><th>End</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {jobs.map(job => (
                    <tr key={job.id}>
                      <td>{job.customerName}</td>
                      <td className="mono">{job.startTime}</td>
                      <td className="mono">{job.endTime}</td>
                      <td><span className={`pill pill-${job.status.toLowerCase()}`}>{job.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {jobs.length === 0 && <p className="empty">No jobs scheduled yet.</p>}

          <h3>Book a new job</h3>
          <div className="form-grid">
            <label>
              Customer name
              <input type="text" value={newCustomerName} name="customerName"
                     onChange={e => setNewCustomerName(e.target.value)} />
            </label>
            <label>
              Start time
              <input type="datetime-local" value={newStartTime} name="startTime"
                     onChange={e => setNewStartTime(e.target.value)} />
            </label>
            <label>
              End time
              <input type="datetime-local" value={newEndTime} name="endTime"
                     onChange={e => setNewEndTime(e.target.value)} />
            </label>
          </div>
          <div className="form-actions">
            <button className="btn-primary" onClick={bookJob}>Book job</button>
          </div>
          {errorMessage && <p className="error">{errorMessage}</p>}
        </div>
      )}
    </>
  );
}
