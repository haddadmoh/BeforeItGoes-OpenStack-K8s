export type EventStatus = 'UPCOMING' | 'ONGOING' | 'FINISHED' | 'CANCELLED' | 'FULL';
export type EventCategory = 'CAMPAIGN' | 'MARKET' | 'WORKSHOP' | 'COLLECTION' | 'OTHER';

export interface Event {
  id: number;
  title: string;
  description: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  locationLabel: string | null;
  startDate: string;   // ISO string from backend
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
  startDate: string;   // ISO format: "2025-06-15T10:00:00"
  endDate: string;
  category: EventCategory;
  maxParticipants: number | null;
}