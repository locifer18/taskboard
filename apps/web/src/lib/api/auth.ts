import { apiClient } from './client';
import type { RegisterRequest, LoginRequest, AuthResponse } from '@taskboard/core';

export async function registerUser(email: string, password: string): Promise<AuthResponse> {
  return apiClient.post<AuthResponse>('/api/auth/register', {
    email,
    password,
  });
}

export async function loginUser(email: string, password: string): Promise<AuthResponse> {
  return apiClient.post<AuthResponse>('/api/auth/login', {
    email,
    password,
  });
}
