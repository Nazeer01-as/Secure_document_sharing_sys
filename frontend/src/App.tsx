import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';

const LandingPage = lazy(() =>
  import('./pages/Landing/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const LoginPage = lazy(() =>
  import('./pages/Login/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/Register/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/Dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const MyDocumentsPage = lazy(() =>
  import('./pages/MyDocuments/MyDocumentsPage').then((m) => ({ default: m.MyDocumentsPage }))
);
const SharedWithMePage = lazy(() =>
  import('./pages/SharedDocuments/SharedWithMePage').then((m) => ({
    default: m.SharedWithMePage,
  }))
);
const UploadDocumentPage = lazy(() =>
  import('./pages/UploadDocument/UploadDocumentPage').then((m) => ({
    default: m.UploadDocumentPage,
  }))
);
const DocumentViewerPage = lazy(() =>
  import('./pages/DocumentViewer/DocumentViewerPage').then((m) => ({
    default: m.DocumentViewerPage,
  }))
);
const AccessManagementPage = lazy(() =>
  import('./pages/AccessManagement/AccessManagementPage').then((m) => ({
    default: m.AccessManagementPage,
  }))
);
const AuditTrailPage = lazy(() =>
  import('./pages/AuditTrail/AuditTrailPage').then((m) => ({ default: m.AuditTrailPage }))
);
const SecurityEventsPage = lazy(() =>
  import('./pages/SecurityEvents/SecurityEventsPage').then((m) => ({
    default: m.SecurityEventsPage,
  }))
);
const ProfilePage = lazy(() =>
  import('./pages/Profile/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const SettingsPage = lazy(() =>
  import('./pages/Settings/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/Admin/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);

function RouteFallback() {
  return (
    <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
        <p className="text-xs font-semibold text-slate-600">Loading TrustVault module...</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <DashboardPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/documents"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <MyDocumentsPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/shared"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <SharedWithMePage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/upload"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <UploadDocumentPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/documents/:id"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <DocumentViewerPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/documents/:id/audit"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <AuditTrailPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/access"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <AccessManagementPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/audit"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <AuditTrailPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/security-events"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <SecurityEventsPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <ProfilePage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <SettingsPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requireAdminRole>
                  <DashboardLayout>
                    <AdminDashboardPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </ToastProvider>
  );
}
