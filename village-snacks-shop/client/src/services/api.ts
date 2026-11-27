// src/services/api.ts - HTTP Request Helper with JWT token injection

const API_BASE = '/api';

export function getAuthToken(): string | null {
  return localStorage.getItem('vss_token');
}

export function setAuthToken(token: string): void {
  localStorage.setItem('vss_token', token);
}

export function clearAuth(): void {
  localStorage.removeItem('vss_token');
  localStorage.removeItem('vss_user');
}

export async function apiRequest<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }

  return data;
}
