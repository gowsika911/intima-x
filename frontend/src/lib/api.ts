const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')

export type UserProfile = {
  user_id: string
  email: string
  quiet_start: string
  quiet_end: string
  digest_enabled?: boolean
  escalation_delay_seconds?: number
  is_active: boolean
}
export type ChannelStatus = { channel: string; mode: string; simulated: boolean }
export type DigestResult = { count: number; status: string; alert_ids: number[]; channel: string | null }
export type AuthResponse = { access_token: string; token_type: 'bearer'; user: UserProfile }
export type AlertFeedbackSummary = {
  id: number
  corrected_urgency: 'critical' | 'high' | 'normal' | 'low'
  comment: string | null
  created_at: string
}
export type AlertRecord = {
  id: number; user_id: string; source: string; text: string
  urgency: 'critical' | 'high' | 'normal' | 'low'
  matched_rule: string | null; needs_ml: boolean
  status: 'received' | 'delivered' | 'failed' | 'held' | 'suppressed' | 'digest_pending' | 'digested'
  duplicate_of: number | null; dedupe_kind: string | null; received_at: string
  delivered_via: string | null; acknowledged_at?: string | null
  escalation_step?: number; next_escalation_at?: string | null
  retry_count?: number; next_retry_at?: string | null
  latest_feedback?: AlertFeedbackSummary | null
}
export type DeliveryAttempt = { channel: string; status: 'failed' | 'delivered'; error: string | null; attempted_at: string; alert: AlertRecord }
export type DashboardMetrics = { total_alerts: number; by_status: Record<string, number>; noise_reduction_pct: number; delivery_success_pct: number | null; fallbacks_used: number }

async function readResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({})) as { detail?: string | { msg?: string }[] }
  if (!response.ok) {
    if (response.status === 401) sessionStorage.removeItem('intima_x_access_token')
    const detail = Array.isArray(data.detail) ? data.detail.map((item) => item.msg || 'Invalid input').join(', ') : data.detail
    throw new Error(detail || 'Something went wrong. Please try again.')
  }
  return data as T
}
async function authRequest(path: string, email: string, password: string): Promise<AuthResponse> {
  let response: Response
  try {
    response = await fetch(API_BASE_URL + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })
  } catch { throw new Error('Cannot connect to the Intima-X API. Make sure the backend is running.') }
  return readResponse<AuthResponse>(response)
}
async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = sessionStorage.getItem('intima_x_access_token')
  if (!token) throw new Error('Your session has expired. Please log in again.')
  let response: Response
  try {
    const headers = new Headers(init.headers)
    headers.set('Content-Type', 'application/json')
    headers.set('Authorization', 'Bearer ' + token)
    response = await fetch(API_BASE_URL + path, { ...init, headers })
  } catch { throw new Error('Cannot connect to the Intima-X API. Check that the backend is running.') }
  return readResponse<T>(response)
}
export function register(email: string, password: string): Promise<AuthResponse> { return authRequest('/auth/register', email, password) }
export function login(email: string, password: string): Promise<AuthResponse> { return authRequest('/auth/login', email, password) }
export function saveAccessToken(token: string): void { sessionStorage.setItem('intima_x_access_token', token) }
export function clearAccessToken(): void { sessionStorage.removeItem('intima_x_access_token') }
export function hasAccessToken(): boolean { return Boolean(sessionStorage.getItem('intima_x_access_token')) }
export function getProfile(): Promise<UserProfile> { return apiRequest<UserProfile>('/auth/me') }
export function getMetrics(): Promise<DashboardMetrics> { return apiRequest<DashboardMetrics>('/metrics') }
export function getAlerts(filters: { urgency?: string; status?: string; limit?: number } = {}): Promise<AlertRecord[]> {
  const params = new URLSearchParams()
  if (filters.urgency) params.set('urgency', filters.urgency)
  if (filters.status) params.set('status', filters.status)
  if (filters.limit) params.set('limit', String(filters.limit))
  const query = params.toString()
  return apiRequest<AlertRecord[]>('/alerts' + (query ? '?' + query : ''))
}
export function getDeliveryAttempts(alertId: number): Promise<Omit<DeliveryAttempt, 'alert'>[]> { return apiRequest<Omit<DeliveryAttempt, 'alert'>[]>('/alerts/' + alertId + '/attempts') }
export function getDeliveries(limit = 200): Promise<DeliveryAttempt[]> { return apiRequest<DeliveryAttempt[]>('/deliveries?limit=' + limit) }
export function createAlert(payload: {
  source: string
  text: string
  received_at?: string
  simulate_failures?: string[]
}): Promise<AlertRecord> {
  return apiRequest<AlertRecord>('/alerts', { method: 'POST', body: JSON.stringify(payload) })
}
export function acknowledgeAlert(alertId: number): Promise<AlertRecord> { return apiRequest<AlertRecord>('/alerts/' + alertId + '/acknowledge', { method: 'POST' }) }
export function retryAlert(alertId: number): Promise<AlertRecord & { retry_result: string }> {
  return apiRequest<AlertRecord & { retry_result: string }>('/alerts/' + alertId + '/retry', { method: 'POST' })
}
export function submitAlertFeedback(
  alertId: number,
  correctedUrgency: AlertRecord['urgency'],
  comment?: string,
): Promise<AlertFeedbackSummary> {
  return apiRequest<AlertFeedbackSummary>('/alerts/' + alertId + '/feedback', {
    method: 'POST',
    body: JSON.stringify({
      corrected_urgency: correctedUrgency,
      comment: comment?.trim() ? comment.trim() : null,
    }),
  })
}
export function updateQuietHours(payload: { quiet_start: string; quiet_end: string }): Promise<UserProfile> { return apiRequest<UserProfile>('/users/me/quiet-hours', { method: 'PUT', body: JSON.stringify(payload) }) }
export function updatePreferences(payload: {
  quiet_start: string
  quiet_end: string
  digest_enabled: boolean
  escalation_delay_seconds: number
}): Promise<UserProfile> {
  return apiRequest<UserProfile>('/users/me/preferences', { method: 'PUT', body: JSON.stringify(payload) })
}
export function getChannels(): Promise<ChannelStatus[]> {
  return apiRequest<ChannelStatus[]>('/channels')
}
export function sendDailyDigest(): Promise<DigestResult> {
  return apiRequest<DigestResult>('/users/me/digest', { method: 'POST' })
}
