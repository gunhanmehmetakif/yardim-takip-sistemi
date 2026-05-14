import api from '../../../services/api';
import type { User } from '../../../types';

export interface UpdateProfilePayload {
  name?: string;
  email?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export async function updateProfile(payload: UpdateProfilePayload): Promise<User> {
  const { data } = await api.patch<{ user: User }>('/users/me', payload);
  return data.user;
}

export async function changePassword(payload: ChangePasswordPayload): Promise<void> {
  await api.patch('/users/me/password', payload);
}
