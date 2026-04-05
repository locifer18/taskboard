import { ApiErrorClass } from '@taskboard/core';
import { auth } from '../stores/auth';

export class ApiClient {
  private baseUrl = import.meta.env.PUBLIC_API_BASE_URL || 'http://localhost:3000';
  private token: string | null = null;

  constructor() {
    // Subscribe to auth changes to keep token in sync
    if (typeof window !== 'undefined') {
      auth.subscribe(authState => {
        this.token = authState?.token || null;
      });
      
      // Also try to restore token from localStorage
      const stored = localStorage.getItem('token');
      if (stored) {
        this.token = stored;
      }
    }
  }

  setToken(token: string) {
    this.token = token;
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new ApiErrorClass(
        error.error?.code || 'HTTP_ERROR',
        error.error?.message || `HTTP ${response.status}`,
        error.error?.details
      );
    }

    // Handle 204 No Content
    if (response.status === 204) {
      return undefined as T;
    }

    return response.json();
  }

  async get<T>(path: string): Promise<T> {
    return this.request<T>('GET', path);
  }

  async post<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>('POST', path, body);
  }

  async patch<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>('PATCH', path, body);
  }

  async delete<T>(path: string): Promise<T> {
    return this.request<T>('DELETE', path);
  }
}

export const apiClient = new ApiClient();
