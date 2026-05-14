export type Role = 'SUPER_ADMIN' | 'ORG_ADMIN' | 'ORG_USER';
export type GeoScope = 'NATIONAL' | 'CITY' | 'DISTRICT';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: { users: number };
}

export interface UserPermission {
  page: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

export interface User {
  id: string;
  userCode: string;
  name: string | null;
  role: Role;
  isActive: boolean;
  createdAt: string;
  organizationId?: string | null;
  organization?: Organization;
  scope?: GeoScope;
  il?: string | null;
  ilce?: string | null;
  permissions?: UserPermission[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface ApiError {
  message: string;
  errors?: { field: string; message: string }[];
}
