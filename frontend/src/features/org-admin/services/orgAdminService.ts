import api from '../../../services/api';
import type { User, UserPermission, GeoScope } from '../../../types';

export interface ListUsersResponse {
  users: User[];
  total: number;
  page: number;
  limit: number;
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

export interface CreateUserPayload {
  name: string;
  password: string;
  scope: GeoScope;
  il?: string;
  ilce?: string;
}

export async function listOrgUsers(params?: { page?: number; search?: string; isActive?: boolean }): Promise<ListUsersResponse> {
  const { data } = await api.get('/org/users', { params });
  return data;
}

export async function listArchivedOrgUsers(params?: { page?: number; search?: string }): Promise<ListUsersResponse> {
  const { data } = await api.get('/org/users/archived', { params });
  return data;
}

export async function listOrgActivityLog(params?: { page?: number; limit?: number; actionType?: string }): Promise<ListActivityLogResponse> {
  const { data } = await api.get('/org/users/activity-log', { params });
  return data;
}

export async function createOrgUser(payload: CreateUserPayload): Promise<User> {
  const { data } = await api.post('/org/users', payload);
  return data.user;
}

export async function updateOrgUser(id: string, payload: { name?: string; isActive?: boolean; scope?: GeoScope; il?: string; ilce?: string }): Promise<User> {
  const { data } = await api.patch(`/org/users/${id}`, payload);
  return data.user;
}

export async function deleteOrgUser(id: string): Promise<void> {
  await api.delete(`/org/users/${id}`);
}

export async function restoreOrgUser(id: string): Promise<void> {
  await api.patch(`/org/users/${id}/restore`);
}

export async function getUserPermissions(id: string): Promise<UserPermission[]> {
  const { data } = await api.get(`/org/users/${id}/permissions`);
  return data.permissions;
}

export async function updateUserPermissions(id: string, permissions: UserPermission[]): Promise<UserPermission[]> {
  const { data } = await api.put(`/org/users/${id}/permissions`, { permissions });
  return data.permissions;
}
