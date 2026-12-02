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
        this.reservations.push(reservation);
        this.infoMessage = `Reserved ${reservation.quantity} x ${reservation.sku} for job ${reservation.jobId}.`;
        this.loadParts();
      },
      error: err => this.showError(err, 'Could not reserve this part.')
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
