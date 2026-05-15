import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import DashboardPage from '../features/dashboard/DashboardPage';
import SettingsPage from '../features/settings/SettingsPage';
import SuperAdminDashboardPage from '../features/super-admin/SuperAdminDashboardPage';
import UsersPage from '../features/super-admin/UsersPage';
import ActivityLogPage from '../features/super-admin/ActivityLogPage';
import OrganizationsPage from '../features/super-admin/OrganizationsPage';
import OrgDetailPage from '../features/super-admin/OrgDetailPage';
import OrgAdminDashboardPage from '../features/org-admin/OrgAdminDashboardPage';
import OrgUsersPage from '../features/org-admin/OrgUsersPage';
import OrgActivityLogPage from '../features/org-admin/ActivityLogPage';
import LoginPage from '../features/auth/components/LoginPage';
import ProtectedRoute from '../features/auth/components/ProtectedRoute';
import RoleGuard from '../features/auth/components/RoleGuard';
import MainLayout from '../components/shared/layouts/MainLayout';
import SuperAdminLayout from '../components/shared/layouts/SuperAdminLayout';
import OrgAdminLayout from '../components/shared/layouts/OrgAdminLayout';
import NotFoundPage from '../features/errors/NotFoundPage';
import ErrorBoundary from '../components/shared/ErrorBoundary';

const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <MainLayout />,
        children: [
          { path: '/', element: <DashboardPage /> },
          { path: '/settings', element: <SettingsPage /> },
        ],
      },
      {
        element: <RoleGuard role="SUPER_ADMIN" />,
        children: [
          {
            element: <SuperAdminLayout />,
            children: [
              { path: '/super-admin', element: <SuperAdminDashboardPage /> },
              { path: '/super-admin/users', element: <UsersPage /> },
              { path: '/super-admin/activity-log', element: <ActivityLogPage /> },
              { path: '/super-admin/organizations', element: <OrganizationsPage /> },
              { path: '/super-admin/organizations/:id', element: <OrgDetailPage /> },
            ],
          },
        ],
      },
      {
        element: <RoleGuard role="ORG_ADMIN" />,
        children: [
          {
            element: <OrgAdminLayout />,
            children: [
              { path: '/org-admin', element: <OrgAdminDashboardPage /> },
              { path: '/org-admin/users', element: <OrgUsersPage /> },
              { path: '/org-admin/activity-log', element: <OrgActivityLogPage /> },
            ],
          },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);

export default function AppRouter() {
  return (
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  );
}
