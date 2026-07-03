import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_BASE_URL } from '../config'
import './LinkFraudPage.css'


function LinkFraudPage() {
  const navigate = useNavigate()
  const [url, setUrl] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const handleAnalyze = async () => {
    if (!url.trim()) return

    setIsAnalyzing(true)
    setError(null)
    setResult(null)

    try {
      const response = await fetch(`${API_BASE_URL}/analyze-link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: url.trim() }),
      })

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.status}`)
      }

      const data = await response.json()
      console.log('Backend response:', data)

      if (data.status === 'error') {
        throw new Error(data.message || 'Analysis failed')
      }

      setResult(data.fraudAssessment)
    } catch (err) {
      console.error('Failed to analyze link:', err)
      setError(err.message || 'Failed to analyze link. Please try again.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleReset = () => {
    setUrl('')
    setResult(null)
    setError(null)
  }

  const getRiskIcon = (level) => {
    switch (level) {
      case 'low': return '✅'
      case 'medium': return '⚠️'
      case 'high': return '🚨'
      default: return '❓'
    }
  }

  const getIndicatorIcon = (severity) => {
    switch (severity) {
      case 'low': return '🔵'
      case 'medium': return '🟡'
      case 'high': return '🔴'
      default: return '⚪'
    }
  }

  return (
    <div className="screen link-fraud-page">
      {/* Header */}
      <div className="link-fraud-header">
        <div className="link-fraud-icon">🔗</div>
        <h1 className="link-fraud-title">Link Check</h1>
        <p className="link-fraud-subtitle">Analyze suspicious URLs for potential threats</p>
      </div>

      {/* Input Section */}
      {!result && (
        <div className="link-input-section">
          <div className="link-input-wrapper">
            <input
              type="text"
              className="link-input"
              placeholder="Paste the suspicious link here…"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={isAnalyzing}
            />
          </div>

          <div className="link-safety-note">
            <span className="safety-icon">🛡️</span>
            <span className="safety-text">Safe: We never visit or fetch the URL</span>
          </div>

          <button
            className="analyze-btn"
            onClick={handleAnalyze}
            disabled={!url.trim() || isAnalyzing}
          >
            {isAnalyzing ? (
              <>
                <span className="loading-spinner"></span>
                Analyzing...
              </>
            ) : (
              <>
                <span className="analyze-btn-icon">🔍</span>
                Check Link
              </>
            )}
          </button>

          {error && (
            <div className="error-message">{error}</div>
          )}

          <button
            className="action-btn-secondary"
            onClick={() => navigate('/dashboard')}
            style={{ marginTop: '0.5rem' }}
          >
            ← Back to Dashboard
          </button>
        </div>
      )}

      {/* Result Section */}
      {result && (
        <div className="link-result-section">
          {/* Analyzed URL */}
          <div className="analyzed-url-section">
            <span className="analyzed-url-label">Analyzed URL:</span>
            <span className="analyzed-url-text">{url.length > 50 ? url.substring(0, 50) + '...' : url}</span>
          </div>

          {/* Risk Card */}
          <div className={`risk-card risk-card-${result.riskLevel}`}>
            <span className={`risk-level-badge risk-level-badge-${result.riskLevel}`}>
              {getRiskIcon(result.riskLevel)} {result.riskLevel} Risk
            </span>
            <p className="risk-score">{result.riskScore}%</p>
            <p className="risk-score-label">Early Risk Signal</p>
            <p className="risk-score-subtitle">Based on URL pattern analysis</p>
          </div>

          {/* Summary */}
          {result.summary && (
            <div className="summary-section">
              <p className="summary-text">{result.summary}</p>
            </div>
          )}

          {/* Indicators */}
          {result.indicators && result.indicators.length > 0 && (
            <div className="indicators-section">
              <h3 className="indicators-title">Risk Indicators</h3>
              {result.indicators.slice(0, 3).map((indicator, index) => (
                <div key={index} className="indicator-item">
                  <span className="indicator-icon">
                    {getIndicatorIcon(indicator.severity)}
                  </span>
                  <p className="indicator-text">{indicator.description}</p>
                </div>
              ))}
            </div>
          )}

          {/* Recommendation */}
          {result.recommendation && (
            <div className="recommendation-section">
              <h3 className="recommendation-title">Recommendation</h3>
              <p className="recommendation-text">{result.recommendation}</p>
            </div>
          )}

          {/* Disclaimer */}
          <p className="result-disclaimer">
            This is an early risk signal, not a definitive judgment. The URL was not visited or fetched.
          </p>

          {/* Action Buttons */}
          <div className="result-actions">
            <button className="action-btn-secondary" onClick={handleReset}>
              🔄 Check Another
            </button>
            <button className="action-btn-secondary" onClick={() => navigate('/dashboard')}>
              🏠 Dashboard
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default LinkFraudPage

