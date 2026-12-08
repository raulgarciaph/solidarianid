import { Metadata } from '@grpc/grpc-js';
import { Observable } from 'rxjs';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AdminProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  isActive: boolean;
}

export interface LoginResponse {
  accessToken: string;
  user: AdminProfile;
}

export interface AdminServiceClient {
  login(data: LoginRequest, metadata?: Metadata): Observable<LoginResponse>;
}
