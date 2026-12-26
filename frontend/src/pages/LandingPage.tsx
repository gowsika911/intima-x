import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  Bell,
  Check,
  ChevronDown,
  Home,
  Layers,
  Lock,
  Shield,
  ShieldCheck,
} from 'lucide-react'
import { FeatureReel } from '../components/landing/FeatureReel'
import { BellMotif } from '../components/ui'
import {
  EVALUATION_HIGHLIGHTS,
  SECURITY_ROWS,
  USE_CASES_LEFT,
  USE_CASES_RIGHT,
} from '../content/landingData'
import { useDocumentMeta } from '../lib/useDocumentMeta'

const SPRINKLE_PARTICLES = [
  { left: '8%', delay: '0s', color: 'var(--brand-primary)' },
  { left: '16%', delay: '0.12s', color: 'var(--accent)' },
  { left: '25%', delay: '0.06s', color: 'var(--brand-light)' },
  { left: '34%', delay: '0.18s', color: 'var(--accent)' },
  { left: '44%', delay: '0.04s', color: 'var(--brand-primary)' },
  { left: '54%', delay: '0.15s', color: 'var(--accent)' },
  { left: '63%', delay: '0.09s', color: 'var(--brand-light)' },
  { left: '72%', delay: '0.2s', color: 'var(--accent)' },
  { left: '82%', delay: '0.05s', color: 'var(--brand-primary)' },
  { left: '91%', delay: '0.14s', color: 'var(--accent)' },
]

export default function LandingPage() {
  useDocumentMeta(
    'Intima-X | Smart Notification and Priority Alert Routing',
    'Classify incoming alerts in English, Tamil, and Tanglish, suppress duplicates, respect quiet hours, and escalate unacknowledged alerts.',
  )

  const [activeSection, setActiveSection] = useState('home')
  const [useCasesOpen, setUseCasesOpen] = useState(false)
  const [openSecurityId, setOpenSecurityId] = useState<string | null>(null)
  const [sprinkleKey, setSprinkleKey] = useState(0)

  const evaluationRef = useRef<HTMLElement | null>(null)
  const dropdownRef = useRef<HTMLDivElement | null>(null)

  // Scroll-spy for active section + reveal animations
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('section[data-spy]'))
    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id')
            if (id) setActiveSection(id)
          }
        })
      },
      { rootMargin: '-35% 0px -55% 0px' },
    )
    sections.forEach((sec) => spyObserver.observe(sec))

    const revealNodes = Array.from(document.querySelectorAll<HTMLElement>('.lp-reveal'))
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
          }
        })
      },
      { threshold: 0.12 },
    )
    revealNodes.forEach((node) => revealObserver.observe(node))

    return () => {
      spyObserver.disconnect()
      revealObserver.disconnect()
    }
  }, [])

  // One-shot sprinkle burst each time user scrolls into #evaluation
  useEffect(() => {
    const node = evaluationRef.current
    if (!node) return
    let armed = true
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && armed) {
            armed = false
            setSprinkleKey((k) => k + 1)
          } else if (!entry.isIntersecting) {
            armed = true
          }
        })
      },
      { threshold: 0.25 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  // Close Use Cases dropdown on outside click or Escape
  useEffect(() => {
    if (!useCasesOpen) return
    const handleClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setUseCasesOpen(false)
      }
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setUseCasesOpen(false)
    }
    window.addEventListener('mousedown', handleClick)
    window.addEventListener('keydown', handleKey)
    return () => {
      window.removeEventListener('mousedown', handleClick)
      window.removeEventListener('keydown', handleKey)
    }
  }, [useCasesOpen])

  return (
    <div className="lp-root">
      <div className="lp-ribbon-layer" aria-hidden="true">
        <div className="lp-ribbon lp-ribbon-a" />
        <div className="lp-ribbon lp-ribbon-b" />
        <div className="lp-ribbon lp-ribbon-c" />
      </div>
      {/* 1. Sticky 3-Column Symmetric Navbar */}
      <header className="lp-header">
        <div className="lp-nav-container lp-nav-grid">
          <Link className="lp-brand" to="/" aria-label="Intima-X home">
            <BellMotif size="sm" />
            <span>
              intima<b>-x</b>
            </span>
          </Link>

          <div className="lp-nav-pill" ref={dropdownRef}>
            <a
              href="#home"
              className={`lp-nav-link ${activeSection === 'home' ? 'active' : ''}`}
            >
              Home
            </a>
            <a
              href="#features"
              className={`lp-nav-link ${activeSection === 'features' ? 'active' : ''}`}
            >
              Features
            </a>
            <button
              type="button"
              className={`lp-nav-link ${useCasesOpen ? 'active' : ''}`}
              aria-expanded={useCasesOpen}
              onClick={() => setUseCasesOpen((open) => !open)}
            >
              Use Cases
              <ChevronDown size={15} strokeWidth={2} aria-hidden="true" />
            </button>
            <a
              href="#security"
              className={`lp-nav-link ${activeSection === 'security' ? 'active' : ''}`}
            >
              Security
            </a>
            <a
              href="#evaluation"
              className={`lp-nav-link ${activeSection === 'evaluation' ? 'active' : ''}`}
            >
              Evaluation
            </a>

            {useCasesOpen && (
              <div className="lp-dropdown" role="menu" aria-label="Use cases">
                <svg
                  className="lp-cloud-svg"
                  viewBox="0 0 700 320"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="cloudFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
                      <stop offset="100%" stopColor="#EDF5FF" stopOpacity="0.96" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M90 286 C34 286 8 248 8 196 C8 152 32 114 74 102 C82 48 134 18 196 24 C236 4 298 4 350 24 C402 4 464 4 504 24 C566 18 618 48 626 102 C668 114 692 152 692 196 C692 248 666 286 610 286 C560 302 492 302 444 288 C392 306 308 306 256 288 C208 302 140 302 90 286 Z"
                    fill="url(#cloudFill)"
                    stroke="rgba(10, 108, 220, 0.16)"
                    strokeWidth="2"
                  />
                </svg>
                <div className="lp-dropdown-col">
                  {USE_CASES_LEFT.map((item) => (
                    <a
                      key={item.title}
                      href={item.href}
                      className="lp-dropdown-item"
                      role="menuitem"
                      onClick={() => setUseCasesOpen(false)}
                    >
                      <strong>{item.title}</strong>
                      <span>{item.description}</span>
                    </a>
                  ))}
                </div>
                <div className="lp-dropdown-divider" aria-hidden="true" />
                <div className="lp-dropdown-col">
                  {USE_CASES_RIGHT.map((item) => (
                    <a
                      key={item.title}
                      href={item.href}
                      className="lp-dropdown-item"
                      role="menuitem"
                      onClick={() => setUseCasesOpen(false)}
                    >
                      <strong>{item.title}</strong>
                      <span>{item.description}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lp-nav-actions">
            <Link to="/login" className="lp-btn-ghost">
              Sign In
            </Link>
            <Link to="/signup" className="lp-btn-primary">
              Sign Up
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* 2. Full-Height Hero Section */}
        <section className="lp-hero" id="home" data-spy>
          <div className="lp-hero-grid-bg" aria-hidden="true" />
          <div className="lp-hero-orb lp-hero-orb-a" aria-hidden="true" />
          <div className="lp-hero-orb lp-hero-orb-b" aria-hidden="true" />

          <div className="lp-nav-container lp-hero-layout">
            <div>
              <div className="lp-hero-kicker">
                <span className="lp-live-dot" aria-hidden="true" />
                PRIORITY ALERT ROUTING · PS-071
              </div>
              <h1 className="lp-hero-h1">
                Route critical alerts{' '}
                <span>without the noise.</span>
              </h1>
              <p className="lp-hero-lead">
                Intima-X classifies English, Tamil, and Tanglish notifications, collapses
                duplicates with pgvector, respects quiet hours, and escalates across
                Push, SMS, and Email.
              </p>
              <div className="lp-hero-cta">
                <Link to="/signup" className="lp-btn-primary lp-btn-lg">
                  Open workspace
                  <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
                </Link>
                <a href="#features" className="lp-btn-ghost lp-btn-lg">
                  Explore workflow
                </a>
              </div>
            </div>

            <div className="lp-hero-visual" aria-hidden="true">
              <div className="lp-radar-ring" />
              <div className="lp-radar-ring lp-radar-ring-b" />

              <svg
                className="lp-bell-float"
                viewBox="0 0 240 260"
                fill="none"
              >
                <defs>
                  <linearGradient id="lpBellBody" x1="35" y1="32" x2="194" y2="213" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#F0FCFF" />
                    <stop offset=".24" stopColor="#8EE0FF" />
                    <stop offset=".58" stopColor="#0A95F0" />
                    <stop offset="1" stopColor="#0A1F5C" />
                  </linearGradient>
                  <linearGradient id="lpBellBase" x1="77" y1="206" x2="171" y2="241" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#B8F0FF" />
                    <stop offset=".5" stopColor="#0A6CDC" />
                    <stop offset="1" stopColor="#0A1F5C" />
                  </linearGradient>
                </defs>
                <ellipse cx="120" cy="236" rx="74" ry="12" fill="rgba(10,31,92,0.12)" />
                <path
                  d="M120 18c-12 0-21 9-21 21v9c-35 10-58 43-58 83v28c0 17-8 32-23 45-7 6-2 18 8 18h188c10 0 15-12 8-18-15-13-23-28-23-45v-28c0-40-23-73-58-83v-9c0-12-9-21-21-21Z"
                  fill="url(#lpBellBody)"
                  stroke="#FFFFFF"
                  strokeWidth="3"
                />
                <path
                  d="M81 225c4 13 19 22 39 22s35-9 39-22H81Z"
                  fill="url(#lpBellBase)"
                />
                <path
                  d="M68 92c-9 18-12 38-10 56"
                  stroke="rgba(255,255,255,0.72)"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              </svg>

              <div className="lp-float-pill lp-pill-top">
                <span className="lp-live-dot" />
                <div>
                  <strong>Critical · Production outage</strong>
                  <small>Delivered via Push in 2 ms</small>
                </div>
              </div>

              <div className="lp-float-pill lp-pill-bottom">
                <Bell size={16} strokeWidth={2} color="var(--brand-primary)" />
                <div>
                  <strong>2 duplicates collapsed</strong>
                  <small>pgvector similarity 0.91</small>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="lp-scroll-cue"
            aria-label="Scroll to features"
            onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
          >
            <ArrowDown size={18} strokeWidth={2} />
          </button>
        </section>

        {/* 3. Features Section: Auto-Looping 4-Scene Product Reel */}
        <section className="lp-section lp-reveal" id="features" data-spy>
          <div className="lp-section-container">
            <div className="lp-section-head">
              <h2>Four-stage notification pipeline</h2>
              <p>
                Inspect each stage of the Intima-X routing engine, or pause the reel and
                test multilingual keyword rules live.
              </p>
            </div>
            <FeatureReel />
          </div>
        </section>

        {/* 4. Trust & Security Section */}
        <section className="lp-section lp-reveal" id="security" data-spy>
          <div className="lp-section-container sec-split">
            <div className="sec-visual-card">
              <div className="sec-shield-badge">
                <ShieldCheck size={16} strokeWidth={2} aria-hidden="true" />
                Verified Security Architecture
              </div>
              <div>
                <h3 style={{ margin: '0 0 8px', color: 'var(--ink-dark)', fontSize: 22 }}>
                  Account-scoped by default
                </h3>
                <p style={{ margin: 0, color: 'var(--ink-mid)', fontSize: 14, lineHeight: 1.6 }}>
                  Every query, feedback vector, and delivery attempt enforces strict user
                  ownership and production secret validation.
                </p>
              </div>
              <pre className="sec-code-block">
                {`GET  /alerts          -> Bearer JWT (user_id)\nPOST /ingest          -> X-API-Key (60/min)\nCORS_ORIGINS          -> explicit allowlist\nJWT_SECRET_KEY        -> >= 32 random chars`}
              </pre>
            </div>

            <div className="sec-accordion">
              <div className="lp-section-head" style={{ marginBottom: 24 }}>
                <h2>Security and access control</h2>
                <p>Select any safeguard below to inspect how Intima-X protects your data.</p>
              </div>

              {SECURITY_ROWS.map((row) => {
                const expanded = openSecurityId === row.id
                return (
                  <div className="sec-row" key={row.id}>
                    <button
                      type="button"
                      className="sec-trigger"
                      aria-expanded={expanded}
                      onClick={() => setOpenSecurityId(expanded ? null : row.id)}
                    >
                      <span className="sec-trigger-left">
                        <Lock size={18} strokeWidth={2} color="var(--brand-primary)" aria-hidden="true" />
                        <span>{row.title}</span>
                      </span>
                      <ChevronDown
                        size={18}
                        strokeWidth={2}
                        style={{
                          transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.2s ease',
                        }}
                        aria-hidden="true"
                      />
                    </button>
                    {expanded && <div className="sec-panel">{row.summary}</div>}
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* 5. Measured Evaluation Section + One-Shot Sprinkle Burst */}
        <section
          className="lp-section pricing-section lp-reveal"
          id="evaluation"
          data-spy
          ref={evaluationRef}
        >
          {sprinkleKey > 0 && (
            <div className="sprinkle-layer" key={sprinkleKey} aria-hidden="true">
              {SPRINKLE_PARTICLES.map((p, idx) => (
                <span
                  key={idx}
                  className="sprinkle-dot"
                  style={{
                    left: p.left,
                    animationDelay: p.delay,
                    background: p.color,
                  }}
                />
              ))}
            </div>
          )}

          <div className="lp-section-container">
            <div className="pricing-header">
              <h2>Measured evaluation</h2>
              <p>
                Real numbers from the Phase 7 evaluation scripts and local concurrency
                benchmark. Synthetic datasets are labeled explicitly.
              </p>
            </div>

            <div className="pricing-grid">
              {EVALUATION_HIGHLIGHTS.map((item) => (
                <article
                  key={item.id}
                  className={`pricing-card ${item.highlighted ? 'highlighted' : ''}`}
                >
                  <div>
                    <span className="reel-kicker">{item.kicker}</span>
                    <div className="pricing-price">{item.metric}</div>
                    <small style={{ color: 'var(--ink-muted)', display: 'block', marginBottom: 12 }}>
                      {item.caption}
                    </small>
                    <p style={{ margin: '0 0 20px', color: 'var(--ink-mid)', fontSize: 14, lineHeight: 1.55 }}>
                      {item.description}
                    </p>
                    <ul className="pricing-features">
                      {item.points.map((pt) => (
                        <li key={pt}>
                          <Check size={16} strokeWidth={2} color="var(--accent)" aria-hidden="true" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    to="/signup"
                    className={item.highlighted ? 'lp-btn-primary' : 'lp-btn-ghost'}
                  >
                    Open workspace
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* 6. Single-Row Footer */}
      <footer className="lp-footer">
        <div className="lp-section-container lp-footer-row">
          <span>Intima-X · Smart Notification and Priority Alert Routing (PS-071)</span>
          <div className="lp-footer-links">
            <Link to="/login">Sign In</Link>
            <Link to="/signup">Create Account</Link>
          </div>
        </div>
      </footer>

      {/* Fixed Bottom Mobile Dock (<= 720px) */}
      <nav className="mobile-dock" aria-label="Mobile quick navigation">
        <a href="#home" className={activeSection === 'home' ? 'active' : ''}>
          <Home size={18} strokeWidth={2} />
          <span>Home</span>
        </a>
        <a href="#features" className={activeSection === 'features' ? 'active' : ''}>
          <Layers size={18} strokeWidth={2} />
          <span>Features</span>
        </a>
        <a href="#security" className={activeSection === 'security' ? 'active' : ''}>
          <Shield size={18} strokeWidth={2} />
          <span>Security</span>
        </a>
        <a href="#evaluation" className={activeSection === 'evaluation' ? 'active' : ''}>
          <BarChart3 size={18} strokeWidth={2} />
          <span>Metrics</span>
        </a>
      </nav>
    </div>
  )
}
