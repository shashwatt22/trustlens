import './ResultScreen.css';

// Debug mode toggle - set to true for development, false for demo/production
const DEBUG_MODE = false;

function ResultScreen({ onReset, fraudResult }) {
  // Use fraud result from props, with fallback defaults
  const riskLevel = fraudResult?.riskLevel || 'low';
  const confidence = fraudResult?.confidence || 50;
  const reasons = fraudResult?.reasons || [];

  // Debug: transcript from backend (only used when DEBUG_MODE is true)
  const transcript = fraudResult?.transcript;
  const transcriptDuration = fraudResult?.transcriptDuration;
  const transcriptConfidence = fraudResult?.transcriptConfidence;

  // Debug panel component (only rendered when DEBUG_MODE is true)
  const DebugTranscriptPanel = () => {
    if (!DEBUG_MODE) return null;

    return (
      <div className="debug-transcript-panel">
        <h4 className="debug-title">🔧 DEBUG: Backend Transcript</h4>
        <div className="debug-content">
          <p><strong>Duration:</strong> {transcriptDuration || 'N/A'}</p>
          <p><strong>Confidence:</strong> {transcriptConfidence || 'N/A'}</p>
          <p><strong>Transcript:</strong></p>
          <div className="debug-transcript-text">
            {transcript || 'No transcript available'}
          </div>
        </div>
      </div>
    );
  };

  if (riskLevel === 'high') {
    return (
      <div className="result-overlay">
        <div className="result-backdrop"></div>

        <div className="result-container result-high">
          <div className="result-header">
            <div className="result-icon-badge result-icon-warning">
              <span>⚠️</span>
            </div>
            <h1 className="result-headline result-headline-warning">
              Potential Fraud Detected
            </h1>
            <div className="confidence-badge confidence-warning">
              <span className="confidence-value">{confidence}%</span>
              <span className="confidence-label">Early Risk Signal</span>
            </div>
            <p className="confidence-subtitle">Based on first 20 seconds of the call</p>
          </div>

          <div className="result-body">
            <div className="reasons-section">
              <h3 className="reasons-heading">Warning indicators</h3>
              <ul className="reasons-list">
                {reasons.map((reason, index) => (
                  <li key={index}>{reason}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="result-actions">
            <button className="result-btn result-btn-warning" onClick={onReset}>
              End Call
            </button>
            <button className="result-btn result-btn-ghost" onClick={onReset}>
              Continue Anyway
            </button>
          </div>

          {/* Debug panel - temporary for development */}
          <DebugTranscriptPanel />
        </div>
      </div>
    );
  }

  return (
    <div className="result-overlay">
      <div className="result-backdrop result-backdrop-safe"></div>

      <div className="result-container result-safe">
        <div className="result-header">
          <div className="result-icon-badge result-icon-safe">
            <span>✓</span>
          </div>
          <h1 className="result-headline result-headline-safe">
            No Immediate Risk Detected
          </h1>
          <div className="confidence-badge confidence-safe">
            <span className="confidence-value">{confidence}%</span>
            <span className="confidence-label">Early Risk Signal</span>
          </div>
          <p className="confidence-subtitle">Based on first 20 seconds of the call</p>
        </div>

        <div className="result-body">
          <p className="safe-message">
            Our analysis did not detect any suspicious patterns in this call.
            You may proceed with normal caution.
          </p>
        </div>

        <div className="result-actions">
          <button className="result-btn result-btn-safe" onClick={onReset}>
            Continue Call
          </button>
        </div>

        {/* Debug panel - temporary for development */}
        <DebugTranscriptPanel />
      </div>
    </div>
  );
}

export default ResultScreen;

