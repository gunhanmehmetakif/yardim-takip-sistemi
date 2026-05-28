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
import KurumAyarlariPage from '../features/org-admin/KurumAyarlariPage';
import IhtiyacSahipleriPage from '../features/ihtiyac-sahibi/IhtiyacSahipleriPage';
import IhtiyaclarPage from '../features/ihtiyaclar/IhtiyaclarPage';
import YardimlarPage from '../features/yardimlar/YardimlarPage';
import IhtiyacSahibiDetailPage from '../features/ihtiyac-sahibi/IhtiyacSahibiDetailPage';
import YardimKalemleriPage from '../features/ihtiyac-sahibi/YardimKalemleriPage';
import OnBasvuruListPage from '../features/on-basvuru/OnBasvuruListPage';
import OnBasvuruDetailPage from '../features/on-basvuru/OnBasvuruDetailPage';
import ZiyaretlerPage from '../features/ziyaretler/ZiyaretlerPage';
import LoginPage from '../features/auth/components/LoginPage';
import ProtectedRoute from '../features/auth/components/ProtectedRoute';
import RoleGuard from '../features/auth/components/RoleGuard';
import PermissionGuard from '../features/auth/components/PermissionGuard';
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
          {
            element: <PermissionGuard page="ihtiyac-sahibi" />,
            children: [
              { path: '/ihtiyac-sahipleri', element: <IhtiyacSahipleriPage /> },
              { path: '/ihtiyac-sahipleri/:id', element: <IhtiyacSahibiDetailPage /> },
            ],
          },
          {
            element: <PermissionGuard page="on-basvuru" />,
            children: [
              { path: '/on-basvuru', element: <OnBasvuruListPage /> },
              { path: '/on-basvuru/:id', element: <OnBasvuruDetailPage /> },
            ],
          },
          {
            element: <PermissionGuard page="ihtiyaclar" />,
            children: [
              { path: '/ihtiyaclar', element: <IhtiyaclarPage /> },
            ],
          },
          {
            element: <PermissionGuard page="yardimlar" />,
            children: [
              { path: '/yardimlar', element: <YardimlarPage /> },
            ],
          },
          {
            element: <PermissionGuard page="ziyaretler" />,
            children: [
              { path: '/ziyaretler', element: <ZiyaretlerPage /> },
            ],
          },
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
              { path: '/org-admin/ihtiyac-sahipleri', element: <IhtiyacSahipleriPage /> },
              { path: '/org-admin/ihtiyac-sahipleri/:id', element: <IhtiyacSahibiDetailPage /> },
              { path: '/org-admin/on-basvuru', element: <OnBasvuruListPage /> },
              { path: '/org-admin/on-basvuru/:id', element: <OnBasvuruDetailPage /> },
              { path: '/org-admin/ayarlar', element: <KurumAyarlariPage /> },
              { path: '/org-admin/yardim-kalemleri', element: <YardimKalemleriPage /> },
              { path: '/org-admin/users', element: <OrgUsersPage /> },
              { path: '/org-admin/activity-log', element: <OrgActivityLogPage /> },
              { path: '/org-admin/ihtiyaclar', element: <IhtiyaclarPage /> },
              { path: '/org-admin/yardimlar', element: <YardimlarPage /> },
              { path: '/org-admin/ziyaretler', element: <ZiyaretlerPage /> },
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
