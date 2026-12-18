import {
  createBrowserRouter,
  createRoutesFromElements,
  Navigate,
  Route,
  RouterProvider,
} from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import {
  GuestOnlyRoute,
  ProtectedRoute,
} from './components/common/ProtectedRoute';
import {
  AdminLayout,
  PublicLayout,
  SingerLayout,
  UserLayout,
} from './components/layouts';
import DesignSystemDemo from './pages/public/DesignSystemDemo';
import HomePage from './pages/public/HomePage';
import ExploreSingersPage from './pages/public/ExploreSingersPage';
import SingerProfilePage from './pages/public/SingerProfilePage';
import AboutPage from './pages/public/AboutPage';
import HowItWorksPage from './pages/public/HowItWorksPage';
import ContactPage from './pages/public/ContactPage';
import FaqPage from './pages/public/FaqPage';
import LegalPage from './pages/public/LegalPage';
import NotFoundPage from './pages/public/NotFoundPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import SingerOnboardingPage from './pages/auth/SingerOnboardingPage';
import AccessDeniedPage from './pages/auth/AccessDeniedPage';
import UserDashboardPage from './pages/user/UserDashboardPage';
import UserExplorePage from './pages/user/UserExplorePage';
import UserFavouritesPage from './pages/user/UserFavouritesPage';
import UserComparePage from './pages/user/UserComparePage';
import UserRequestsPage from './pages/user/UserRequestsPage';
import UserRequestDetailPage from './pages/user/UserRequestDetailPage';
import HireRequestPage from './pages/user/HireRequestPage';
import UserReviewsPage from './pages/user/UserReviewsPage';
import UserProfilePage from './pages/user/UserProfilePage';
import UserSettingsPage from './pages/user/UserSettingsPage';
import UserSupportPage from './pages/user/UserSupportPage';
import UserSupportDetailPage from './pages/user/UserSupportDetailPage';
import SingerDashboardPage from './pages/singer/SingerDashboardPage';
import SingerProfilePagePanel from './pages/singer/SingerProfilePage';
import SingerPortfolioPage from './pages/singer/SingerPortfolioPage';
import SingerServicesPage from './pages/singer/SingerServicesPage';
import SingerAvailabilityPage from './pages/singer/SingerAvailabilityPage';
import SingerEnquiriesPage from './pages/singer/SingerEnquiriesPage';
import SingerReviewsPage from './pages/singer/SingerReviewsPage';
import SingerInsightsPage from './pages/singer/SingerInsightsPage';
import SingerSettingsPage from './pages/singer/SingerSettingsPage';
import SingerSupportPage from './pages/singer/SingerSupportPage';
import SingerPendingApprovalPage from './pages/singer/SingerPendingApprovalPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminSingersPage from './pages/admin/AdminSingersPage';
import AdminApprovalsPage from './pages/admin/AdminApprovalsPage';
import AdminRequestsPage from './pages/admin/AdminRequestsPage';
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminReviewsPage from './pages/admin/AdminReviewsPage';
import AdminCmsPage from './pages/admin/AdminCmsPage';
import AdminSupportPage from './pages/admin/AdminSupportPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';
import AdminProfilePage from './pages/admin/AdminProfilePage';

const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      {/* Internal Design System Verification (development only) */}
      {import.meta.env.DEV && (
        <Route path="/design-system" element={<DesignSystemDemo />} />
      )}

      {/* Public Website */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/explore-singers" element={<ExploreSingersPage />} />
        <Route path="/singers/:id" element={<SingerProfilePage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/terms" element={<LegalPage type="terms" />} />
        <Route path="/privacy" element={<LegalPage type="privacy" />} />
        <Route path="/cancellation-policy" element={<LegalPage type="cancellation" />} />
        <Route path="/access-denied" element={<AccessDeniedPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Guest-only Standalone Auth Routes (independent of PublicLayout) */}
      <Route element={<GuestOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/register/singer" element={<SingerOnboardingPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      </Route>

      {/* User Panel */}
      <Route element={<ProtectedRoute allowedRoles={['user']} />}>
        <Route path="/user" element={<UserLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<UserDashboardPage />} />
          <Route path="explore" element={<UserExplorePage />} />
          <Route path="favourites" element={<UserFavouritesPage />} />
          <Route path="compare" element={<UserComparePage />} />
          <Route path="requests" element={<UserRequestsPage />} />
          <Route path="requests/:requestId" element={<UserRequestDetailPage />} />
          <Route path="hire" element={<HireRequestPage />} />
          <Route path="hire-request/:singerId" element={<HireRequestPage />} />
          <Route path="reviews" element={<UserReviewsPage />} />
          <Route path="profile" element={<UserProfilePage />} />
          <Route path="settings" element={<UserSettingsPage />} />
          <Route path="support" element={<UserSupportPage />} />
          <Route path="support/:ticketId" element={<UserSupportDetailPage />} />
        </Route>
      </Route>

      {/* Singer Panel */}
      <Route element={<ProtectedRoute allowedRoles={['singer']} />}>
        <Route path="/singer" element={<SingerLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<SingerDashboardPage />} />
          <Route path="profile" element={<SingerProfilePagePanel />} />
          <Route path="portfolio" element={<SingerPortfolioPage />} />
          <Route path="services" element={<SingerServicesPage />} />
          <Route path="settings" element={<SingerSettingsPage />} />
          <Route path="support" element={<SingerSupportPage />} />
          <Route path="pending-approval" element={<SingerPendingApprovalPage />} />

          {/* Approved Singer Only Features */}
          <Route
            element={
              <ProtectedRoute allowedRoles={['singer']} requireApprovedSinger />
            }
          >
            <Route path="availability" element={<SingerAvailabilityPage />} />
            <Route path="enquiries" element={<SingerEnquiriesPage />} />
            <Route path="reviews" element={<SingerReviewsPage />} />
            <Route path="insights" element={<SingerInsightsPage />} />
          </Route>
        </Route>
      </Route>

      {/* Admin Panel */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="singers" element={<AdminSingersPage />} />
          <Route path="approvals" element={<AdminApprovalsPage />} />
          <Route path="requests" element={<AdminRequestsPage />} />
          <Route path="payments" element={<AdminPaymentsPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="reviews" element={<AdminReviewsPage />} />
          <Route path="cms" element={<AdminCmsPage />} />
          <Route path="support" element={<AdminSupportPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="profile" element={<AdminProfilePage />} />
        </Route>
      </Route>
    </>
  )
);

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}
