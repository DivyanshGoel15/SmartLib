import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import ComingSoon from '../components/common/ComingSoon';
import ProtectedRoute from '../components/common/ProtectedRoute';
import LoadingState from '../components/feedback/LoadingState';
import DashboardLayout from '../components/Layout/DashboardLayout';
import NotFoundPage from '../pages/NotFoundPage';
import LandingPage from '../pages/public/LandingPage';
import LoginPage from '../pages/public/LoginPage';
import SignupPage from '../pages/public/SignupPage';
import StudentDashboardPage from '../pages/student/StudentDashboardPage';

const featureRouteModules = import.meta.glob('../features/*/*Routes.jsx');

function createFeatureSlot({ folders, title, fileHint, excludeHint }) {
  const keys = Object.keys(featureRouteModules);

  const inFolder = (key) =>
    folders.some((folder) =>
      key.toLowerCase().includes(`/features/${folder.toLowerCase()}/`)
    );

  let matchedKey = null;
  if (fileHint) {
    matchedKey = keys.find(
      (key) => inFolder(key) && key.toLowerCase().includes(fileHint.toLowerCase())
    );
  } else {
    matchedKey = keys.find(
      (key) =>
        inFolder(key) &&
        (!excludeHint || !key.toLowerCase().includes(excludeHint.toLowerCase()))
    );
  }

  if (!matchedKey) {
    return function MissingFeatureSlot() {
      return <ComingSoon title={title} />;
    };
  }

  const LazyFeatureRoutes = lazy(featureRouteModules[matchedKey]);

  return function FeatureSlot() {
    return (
      <Suspense fallback={<LoadingState message={`Loading ${title}...`} />}>
        <LazyFeatureRoutes />
      </Suspense>
    );
  };
}

const ResourcesSlot = createFeatureSlot({
  folders: ['resources'],
  title: 'Library Resources',
  excludeHint: 'manage',
});

const ManageResourcesSlot = createFeatureSlot({
  folders: ['resources', 'manage-resources'],
  title: 'Manage Resources',
  fileHint: 'manage',
});

const ReservationsSlot = createFeatureSlot({
  folders: ['reservations'],
  title: 'Reservations',
});

const LazySeatsRoutes = lazy(() => import('../features/seats/seatsRoutes.jsx'));
const LazyFacultyRoutes = lazy(() => import('../features/faculty-portal/facultyRoutes.jsx'));
const LazyAdminRoutes = lazy(() => import('../features/admin-portal/adminRoutes.jsx'));

function SeatsSlot() {
  return (
    <Suspense fallback={<LoadingState message="Loading Study Seats..." />}>
      <LazySeatsRoutes />
    </Suspense>
  );
}

function FacultySlot() {
  return (
    <Suspense fallback={<LoadingState message="Loading Faculty Portal..." />}>
      <LazyFacultyRoutes />
    </Suspense>
  );
}

function AdminSlot() {
  return (
    <Suspense fallback={<LoadingState message="Loading Admin Portal..." />}>
      <LazyAdminRoutes />
    </Suspense>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

      {/* Student Portal */}
      <Route element={<ProtectedRoute allowedRoles={['student']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/student" element={<StudentDashboardPage />} />
        </Route>
      </Route>

      {/* Shared Authenticated Feature Slots */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/resources/*" element={<ResourcesSlot />} />
          <Route path="/reservations/*" element={<ReservationsSlot />} />
          <Route path="/seats/*" element={<SeatsSlot />} />
        </Route>
      </Route>

      {/* Faculty + Admin Slot */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['faculty', 'library_admin', 'admin']} />
        }
      >
        <Route element={<DashboardLayout />}>
          <Route path="/faculty/*" element={<FacultySlot />} />
        </Route>
      </Route>

      {/* Admin-Only Slots */}
      <Route
        element={<ProtectedRoute allowedRoles={['library_admin', 'admin']} />}
      >
        <Route element={<DashboardLayout />}>
          <Route path="/manage-resources/*" element={<ManageResourcesSlot />} />
          <Route path="/admin/*" element={<AdminSlot />} />
        </Route>
      </Route>

      {/* 404 Fallback */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
