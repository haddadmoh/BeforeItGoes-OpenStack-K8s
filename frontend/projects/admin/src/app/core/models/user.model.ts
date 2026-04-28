export type UserRole = 'ADMIN' | 'CLIENT' | 'VENDOR' | 'RECYCLE_PARTNER';
export type UserStatus = 'ACTIVE' | 'BLOCKED' | 'SUSPENDED';

export interface AuthResponseDto {
  userId: number;
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  sessionId: string;
  token: string;
  expiresInMs: number;
  expiresAt: string;
  rememberToken?: string | null;
  photoUrl?: string | null;
}

export interface SignInRequestDto {
  email: string;
  password: string;
}

export interface UserListResponseDto {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string | null;
  blockedAt: string | null;
  lastLoginAt: string | null;
}

export interface UserDetailsResponseDto {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  address: string | null;
  city: string | null;
  postalCode: string | null;
  openingTime: string | null;
  closingTime: string | null;
  description: string | null;
  photoUrl: string | null;
  role: UserRole;
  status: UserStatus;
  failedLoginAttempts: number;
  createdAt: string | null;
  updatedAt: string | null;
  blockedAt: string | null;
  lastLoginAt: string | null;
}

export interface UserProfileResponseDto {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  address: string | null;
  city: string | null;
  postalCode: string | null;
  role: UserRole;
  status: UserStatus;
  createdAt: string | null;
  updatedAt: string | null;
  blockedAt: string | null;
  lastLoginAt: string | null;
}

export interface UserFilters {
  query?: string;
  role?: UserRole | '';
  status?: UserStatus | '';
}

export interface ApiMessageResponse {
  message: string;
}

export interface ApiErrorResponse {
  status: number;
  error: string;
  message?: string;
  fields?: Record<string, string>;
  details?: Record<string, unknown>;
}
