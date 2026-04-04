import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Event, EventRequestDto } from '../models/event.model';

@Injectable({ providedIn: 'root' })
export class EventApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/Event`;

  getEvents(): Observable<Event[]> {
    return this.http.get<Event[]>(`${this.base}/getEvents`);
  }

  getEventById(id: number): Observable<Event> {
    return this.http.get<Event>(`${this.base}/getEventById/${id}`);
  }

  createEvent(dto: EventRequestDto): Observable<Event> {
    return this.http.post<Event>(`${this.base}/addEvent`, dto);
  }

  // updateEvent still sends the full Event entity as the backend expects it
  updateEvent(event: Event): Observable<Event> {
    return this.http.put<Event>(`${this.base}/updateEvent`, event);
  }

  deleteEvent(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/deleteEventById/${id}`);
  }

  cancelEvent(id: number): Observable<Event> {
    return this.http.put<Event>(`${this.base}/cancelEvent/${id}`, {});
  }
}