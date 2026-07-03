import { useState } from 'react';
import './ConsentModal.css';

function ConsentModal({ onAccept, onDecline }) {
  const [isConsented, setIsConsented] = useState(false);

  return (
    <div className="consent-overlay">
      <div className="consent-backdrop" onClick={onDecline}></div>

      <div className="consent-sheet">
        <div className="sheet-handle"></div>

        <div className="sheet-header">
          <div className="sheet-icon">
            <span>🛡️</span>
          </div>
          <h2 className="sheet-title">Enable Early Call Protection</h2>
          <p className="sheet-subtitle">TrustLens would like to analyze this call</p>
        </div>

        <div className="sheet-content">
          <ul className="permission-list">
            <li>
              <span className="permission-icon">⏱️</span>
              <span className="permission-text">Only first 20 seconds analyzed</span>
            </li>
            <li>
              <span className="permission-icon">🔒</span>
              <span className="permission-text">Audio processed in-memory only</span>
            </li>
            <li>
              <span className="permission-icon">🚫</span>
              <span className="permission-text">No recordings stored</span>
            </li>
            <li>
              <span className="permission-icon">✋</span>
              <span className="permission-text">You control when to stop</span>
            </li>
          </ul>

          <label className="consent-checkbox">
            <input
              type="checkbox"
              checked={isConsented}
              onChange={(e) => setIsConsented(e.target.checked)}
            />
            <span className="checkbox-text">
              I consent to short audio analysis for fraud detection
            </span>
          </label>
        </div>

        <div className="sheet-actions">
          <button className="sheet-btn sheet-btn-secondary" onClick={onDecline}>
            Not Now
          </button>
          <button
            className="sheet-btn sheet-btn-primary"
            onClick={onAccept}
            disabled={!isConsented}
          >
            Allow &amp; Scan
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConsentModal;

