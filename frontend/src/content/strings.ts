/* Centralized UI copy for Intima-X (sentence case, specific, neutral, no buzzwords) */

export const STRINGS = {
  brand: {
    name: 'Intima-X',
    tagline: 'Smart Notifications. A Calmer You.',
  },
  urgency: {
    critical: 'Critical',
    high: 'High',
    normal: 'Normal',
    low: 'Low',
  },
  status: {
    received: 'Received',
    delivered: 'Delivered',
    held: 'Held',
    suppressed: 'Suppressed',
    failed: 'Failed',
    acknowledged: 'Acknowledged',
    digest_pending: 'Digest pending',
    digested: 'Digested',
  },
  channel: {
    push: 'Push',
    sms: 'SMS',
    email: 'Email',
  },
  nav: {
    overview: 'Overview',
    sendAlert: 'Send alert',
    alerts: 'Alerts',
    deliveries: 'Delivery log',
    feedback: 'Feedback',
    customRules: 'Custom rules',
    webhooks: 'Webhooks',
    settings: 'Settings',
    signOut: 'Sign out',
  },
  empty: {
    alertsTitle: 'No alerts yet',
    alertsBody: 'No alerts yet. Send your first alert to see it here.',
    alertsCta: 'Send alert',
    deliveriesTitle: 'No delivery attempts yet',
    deliveriesBody: 'Delivery attempts appear here after an alert is processed.',
    feedbackTitle: 'No urgency corrections yet',
    feedbackBody: 'Correct an alert urgency in Alerts to teach future classification.',
  },
  errors: {
    genericTitle: 'Unable to load data',
    genericBody: 'Check that the backend API is running, then try again.',
    retry: 'Retry',
  },
  toasts: {
    alertSent: 'Alert sent',
    alertAcknowledged: 'Alert acknowledged',
    alertRetried: 'Delivery retried',
    feedbackSaved: 'Urgency correction saved',
    quietHoursSaved: 'Quiet hours saved',
    digestSent: 'Daily digest sent',
  },
} as const
