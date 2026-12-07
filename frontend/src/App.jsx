import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import AppLayout from './components/Layout/AppLayout';
import ComingSoon from './components/common/ComingSoon';
import Loader from './components/common/Loader';
import ProtectedRoute from './components/common/ProtectedRoute';
import { AuthProvider, getRoleHomePath, useAuth } from './context/AuthContext';
import LandingPage from './features/auth/LandingPage';
import LoginPage from './features/auth/LoginPage';
import SignupPage from './features/auth/SignupPage';
import StudentDashboardPage from './features/student-portal/StudentDashboardPage';

/**
 * Dynamic Feature Route Slot Loader
 *
 * Teammate Integration Convention:
 * Each feature module places a `*Routes.jsx` file inside `src/features/<feature>/`
 * that **default-exports** a React component (either a page component or a nested
 * `<Routes>` sub-router for that route slot):
 *   - Resources:         src/features/resources/resourceRoutes.jsx         (slot: /resources/*)
 *   - Manage Resources:  src/features/resources/manageResourcesRoutes.jsx  (slot: /manage-resources/*)
 *   - Reservations:      src/features/reservations/reservationRoutes.jsx   (slot: /reservations/*)
 *   - Seats:             src/features/seats/seatRoutes.jsx                 (slot: /seats/*)
 *   - Faculty Portal:    src/features/faculty-portal/facultyRoutes.jsx     (slot: /faculty/*)
 *   - Admin Portal:      src/features/admin-portal/adminRoutes.jsx         (slot: /admin/*)
 *
 * When a module file is absent, the slot renders <ComingSoon /> safely without breaking
 * the build. Once a teammate's `*Routes.jsx` is added, Vite discovers it automatically.
 */
const featureRouteModules = import.meta.glob('./features/*/*Routes.jsx');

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
      <Suspense fallback={<Loader message={`Loading ${title}...`} />}>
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

const SeatsSlot = createFeatureSlot({
  folders: ['seats'],
  title: 'Study Seats',
});

const FacultySlot = createFeatureSlot({
  folders: ['faculty-portal', 'faculty'],
  title: 'Faculty Portal',
});

const AdminSlot = createFeatureSlot({
  folders: ['admin-portal', 'admin'],
  title: 'Admin Portal',
});

function NotFoundPage() {
  const { isAuthenticated, role } = useAuth();
  const target = isAuthenticated ? getRoleHomePath(role) : '/';

  return (
    <section className="sl-coming-soon">
      <p className="eyebrow">404 / PAGE NOT FOUND</p>
      <h1>We couldn&apos;t find that page.</h1>
      <p>
        The page you requested does not exist or may have moved during the
        SmartLib migration.
      </p>
      <Link to={target} className="sl-primary-link">
        {isAuthenticated ? 'Return to workspace' : 'Back to home'}{' '}
        <span>→</span>
      </Link>
    </section>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Auth & Landing Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />

          {/* Student Portal */}
          <Route element={<ProtectedRoute allowedRoles={['student']} />}>
            <Route element={<AppLayout />}>
              <Route path="/student" element={<StudentDashboardPage />} />
            </Route>
          </Route>

          {/* Any Authenticated User Slots (/resources, /reservations, /seats) */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/resources/*" element={<ResourcesSlot />} />
              <Route path="/reservations/*" element={<ReservationsSlot />} />
              <Route path="/seats/*" element={<SeatsSlot />} />
            </Route>
          </Route>

          {/* Faculty + Admin Slot (/faculty) */}
          <Route
            element={
              <ProtectedRoute
                allowedRoles={['faculty', 'library_admin', 'admin']}
              />
            }
          >
            <Route element={<AppLayout />}>
              <Route path="/faculty/*" element={<FacultySlot />} />
            </Route>
          </Route>

          {/* Admin-Only Slots (/manage-resources, /admin) */}
          <Route
            element={<ProtectedRoute allowedRoles={['library_admin', 'admin']} />}
          >
            <Route element={<AppLayout />}>
              <Route
                path="/manage-resources/*"
                element={<ManageResourcesSlot />}
              />
              <Route path="/admin/*" element={<AdminSlot />} />
            </Route>
          </Route>

          {/* Unknown Route Fallback */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
