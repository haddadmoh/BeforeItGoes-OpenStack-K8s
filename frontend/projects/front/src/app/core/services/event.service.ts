import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Event {
  id: number;
  title: string;
  description: string;
  location: string;
  startDate: string;
  endDate: string;
  category: string;
  status: string;
  maxParticipants: number;
  organizer?: { id: number; fullName: string; email: string };
}

@Injectable({ providedIn: 'root' })
export class EventService {
  private http = inject(HttpClient);
  private baseUrl = 'http://localhost:8089/backend/Event';

  getEvents(): Observable<Event[]> {
    return this.http.get<Event[]>(`${this.baseUrl}/getEvents`);
  }
}