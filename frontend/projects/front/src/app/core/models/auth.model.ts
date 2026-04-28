export type UserRole = 'ADMIN' | 'CLIENT' | 'VENDOR' | 'RECYCLE_PARTNER';
export type UserStatus = 'ACTIVE' | 'BLOCKED' | 'SUSPENDED';
export type AccountType = Exclude<UserRole, 'ADMIN'>;
export type EmailVerificationResult =
  | 'VERIFIED'
  | 'VERIFIED_BLOCKED'
  | 'ALREADY_VERIFIED'
  | 'INVALID_CODE'
  | 'EXPIRED_CODE'
  | 'RESEND_COOLDOWN';
export type PasswordResetTokenStatusResult = 'VALID' | 'INVALID_TOKEN' | 'EXPIRED_TOKEN' | 'USED_TOKEN';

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
  rememberAccount?: boolean;
}

export interface SignUpRequestDto {
  fullName: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  postalCode?: string | null;
  openingTime?: string | null;
  closingTime?: string | null;
  description?: string | null;
  recaptchaToken: string;
  role: AccountType;
  password: string;
  confirmPassword: string;
}

export interface SignUpResponseDto {
  message: string;
}

export interface EmailVerificationResponseDto {
  result: EmailVerificationResult;
  message: string;
}

export interface EmailVerificationCodeRequestDto {
  email: string;
  code: string;
}

export interface ResendVerificationCodeRequestDto {
  email: string;
}

export interface RecaptchaConfigResponseDto {
  siteKey: string;
}

export interface UserProfileResponseDto {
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
  hasLocalPassword: boolean;
  linkedProviders: LinkedAuthProviderDto[];
  faceEnrolled: boolean;
  faceEnrolledAt: string | null;
  faceLastVerifiedAt: string | null;
  faceDisabledAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  blockedAt: string | null;
  lastLoginAt: string | null;
}

export interface LinkedAuthProviderDto {
  provider: string;
  providerEmail: string | null;
  linkedAt: string | null;
  lastLoginAt: string | null;
}

export interface ExternalAuthProviderDto {
  registrationId: string;
  label: string;
  authorizationUrl: string;
}

export interface UserProfileUpdateRequestDto {
  fullName: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  postalCode?: string | null;
  openingTime?: string | null;
  closingTime?: string | null;
  description?: string | null;
  photoUrl?: string | null;
}

export interface ChangePasswordRequestDto {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface FaceVerifyRequestDto {
  email: string;
  imageBase64: string;
}

export interface FaceStatusResponseDto {
  faceEnrolled: boolean;
  faceEnrolledAt: string | null;
  faceLastVerifiedAt: string | null;
  faceDisabledAt: string | null;
}

export interface FaceOperationResponseDto extends FaceStatusResponseDto {
  message: string;
}

export interface ApiMessageResponse {
  message: string;
}

export interface ForgotPasswordRequestDto {
  email: string;
}

export interface ResetPasswordRequestDto {
  token: string;
  password: string;
  confirmPassword: string;
}

export interface PasswordResetTokenStatusResponseDto {
  result: PasswordResetTokenStatusResult;
  message: string;
}

export interface ApiErrorResponse {
  status: number;
  error: string;
  message?: string;
  fields?: Record<string, string>;
  details?: Record<string, unknown>;
}
