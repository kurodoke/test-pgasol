import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { EmployeesPage } from '@/pages/EmployeesPage';
import { DepartmentsPage } from '@/pages/DepartmentsPage';
import { SpendingsPage } from '@/pages/SpendingsPage';
import { ReportPage } from '@/pages/ReportPage';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { Toaster } from '@/components/ui/sonner';

function App() {
  const token = useAuthStore((s) => s.token);

  return (
    <>
      <Routes>
        <Route
          path="/login"
          element={token ? <Navigate to="/dashboard" replace /> : <LoginPage />}
        />
        <Route
          path="/dashboard"
          element={<ProtectedRoute><DashboardPage /></ProtectedRoute>}
        />
        <Route
          path="/employees"
          element={<ProtectedRoute><EmployeesPage /></ProtectedRoute>}
        />
        <Route
          path="/departments"
          element={<ProtectedRoute><DepartmentsPage /></ProtectedRoute>}
        />
        <Route
          path="/spendings"
          element={<ProtectedRoute><SpendingsPage /></ProtectedRoute>}
        />
        <Route
          path="/reports"
          element={<ProtectedRoute><ReportPage /></ProtectedRoute>}
        />
        {/* Default: redirect to dashboard or login */}
        <Route
          path="*"
          element={<Navigate to={token ? '/dashboard' : '/login'} replace />}
        />
      </Routes>

      <Toaster richColors position="bottom-right" />
    </>
  );
}

export default App;
