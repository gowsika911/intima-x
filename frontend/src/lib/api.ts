const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')

type AuthResponse = {
  access_token: string
  token_type: 'bearer'
  user: {
    user_id: string
    email: string
    quiet_start: string
    quiet_end: string
    is_active: boolean
  }
}

async function authRequest(path: string, email: string, password: string): Promise<AuthResponse> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
  } catch {
    throw new Error('Cannot connect to the Intima-X API. Make sure the backend is running.')
  }

  const data = await response.json().catch(() => ({})) as {
    detail?: string | { msg?: string }[]
  }

  if (!response.ok) {
    const detail = Array.isArray(data.detail)
      ? data.detail.map((item) => item.msg || 'Invalid input').join(', ')
      : data.detail
    throw new Error(detail || 'Something went wrong. Please try again.')
  }

  return data as AuthResponse
}

export async function register(email: string, password: string): Promise<AuthResponse> {
  return authRequest('/auth/register', email, password)
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  return authRequest('/auth/login', email, password)
}

export function saveAccessToken(token: string): void {
  sessionStorage.setItem('intima_x_access_token', token)
}
