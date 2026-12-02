import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout/Layout';
import PlaceholderPage from './components/common/PlaceholderPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route
              path="/"
              element={
                <PlaceholderPage
                  eyebrow="SMARTLIB PLATFORM"
                  title="SmartLib React Foundation"
                  description="Shared React + Vite foundation ready for feature integration. Use the navigation above to access Resources, Reservations, and Resource Management."
                />
              }
            />
            <Route
              path="/login"
              element={
                <PlaceholderPage
                  eyebrow="AUTHENTICATION"
                  title="Sign In Placeholder"
                  description="Authentication UI is reserved for Divyansh. Existing session tokens in sessionStorage (smartlibToken) are automatically read by the shared API client and AuthContext."
                />
              }
            />
            <Route
              path="/signup"
              element={
                <PlaceholderPage
                  eyebrow="AUTHENTICATION"
                  title="Sign Up Placeholder"
                  description="Registration UI is reserved for Divyansh."
                />
              }
            />
            <Route
              path="/resources"
              element={
                <PlaceholderPage
                  eyebrow="RESOURCES"
                  title="Resources Catalog"
                  description="Resources catalog route placeholder."
                />
              }
            />
            <Route
              path="/reservations"
              element={
                <PlaceholderPage
                  eyebrow="RESERVATIONS"
                  title="My Reservations"
                  description="Reservations route placeholder."
                />
              }
            />
            <Route
              path="/manage-resources"
              element={
                <PlaceholderPage
                  eyebrow="ADMINISTRATION"
                  title="Resource Management"
                  description="Resource management route placeholder."
                />
              }
            />
            <Route
              path="/admin"
              element={
                <PlaceholderPage
                  eyebrow="ADMIN PORTAL"
                  title="Admin Portal Placeholder"
                  description="Admin portal features are reserved for Divyanjali."
                />
              }
            />
            <Route
              path="/faculty"
              element={
                <PlaceholderPage
                  eyebrow="FACULTY PORTAL"
                  title="Faculty Portal Placeholder"
                  description="Faculty portal features are reserved for Divyanjali."
                />
              }
            />
            <Route
              path="/seats"
              element={
                <PlaceholderPage
                  eyebrow="STUDY SEATS"
                  title="Study Seats Placeholder"
                  description="Study seats features are reserved for Divyanjali."
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}
