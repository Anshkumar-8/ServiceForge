import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Part, PartReservation } from '../models/part.model';
import { ApiClient, ApiError } from '../services/ApiClient';
import { levelOf } from './levelOf';
import { PartsReservation } from './PartsReservation';

const parts: Part[] = [
  { sku: 'CAP-40UF', name: 'Capacitor 40uF', quantityOnHand: 10, available: 10 },
  { sku: 'FLT-A1', name: 'Filter A1', quantityOnHand: 4, available: 1 },
  { sku: 'THM-STD', name: 'Thermostat', quantityOnHand: 3, available: 0 }
];

function reservation(id: number, status?: string): PartReservation {
  return { id, sku: 'CAP-40UF', jobId: 1, quantity: 2, status };
}

function setup(list: PartReservation[] = [], stock: Part[] = parts) {
  const getParts = vi.spyOn(ApiClient, 'getParts').mockResolvedValue(stock);
  const getReservations = vi.spyOn(ApiClient, 'getReservations').mockResolvedValue(list);
  return { getParts, getReservations };
}

async function fillReserveForm(jobId: string, partLabel: string, quantity?: string) {
  fireEvent.change(screen.getByLabelText('Job ID'), { target: { value: jobId } });
  fireEvent.change(screen.getByLabelText('Part'), { target: { value: partLabel } });
  if (quantity !== undefined) {
    fireEvent.change(screen.getByLabelText('Quantity'), { target: { value: quantity } });
  }
}

describe('PartsReservation', () => {
  it('AC-5.4 shows the stock table with SKU, part, on hand, available and a level bar', async () => {
    setup();
    const { container } = render(<PartsReservation />);

    await screen.findByText('Capacitor 40uF');
    const headers = Array.from(container.querySelectorAll('table')[0].querySelectorAll('th')).map(h => h.textContent);
    expect(headers).toEqual(['SKU', 'Part', 'On hand', 'Available', 'Level']);

    const rows = container.querySelectorAll('table')[0].querySelectorAll('tbody tr');
    expect(rows).toHaveLength(3);
    expect(rows[0].textContent).toContain('CAP-40UF');
    expect(rows[0].querySelector('.level-fill')).toHaveStyle({ width: '100%' });
    expect(rows[1].querySelector('.level-fill')).toHaveStyle({ width: '25%' });
  });

  it('AC-5.4 the level bar is low at 1 or less, "out" at 0 and "last one" at 1', async () => {
    setup();
    const { container } = render(<PartsReservation />);
    await screen.findByText('Filter A1');

    const levels = Array.from(container.querySelectorAll('.level'));
    expect(levels.map(l => l.className)).toEqual(['level', 'level low', 'level low out']);
    expect(Array.from(container.querySelectorAll('.level-tag')).map(t => t.textContent)).toEqual(['last one', 'out']);
  });

  it('AC-5.4 shows "No parts loaded." when the list is empty', async () => {
    const { getParts } = setup([], []);
    render(<PartsReservation />);

    await waitFor(() => expect(getParts).toHaveBeenCalled());
    expect(screen.getByText('No parts loaded.')).toBeInTheDocument();
  });

  it('levelOf rule table', () => {
    expect(levelOf(5)).toEqual({ low: false, out: false, tag: null });
    expect(levelOf(2)).toEqual({ low: false, out: false, tag: null });
    expect(levelOf(1)).toEqual({ low: true, out: false, tag: 'last one' });
    expect(levelOf(0)).toEqual({ low: true, out: true, tag: 'out' });
  });

  it('AC-5.5 loads stock and reservations on start, with no filter on reservations', async () => {
    const { getParts, getReservations } = setup();
    render(<PartsReservation />);

    await waitFor(() => expect(getParts).toHaveBeenCalledTimes(1));
    expect(getReservations).toHaveBeenCalledTimes(1);
    expect(getReservations).toHaveBeenCalledWith();
  });

  it('AC-5.7 a stock load failure shows the server message or the fallback', async () => {
    vi.spyOn(ApiClient, 'getReservations').mockResolvedValue([]);
    const getParts = vi.spyOn(ApiClient, 'getParts').mockRejectedValue(new ApiError(0, ''));
    const { unmount } = render(<PartsReservation />);
    expect(await screen.findByText('Could not load parts. Is the backend running?')).toHaveClass('error');
    unmount();

    getParts.mockRejectedValue(new ApiError(500, 'Stock service down'));
    render(<PartsReservation />);
    expect(await screen.findByText('Stock service down')).toBeInTheDocument();
  });

  it('AC-6.5 without a job id or a part it shows "Fill in job ID and part." and calls nothing', async () => {
    setup();
    const reserve = vi.spyOn(ApiClient, 'reserve');
    render(<PartsReservation />);
    await screen.findByText('Capacitor 40uF');

    fireEvent.click(screen.getByRole('button', { name: 'Reserve' }));
    expect(screen.getByText('Fill in job ID and part.')).toHaveClass('error');

    fireEvent.change(screen.getByLabelText('Job ID'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reserve' }));
    expect(reserve).not.toHaveBeenCalled();
  });

  it('AC-6.5 the part list shows "name (n available)", the blank choice first, and quantity defaults to 1', async () => {
    setup();
    render(<PartsReservation />);
    await screen.findByText('Capacitor 40uF');

    const select = screen.getByLabelText('Part') as HTMLSelectElement;
    expect(Array.from(select.options).map(o => o.textContent)).toEqual([
      '', 'Capacitor 40uF (10 available)', 'Filter A1 (1 available)', 'Thermostat (0 available)'
    ]);
    expect(select.value).toBe('');
    expect(screen.getByLabelText('Quantity')).toHaveValue(1);
    expect(screen.getByLabelText('Job ID')).toHaveAttribute('min', '1');
  });

  it('AC-6.6 a successful reserve shows the text and reloads both lists', async () => {
    const { getParts, getReservations } = setup();
    const reserve = vi.spyOn(ApiClient, 'reserve').mockResolvedValue({ id: 7, sku: 'CAP-40UF', jobId: 3, quantity: 2, status: 'HELD' });
    render(<PartsReservation />);
    await screen.findByText('Capacitor 40uF');

    await fillReserveForm('3', 'CAP-40UF', '2');
    fireEvent.click(screen.getByRole('button', { name: 'Reserve' }));

    expect(await screen.findByText('Reserved 2 x CAP-40UF for job 3.')).toHaveClass('info');
    expect(reserve).toHaveBeenCalledWith('CAP-40UF', 3, 2);
    await waitFor(() => expect(getParts).toHaveBeenCalledTimes(2));
    expect(getReservations).toHaveBeenCalledTimes(2);
  });

  it('AC-6.6 a failed reserve shows the server message, or "Could not reserve this part."', async () => {
    setup();
    const reserve = vi.spyOn(ApiClient, 'reserve').mockRejectedValue(new ApiError(409, 'insufficient stock for THM-STD: requested 1, available 0'));
    render(<PartsReservation />);
    await screen.findByText('Capacitor 40uF');

    await fillReserveForm('3', 'THM-STD');
    fireEvent.click(screen.getByRole('button', { name: 'Reserve' }));
    expect(await screen.findByText('insufficient stock for THM-STD: requested 1, available 0')).toHaveClass('error');

    reserve.mockRejectedValue(new ApiError(500, ''));
    fireEvent.click(screen.getByRole('button', { name: 'Reserve' }));
    expect(await screen.findByText('Could not reserve this part.')).toBeInTheDocument();
  });

  it('AC-8.3 the Confirm button shows only on HELD rows; Release shows on every row', async () => {
    setup([reservation(1, 'HELD'), reservation(2, 'CONFIRMED'), reservation(3, 'REJECTED')]);
    const { container } = render(<PartsReservation />);

    await waitFor(() => expect(container.querySelectorAll('.row-actions')).toHaveLength(3));
    const rows = Array.from(container.querySelectorAll('table')[1].querySelectorAll('tbody tr'));
    expect(rows.map(r => r.querySelectorAll('.btn-success').length)).toEqual([1, 0, 0]);
    expect(rows.map(r => r.querySelectorAll('.btn-danger').length)).toEqual([1, 1, 1]);
    expect(rows.map(r => r.querySelector('.pill')?.className)).toEqual(['pill pill-held', 'pill pill-confirmed', 'pill pill-rejected']);
  });

  it('AC-8.3 a reservation without status gets the held pill class and no Confirm button', async () => {
    setup([reservation(1, undefined)]);
    const { container } = render(<PartsReservation />);

    await waitFor(() => expect(container.querySelector('.pill')).not.toBeNull());
    expect(container.querySelector('.pill')?.className).toBe('pill pill-held');
    expect(container.querySelector('.btn-success')).toBeNull();
  });

  it('AC-8.3 a 200 from confirm reads "Confirmed reservation {id} ({quantity} x {sku})." and reloads both lists', async () => {
    const { getParts, getReservations } = setup([reservation(5, 'HELD')]);
    const confirm = vi.spyOn(ApiClient, 'confirm').mockResolvedValue({ id: 5, sku: 'CAP-40UF', jobId: 1, quantity: 2, status: 'CONFIRMED' });
    render(<PartsReservation />);

    fireEvent.click(await screen.findByRole('button', { name: 'Confirm' }));

    expect(await screen.findByText('Confirmed reservation 5 (2 x CAP-40UF).')).toHaveClass('info');
    expect(confirm).toHaveBeenCalledWith(5);
    await waitFor(() => expect(getParts).toHaveBeenCalledTimes(2));
    expect(getReservations).toHaveBeenCalledTimes(2);
  });

  it('ADR-012 / T-04 (replicate) a 200 from confirm whose status is REJECTED still reads "Confirmed"', async () => {
    setup([reservation(5, 'HELD')]);
    vi.spyOn(ApiClient, 'confirm').mockResolvedValue({ id: 5, sku: 'CAP-40UF', jobId: 1, quantity: 2, status: 'REJECTED' });
    const { container } = render(<PartsReservation />);

    fireEvent.click(await screen.findByRole('button', { name: 'Confirm' }));

    expect(await screen.findByText('Confirmed reservation 5 (2 x CAP-40UF).')).toBeInTheDocument();
    expect(container.querySelector('.error')).toBeNull();
    expect(screen.queryByText(/reject/i)).toBeNull();
  });

  it('AC-8.6 a failed confirm shows the server message or the fallback and still reloads both lists', async () => {
    const { getParts, getReservations } = setup([reservation(5, 'HELD')]);
    const confirm = vi.spyOn(ApiClient, 'confirm').mockRejectedValue(new ApiError(409, 'Reservation is not HELD'));
    render(<PartsReservation />);

    fireEvent.click(await screen.findByRole('button', { name: 'Confirm' }));
    expect(await screen.findByText('Reservation is not HELD')).toHaveClass('error');
    await waitFor(() => expect(getParts).toHaveBeenCalledTimes(2));
    expect(getReservations).toHaveBeenCalledTimes(2);

    confirm.mockRejectedValue(new ApiError(500, ''));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(await screen.findByText('Could not confirm this reservation.')).toBeInTheDocument();
  });

  it('AC-9.3 Release asks window.confirm with the legacy wording; on no it calls nothing', async () => {
    setup([reservation(5, 'HELD')]);
    const release = vi.spyOn(ApiClient, 'release');
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<PartsReservation />);

    fireEvent.click(await screen.findByRole('button', { name: 'Release' }));

    expect(ask).toHaveBeenCalledWith('Release reservation 5 (2 x CAP-40UF for job 1)?');
    expect(release).not.toHaveBeenCalled();
    expect(document.querySelector('.info')).toBeNull();
  });

  it('AC-9.3 on yes it calls DELETE, shows "Released ..." and reloads both lists', async () => {
    const { getParts, getReservations } = setup([reservation(5, 'HELD')]);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const release = vi.spyOn(ApiClient, 'release').mockResolvedValue({ id: 5, sku: 'CAP-40UF', jobId: 1, quantity: 2, status: 'RELEASED' });
    render(<PartsReservation />);

    fireEvent.click(await screen.findByRole('button', { name: 'Release' }));

    expect(await screen.findByText('Released 2 x CAP-40UF (reservation 5).')).toHaveClass('info');
    expect(release).toHaveBeenCalledWith(5);
    await waitFor(() => expect(getParts).toHaveBeenCalledTimes(2));
    expect(getReservations).toHaveBeenCalledTimes(2);
  });

  it('AC-9.5 a failed release shows the server message or the fallback and reloads', async () => {
    const { getParts } = setup([reservation(5, 'HELD')]);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    vi.spyOn(ApiClient, 'release').mockRejectedValue(new ApiError(500, ''));
    render(<PartsReservation />);

    fireEvent.click(await screen.findByRole('button', { name: 'Release' }));

    expect(await screen.findByText('Could not release this reservation.')).toBeInTheDocument();
    await waitFor(() => expect(getParts).toHaveBeenCalledTimes(2));
  });

  it('AC-10.3 shows the reservation columns and "No reservations." when empty', async () => {
    const { getReservations } = setup([]);
    render(<PartsReservation />);

    await waitFor(() => expect(getReservations).toHaveBeenCalled());
    expect(screen.getByText('No reservations.')).toBeInTheDocument();
  });

  it('AC-10.3 renders only ID, Job, Part, Quantity and Status (no user or notes)', async () => {
    const withExtras = { ...reservation(8, 'HELD'), user: 'api', notes: 'secret note' } as PartReservation;
    setup([withExtras]);
    const { container } = render(<PartsReservation />);

    await screen.findByRole('button', { name: 'Confirm' });
    expect(screen.queryByText('secret note')).toBeNull();
    const table = container.querySelectorAll('table')[1];
    expect(Array.from(table.querySelectorAll('th')).map(h => h.textContent)).toEqual(['ID', 'Job', 'Part', 'Quantity', 'Status', '']);
    expect(table.textContent).not.toContain('api');
  });

  it('AC-10.5 a reservations load failure shows the server message or "Could not load reservations."', async () => {
    vi.spyOn(ApiClient, 'getParts').mockResolvedValue([]);
    const getReservations = vi.spyOn(ApiClient, 'getReservations').mockRejectedValue(new ApiError(0, ''));
    const { unmount } = render(<PartsReservation />);
    expect(await screen.findByText('Could not load reservations.')).toBeInTheDocument();
    unmount();

    getReservations.mockRejectedValue(new ApiError(500, 'Ledger unavailable'));
    render(<PartsReservation />);
    expect(await screen.findByText('Ledger unavailable')).toBeInTheDocument();
  });
});
