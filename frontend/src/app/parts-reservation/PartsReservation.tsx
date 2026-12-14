import { useEffect, useState } from 'react';
import type { Part, PartReservation } from '../models/part.model';
import { ApiClient, ApiError } from '../services/ApiClient';
import { levelOf } from './levelOf';
import './PartsReservation.css';

// legacy: err?.error?.message || fallback
function messageOf(err: unknown, fallback: string): string {
  return (err instanceof ApiError && err.message) || fallback;
}

export function PartsReservation() {
  const [parts, setParts] = useState<Part[]>([]);
  const [reservations, setReservations] = useState<PartReservation[]>([]);

  const [jobId, setJobId] = useState<number | null>(null);
  const [sku, setSku] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<number | null>(1);

  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  function loadParts(): void {
    ApiClient.getParts()
      .then(setParts)
      .catch((err: unknown) => setErrorMessage(messageOf(err, 'Could not load parts. Is the backend running?')));
  }

  function loadReservations(): void {
    ApiClient.getReservations()
      .then(setReservations)
      .catch((err: unknown) => setErrorMessage(messageOf(err, 'Could not load reservations.')));
  }

  function reload(): void {
    loadParts();
    loadReservations();
  }

  useEffect(() => {
    reload();
  }, []);

  function clearMessages(): void {
    setErrorMessage('');
    setInfoMessage('');
  }

  function reserve(): void {
    if (jobId === null || sku === null) {
      setErrorMessage('Fill in job ID and part.');
      return;
    }
    clearMessages();
    ApiClient.reserve(sku, jobId, quantity).then(reservation => {
      setInfoMessage(`Reserved ${reservation.quantity} x ${reservation.sku} for job ${reservation.jobId}.`);
      reload();
    }).catch((err: unknown) => setErrorMessage(messageOf(err, 'Could not reserve this part.')));
  }

  function confirmReservation(reservation: PartReservation): void {
    clearMessages();
    ApiClient.confirm(reservation.id).then(confirmed => {
      // ADR-012 (T-04, replicate): any 200 answer reads "Confirmed", even when the critic
      // rejected the confirmation and the answer status is REJECTED. Same as the legacy.
      setInfoMessage(`Confirmed reservation ${confirmed.id} (${confirmed.quantity} x ${confirmed.sku}).`);
      reload();
    }).catch((err: unknown) => {
      setErrorMessage(messageOf(err, 'Could not confirm this reservation.'));
      reload();
    });
  }

  function release(reservation: PartReservation): void {
    if (!window.confirm(`Release reservation ${reservation.id} (${reservation.quantity} x ${reservation.sku} for job ${reservation.jobId})?`)) {
      return;
    }
    clearMessages();
    ApiClient.release(reservation.id).then(released => {
      setInfoMessage(`Released ${released.quantity} x ${released.sku} (reservation ${released.id}).`);
      reload();
    }).catch((err: unknown) => {
      setErrorMessage(messageOf(err, 'Could not release this reservation.'));
      reload();
    });
  }

  return (
    <div className="card">
      <h2>Parts stock</h2>
      {parts.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>SKU</th><th>Part</th><th className="num">On hand</th><th className="num">Available</th><th>Level</th></tr>
            </thead>
            <tbody>
              {parts.map(part => {
                const level = levelOf(part.available);
                const width = part.quantityOnHand > 0 ? (part.available / part.quantityOnHand) * 100 : 0;
                return (
                  <tr key={part.sku}>
                    <td className="mono">{part.sku}</td>
                    <td>{part.name}</td>
                    <td className="num">{part.quantityOnHand}</td>
                    <td className="num"><strong>{part.available}</strong></td>
                    <td className="level-cell">
                      <div className={`level${level.low ? ' low' : ''}${level.out ? ' out' : ''}`}>
                        <span className="level-fill" style={{ width: `${width}%` }}></span>
                      </div>
                      {level.tag !== null && <span className="level-tag">{level.tag}</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {parts.length === 0 && <p className="empty">No parts loaded.</p>}

      <h3>Reserve a part for a job</h3>
      <div className="form-grid">
        <label>
          Job ID
          <input type="number" value={jobId ?? ''} name="jobId" min="1"
                 onChange={e => setJobId(e.target.value === '' ? null : Number(e.target.value))} />
        </label>
        <label>
          Part
          {/* The blank option shows while nothing is chosen, as the legacy select did (its model starts null). */}
          <select value={sku ?? ''} name="sku" onChange={e => setSku(e.target.value)}>
            <option value="" disabled hidden></option>
            {parts.map(part => (
              <option key={part.sku} value={part.sku}>{part.name} ({part.available} available)</option>
            ))}
          </select>
        </label>
        <label>
          Quantity
          <input type="number" value={quantity ?? ''} name="quantity" min="1"
                 onChange={e => setQuantity(e.target.value === '' ? null : Number(e.target.value))} />
        </label>
      </div>
      <div className="form-actions">
        <button className="btn-primary" onClick={reserve}>Reserve</button>
      </div>
      {errorMessage && <p className="error">{errorMessage}</p>}
      {infoMessage && <p className="info">{infoMessage}</p>}

      <h3>Current reservations</h3>
      {reservations.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>ID</th><th>Job</th><th>Part</th><th className="num">Quantity</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {reservations.map(reservation => (
                <tr key={reservation.id}>
                  <td>{reservation.id}</td>
                  <td>{reservation.jobId}</td>
                  <td className="mono">{reservation.sku}</td>
                  <td className="num">{reservation.quantity}</td>
                  <td><span className={`pill pill-${(reservation.status || 'held').toLowerCase()}`}>{reservation.status}</span></td>
                  <td>
                    <div className="row-actions">
                      {reservation.status === 'HELD' && (
                        <button className="btn-success" onClick={() => confirmReservation(reservation)}>Confirm</button>
                      )}
                      <button className="btn-danger" onClick={() => release(reservation)}>Release</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {reservations.length === 0 && <p className="empty">No reservations.</p>}
    </div>
  );
}
