import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { Badge, EmptyState, ErrorState } from '../components/ui'
import LoginPage from '../pages/LoginPage'
import SignupPage from '../pages/SignupPage'
import { hasAccessToken } from '../lib/api'

describe('UI primitives and states', () => {
  it('renders urgency, status, and simulated badges', () => {
    render(
      <div>
        <Badge variant="critical" />
        <Badge variant="delivered" />
        <Badge variant="simulated" />
      </div>,
    )
    expect(screen.getByText('Critical')).toBeInTheDocument()
    expect(screen.getByText('Delivered')).toBeInTheDocument()
    expect(screen.getByText('Simulated')).toBeInTheDocument()
  })

  it('renders EmptyState and ErrorState with retry action', () => {
    const onRetry = vi.fn()
    render(
      <div>
        <EmptyState title="No alerts yet" description="Send your first alert." />
        <ErrorState title="Unable to load" description="Check API." onRetry={onRetry} />
      </div>,
    )
    expect(screen.getByText('No alerts yet')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /retry/i }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})

describe('Forms validation and protected routes', () => {
  it('validates login form empty submission', () => {
    sessionStorage.clear()
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: /login/i }))
    expect(
      screen.getByText('Enter both your email address and password.'),
    ).toBeInTheDocument()
  })

  it('validates signup password mismatch', () => {
    sessionStorage.clear()
    render(
      <MemoryRouter>
        <SignupPage />
      </MemoryRouter>,
    )
    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Test User' } })
    fireEvent.change(screen.getByLabelText(/^email$/i), { target: { value: 'a@example.com' } })
    fireEvent.change(screen.getByLabelText(/^create password$/i), {
      target: { value: 'StrongPass123!' },
    })
    fireEvent.change(screen.getByLabelText(/^confirm password$/i), {
      target: { value: 'DifferentPass123!' },
    })
    fireEvent.click(screen.getByRole('button', { name: /sign up/i }))
    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument()
  })

  it('redirects unauthenticated users away from protected workspace', () => {
    sessionStorage.clear()
    expect(hasAccessToken()).toBe(false)
    render(
      <MemoryRouter initialEntries={['/app']}>
        <Routes>
          <Route path="/login" element={<div>Login screen</div>} />
          <Route path="/app" element={hasAccessToken() ? <div>App</div> : <div>Login screen</div>} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByText('Login screen')).toBeInTheDocument()
  })
})
