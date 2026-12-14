import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Job } from '../models/job.model';
import type { Technician } from '../models/technician.model';
import { ApiClient, ApiError } from '../services/ApiClient';
import { TechnicianCalendar } from './TechnicianCalendar';

const technicians: Technician[] = [
  { id: 1, name: 'Jordan Reyes', region: 'North' },
  { id: 2, name: 'Priya Nair', region: 'South' }
];

function job(id: number, startTime: string, status: Job['status'] = 'SCHEDULED'): Job {
  return { id, technicianId: 1, customerName: `Customer ${id}`, startTime, endTime: startTime.replace('T09', 'T10'), status };
}

function setup(jobs: Job[] = []) {
  vi.spyOn(ApiClient, 'getTechnicians').mockResolvedValue(technicians);
  const getJobs = vi.spyOn(ApiClient, 'getJobsForTechnician').mockResolvedValue(jobs);
  return { getJobs };
}

function typeInto(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

describe('TechnicianCalendar', () => {
  it('AC-1.4 lists technicians as buttons with the first letter and "name (region)" and selects the first', async () => {
    const { getJobs } = setup();
    const { container } = render(<TechnicianCalendar />);

    const buttons = await screen.findAllByRole('button', { name: /\(/ });
    expect(buttons.map(b => b.textContent)).toEqual(['JJordan Reyes (North)', 'PPriya Nair (South)']);
    expect(container.querySelectorAll('.avatar')[0].textContent).toBe('J');

    await waitFor(() => expect(buttons[0]).toHaveClass('chip', 'active'));
    expect(buttons[1]).not.toHaveClass('active');
    expect(getJobs).toHaveBeenCalledWith(1);

    fireEvent.click(buttons[1]);
    expect(buttons[1]).toHaveClass('active');
    expect(buttons[0]).not.toHaveClass('active');
    expect(getJobs).toHaveBeenLastCalledWith(2);
  });

  it('AC-1.5 shows jobs sorted ascending by start text with status pills', async () => {
    setup([job(3, '2026-07-10T14:00:00'), job(1, '2026-07-10T09:00:00', 'COMPLETED'), job(2, '2026-07-10T11:30:00')]);
    const { container } = render(<TechnicianCalendar />);

    await screen.findByText('Customer 1');
    const rows = Array.from(container.querySelectorAll('tbody tr')).map(r => r.querySelector('td')?.textContent);
    expect(rows).toEqual(['Customer 1', 'Customer 2', 'Customer 3']);
    expect(Array.from(container.querySelectorAll('th')).map(h => h.textContent)).toEqual(['Customer', 'Start', 'End', 'Status']);
    expect(container.querySelector('.pill')?.className).toBe('pill pill-completed');
    expect(container.querySelectorAll('td.mono')[0].textContent).toBe('2026-07-10T09:00:00');
  });

  it('AC-1.5 shows "No jobs scheduled yet." when the technician has no jobs', async () => {
    setup([]);
    const { container } = render(<TechnicianCalendar />);

    expect(await screen.findByText('No jobs scheduled yet.')).toBeInTheDocument();
    expect(container.querySelector('table')).toBeNull();
  });

  it('AC-1.8 a failed technician load shows nothing and no message', async () => {
    const getTechs = vi.spyOn(ApiClient, 'getTechnicians').mockRejectedValue(new ApiError(0, ''));
    const { container } = render(<TechnicianCalendar />);

    await waitFor(() => expect(getTechs).toHaveBeenCalled());
    await Promise.resolve();
    expect(screen.getByRole('heading', { name: 'Technicians' })).toBeInTheDocument();
    expect(container.querySelectorAll('.chip')).toHaveLength(0);
    expect(container.querySelector('.error')).toBeNull();
    expect(screen.queryByText('Scheduled jobs')).toBeNull();
  });

  it('AC-1.8 a failed job load shows nothing and no message', async () => {
    vi.spyOn(ApiClient, 'getTechnicians').mockResolvedValue(technicians);
    const getJobs = vi.spyOn(ApiClient, 'getJobsForTechnician').mockRejectedValue(new ApiError(500, 'boom'));
    const { container } = render(<TechnicianCalendar />);

    await waitFor(() => expect(getJobs).toHaveBeenCalled());
    await screen.findByText('No jobs scheduled yet.');
    expect(container.querySelector('.error')).toBeNull();
    expect(screen.queryByText('boom')).toBeNull();
  });

  it('AC-2.4 empty fields show the fill-in message and call nothing', async () => {
    setup();
    const book = vi.spyOn(ApiClient, 'bookJob');
    render(<TechnicianCalendar />);
    await screen.findByText('No jobs scheduled yet.');

    typeInto('Customer name', 'Acme');
    fireEvent.click(screen.getByRole('button', { name: 'Book job' }));

    expect(screen.getByText('Fill in customer name, start time, and end time.')).toHaveClass('error');
    expect(book).not.toHaveBeenCalled();
  });

  it('AC-2.5 a successful booking sends the picker strings unchanged, clears the fields and reloads', async () => {
    const { getJobs } = setup();
    const book = vi.spyOn(ApiClient, 'bookJob').mockResolvedValue(job(9, '2026-07-10T12:00:00'));
    render(<TechnicianCalendar />);
    await screen.findByText('No jobs scheduled yet.');
    getJobs.mockClear();

    typeInto('Customer name', 'Acme');
    typeInto('Start time', '2026-07-10T12:00');
    typeInto('End time', '2026-07-10T13:00');
    fireEvent.click(screen.getByRole('button', { name: 'Book job' }));

    await waitFor(() => expect(getJobs).toHaveBeenCalledWith(1));
    expect(book).toHaveBeenCalledWith({ technicianId: 1, customerName: 'Acme', startTime: '2026-07-10T12:00', endTime: '2026-07-10T13:00' });
    expect(screen.getByLabelText('Customer name')).toHaveValue('');
    expect(screen.getByLabelText('Start time')).toHaveValue('');
    expect(screen.getByLabelText('End time')).toHaveValue('');
    expect(document.querySelector('.error')).toBeNull();
  });

  it('AC-2.7 a 409 conflict message is shown as received and the fields keep their values', async () => {
    setup();
    const conflict = 'Technician Jordan Reyes already has a job 09:00-11:00, including a 45-minute travel buffer';
    vi.spyOn(ApiClient, 'bookJob').mockRejectedValue(new ApiError(409, conflict));
    render(<TechnicianCalendar />);
    await screen.findByText('No jobs scheduled yet.');

    typeInto('Customer name', 'Acme');
    typeInto('Start time', '2026-07-10T10:00');
    typeInto('End time', '2026-07-10T11:00');
    fireEvent.click(screen.getByRole('button', { name: 'Book job' }));

    expect(await screen.findByText(conflict)).toHaveClass('error');
    expect(screen.getByLabelText('Customer name')).toHaveValue('Acme');
  });

  it('AC-2.8 an error without a message shows "Could not book this job."', async () => {
    setup();
    vi.spyOn(ApiClient, 'bookJob').mockRejectedValue(new ApiError(500, ''));
    render(<TechnicianCalendar />);
    await screen.findByText('No jobs scheduled yet.');

    typeInto('Customer name', 'Acme');
    typeInto('Start time', '2026-07-10T10:00');
    typeInto('End time', '2026-07-10T11:00');
    fireEvent.click(screen.getByRole('button', { name: 'Book job' }));

    expect(await screen.findByText('Could not book this job.')).toBeInTheDocument();
  });

  it('selecting another technician clears the message', async () => {
    setup();
    render(<TechnicianCalendar />);
    await screen.findByText('No jobs scheduled yet.');
    fireEvent.click(screen.getByRole('button', { name: 'Book job' }));
    expect(screen.getByText('Fill in customer name, start time, and end time.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Priya Nair/ }));
    expect(screen.queryByText('Fill in customer name, start time, and end time.')).toBeNull();
  });
});
