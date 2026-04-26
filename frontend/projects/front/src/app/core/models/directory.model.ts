import { UserRole } from './auth.model';

export interface PublicDirectoryUserDto {
  id: number;
  fullName: string;
  phone: string | null;
  address: string | null;
  city: string | null;
  postalCode: string | null;
  openingTime: string | null;
  closingTime: string | null;
  description: string | null;
  photoUrl: string | null;
  role: Extract<UserRole, 'VENDOR' | 'RECYCLE_PARTNER'>;
}
