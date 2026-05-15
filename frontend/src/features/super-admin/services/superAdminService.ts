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

export interface UpdateUserPayload {
  name?: string;
  role?: Role;
}

export interface ActivityLog {
  id: string;
  actionType: string;
  targetUserId: string;
  targetName: string;
  targetUserCode: string;
  targetRole: string;
  performedById: string;
  performedByName: string;
  performedByCode: string;
  performedByRole: string;
  organizationId: string | null;
  createdAt: string;
}

export interface ListActivityLogResponse {
  logs: ActivityLog[];
  total: number;
  page: number;
  limit: number;
}

export async function listUsers(params: ListUsersParams): Promise<ListUsersResponse> {
  const { data } = await api.get<ListUsersResponse>('/super-admin/users', { params });
  return data;
}

export async function listArchivedUsers(params?: { page?: number; limit?: number; search?: string; organizationId?: string }): Promise<ListUsersResponse> {
  const { data } = await api.get<ListUsersResponse>('/super-admin/users/archived', { params });
  return data;
}

export async function listActivityLog(params?: { page?: number; limit?: number; actionType?: string; organizationId?: string }): Promise<ListActivityLogResponse> {
  const { data } = await api.get<ListActivityLogResponse>('/super-admin/users/activity-log', { params });
  return data;
}

export async function updateUser(id: string, payload: UpdateUserPayload): Promise<User> {
  const { data } = await api.patch<{ user: User }>(`/super-admin/users/${id}`, payload);
  return data.user;
}

export async function deleteUser(id: string): Promise<void> {
  await api.delete(`/super-admin/users/${id}`);
}

export async function restoreUser(id: string): Promise<void> {
  await api.patch(`/super-admin/users/${id}/restore`);
}

export async function toggleActivation(id: string): Promise<User> {
  const { data } = await api.patch<{ user: User }>(`/super-admin/users/${id}/activate`);
  return data.user;
}
