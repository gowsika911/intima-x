import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { BellMotif, Card } from '../components/ui'
import { useDocumentMeta } from '../lib/useDocumentMeta'

export default function NotFoundPage() {
  useDocumentMeta(
    'Page not found | Intima-X',
    'The requested Intima-X page could not be found.',
  )

  return (
    <div
      className="ix-public-root"
      style={{ display: 'grid', placeItems: 'center', padding: 24 }}
    >
      <main>
        <Card
          strong
          style={{
            maxWidth: 460,
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 16,
          }}
        >
          <BellMotif size="lg" />
          <span className="ix-kicker">404</span>
          <h1 style={{ margin: 0, color: 'var(--ix-navy)', fontSize: 32 }}>
            Page not found
          </h1>
          <p style={{ margin: 0, color: 'var(--ix-text-soft)', fontSize: 16 }}>
            The page you requested does not exist or moved to another route.
          </p>
          <Link to="/" className="ix-btn ix-btn-primary">
            <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
            Return to home
          </Link>
        </Card>
      </main>
    </div>
  )
}
