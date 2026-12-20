import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'

export default function SignupPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('Your sign-up form is ready. Backend account creation will be connected in the API integration step.')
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
            <label htmlFor="signup-name">Full name</label>
            <input id="signup-name" type="text" autoComplete="name" placeholder="Your name" value={name} onChange={(event) => setName(event.target.value)} required />
            <label htmlFor="signup-email">Email address</label>
            <input id="signup-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <label htmlFor="signup-password">Password</label>
            <input id="signup-password" type="password" autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} />
            {message && <p className="form-message" role="status">{message}</p>}
            <button className="button button-primary auth-submit" type="submit">Create account <span aria-hidden="true">→</span></button>
          </form>
          <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
          <p className="auth-terms">By continuing, you agree to use Intima-X responsibly and keep your account credentials secure.</p>
        </section>
      </div>
      <div className="auth-footer">Your alerts deserve a smarter route</div>
    </main>
  )
}
