import { Routes, Route } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import ProtectedRoute from '../components/ProtectedRoute';

import HomePage from '../pages/public/HomePage';
import DestinationsPage from '../pages/public/DestinationsPage';
import DestinationDetailPage from '../pages/public/DestinationDetailPage';
import PackagesPage from '../pages/public/PackagesPage';
import PackageDetailPage from '../pages/public/PackageDetailPage';
import NotFoundPage from '../pages/public/NotFoundPage';

import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ProfileSettingsPage from '../pages/auth/ProfileSettingsPage';

import TravellerDashboardPage from '../pages/traveller/TravellerDashboardPage';
import TripPlannerPage from '../pages/traveller/TripPlannerPage';
import BookingCheckoutPage from '../pages/traveller/BookingCheckoutPage';
import BookingDetailPage from '../pages/traveller/BookingDetailPage';

import PartnerDashboardPage from '../pages/provider/PartnerDashboardPage';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';

export default function AppRoutes() {
  return (
    <MainLayout>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/destinations" element={<DestinationsPage />} />
        <Route path="/destinations/:id" element={<DestinationDetailPage />} />
        <Route path="/packages" element={<PackagesPage />} />
        <Route path="/packages/:id" element={<PackageDetailPage />} />

        {/* Auth Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Shared Protected Profile */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfileSettingsPage />
            </ProtectedRoute>
          }
        />

        {/* Traveller Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute roles={['traveller', 'admin']}>
              <TravellerDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/planner"
          element={
            <ProtectedRoute>
              <TripPlannerPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/planner/booking/:bookingId"
          element={
            <ProtectedRoute>
              <TripPlannerPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/bookings/new/:packageId"
          element={
            <ProtectedRoute roles={['traveller', 'admin']}>
              <BookingCheckoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/bookings/:id"
          element={
            <ProtectedRoute>
              <BookingDetailPage />
            </ProtectedRoute>
          }
        />

        {/* Travel Partner Routes */}
        <Route
          path="/partner"
          element={
            <ProtectedRoute roles={['partner', 'admin']}>
              <PartnerDashboardPage />
            </ProtectedRoute>
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </MainLayout>
  );
}
