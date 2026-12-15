import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import SplashScreen from './components/SplashScreen';
import AppShell from './layouts/AppShell';
import WelcomePage from './pages/WelcomePage';
import AuthSelectPage from './pages/AuthSelectPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import TermsPage from './pages/TermsPage';
import PrivacyPage from './pages/PrivacyPage';

import OwnerHome from './pages/owner/OwnerHome';
import OwnerPayments from './pages/owner/OwnerPayments';
import OwnerMonthly from './pages/owner/OwnerMonthly';
import OwnerProfile from './pages/owner/OwnerProfile';

function ProtectedOwnerRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center ios-page-mist">
        <div className="w-8 h-8 rounded-full border-3 border-[#007AFF] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/welcome" replace />;
  }

  return children;
}

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return <Navigate to={user ? '/owner' : '/welcome'} replace />;
}

function PublicAuthRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) {
    return <Navigate to="/owner" replace />;
  }
  return children;
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <AnimatePresence>
              {showSplash && <SplashScreen onComplete={() => setShowSplash(false)} />}
            </AnimatePresence>

            <BrowserRouter>
              <Routes>
                <Route path="/" element={<RootRedirect />} />
                <Route
                  path="/welcome"
                  element={
                    <PublicAuthRoute>
                      <WelcomePage />
                    </PublicAuthRoute>
                  }
                />
                <Route
                  path="/auth"
                  element={
                    <PublicAuthRoute>
                      <AuthSelectPage />
                    </PublicAuthRoute>
                  }
                />
                <Route
                  path="/login"
                  element={
                    <PublicAuthRoute>
                      <LoginPage />
                    </PublicAuthRoute>
                  }
                />
                <Route
                  path="/register"
                  element={
                    <PublicAuthRoute>
                      <RegisterPage />
                    </PublicAuthRoute>
                  }
                />
                <Route
                  path="/forgot-password"
                  element={
                    <PublicAuthRoute>
                      <ForgotPasswordPage />
                    </PublicAuthRoute>
                  }
                />

                {/* Accessible both during signup and from Owner Settings */}
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />

                {/* 4-Tab Instagram-Inspired iOS 16 Owner Routes */}
                <Route
                  path="/owner"
                  element={
                    <ProtectedOwnerRoute>
                      <AppShell />
                    </ProtectedOwnerRoute>
                  }
                >
                  <Route index element={<OwnerHome />} />
                  <Route path="customers" element={<OwnerPayments />} />
                  <Route path="monthly" element={<OwnerMonthly />} />
                  <Route path="settings" element={<OwnerProfile />} />

                  {/* Legacy redirects */}
                  <Route path="payments" element={<Navigate to="/owner/customers" replace />} />
                  <Route path="reports" element={<Navigate to="/owner/monthly" replace />} />
                  <Route path="profile" element={<Navigate to="/owner/settings" replace />} />
                  <Route path="earnings" element={<Navigate to="/owner" replace />} />
                </Route>

                <Route path="*" element={<RootRedirect />} />
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
