import { useEffect, useState } from 'react';
import { jobBoardService, JobRow } from '../services/serviceforge';

export default function JobBoard() {
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('');
  const [jobs, setJobs] = useState<JobRow[]>([]);

  useEffect(() => {
    jobBoardService.list(date || undefined, status || undefined).then(setJobs).catch(() => setJobs([]));
  }, [date, status]);

  return (
    <section>
      <h1>Job board</h1>
      <div className="filters">
        <label>Date <input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
        <label>Status <select value={status} onChange={e => setStatus(e.target.value)}><option value="">All</option><option>SCHEDULED</option><option>COMPLETED</option><option>CANCELLED</option></select></label>
      </div>
      <table><thead><tr><th>ID</th><th>Customer</th><th>Technician</th><th>Start</th><th>Status</th></tr></thead>
        <tbody>{jobs.map(j => <tr key={j.id}><td>{j.id}</td><td>{j.customerName}</td><td>{j.technicianName}</td><td>{j.startTime}</td><td>{j.status}</td></tr>)}</tbody>
      </table>
    </section>
  );
}
