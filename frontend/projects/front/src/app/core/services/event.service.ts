import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

export type EventStatus   = 'UPCOMING' | 'ONGOING' | 'FINISHED' | 'CANCELLED' | 'FULL';
export type EventCategory = 'CAMPAIGN' | 'MARKET' | 'WORKSHOP' | 'COLLECTION' | 'OTHER';
export type ParticipationStatus = 'REGISTERED' | 'ATTENDED' | 'CANCELLED';

export interface FrontEvent {
  id: number;
  title: string;
  description: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  locationLabel: string | null;
  startDate: string;
  endDate: string;
  category: EventCategory;
  status: EventStatus;
  maxParticipants: number | null;
  availableSpots: number | null;
  organizer: { id: number; fullName: string; email: string };
}

export interface FrontParticipation {
  id: number;
  status: ParticipationStatus;
  registeredAt: string;
  cancelledAt: string | null;
  qrToken: string;
  event: FrontEvent;
}

export interface RegistrationCheck {
  registered: boolean;
  participationId: number;
}

@Injectable({ providedIn: 'root' })
export class EventService {
  private readonly http    = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/Event`;
  private readonly partUrl = `${environment.apiBaseUrl}/EventParticipation`;

  // ── Events ────────────────────────────────────────────
  getEvents(): Observable<FrontEvent[]> {
    return this.http.get<FrontEvent[]>(`${this.baseUrl}/getEvents`);
  }

  // ── Participation ─────────────────────────────────────
  register(eventId: number): Observable<FrontParticipation> {
    return this.http.post<FrontParticipation>(`${this.partUrl}/register/${eventId}`, {});
  }

  checkRegistration(eventId: number): Observable<RegistrationCheck> {
    return this.http.get<RegistrationCheck>(`${this.partUrl}/checkRegistration/${eventId}`);
  }

  getMyParticipations(): Observable<FrontParticipation[]> {
    return this.http.get<FrontParticipation[]>(`${this.partUrl}/myParticipations`);
  }

  cancelParticipation(participationId: number): Observable<FrontParticipation> {
    return this.http.put<FrontParticipation>(`${this.partUrl}/cancelParticipation/${participationId}`, {});
  }

exportIcal(participationId: number): void {
  const url = `${environment.apiBaseUrl}/EventParticipation/exportIcal/${participationId}`;
  const a = document.createElement('a');
  a.href = url;
  a.download = 'event.ics';
  a.click();
}
}