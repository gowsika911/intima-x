import { Suspense, lazy, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Menu, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { BellMotif, Button } from '../components/ui'
import { HeroSimulator } from '../components/landing/HeroSimulator'
import { useDocumentMeta } from '../lib/useDocumentMeta'

const LandingSections = lazy(() =>
  import('../components/landing/LandingSections').then((mod) => ({
    default: mod.LandingSections,
  })),
)

const HEADLINE_TOP = ['Route', 'critical', 'alerts']
const HEADLINE_ACCENT = ['without', 'the', 'noise.']

export default function LandingPage() {
  useDocumentMeta(
    'Intima-X | Smart Notification and Priority Alert Routing',
    'Classify incoming alerts in English, Tamil, and Tanglish, suppress duplicates, respect quiet hours, and escalate unacknowledged alerts.',
  )

  const reducedMotion = useReducedMotion()
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="ix-public-root">
      <header className={`ix-pub-header ${scrolled ? 'scrolled' : ''}`}>
        <div className="ix-container ix-pub-nav-inner">
          <Link className="ix-pub-brand" to="/" aria-label="Intima-X home">
            <BellMotif size="sm" />
            <span>
              intima<b>-x</b>
            </span>
          </Link>

          <nav className="ix-pub-links" aria-label="Primary navigation">
            <a href="#how-it-works">How it works</a>
            <a href="#features">Capabilities</a>
            <a href="#architecture">Architecture</a>
            <a href="#results">Evaluation</a>
          </nav>

          <div className="ix-pub-actions">
            <Link to="/login" className="ix-btn ix-btn-ghost ix-btn-sm">
              Sign in
            </Link>
            <Link to="/signup" className="ix-btn ix-btn-primary ix-btn-sm">
              Create account
              <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>

          <button
            type="button"
            className="ix-pub-menu-btn"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X size={20} strokeWidth={2} /> : <Menu size={20} strokeWidth={2} />}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav className="ix-pub-mobile-drawer" aria-label="Mobile navigation">
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>
              How it works
            </a>
            <a href="#features" onClick={() => setMobileMenuOpen(false)}>
              Capabilities
            </a>
            <a href="#architecture" onClick={() => setMobileMenuOpen(false)}>
              Architecture
            </a>
            <a href="#results" onClick={() => setMobileMenuOpen(false)}>
              Evaluation
            </a>
            <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
              Sign in
            </Link>
            <Link
              to="/signup"
              className="ix-btn ix-btn-primary"
              onClick={() => setMobileMenuOpen(false)}
            >
              Create account
            </Link>
          </nav>
        )}
      </header>

      <main>
        {/* Asymmetric Hero */}
        <section className="ix-hero">
          <div className="ix-container ix-hero-grid">
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="ix-hero-eyebrow">Priority Alert Routing</div>

              <h1 className="ix-hero-title">
                <span style={{ display: 'block' }}>
                  {HEADLINE_TOP.map((word, idx) => (
                    <span key={word} className="ix-word-mask">
                      <motion.span
                        style={{ display: 'inline-block' }}
                        initial={reducedMotion ? false : { y: '100%' }}
                        animate={{ y: '0%' }}
                        transition={{
                          duration: 0.34,
                          delay: reducedMotion ? 0 : 0.04 + idx * 0.05,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      >
                        {word}
                      </motion.span>
                    </span>
                  ))}
                </span>
                <span style={{ display: 'block', color: 'var(--ix-blue)' }}>
                  {HEADLINE_ACCENT.map((word, idx) => (
                    <span key={word} className="ix-word-mask">
                      <motion.span
                        style={{ display: 'inline-block' }}
                        initial={reducedMotion ? false : { y: '100%' }}
                        animate={{ y: '0%' }}
                        transition={{
                          duration: 0.34,
                          delay: reducedMotion ? 0 : 0.18 + idx * 0.05,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      >
                        {word}
                      </motion.span>
                    </span>
                  ))}
                </span>
              </h1>

              <p className="ix-hero-sub">
                Intima-X classifies incoming notifications in English, Tamil, and Tanglish,
                collapses duplicates with pgvector embeddings, holds non-critical alerts
                during quiet hours, and escalates unacknowledged incidents across Push,
                SMS, and Email.
              </p>

              <div className="ix-hero-cta">
                <Link to="/signup" className="ix-btn ix-btn-primary ix-btn-lg">
                  Open workspace
                  <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
                </Link>
                <a href="#how-it-works" className="ix-btn ix-btn-outline ix-btn-lg">
                  Inspect pipeline
                </a>
              </div>

              <div className="ix-hero-facts">
                <span>
                  <strong>4</strong> urgency tiers
                </span>
                <span>
                  <strong>30 min</strong> dedupe window
                </span>
                <span>
                  <strong>3</strong> fallback channels
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: reducedMotion ? 0 : 0.35 }}
            >
              <HeroSimulator />
            </motion.div>
          </div>
        </section>

        <div className="ix-container">
          <div className="ix-bell-divider" aria-hidden="true">
            <span className="ix-bell-divider-line" />
            <BellMotif size="sm" />
            <span className="ix-bell-divider-line" />
          </div>
        </div>

        <Suspense
          fallback={
            <div className="ix-container ix-section">
              <Button variant="ghost" loading>
                Loading interactive sections
              </Button>
            </div>
          }
        >
          <LandingSections />
        </Suspense>
      </main>

      <footer className="ix-pub-footer">
        <div className="ix-container ix-pub-footer-inner">
          <Link className="ix-pub-brand" to="/" aria-label="Intima-X home">
            <BellMotif size="sm" />
            <span>
              intima<b>-x</b>
            </span>
          </Link>
          <span>Smart Notification and Priority Alert Routing System</span>
          <span>2026 Intima-X</span>
        </div>
      </footer>
    </div>
  )
}
