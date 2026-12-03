import { Component, OnInit } from '@angular/core';
import { Part, PartReservation } from '../models/part.model';
import { PartsService } from '../services/parts.service';

@Component({
  selector: 'app-parts-reservation',
  templateUrl: './parts-reservation.component.html',
  styleUrls: ['./parts-reservation.component.css']
})
export class PartsReservationComponent implements OnInit {

  parts: Part[] = [];
  reservations: PartReservation[] = [];

  jobId: number | null = null;
  sku: string | null = null;
  quantity = 1;

  errorMessage = '';
  infoMessage = '';

  constructor(private partsService: PartsService) {}

  ngOnInit(): void {
    this.loadParts();
    this.loadReservations();
  }

  loadParts(): void {
    this.partsService.getParts().subscribe({
      next: parts => this.parts = parts,
      error: err => this.showError(err, 'Could not load parts. Is the backend running?')
    });
  }

  reserve(): void {
    if (this.jobId === null || this.sku === null) {
      this.errorMessage = 'Fill in job ID and part.';
      return;
    }
    this.clearMessages();
    this.partsService.reserve(this.sku, this.jobId, this.quantity).subscribe({
      next: reservation => {
        this.infoMessage = `Reserved ${reservation.quantity} x ${reservation.sku} for job ${reservation.jobId}.`;
        this.loadParts();
        this.loadReservations();
      },
      error: err => this.showError(err, 'Could not reserve this part.')
    });
  }

  loadReservations(): void {
    this.partsService.getReservations().subscribe({
      next: reservations => this.reservations = reservations,
      error: err => this.showError(err, 'Could not load reservations.')
    });
  }

  confirm(reservation: PartReservation): void {
    this.clearMessages();
    this.partsService.confirm(reservation.id).subscribe({
      next: confirmed => {
        this.infoMessage = `Confirmed reservation ${confirmed.id} (${confirmed.quantity} x ${confirmed.sku}).`;
        this.loadParts();
        this.loadReservations();
      },
      error: err => {
        this.showError(err, 'Could not confirm this reservation.');
        this.loadParts();
        this.loadReservations();
      }
    });
  }

  release(reservation: PartReservation): void {
    if (!confirm(`Release reservation ${reservation.id} (${reservation.quantity} x ${reservation.sku} for job ${reservation.jobId})?`)) {
      return;
    }
    this.clearMessages();
    this.partsService.release(reservation.id).subscribe({
      next: released => {
        this.infoMessage = `Released ${released.quantity} x ${released.sku} (reservation ${released.id}).`;
        this.loadParts();
        this.loadReservations();
      },
      error: err => {
        this.showError(err, 'Could not release this reservation.');
        this.loadParts();
        this.loadReservations();
      }
    });
  }

  private showError(err: any, fallback: string): void {
    this.errorMessage = err?.error?.message || fallback;
  }

  private clearMessages(): void {
    this.errorMessage = '';
    this.infoMessage = '';
  }
}
