import { lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router';
import LanguageProvider from './i18n/LanguageProvider';
import AuthProvider from './context/AuthProvider';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import Verify from './pages/Verify';
import NotFound from './pages/NotFound';

// Doctor and admin pages (and the map library they use) load only when opened,
// so patients on slow phones download less. Layout shows a spinner meanwhile.
const DoctorApply = lazy(() => import('./pages/doctor/DoctorApply'));
const DoctorStatus = lazy(() => import('./pages/doctor/DoctorStatus'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminDoctorReview = lazy(() => import('./pages/admin/AdminDoctorReview'));
const AuditLog = lazy(() => import('./pages/admin/AuditLog'));

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              {/* Public pages */}
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />

              {/* Logged-in users only */}
              <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/verify" element={<Verify />} />
              </Route>

              {/* Doctors only */}
              <Route element={<ProtectedRoute roles={['doctor']} />}>
                <Route path="/doctor/apply" element={<DoctorApply />} />
                <Route path="/doctor/status" element={<DoctorStatus />} />
              </Route>

              {/* Admins only */}
              <Route element={<ProtectedRoute roles={['admin']} />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/doctors/:id" element={<AdminDoctorReview />} />
                <Route path="/admin/audit" element={<AuditLog />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}
