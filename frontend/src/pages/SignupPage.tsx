import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register, saveAccessToken } from '../lib/api'

export default function SignupPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [hasError, setHasError] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setHasError(false)
    setIsLoading(true)

    try {
      const result = await register(email.trim(), password)
      saveAccessToken(result.access_token)
      setMessage('Your Intima-X account was created successfully. You are now signed in.')
      navigate('/app', { replace: true })
    } catch (error) {
      setHasError(true)
      setMessage(error instanceof Error ? error.message : 'Unable to create your account. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="auth-shell">
      <div className="auth-backdrop auth-backdrop-one" />
      <div className="auth-backdrop auth-backdrop-two" />
      <Link className="brand auth-brand" to="/"><span className="brand-mark brand-mark-small"><span className="mini-bell">⌁</span></span><span>intima<span className="brand-accent">-x</span></span></Link>
      <div className="auth-layout">
        <section className="auth-intro">
          <div className="eyebrow"><span className="eyebrow-pulse" /> A CALMER NOTIFICATION WORKFLOW</div>
          <h1>Make room<br />for <span>what matters.</span></h1>
          <p>Create your Intima-X account and bring your incoming alerts into one clear, intelligent workflow.</p>
          <div className="auth-note"><span>✦</span><div><strong>Less noise. Better focus.</strong><small>Prioritize important alerts and manage delivery in one place.</small></div></div>
        </section>
        <section className="auth-card">
          <div className="auth-card-heading"><span className="auth-kicker">GET STARTED</span><h2>Create account</h2><p>Set up your personal workspace.</p></div>
          <form onSubmit={handleSubmit}>
            <label htmlFor="signup-email">Email address</label>
            <input id="signup-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <div className="password-label"><label htmlFor="signup-password">Password</label><button className="text-button" type="button" onClick={() => setShowPassword((value) => !value)}>{showPassword ? 'Hide' : 'Show'}</button></div>
            <input id="signup-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="At least 10 characters" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={10} />
            {message && <p className="form-message" role="status" aria-live="polite" data-error={hasError}>{message}</p>}
            <button className="button button-primary auth-submit" type="submit" disabled={isLoading}>{isLoading ? 'Creating account…' : 'Create account'} {!isLoading && <span aria-hidden="true">→</span>}</button>
          </form>
          <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
          <p className="auth-terms">By continuing, you agree to use Intima-X responsibly and keep your account credentials secure.</p>
        </section>
      </div>
      <div className="auth-footer">Your alerts deserve a smarter route</div>
    </main>
  )
}
