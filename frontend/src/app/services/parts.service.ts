import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Part, PartReservation } from '../models/part.model';

@Injectable({ providedIn: 'root' })
export class PartsService {

  private readonly baseUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  getParts(): Observable<Part[]> {
    return this.http.get<Part[]>(`${this.baseUrl}/parts`);
  }

  reserve(sku: string, jobId: number, quantity: number): Observable<PartReservation> {
    return this.http.post<PartReservation>(`${this.baseUrl}/parts/${encodeURIComponent(sku)}/reservations`, { jobId, quantity });
  }

  getReservations(): Observable<PartReservation[]> {
    return this.http.get<PartReservation[]>(`${this.baseUrl}/reservations`);
  }

  confirm(id: number): Observable<PartReservation> {
    return this.http.post<PartReservation>(`${this.baseUrl}/reservations/${id}/confirm`, {});
  }

  release(id: number): Observable<PartReservation> {
    return this.http.delete<PartReservation>(`${this.baseUrl}/reservations/${id}`);
  }
}
