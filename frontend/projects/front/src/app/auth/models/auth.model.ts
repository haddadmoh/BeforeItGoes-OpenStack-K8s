export interface SignInRequest {
  email:    string;
  password: string;
}

export interface SignUpRequest {
  fullName:        string;
  email:           string;
  password:        string;
  confirmPassword: string;
  phone?:          string;
  address?:        string;
  city?:           string;
  postalCode?:     string;
}

export interface AuthResponse {
  userId:      number;
  fullName:    string;
  email:       string;
  role:        'VENDOR' | 'CLIENT' | 'ADMIN';
  status:      string;
  token:       string;
  expiresInMs: number;
  expiresAt:   string;
}