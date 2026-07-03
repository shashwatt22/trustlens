import { useNavigate } from 'react-router-dom'
import './Dashboard.css'

function Dashboard() {
  const navigate = useNavigate()

  return (
    <div className="screen dashboard">
      <div className="dashboard-header">
        <h1 className="dashboard-title">TrustLens – AI Fraud Protection</h1>
        <p className="dashboard-subtitle">
          Verify suspicious calls, messages, and links before harm occurs
        </p>
      </div>

      <div className="dashboard-cards">
        {/* Primary Card - Voice Call Scan */}
        <div
          className="dashboard-card dashboard-card-primary"
          onClick={() => navigate('/voice')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && navigate('/voice')}
        >
          <div className="card-header">
            <div className="card-icon-title">
              <span className="card-icon">🎙️</span>
              <h2 className="card-title">Voice Call Scan</h2>
            </div>
            <span className="card-badge">Recommended</span>
          </div>
          <p className="card-description">
            Early-call, consent-based fraud detection
          </p>
        </div>

        {/* Secondary Card - Message Scan */}
        <div
          className="dashboard-card dashboard-card-secondary"
          onClick={() => navigate('/text')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && navigate('/text')}
        >
          <span className="card-icon">💬</span>
          <div className="card-text">
            <h2 className="card-title">Message Scan</h2>
            <p className="card-description">Detect scam or fake messages</p>
          </div>
          <span className="card-arrow">›</span>
        </div>

        {/* Secondary Card - Link Check */}
        <div
          className="dashboard-card dashboard-card-secondary"
          onClick={() => navigate('/link')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && navigate('/link')}
        >
          <span className="card-icon">🔗</span>
          <div className="card-text">
            <h2 className="card-title">Link Check</h2>
            <p className="card-description">Analyze suspicious URLs</p>
          </div>
          <span className="card-arrow">›</span>
        </div>
      </div>
    </div>
  )
}

export default Dashboard

