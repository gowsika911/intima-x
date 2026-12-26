import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MotionConfig, motion } from 'motion/react'
import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  Bell,
  Briefcase,
  CheckCircle2,
  Clock,
  Cpu,
  CreditCard,
  GitMerge,
  GraduationCap,
  Home,
  Inbox,
  Layers,
  Lock,
  Send,
  ServerCrash,
  Shield,
  ShieldCheck,
  Sliders,
  Sparkles,
} from 'lucide-react'
import { FeatureReel } from '../components/landing/FeatureReel'
import { BellMotif } from '../components/ui'
import {
  EVALUATION_METRICS,
  FEATURE_CARDS,
  MODEL_COMPARISON_BARS,
  SECURITY_PILLARS,
  USE_CASE_CARDS,
  WORKFLOW_STEPS,
} from '../content/landingData'
import { useDocumentMeta } from '../lib/useDocumentMeta'

const FEATURE_ICONS = {
  classification: <Cpu size={20} strokeWidth={2} aria-hidden="true" />,
  dedupe: <GitMerge size={20} strokeWidth={2} aria-hidden="true" />,
  'quiet-hours': <Clock size={20} strokeWidth={2} aria-hidden="true" />,
  delivery: <Send size={20} strokeWidth={2} aria-hidden="true" />,
} as const

const WORKFLOW_ICONS = {
  receive: <Inbox size={20} strokeWidth={2} aria-hidden="true" />,
  analyze: <Sparkles size={20} strokeWidth={2} aria-hidden="true" />,
  classify: <Cpu size={20} strokeWidth={2} aria-hidden="true" />,
  route: <Send size={20} strokeWidth={2} aria-hidden="true" />,
} as const

const USE_CASE_ICONS = {
  outage: <ServerCrash size={20} strokeWidth={2} aria-hidden="true" />,
  academic: <GraduationCap size={20} strokeWidth={2} aria-hidden="true" />,
  payment: <CreditCard size={20} strokeWidth={2} aria-hidden="true" />,
  business: <Briefcase size={20} strokeWidth={2} aria-hidden="true" />,
} as const

const SECURITY_ICONS = {
  auth: <Lock size={18} strokeWidth={2} aria-hidden="true" />,
  privacy: <Shield size={18} strokeWidth={2} aria-hidden="true" />,
  encrypted: <ShieldCheck size={18} strokeWidth={2} aria-hidden="true" />,
  preferences: <Sliders size={18} strokeWidth={2} aria-hidden="true" />,
} as const

const fadeUpProps = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.18 },
  transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
}

export default function LandingPage() {
  useDocumentMeta(
    'Intima-X | Smart Notification Management',
    'Classify incoming alerts in English, Tamil, and Tanglish, suppress duplicates with pgvector, respect quiet hours, and route alerts across Push, SMS, and Email.',
  )

  const [activeSection, setActiveSection] = useState('home')
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })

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

    return () => {
      window.removeEventListener('scroll', onScroll)
      spyObserver.disconnect()
    }
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <div className="lp-root">
        {/* 1. Sticky Glassmorphic Navbar */}
        <header className={`lp-header ${scrolled ? 'is-scrolled' : ''}`}>
          <div className="lp-container lp-nav-grid">
            <Link className="lp-brand" to="/" aria-label="Intima-X home">
              <BellMotif size="sm" />
              <span>
                intima<b>-x</b>
              </span>
            </Link>

            <nav className="lp-nav-pill" aria-label="Primary navigation">
              <a href="#home" className={`lp-nav-link ${activeSection === 'home' ? 'active' : ''}`}>
                Home
              </a>
              <a
                href="#features"
                className={`lp-nav-link ${activeSection === 'features' ? 'active' : ''}`}
              >
                Features
              </a>
              <a
                href="#use-cases"
                className={`lp-nav-link ${activeSection === 'use-cases' ? 'active' : ''}`}
              >
                Use Cases
              </a>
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
            </nav>

            <div className="lp-nav-actions">
              <Link to="/login" className="lp-btn-outline">
                Sign In
              </Link>
              <Link to="/signup" className="lp-btn-primary">
                Sign Up
              </Link>
            </div>
          </div>
        </header>

        <main>
          {/* 2. Hero Section (Light Blue) */}
          <section className="lp-hero" id="home" data-spy>
            <div className="lp-hero-grid-bg" aria-hidden="true" />
            <div className="lp-hero-glow" aria-hidden="true" />

            <div className="lp-container lp-hero-layout">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="lp-hero-kicker">
                  <span className="lp-live-dot" aria-hidden="true" />
                  SMART NOTIFICATION MANAGEMENT · PS-071
                </div>
                <h1 className="lp-hero-h1">
                  Route critical alerts <span>without the noise.</span>
                </h1>
                <p className="lp-hero-lead">
                  Intima-X classifies English, Tamil, and Tanglish notifications, collapses
                  duplicates with pgvector, respects quiet hours, and escalates across Push,
                  SMS, and Email.
                </p>
                <div className="lp-hero-cta">
                  <Link to="/signup" className="lp-btn-primary lp-btn-lg">
                    Open Workspace
                    <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
                  </Link>
                  <a href="#how-it-works" className="lp-btn-outline lp-btn-lg">
                    Explore Workflow
                  </a>
                </div>
              </motion.div>

              <motion.div
                className="lp-hero-visual"
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="lp-bell-glow" />
                <div className="lp-radar-ring" />
                <div className="lp-radar-ring lp-radar-ring-b" />

                <motion.svg
                  className="lp-bell-float"
                  viewBox="0 0 240 260"
                  fill="none"
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <defs>
                    <linearGradient
                      id="lpBellBody"
                      x1="35"
                      y1="32"
                      x2="194"
                      y2="213"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop stopColor="#F0FCFF" />
                      <stop offset=".24" stopColor="#42B9F5" />
                      <stop offset=".58" stopColor="#087FE5" />
                      <stop offset="1" stopColor="#0C2461" />
                    </linearGradient>
                    <linearGradient
                      id="lpBellBase"
                      x1="77"
                      y1="206"
                      x2="171"
                      y2="241"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop stopColor="#B8F0FF" />
                      <stop offset=".5" stopColor="#087FE5" />
                      <stop offset="1" stopColor="#0C2461" />
                    </linearGradient>
                  </defs>
                  <ellipse cx="120" cy="236" rx="74" ry="12" fill="rgba(12,36,97,0.14)" />
                  <path
                    d="M120 18c-12 0-21 9-21 21v9c-35 10-58 43-58 83v28c0 17-8 32-23 45-7 6-2 18 8 18h188c10 0 15-12 8-18-15-13-23-28-23-45v-28c0-40-23-73-58-83v-9c0-12-9-21-21-21Z"
                    fill="url(#lpBellBody)"
                    stroke="#FFFFFF"
                    strokeWidth="3"
                  />
                  <path d="M81 225c4 13 19 22 39 22s35-9 39-22H81Z" fill="url(#lpBellBase)" />
                  <path
                    d="M68 92c-9 18-12 38-10 56"
                    stroke="rgba(255,255,255,0.72)"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </motion.svg>

                <motion.div
                  className="lp-float-pill lp-pill-top"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <span className="lp-live-dot" />
                  <div>
                    <strong>Critical · Production outage</strong>
                    <small>Delivered via Push in 2 ms</small>
                  </div>
                </motion.div>

                <motion.div
                  className="lp-float-pill lp-pill-bottom"
                  animate={{ y: [0, 6, 0] }}
                  transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                >
                  <Bell size={16} strokeWidth={2} color="#087FE5" />
                  <div>
                    <strong>2 duplicates collapsed</strong>
                    <small>pgvector similarity 0.91</small>
                  </div>
                </motion.div>
              </motion.div>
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

          {/* 3. Features Section (White) */}
          <section className="lp-section lp-section-white" id="features" data-spy>
            <div className="lp-container">
              <motion.div className="lp-section-head" {...fadeUpProps}>
                <span className="lp-section-kicker">CAPABILITIES</span>
                <h2>Core capabilities built for signal over noise</h2>
                <p>
                  Every incoming alert passes through deterministic rules, multilingual ML,
                  semantic deduplication, and multi-channel delivery.
                </p>
              </motion.div>

              <div className="lp-features-grid">
                {FEATURE_CARDS.map((card, idx) => (
                  <motion.article
                    key={card.id}
                    className="lp-feature-card"
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.4, delay: idx * 0.06 }}
                  >
                    <div className="lp-icon-box">
                      {FEATURE_ICONS[card.id as keyof typeof FEATURE_ICONS]}
                    </div>
                    <h3>{card.title}</h3>
                    <p>{card.description}</p>
                  </motion.article>
                ))}
              </div>

              <motion.div style={{ marginTop: 40 }} {...fadeUpProps}>
                <FeatureReel />
              </motion.div>
            </div>
          </section>

          {/* 4. How It Works Section (Light Blue) */}
          <section className="lp-section lp-section-tinted" id="how-it-works">
            <div className="lp-container">
              <motion.div className="lp-section-head" {...fadeUpProps}>
                <span className="lp-section-kicker">HOW IT WORKS</span>
                <h2>Four steps from notification to delivery</h2>
                <p>
                  A transparent routing pipeline that never blocks critical alerts even when
                  external models are offline.
                </p>
              </motion.div>

              <div className="lp-workflow-grid">
                {WORKFLOW_STEPS.map((step, idx) => (
                  <motion.div
                    key={step.id}
                    className="lp-workflow-card"
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.4, delay: idx * 0.07 }}
                  >
                    <div className="lp-workflow-top">
                      <div className="lp-icon-box">
                        {WORKFLOW_ICONS[step.id as keyof typeof WORKFLOW_ICONS]}
                      </div>
                      <span className="lp-step-badge">{step.step}</span>
                    </div>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          {/* 5. Use Cases Section (White) */}
          <section className="lp-section lp-section-white" id="use-cases" data-spy>
            <div className="lp-container">
              <motion.div className="lp-section-head" {...fadeUpProps}>
                <span className="lp-section-kicker">USE CASES</span>
                <h2>Designed for high-stakes notifications</h2>
                <p>
                  Handle infrastructure incidents, multilingual academic updates, billing
                  deadlines, and team escalations in one workspace.
                </p>
              </motion.div>

              <div className="lp-usecases-grid">
                {USE_CASE_CARDS.map((item, idx) => (
                  <motion.article
                    key={item.id}
                    className="lp-usecase-card"
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.4, delay: idx * 0.06 }}
                  >
                    <div className="lp-usecase-head">
                      <div className="lp-icon-box">
                        {USE_CASE_ICONS[item.id as keyof typeof USE_CASE_ICONS]}
                      </div>
                      <span className="lp-usecase-tag">{item.tag}</span>
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </motion.article>
                ))}
              </div>
            </div>
          </section>

          {/* 6. Security Section (Light Blue) */}
          <section className="lp-section lp-section-tinted" id="security" data-spy>
            <div className="lp-container lp-security-split">
              <motion.div className="lp-security-shield-card" {...fadeUpProps}>
                <div className="lp-shield-visual" aria-hidden="true">
                  <div className="lp-shield-ring" />
                  <svg className="lp-shield-svg" viewBox="0 0 120 132" fill="none">
                    <defs>
                      <linearGradient id="secShieldGrad" x1="16" y1="8" x2="104" y2="124" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#42B9F5" />
                        <stop offset="0.55" stopColor="#087FE5" />
                        <stop offset="1" stopColor="#0C2461" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M60 8L16 26v34c0 30 19 56 44 64 25-8 44-34 44-64V26L60 8Z"
                      fill="url(#secShieldGrad)"
                      stroke="#FFFFFF"
                      strokeWidth="3"
                    />
                    <path
                      d="M44 66l11 11 22-24"
                      stroke="#FFFFFF"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                <div>
                  <span className="lp-section-kicker">SECURITY & PRIVACY</span>
                  <h3>Account-scoped protection by default</h3>
                  <p>
                    Every database query, webhook key, and feedback vector is isolated by
                    authenticated user ID, with optional Fernet encryption and local Ollama privacy.
                  </p>
                </div>

                <pre className="sec-code-block">
                  {`GET  /alerts          -> Bearer JWT (user_id)\nPOST /ingest          -> SHA-256 X-API-Key\nDATA_ENCRYPTION_KEY   -> Fernet enc:v1 at rest\nOLLAMA_MODEL          -> Local private inference`}
                </pre>
              </motion.div>

              <div className="lp-security-grid">
                {SECURITY_PILLARS.map((item, idx) => (
                  <motion.article
                    key={item.id}
                    className="lp-security-card"
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.35, delay: idx * 0.06 }}
                  >
                    <div className="lp-icon-box lp-icon-box-sm">
                      {SECURITY_ICONS[item.id as keyof typeof SECURITY_ICONS]}
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </motion.article>
                ))}
              </div>
            </div>
          </section>

          {/* 7. Evaluation Section (White) */}
          <section className="lp-section lp-section-white" id="evaluation" data-spy>
            <div className="lp-container">
              <motion.div className="lp-section-head" {...fadeUpProps}>
                <span className="lp-section-kicker">EVALUATION</span>
                <h2>Measured classification and delivery metrics</h2>
                <p>
                  Actual results from the Phase 7 evaluation suite and local FastAPI + PostgreSQL
                  benchmark. Synthetic datasets are labeled explicitly below.
                </p>
              </motion.div>

              <motion.div className="lp-eval-dashboard" {...fadeUpProps}>
                <div className="lp-eval-metrics-grid">
                  {EVALUATION_METRICS.map((metric) => (
                    <article key={metric.id} className="lp-eval-metric-card">
                      <span className="lp-eval-label">{metric.label}</span>
                      <div className="lp-eval-value">{metric.value}</div>
                      <span className="lp-eval-source">{metric.sourceLabel}</span>
                      <p>{metric.detail}</p>
                    </article>
                  ))}
                </div>

                <div className="lp-eval-bars-panel">
                  <div className="lp-eval-bars-head">
                    <strong>Priority classification comparison</strong>
                    <span>48-row synthetic holdout · 0 overlap with 180-row training set</span>
                  </div>
                  <div className="lp-eval-bars-list">
                    {MODEL_COMPARISON_BARS.map((row) => (
                      <div key={row.label} className="lp-eval-bar-row">
                        <div className="lp-eval-bar-meta">
                          <span>{row.label}</span>
                          <strong>{row.pct.toFixed(1)}%</strong>
                        </div>
                        <div className="lp-eval-bar-track">
                          <div
                            className="lp-eval-bar-fill"
                            style={{ width: `${row.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="lp-eval-foot">
                    <span>
                      <CheckCircle2 size={15} strokeWidth={2} color="#059669" aria-hidden="true" />
                      Simulated delivery adapters active by default; optional FCM, Twilio SMS, Web Push, Telegram, and SMTP supported.
                    </span>
                    <Link to="/signup" className="lp-btn-primary">
                      Open Workspace
                      <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            </div>
          </section>
        </main>

        {/* 8. Footer */}
        <footer className="lp-footer">
          <div className="lp-container lp-footer-row">
            <span>Intima-X · Smart Notification Management (PS-071)</span>
            <div className="lp-footer-links">
              <Link to="/login">Sign In</Link>
              <Link to="/signup">Create Account</Link>
            </div>
          </div>
        </footer>

        {/* Mobile Dock (<= 720px) */}
        <nav className="mobile-dock" aria-label="Mobile quick navigation">
          <a href="#home" className={activeSection === 'home' ? 'active' : ''}>
            <Home size={18} strokeWidth={2} />
            <span>Home</span>
          </a>
          <a href="#features" className={activeSection === 'features' ? 'active' : ''}>
            <Layers size={18} strokeWidth={2} />
            <span>Features</span>
          </a>
          <a href="#use-cases" className={activeSection === 'use-cases' ? 'active' : ''}>
            <Briefcase size={18} strokeWidth={2} />
            <span>Cases</span>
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
    </MotionConfig>
  )
}
