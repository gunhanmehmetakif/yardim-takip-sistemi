import api from '../../../services/api';
import { setAccessToken } from '../../../services/api';
import type { User, AuthTokens } from '../../../types';

interface LoginPayload {
  userCode: string;
  password: string;
}

interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/login', payload);
  return data;
}

export async function logout(refreshToken: string): Promise<void> {
  await api.post('/auth/logout', { refreshToken });
}

export async function getMe(): Promise<User> {
  const { data } = await api.get<{ user: User }>('/users/me');
  return data.user;
}

export function saveTokens(tokens: AuthTokens) {
  setAccessToken(tokens.accessToken);
  localStorage.setItem('refreshToken', tokens.refreshToken);
}

export function clearTokens() {
  setAccessToken(null);
  localStorage.removeItem('refreshToken');
}
