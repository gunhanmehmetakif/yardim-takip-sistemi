import api from '../../../services/api';
import type { Organization, User } from '../../../types';

export interface ListOrgsResponse {
  organizations: (Organization & { _count: { users: number } })[];
  total: number;
  page: number;
  limit: number;
}

export async function listOrganizations(params?: { page?: number; search?: string; isActive?: boolean }): Promise<ListOrgsResponse> {
  const { data } = await api.get('/super-admin/organizations', { params });
  return data;
}

export async function createOrganization(payload: { name: string; slug: string }): Promise<Organization> {
  const { data } = await api.post('/super-admin/organizations', payload);
  return data.organization;
}

export async function updateOrganization(id: string, payload: { name?: string; isActive?: boolean }): Promise<Organization> {
  const { data } = await api.patch(`/super-admin/organizations/${id}`, payload);
  return data.organization;
}

export async function deleteOrganization(id: string): Promise<void> {
  await api.delete(`/super-admin/organizations/${id}`);
}

export async function createOrgAdmin(orgId: string, payload: { name: string; password: string }): Promise<User> {
  const { data } = await api.post(`/super-admin/organizations/${orgId}/admins`, payload);
  return data.user;
}

export async function getOrganization(id: string): Promise<Organization & { _count: { users: number }; users: User[] }> {
  const { data } = await api.get(`/super-admin/organizations/${id}`);
  return data.organization;
}

export async function listOrgUsers(orgId: string): Promise<User[]> {
  const { data } = await api.get(`/super-admin/organizations/${orgId}/users`);
  return data.users;
}
