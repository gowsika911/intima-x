import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import DashboardLayout from './components/DashboardLayout'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import DashboardPage from './pages/DashboardPage'
import SendAlertPage from './pages/SendAlertPage'
import AlertsPage from './pages/AlertsPage'
import DeliveriesPage from './pages/DeliveriesPage'
import FeedbackPage from './pages/FeedbackPage'
import CustomRulesPage from './pages/CustomRulesPage'
import WebhooksPage from './pages/WebhooksPage'
import SettingsPage from './pages/SettingsPage'
import NotFoundPage from './pages/NotFoundPage'
import { hasAccessToken } from './lib/api'

function ProtectedWorkspace() {
  return hasAccessToken() ? <DashboardLayout /> : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/app" element={<ProtectedWorkspace />}>
          <Route index element={<DashboardPage />} />
          <Route path="send" element={<SendAlertPage />} />
          <Route path="alerts" element={<AlertsPage />} />
          <Route path="deliveries" element={<DeliveriesPage />} />
          <Route path="feedback" element={<FeedbackPage />} />
          <Route path="rules" element={<CustomRulesPage />} />
          <Route path="webhooks" element={<WebhooksPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
