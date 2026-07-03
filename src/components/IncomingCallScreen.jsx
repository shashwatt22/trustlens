import './IncomingCallScreen.css';

function IncomingCallScreen({ onAnswer, onEnableSafeScan, onBackToDashboard }) {
  return (
    <div className="screen incoming-call-screen">
      <div className="call-content">
        <div className="call-avatar">
          <span className="avatar-icon">📞</span>
        </div>
        <h1 className="call-title">Incoming Call</h1>
        <p className="caller-info">Unknown Number</p>
      </div>

      <div className="call-actions">
        <button className="action-btn action-btn-neutral" onClick={onAnswer}>
          <span className="action-icon">📱</span>
          <span className="action-label">Answer Normally</span>
        </button>
        <button className="action-btn action-btn-primary" onClick={onEnableSafeScan}>
          <span className="action-icon">🛡️</span>
          <span className="action-label">Safe Scan</span>
        </button>
      </div>

      {onBackToDashboard && (
        <button
          className="back-to-dashboard-btn"
          onClick={onBackToDashboard}
        >
          ← Back to Dashboard
        </button>
      )}
    </div>
  );
}

export default IncomingCallScreen;
