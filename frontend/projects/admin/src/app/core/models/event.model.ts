export type EventStatus        = 'UPCOMING' | 'ONGOING' | 'FINISHED' | 'CANCELLED' | 'FULL';
export type EventCategory      = 'CAMPAIGN' | 'MARKET' | 'WORKSHOP' | 'COLLECTION' | 'OTHER';
export type ParticipationStatus = 'REGISTERED' | 'ATTENDED' | 'CANCELLED';

export interface Event {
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
  createdAt: string;
  updatedAt: string;
  organizer: {
    id: number;
    fullName: string;
    email: string;
  };
}

export interface EventRequestDto {
  title: string;
  description: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  locationLabel: string | null;
  startDate: string;
  endDate: string;
  category: EventCategory;
  maxParticipants: number | null;
}

export interface Participation {
  id: number;
  status: ParticipationStatus;
  registeredAt: string;
  cancelledAt: string | null;
  qrToken: string | null;
  qrUsed: boolean;
  event: Event;
  user: {
    id: number;
    fullName: string;
    email: string;
  };
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;      // current page
  size: number;
}

// ─── Stats DTOs ──────────────────────────────────────
export interface ParticipationStats {
  totalRegistrations: number;
  activeRegistrations: number;
  attendedCount: number;
  attendanceRate: number;  // 0-100, 1 decimal
}

export interface EventsStats {
  totalEvents: number;
  activeEvents: number;
  eventsThisMonth: number;
}

export interface UpcomingEvent {
  id: number;
  title: string;
  startDate: string;
  endDate: string;
  status: EventStatus;
  category: EventCategory;
  maxParticipants: number | null;
  availableSpots: number | null;
  registeredCount: number;
}