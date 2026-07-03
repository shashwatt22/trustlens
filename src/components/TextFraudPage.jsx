import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_BASE_URL } from '../config'
import './TextFraudPage.css'


function TextFraudPage() {
  const navigate = useNavigate()
  const [message, setMessage] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const handleAnalyze = async () => {
    if (!message.trim()) return

    setIsAnalyzing(true)
    setError(null)
    setResult(null)

    try {
      const response = await fetch(`${API_BASE_URL}/analyze-text`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: message.trim() }),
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
      console.error('Failed to analyze text:', err)
      setError(err.message || 'Failed to analyze message. Please try again.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleReset = () => {
    setMessage('')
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
    <div className="screen text-fraud-page">
      {/* Header */}
      <div className="text-fraud-header">
        <div className="text-fraud-icon">💬</div>
        <h1 className="text-fraud-title">Message Scan</h1>
        <p className="text-fraud-subtitle">Analyze suspicious messages for fraud</p>
      </div>

      {/* Input Section */}
      {!result && (
        <div className="text-input-section">
          <div className="text-input-wrapper">
            <textarea
              className="text-input"
              placeholder="Paste the suspicious message here…"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={isAnalyzing}
              maxLength={5000}
            />
            <span className="char-count">{message.length}/5000</span>
          </div>

          <button
            className="analyze-btn"
            onClick={handleAnalyze}
            disabled={!message.trim() || isAnalyzing}
          >
            {isAnalyzing ? (
              <>
                <span className="loading-spinner"></span>
                Analyzing...
              </>
            ) : (
              <>
                <span className="analyze-btn-icon">🔍</span>
                Analyze Message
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
        <div className="text-result-section">
          {/* Risk Card */}
          <div className={`risk-card risk-card-${result.riskLevel}`}>
            <span className={`risk-level-badge risk-level-badge-${result.riskLevel}`}>
              {getRiskIcon(result.riskLevel)} {result.riskLevel} Risk
            </span>
            <p className="risk-score">{result.riskScore}%</p>
            <p className="risk-score-label">Early Risk Signal</p>
            <p className="risk-score-subtitle">Based on message content analysis</p>
          </div>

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
            This is an early risk signal, not a definitive judgment.
          </p>

          {/* Action Buttons */}
          <div className="result-actions">
            <button className="action-btn-secondary" onClick={handleReset}>
              🔄 Analyze Another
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

export default TextFraudPage

