import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useAuth } from './contexts/AuthContext';
import { useTheme } from './contexts/ThemeContext';

// Layout Components
import Layout from './components/layout/Layout';
import AuthLayout from './components/layout/AuthLayout';

// Public Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';

// Protected Pages
import DashboardPage from './pages/dashboard/DashboardPage';
import PresentationsPage from './pages/presentations/PresentationsPage';
import CreatePresentationPage from './pages/presentations/CreatePresentationPage';
import EditPresentationPage from './pages/presentations/EditPresentationPage';
import PresentationTemplatesPage from './pages/presentations/TemplatesPage';

// Session Pages
import PresentPage from './pages/session/PresentPage';
import JoinSessionPage from './pages/session/JoinSessionPage';
import ParticipantViewPage from './pages/session/ParticipantViewPage';

// Analytics Pages
import AnalyticsPage from './pages/analytics/AnalyticsPage';
import SessionAnalyticsPage from './pages/analytics/SessionAnalyticsPage';
import PresentationAnalyticsPage from './pages/analytics/PresentationAnalyticsPage';

// Settings Pages
import SettingsPage from './pages/settings/SettingsPage';
import ProfilePage from './pages/settings/ProfilePage';
import BillingPage from './pages/settings/BillingPage';

// Error Pages
import NotFoundPage from './pages/errors/NotFoundPage';
import ErrorPage from './pages/errors/ErrorPage';

// Components
import ProtectedRoute from './components/auth/ProtectedRoute';
import LoadingSpinner from './components/common/LoadingSpinner';

function App() {
  const { user, loading } = useAuth();
  const { theme } = useTheme();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Khelo Quiz - Interactive Presentation Platform</title>
        <meta name="description" content="Create engaging interactive presentations with real-time audience feedback, polls, quizzes, and word clouds." />
        <meta name="keywords" content="presentation, interactive, quiz, polls, audience engagement, real-time feedback" />
        <meta name="author" content="Khelo Quiz" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        
        {/* Open Graph */}
        <meta property="og:title" content="Khelo Quiz - Interactive Presentation Platform" />
        <meta property="og:description" content="Create engaging interactive presentations with real-time audience feedback, polls, quizzes, and word clouds." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={window.location.origin} />
        <meta property="og:image" content="/og-image.png" />
        
        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Khelo Quiz - Interactive Presentation Platform" />
        <meta name="twitter:description" content="Create engaging interactive presentations with real-time audience feedback, polls, quizzes, and word clouds." />
        <meta name="twitter:image" content="/og-image.png" />
        
        {/* Favicon */}
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="icon" type="image/png" href="/favicon.png" />
        
        {/* Theme */}
        <meta name="theme-color" content={theme === 'dark' ? '#1f2937' : '#ffffff'} />
        <meta name="color-scheme" content={theme === 'dark' ? 'dark' : 'light'} />
      </Helmet>

      <div className={`App ${theme}`}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          
          {/* Auth Routes */}
          <Route path="/auth" element={<AuthLayout />}>
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="forgot-password" element={<ForgotPasswordPage />} />
            <Route path="reset-password" element={<ResetPasswordPage />} />
            <Route path="verify-email" element={<VerifyEmailPage />} />
          </Route>

          {/* Protected Routes */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }>
            <Route index element={<DashboardPage />} />
            
            {/* Presentations */}
            <Route path="presentations" element={<PresentationsPage />} />
            <Route path="presentations/create" element={<CreatePresentationPage />} />
            <Route path="presentations/:id/edit" element={<EditPresentationPage />} />
            <Route path="presentations/templates" element={<PresentationTemplatesPage />} />
            
            {/* Analytics */}
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="analytics/session/:sessionId" element={<SessionAnalyticsPage />} />
            <Route path="analytics/presentation/:id" element={<PresentationAnalyticsPage />} />
            
            {/* Settings */}
            <Route path="settings" element={<SettingsPage />} />
            <Route path="settings/profile" element={<ProfilePage />} />
            <Route path="settings/billing" element={<BillingPage />} />
          </Route>

          {/* Session Routes */}
          <Route path="/present" element={
            <ProtectedRoute>
              <PresentPage />
            </ProtectedRoute>
          } />
          
          <Route path="/join" element={<JoinSessionPage />} />
          <Route path="/participate" element={<ParticipantViewPage />} />

          {/* Error Routes */}
          <Route path="/error" element={<ErrorPage />} />
          <Route path="/404" element={<NotFoundPage />} />
          <Route path="*" element={<Navigate to="/404" replace />} />
        </Routes>
      </div>
    </>
  );
}

export default App;
