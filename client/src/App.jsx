import { lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router';
import LanguageProvider from './i18n/LanguageProvider';
import ThemeProvider from './theme/ThemeProvider';
import AuthProvider from './context/AuthProvider';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ForgotPassword from './pages/ForgotPassword';
import Dashboard from './pages/Dashboard';
import Verify from './pages/Verify';
import NotFound from './pages/NotFound';

// Pages with maps (and the map library) or for one role load only when opened,
// so patients on slow phones download less. Layout shows a spinner meanwhile.
const FindDoctors = lazy(() => import('./pages/FindDoctors'));
const DoctorProfile = lazy(() => import('./pages/DoctorProfile'));
const FindTests = lazy(() => import('./pages/FindTests'));
const LabProfile = lazy(() => import('./pages/LabProfile'));
const BookLabTest = lazy(() => import('./pages/BookLabTest'));
const BookVisit = lazy(() => import('./pages/BookVisit'));
const MyAppointments = lazy(() => import('./pages/MyAppointments'));
const DoctorAppointments = lazy(() => import('./pages/doctor/DoctorAppointments'));
const DoctorApply = lazy(() => import('./pages/doctor/DoctorApply'));
const DoctorStatus = lazy(() => import('./pages/doctor/DoctorStatus'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminDoctorReview = lazy(() => import('./pages/admin/AdminDoctorReview'));
const AdminLabReview = lazy(() => import('./pages/admin/AdminLabReview'));
const LabApply = lazy(() => import('./pages/lab/LabApply'));
const LabStatus = lazy(() => import('./pages/lab/LabStatus'));
const LabPrices = lazy(() => import('./pages/lab/LabPrices'));
const LabBookings = lazy(() => import('./pages/lab/LabBookings'));
const AuditLog = lazy(() => import('./pages/admin/AuditLog'));
const RateVisit = lazy(() => import('./pages/RateVisit'));
const ReportProblem = lazy(() => import('./pages/ReportProblem'));
const MyComplaints = lazy(() => import('./pages/MyComplaints'));
const DoctorReviews = lazy(() => import('./pages/doctor/DoctorReviews'));
const AdminComplaints = lazy(() => import('./pages/admin/AdminComplaints'));
const AdminComplaintDetail = lazy(() => import('./pages/admin/AdminComplaintDetail'));
const Assistant = lazy(() => import('./pages/Assistant'));
const Feedback = lazy(() => import('./pages/Feedback'));
const AdminFeedback = lazy(() => import('./pages/admin/AdminFeedback'));
const AdminPharmacyReview = lazy(() => import('./pages/admin/AdminPharmacyReview'));
const Medicines = lazy(() => import('./pages/Medicines'));
const MedicineOrders = lazy(() => import('./pages/MedicineOrders'));
const MedicineOrder = lazy(() => import('./pages/MedicineOrder'));
const PharmacyApply = lazy(() => import('./pages/pharmacy/PharmacyApply'));
const PharmacyStatus = lazy(() => import('./pages/pharmacy/PharmacyStatus'));
const PharmacyOrders = lazy(() => import('./pages/pharmacy/PharmacyOrders'));

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                {/* Public pages */}
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/doctors" element={<FindDoctors />} />
                <Route path="/doctors/:id" element={<DoctorProfile />} />
                <Route path="/tests" element={<FindTests />} />
                <Route path="/labs/:id" element={<LabProfile />} />
                <Route path="/feedback" element={<Feedback />} />
  
                {/* Logged-in users only */}
                <Route element={<ProtectedRoute />}>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/verify" element={<Verify />} />
                </Route>
  
                {/* Patients only */}
                <Route element={<ProtectedRoute roles={['patient']} />}>
                  <Route path="/book/:doctorId" element={<BookVisit />} />
                  <Route path="/book-lab/:labId" element={<BookLabTest />} />
                  <Route path="/appointments" element={<MyAppointments />} />
                  <Route path="/rate/:appointmentId" element={<RateVisit />} />
                  <Route path="/report/:appointmentId" element={<ReportProblem />} />
                  <Route path="/complaints" element={<MyComplaints />} />
                  <Route path="/assistant" element={<Assistant />} />
                  <Route path="/medicines" element={<Medicines />} />
                  <Route path="/medicines/orders" element={<MedicineOrders />} />
                  <Route path="/medicines/orders/:id" element={<MedicineOrder />} />
                </Route>
  
                {/* Doctors only */}
                <Route element={<ProtectedRoute roles={['doctor']} />}>
                  <Route path="/doctor/apply" element={<DoctorApply />} />
                  <Route path="/doctor/status" element={<DoctorStatus />} />
                  <Route path="/doctor/appointments" element={<DoctorAppointments />} />
                  <Route path="/doctor/reviews" element={<DoctorReviews />} />
                </Route>
  
                {/* Labs only */}
                <Route element={<ProtectedRoute roles={['lab']} />}>
                  <Route path="/lab/apply" element={<LabApply />} />
                  <Route path="/lab/status" element={<LabStatus />} />
                  <Route path="/lab/prices" element={<LabPrices />} />
                  <Route path="/lab/bookings" element={<LabBookings />} />
                </Route>
  
                {/* Medical stores only */}
                <Route element={<ProtectedRoute roles={['pharmacy']} />}>
                  <Route path="/pharmacy/apply" element={<PharmacyApply />} />
                  <Route path="/pharmacy/status" element={<PharmacyStatus />} />
                  <Route path="/pharmacy/orders" element={<PharmacyOrders />} />
                </Route>

                {/* Admins only */}
                <Route element={<ProtectedRoute roles={['admin']} />}>
                  <Route path="/admin" element={<AdminDashboard />} />
                  <Route path="/admin/doctors/:id" element={<AdminDoctorReview />} />
                  <Route path="/admin/labs/:id" element={<AdminLabReview />} />
                  <Route path="/admin/pharmacies/:id" element={<AdminPharmacyReview />} />
                  <Route path="/admin/complaints" element={<AdminComplaints />} />
                  <Route path="/admin/complaints/:id" element={<AdminComplaintDetail />} />
                  <Route path="/admin/feedback" element={<AdminFeedback />} />
                  <Route path="/admin/audit" element={<AuditLog />} />
                </Route>
  
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
