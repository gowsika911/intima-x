import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const VIEWPORTS = [
  { name: '1440', width: 1440, height: 900 },
  { name: '1024', width: 1024, height: 768 },
  { name: '768', width: 768, height: 1024 },
  { name: '390', width: 390, height: 844 },
]

test('end-to-end flow, responsive overflow check, and axe scan', async ({ page }) => {
  const email = `pw-${Date.now()}@example.com`

  // Public landing & axe + overflow checks
  await page.goto('/')
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height })
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )
    expect(overflow, `Landing overflow at ${vp.name}px`).toBe(false)
  }
  const landingAxe = await new AxeBuilder({ page }).analyze()
  expect(landingAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([])

  // Sign up
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/signup')
  await page.getByLabel(/full name/i).fill('Playwright User')
  await page.getByLabel(/^email$/i).fill(email)
  await page.getByLabel(/^create password$/i).fill('StrongPass123!')
  await page.getByLabel(/^confirm password$/i).fill('StrongPass123!')
  await page.getByRole('button', { name: /sign up/i }).click()
  await page.waitForURL('**/app')

  const sidebarNav = page.getByRole('navigation', { name: 'Workspace navigation' })

  // Send alert via sidebar navigation
  await sidebarNav.getByRole('link', { name: /^send alert$/i }).click()
  await page.getByLabel(/alert message/i).fill('Server down in production')
  await page.getByRole('button', { name: /send alert/i }).click()
  await expect(page.getByText('Alert sent')).toBeVisible()

  // Alerts, Delivery Log, Feedback, Settings across all 4 viewports
  const routes: Array<{ label: RegExp; path: string }> = [
    { label: /^overview$/i, path: '/app' },
    { label: /^alerts$/i, path: '/app/alerts' },
    { label: /^delivery log$/i, path: '/app/deliveries' },
    { label: /^feedback$/i, path: '/app/feedback' },
    { label: /^settings$/i, path: '/app/settings' },
  ]
  for (const route of routes) {
    await page.setViewportSize({ width: 1440, height: 900 })
    await sidebarNav.getByRole('link', { name: route.label }).click()
    await page.waitForURL(`**${route.path}`)
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      )
      expect(overflow, `${route.path} overflow at ${vp.name}px`).toBe(false)
    }
    const axe = await new AxeBuilder({ page }).analyze()
    expect(
      axe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
      `Serious axe violations on ${route.path}`,
    ).toEqual([])
  }

  // Change quiet hours and sign out
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByLabel(/quiet hours start/i).fill('21:30')
  await page.getByRole('button', { name: /save preferences/i }).click()
  await expect(page.getByText('Quiet hours saved')).toBeVisible()
  await page.getByRole('button', { name: /sign out/i }).click()
  await page.waitForURL('**/login')
})
