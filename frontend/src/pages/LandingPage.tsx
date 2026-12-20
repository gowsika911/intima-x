import { Link } from 'react-router-dom'

function BellMark({ small = false }: { small?: boolean }) {
  return (
    <span className={small ? 'brand-mark brand-mark-small' : 'brand-mark'} aria-hidden="true">
      <svg viewBox="0 0 40 40" fill="none">
        <path d="M11.5 27.5h17c-2.1-2.2-2.8-4.8-2.8-9.2 0-3.8-2.2-6.5-5.7-6.5s-5.7 2.7-5.7 6.5c0 4.4-.7 7-2.8 9.2Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"/>
        <path d="M17 31c.5 1.4 1.5 2.1 3 2.1s2.5-.7 3-2.1" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
        <path d="M29.5 12.5 32 10m-24 2.5L5.5 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      </svg>
    </span>
  )
}

const CURRENT_YEAR = new Date().getFullYear()

const features = [
  { number: '01', title: 'Know what matters', description: 'Every incoming alert is classified by urgency, so critical updates get attention first.', tag: 'Smart priority' },
  { number: '02', title: 'Less noise, more signal', description: 'Duplicate alerts are detected and quiet hours hold non-urgent notifications until later.', tag: 'Noise reduction' },
  { number: '03', title: 'A reliable delivery path', description: 'If one delivery channel is unavailable, Intima-X can move to the next configured channel.', tag: 'Fallback routing' },
]

function AlertPreview() {
  return (
    <div className="preview-wrap" aria-label="Illustration of prioritized notifications">
      <div className="preview-orbit orbit-one" />
      <div className="preview-orbit orbit-two" />
      <div className="preview-glow" />
      <div className="preview-bell">
        <div className="bell-3d-shell" aria-hidden="true">
          <svg className="bell-3d-art" viewBox="0 0 240 260" role="img" aria-label="Three dimensional blue notification bell">
            <defs>
              <linearGradient id="bellBody" x1="35" y1="32" x2="194" y2="213" gradientUnits="userSpaceOnUse"><stop stopColor="#F0FCFF"/><stop offset=".22" stopColor="#9BE4FF"/><stop offset=".56" stopColor="#2AADEB"/><stop offset="1" stopColor="#075A9B"/></linearGradient>
              <linearGradient id="bellSide" x1="175" y1="74" x2="224" y2="198" gradientUnits="userSpaceOnUse"><stop stopColor="#8BE0FF"/><stop offset="1" stopColor="#07518D"/></linearGradient>
              <linearGradient id="bellBase" x1="77" y1="206" x2="171" y2="241" gradientUnits="userSpaceOnUse"><stop stopColor="#B8F0FF"/><stop offset=".5" stopColor="#168DD2"/><stop offset="1" stopColor="#064A82"/></linearGradient>
              <radialGradient id="bellShine" cx="0" cy="0" r="1" gradientTransform="matrix(63 78 -56 45 78 55)" gradientUnits="userSpaceOnUse"><stop stopColor="white" stopOpacity=".94"/><stop offset="1" stopColor="white" stopOpacity="0"/></radialGradient>
              <filter id="bellShadow" x="8" y="12" width="235" height="250" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="10"/></filter>
            </defs>
            <ellipse cx="123" cy="226" rx="77" ry="16" fill="#075A9B" opacity=".22" filter="url(#bellShadow)"/>
            <path d="M120 18c-12 0-21 9-21 21v9c-35 10-58 43-58 83v28c0 17-8 32-23 45-7 6-2 18 8 18h188c10 0 15-12 8-18-15-13-23-28-23-45v-28c0-40-23-73-58-83v-9c0-12-9-21-21-21Z" fill="url(#bellBody)" stroke="#E5FAFF" strokeWidth="3"/>
            <path d="M120 18c-12 0-21 9-21 21v9c-35 10-58 43-58 83v28c0 17-8 32-23 45-7 6-2 18 8 18h188c10 0 15-12 8-18-15-13-23-28-23-45v-28c0-40-23-73-58-83v-9c0-12-9-21-21-21Z" fill="url(#bellShine)"/>
            <path d="M120 18c-12 0-21 9-21 21v9c-35 10-58 43-58 83v28c0 17-8 32-23 45-7 6-2 18 8 18h188c10 0 15-12 8-18-15-13-23-28-23-45v-28c0-40-23-73-58-83v-9c0-12-9-21-21-21Z" fill="none" stroke="white" strokeOpacity=".62" strokeWidth="3"/>
            <path d="M176 67c18 19 27 42 27 68v28c0 17 8 32 23 45 7 6 2 18-8 18h-24c10 0 15-12 8-18-15-13-23-28-23-45v-28c0-27-9-50-27-68-7-7-16-12-26-16 19 1 37 6 50 16Z" fill="url(#bellSide)" opacity=".62"/>
            <path d="M81 225c4 13 19 22 39 22s35-9 39-22H81Z" fill="url(#bellBase)" stroke="#D9F7FF" strokeWidth="2"/>
            <path d="M101 225c2 8 9 13 19 13s17-5 19-13" stroke="white" strokeOpacity=".75" strokeWidth="2" strokeLinecap="round"/>
            <path d="M67 91c-9 18-12 38-10 58" stroke="white" strokeOpacity=".72" strokeWidth="6" strokeLinecap="round"/>
            <circle cx="120" cy="39" r="5" fill="white" fillOpacity=".9"/>
          </svg>
          <span className="bell-3d-ping"><i /></span>
        </div>
      </div>
      <div className="alert-card alert-critical">
        <span className="alert-dot dot-critical" />
        <div><strong>Service outage</strong><small>Critical · Just now</small></div>
        <span className="alert-arrow">↗</span>
      </div>
      <div className="alert-card alert-normal">
        <span className="alert-dot dot-normal" />
        <div><strong>Weekly report ready</strong><small>Normal · Queued</small></div>
        <span className="queue-pill">Quiet hours</span>
      </div>
      <div className="preview-caption"><span className="caption-check">✓</span> Prioritized and routed intelligently</div>
    </div>
  )
}

export default function LandingPage() {
  return (
    <main className="landing-shell">
      <header className="site-header">
        <Link className="brand" to="/" aria-label="Intima-X home"><BellMark small /><span>intima<span className="brand-accent">-x</span></span></Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#features">Features</a>
        </nav>
        <div className="header-actions">
          <Link className="nav-login" to="/login">Log in</Link>
          <Link className="button button-primary button-small" to="/signup">Get started <span aria-hidden="true">→</span></Link>
        </div>
      </header>

      <section className="hero-section">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-pulse" /> INTELLIGENT ALERT MANAGEMENT</div>
          <h1>Every alert.<br /><span>Handled intelligently.</span></h1>
          <p className="hero-description">Cut through notification noise. Intima-X understands urgency, filters duplicates and routes important alerts through a reliable delivery path.</p>
          <div className="hero-actions">
            <Link className="button button-primary" to="/signup">Start with Intima-X <span aria-hidden="true">→</span></Link>
            <a className="button button-secondary" href="#how-it-works">See how it works <span aria-hidden="true">↓</span></a>
          </div>
          <div className="hero-proof"><span className="proof-check">✓</span> Built for clarity, control and dependable delivery</div>
        </div>
        <AlertPreview />
        <div className="hero-bottom-line"><span>01 / PRIORITIZE</span><span>02 / FILTER</span><span>03 / ROUTE</span></div>
      </section>

      <section className="trust-strip" aria-label="Core capabilities">
        <span>ONE SMART LAYER BETWEEN</span>
        <strong>YOUR SYSTEMS</strong><i /> <strong>YOUR CHANNELS</strong><i /> <strong>YOUR ATTENTION</strong>
      </section>

      <section className="section-block" id="how-it-works">
        <div className="section-heading">
          <div className="eyebrow">A CLEARER WAY TO STAY INFORMED</div>
          <h2>From incoming alert<br /><span>to the right action.</span></h2>
          <p>One intelligent flow helps every notification find its right place.</p>
        </div>
        <div className="flow-grid">
          <div className="flow-step"><span className="flow-index">01</span><div className="flow-icon">↳</div><h3>Receive</h3><p>Bring alerts from your apps and services into one place.</p></div>
          <div className="flow-connector" aria-hidden="true">→</div>
          <div className="flow-step"><span className="flow-index">02</span><div className="flow-icon">⌁</div><h3>Understand</h3><p>Classify urgency, detect duplicates and respect quiet hours.</p></div>
          <div className="flow-connector" aria-hidden="true">→</div>
          <div className="flow-step"><span className="flow-index">03</span><div className="flow-icon">↗</div><h3>Deliver</h3><p>Route the alert through your configured delivery channels.</p></div>
        </div>
      </section>

      <section className="features-section" id="features">
        <div className="features-heading"><div><div className="eyebrow">DESIGNED FOR LESS NOISE</div><h2>Attention is valuable.<br /><span>Protect it.</span></h2></div><p>Intima-X works behind the scenes to make notifications more useful, not more frequent.</p></div>
        <div className="feature-grid">
          {features.map((feature) => (
            <article className="feature-card" key={feature.number}>
              <div className="feature-top"><span>{feature.number}</span><span className="feature-arrow">↗</span></div>
              <div className="feature-tag">{feature.tag}</div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="cta-section">
        <div className="cta-orb" />
        <div className="eyebrow">MAKE EVERY NOTIFICATION COUNT</div>
        <h2>Be informed.<br /><span>Not interrupted.</span></h2>
        <p>Bring order to your alerts with one intelligent routing layer.</p>
        <Link className="button button-white" to="/signup">Create your account <span aria-hidden="true">→</span></Link>
      </section>

      <footer className="site-footer">
        <Link className="brand footer-brand" to="/"><BellMark small /><span>intima<span className="brand-accent">-x</span></span></Link>
        <span>Intelligent notification and priority alert routing.</span>
        <span>© {CURRENT_YEAR} Intima-X</span>
      </footer>
    </main>
  )
}
