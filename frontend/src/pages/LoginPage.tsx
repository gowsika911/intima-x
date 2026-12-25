import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import {
  Badge,
  BellMotif,
  Button,
  Card,
  Input,
  PasswordInput,
  Toast,
} from '../components/ui'
import { STRINGS } from '../content/strings'
import { hasAccessToken, login, saveAccessToken } from '../lib/api'
import { useDocumentMeta } from '../lib/useDocumentMeta'

export default function LoginPage() {
  useDocumentMeta(
    'Log in | Intima-X',
    'Sign in to your Intima-X workspace to manage alert urgency, quiet hours, and delivery logs.',
  )

  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [showForgotNote, setShowForgotNote] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (hasAccessToken()) {
    return <Navigate to="/app" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    if (!email.trim() || !password) {
      setErrorMessage('Enter both your email address and password.')
      return
    }
    setSubmitting(true)
    try {
      const result = await login(email.trim(), password)
      saveAccessToken(result.access_token)
      navigate('/app', { replace: true })
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to sign in. Check your credentials and try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="ix-auth-shell">
      <div className="ix-auth-dots" aria-hidden="true" />
      <div className="ix-auth-glow ix-auth-glow-left" aria-hidden="true" />
      <div className="ix-auth-glow ix-auth-glow-right" aria-hidden="true" />

      <div className="ix-auth-header">
        <Link className="ix-pub-brand" to="/" aria-label="Intima-X home">
          <BellMotif size="sm" />
          <span>
            intima<b>-x</b>
          </span>
        </Link>
      </div>

      <div className="ix-auth-container">
        <aside className="ix-auth-aside">
          <div className="ix-auth-aside-center">
            <BellMotif size="lg" ringing />
            <h1>
              Smart Notifications.{' '}
              <span style={{ color: '#0284C7' }}>A Calmer You.</span>
            </h1>
            <p>
              {STRINGS.brand.name} triages incoming alerts by urgency, suppresses
              duplicates, and respects your quiet hours.
            </p>
            <div className="ix-auth-highlights">
              <Badge variant="critical">Critical Bypass</Badge>
              <Badge variant="suppressed">30m Duplicate Suppression</Badge>
              <Badge variant="delivered">Push, SMS, Email</Badge>
            </div>
          </div>

          <Link to="/" className="ix-btn ix-btn-outline ix-btn-sm ix-auth-back">
            <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
            Back to home
          </Link>
        </aside>

        <main className="ix-auth-main">
        <Card strong className="ix-auth-card">
          <div style={{ marginBottom: 24 }}>
            <span className="ix-kicker">Workspace access</span>
            <h2
              style={{
                margin: '8px 0 8px',
                color: 'var(--ix-navy)',
                fontSize: 24,
              }}
            >
              Log in
            </h2>
            <p style={{ margin: 0, color: 'var(--ix-text-soft)', fontSize: 14 }}>
              Enter your email and password to open your alert workspace.
            </p>
          </div>

          <form className="ix-auth-form" onSubmit={handleSubmit} noValidate>
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <PasswordInput
              label="Password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />

            <div className="ix-auth-row">
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  color: 'var(--ix-navy)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                className="ix-btn ix-btn-ghost ix-btn-sm"
                onClick={() => setShowForgotNote((prev) => !prev)}
              >
                Forgot password
              </button>
            </div>

            {showForgotNote && (
              <p className="ix-field-hint" role="status">
                Password reset email is not enabled in local development. Contact your
                workspace administrator or create a new account.
              </p>
            )}

            {errorMessage && <Toast kind="error" message={errorMessage} />}

            <Button type="submit" size="lg" fullWidth loading={submitting}>
              {submitting ? 'Logging in' : 'Login'}
              {!submitting && <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />}
            </Button>

            <div className="ix-oauth-grid">
              <Button variant="outline" disabled title="OAuth sign-in is not configured in this build">
                Google
              </Button>
              <Button variant="outline" disabled title="OAuth sign-in is not configured in this build">
                GitHub
              </Button>
            </div>
            <p className="ix-field-hint" style={{ margin: 0, textAlign: 'center' }}>
              Google and GitHub sign-in are disabled because OAuth is not configured.
            </p>
          </form>

          <p
            style={{
              margin: '24px 0 0',
              textAlign: 'center',
              color: 'var(--ix-text-soft)',
              fontSize: 14,
            }}
          >
            Need an account?{' '}
            <Link to="/signup" style={{ color: 'var(--ix-blue)', fontWeight: 600 }}>
              Create account
            </Link>
          </p>
        </Card>
      </main>
      </div>
    </div>
  )
}
