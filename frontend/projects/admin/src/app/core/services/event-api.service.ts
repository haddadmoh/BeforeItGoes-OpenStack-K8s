import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Event, EventRequestDto, EventsStats, PageResponse, Participation, ParticipationStats, UpcomingEvent } from '../models/event.model';

@Injectable({ providedIn: 'root' })
export class EventApiService {
  private readonly http     = inject(HttpClient);
  private readonly base     = `${environment.apiBaseUrl}/Event`;
  private readonly partBase = `${environment.apiBaseUrl}/EventParticipation`;
  private readonly statsBase = `${environment.apiBaseUrl}/EventStats`;

  // ── Events ────────────────────────────────────────────
  getEventsPaged(
    page: number,
    size: number,
    search: string,
    status: string,
    category: string,
  ): Observable<PageResponse<Event>> {
    const params = new HttpParams()
      .set('page',     page)
      .set('size',     size)
      .set('search',   search)
      .set('status',   status)
      .set('category', category);
    return this.http.get<PageResponse<Event>>(
      `${this.base}/getEventsPaged`, { params }
    );
  }

  getEvents(): Observable<Event[]> {
    return this.http.get<Event[]>(`${this.base}/getEvents`);
  }

  getEventById(id: number): Observable<Event> {
    return this.http.get<Event>(`${this.base}/getEventById/${id}`);
  }

  createEvent(dto: EventRequestDto): Observable<Event> {
    return this.http.post<Event>(`${this.base}/addEvent`, dto);
  }

  updateEvent(event: Event): Observable<Event> {
    return this.http.put<Event>(`${this.base}/updateEvent`, event);
  }

  deleteEvent(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/deleteEventById/${id}`);
  }

  cancelEvent(id: number): Observable<Event> {
    return this.http.put<Event>(`${this.base}/cancelEvent/${id}`, {});
  }

  // ── Participations ────────────────────────────────────
  getParticipationsPaged(
    page: number,
    size: number,
    search: string,
    status: string,
    category: string,
  ): Observable<PageResponse<Participation>> {
    const params = new HttpParams()
      .set('page',     page)
      .set('size',     size)
      .set('search',   search)
      .set('status',   status)
      .set('category', category);
    return this.http.get<PageResponse<Participation>>(
      `${this.partBase}/getParticipationsPaged`, { params }
    );
  }

  markAttended(id: number): Observable<Participation> {
    return this.http.put<Participation>(`${this.partBase}/markAttended/${id}`, {});
  }

  deleteParticipation(id: number): Observable<void> {
    return this.http.delete<void>(`${this.partBase}/deleteParticipationById/${id}`);
  }

    getParticipationStats(): Observable<ParticipationStats> {
    return this.http.get<ParticipationStats>(`${this.statsBase}/getParticipationStats`);
  }

  getEventsStats(): Observable<EventsStats> {
    return this.http.get<EventsStats>(`${this.statsBase}/getEventsStats`);
  }

  getUpcomingEventsWithCounts(): Observable<UpcomingEvent[]> {
    return this.http.get<UpcomingEvent[]>(`${this.statsBase}/getUpcomingEventsWithCounts`);
  }
}