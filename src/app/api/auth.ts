import { apiRequest } from './client';
import { setAuthToken, clearAuthToken } from './authStorage';
import { User } from '../types';

export interface AuthResponse {
  token: string;
  user: User;
}

export async function login(email: string, password: string) {
  const response = await apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({ email, password }),
  });
  setAuthToken(response.token);
  return response.user;
}

export async function signup(name: string, email: string, password: string) {
  const response = await apiRequest<AuthResponse>('/auth/signup', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({ name, email, password }),
  });
  setAuthToken(response.token);
  return response.user;
}

export async function logout() {
  clearAuthToken();
}

export async function getMe() {
  return apiRequest<User>('/auth/me');
}
