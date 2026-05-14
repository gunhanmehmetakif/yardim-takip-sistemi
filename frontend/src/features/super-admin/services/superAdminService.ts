import api from '../../../services/api';
import type { User, Role } from '../../../types';

export interface ListUsersParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: Role;
  isActive?: boolean;
}

export interface ListUsersResponse {
  users: User[];
  total: number;
  page: number;
  limit: number;
}

export interface CreateUserPayload {
  email: string;
  password: string;
  name?: string;
  role?: Role;
}

export interface UpdateUserPayload {
  name?: string;
  email?: string;
  role?: Role;
}

export async function createUser(payload: CreateUserPayload): Promise<User> {
  const { data } = await api.post<{ user: User }>('/super-admin/users', payload);
  return data.user;
}

export async function listUsers(params: ListUsersParams): Promise<ListUsersResponse> {
  const { data } = await api.get<ListUsersResponse>('/super-admin/users', { params });
  return data;
}

export async function updateUser(id: string, payload: UpdateUserPayload): Promise<User> {
  const { data } = await api.patch<{ user: User }>(`/super-admin/users/${id}`, payload);
  return data.user;
}

export async function deleteUser(id: string): Promise<void> {
  await api.delete(`/super-admin/users/${id}`);
}

export async function toggleActivation(id: string): Promise<User> {
  const { data } = await api.patch<{ user: User }>(`/super-admin/users/${id}/activate`);
  return data.user;
}
