import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { login, saveAccessToken } from '../lib/api'

export default function LoginPage() {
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
      const result = await login(email.trim(), password)
      saveAccessToken(result.access_token)
      setMessage(`Welcome back, ${result.user.email}. Your sign-in was successful.`)\n      navigate('/app', { replace: true })
    } catch (error) {
      setHasError(true)
      setMessage(error instanceof Error ? error.message : 'Unable to sign in. Please try again.')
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
          <div className="eyebrow"><span className="eyebrow-pulse" /> YOUR ALERTS, IN CONTROL</div>
          <h1>Welcome<br /><span>back.</span></h1>
          <p>Sign in to manage your notifications, review delivery activity and stay in control of what reaches you.</p>
          <div className="auth-note"><span>✦</span><div><strong>One place for every priority</strong><small>Your alert workspace is just a sign-in away.</small></div></div>
        </section>
        <section className="auth-card">
          <div className="auth-card-heading"><span className="auth-kicker">YOUR WORKSPACE</span><h2>Sign in</h2><p>Enter your details to continue.</p></div>
          <form onSubmit={handleSubmit}>
            <label htmlFor="login-email">Email address</label>
            <input id="login-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <div className="password-label"><label htmlFor="login-password">Password</label><button className="text-button" type="button" onClick={() => setShowPassword((value) => !value)}>{showPassword ? 'Hide' : 'Show'}</button></div>
            <input id="login-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={10} />
            {message && <p className="form-message" role="status" aria-live="polite" data-error={hasError}>{message}</p>}
            <button className="button button-primary auth-submit" type="submit" disabled={isLoading}>{isLoading ? 'Signing in…' : 'Continue'} {!isLoading && <span aria-hidden="true">→</span>}</button>
          </form>
          <p className="auth-switch">New to Intima-X? <Link to="/signup">Create an account</Link></p>
          <button className="back-home" type="button" onClick={() => navigate('/')}>← Back to home</button>
        </section>
      </div>
      <div className="auth-footer">Secure access to your notification workspace</div>
    </main>
  )
}
