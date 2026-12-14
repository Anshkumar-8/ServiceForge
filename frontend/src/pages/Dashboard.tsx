import { useEffect, useState } from 'react';
import { Job, Part, Technician, technicianService, partsService } from '../services/serviceforge';

export default function Dashboard() {
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [technicianId, setTechnicianId] = useState<number>();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [parts, setParts] = useState<Part[]>([]);

  useEffect(() => {
    technicianService.list().then(setTechnicians).catch(() => setTechnicians([]));
    partsService.list().then(setParts).catch(() => setParts([]));
  }, []);

  useEffect(() => {
    if (technicianId) technicianService.jobs(technicianId).then(setJobs).catch(() => setJobs([]));
  }, [technicianId]);

  return (
    <section>
      <h1>Dispatch dashboard</h1>
      <label>Technician
        <select value={technicianId ?? ''} onChange={e => setTechnicianId(Number(e.target.value) || undefined)}>
          <option value="">Select technician</option>
          {technicians.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>
      {technicianId && <div className="grid"><article><h2>Jobs</h2><ul>{jobs.map(j => <li key={j.id}>{j.customerName}: {j.startTime} to {j.endTime}</li>)}</ul></article><article><h2>Parts</h2><ul>{parts.map(p => <li key={p.id}>{p.sku} — available {p.available}</li>)}</ul></article></div>}
    </section>
  );
}
