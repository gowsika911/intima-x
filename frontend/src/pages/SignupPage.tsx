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
import { hasAccessToken, register, saveAccessToken } from '../lib/api'
import { useDocumentMeta } from '../lib/useDocumentMeta'

export default function SignupPage() {
  useDocumentMeta(
    'Create account | Intima-X',
    'Create an Intima-X account to configure quiet hours, urgency rules, and alert routing.',
  )

  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string
    email?: string
    password?: string
    confirmPassword?: string
  }>({})
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (hasAccessToken()) {
    return <Navigate to="/app" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    const nextErrors: typeof fieldErrors = {}
    if (!fullName.trim()) {
      nextErrors.fullName = 'Enter your full name.'
    }
    if (!email.trim() || !email.includes('@')) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (password.length < 10) {
      nextErrors.password = 'Use at least 10 characters for your password.'
    }
    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setSubmitting(true)
    try {
      const result = await register(email.trim(), password)
      saveAccessToken(result.access_token)
      navigate('/app', { replace: true })
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to create your account. Check your details and try again.',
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
              {STRINGS.brand.name} sets up your personal workspace with multilingual
              triage, duplicate suppression, and Push, SMS, or Email escalation.
            </p>
            <div className="ix-auth-highlights">
              <Badge variant="critical">Critical Bypass</Badge>
              <Badge variant="suppressed">30m Duplicate Suppression</Badge>
              <Badge variant="delivered">Push, SMS, Email</Badge>
            </div>
            <div className="ix-auth-mini-toast" aria-hidden="true">
              <span className="lp-live-dot" />
              <span>
                <strong>Critical</strong>
                <small>Bypassed quiet hours · Push 2 ms</small>
              </span>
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
            <span className="ix-kicker">New workspace</span>
            <h2
              style={{
                margin: '8px 0 8px',
                color: 'var(--ix-navy)',
                fontSize: 24,
              }}
            >
              Create account
            </h2>
            <p style={{ margin: 0, color: 'var(--ix-text-soft)', fontSize: 14 }}>
              Set up your credentials to start routing notifications.
            </p>
          </div>

          <form className="ix-auth-form" onSubmit={handleSubmit} noValidate>
            <Input
              label="Full name"
              type="text"
              autoComplete="name"
              placeholder="Gowsika E"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              error={fieldErrors.fullName}
              required
            />

            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              error={fieldErrors.email}
              required
            />

            <PasswordInput
              label="Create password"
              autoComplete="new-password"
              placeholder="At least 10 characters"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={fieldErrors.password}
              required
            />

            <PasswordInput
              label="Confirm password"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              error={fieldErrors.confirmPassword}
              required
            />

            {errorMessage && <Toast kind="error" message={errorMessage} />}

            <Button type="submit" size="lg" fullWidth loading={submitting}>
              {submitting ? 'Creating account' : 'Sign up'}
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
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--ix-blue)', fontWeight: 600 }}>
              Log in
            </Link>
          </p>
        </Card>
      </main>
      </div>
    </div>
  )
}
