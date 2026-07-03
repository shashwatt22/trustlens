import { useEffect, useState } from 'react';
import './ScanningScreen.css';

function ScanningScreen({ onComplete, isRecording, progress: recordingProgress, error, recordingDuration, isUploading }) {
  const [localProgress, setLocalProgress] = useState(0);

  // Use recording progress if available, otherwise fall back to local progress
  const progress = recordingProgress !== undefined ? recordingProgress : localProgress;

  useEffect(() => {
    // If we're using real recording, auto-complete when recording finishes
    if (recordingProgress !== undefined) {
      if (recordingProgress >= 100) {
        const timer = setTimeout(() => {
          onComplete();
        }, 500); // Small delay to show 100% completion
        return () => clearTimeout(timer);
      }
      // Don't run fallback timers when using real recording
      return;
    }

    // Fallback: fake progress for demo mode ONLY when no real recording
    // This should only happen if recordingProgress is undefined
    const duration = (recordingDuration || 20) * 1000; // Use same duration as recording
    const progressInterval = setInterval(() => {
      setLocalProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          return 100;
        }
        return prev + (100 / (duration / 100)); // Update every 100ms
      });
    }, 100);

    const timer = setTimeout(() => {
      onComplete();
    }, duration);

    return () => {
      clearInterval(progressInterval);
      clearTimeout(timer);
    };
  }, [onComplete, recordingProgress, recordingDuration]);

  const durationText = recordingDuration ? `${recordingDuration} seconds` : '20 seconds';
  const elapsedSeconds = Math.round((progress / 100) * (recordingDuration || 20));

  return (
    <div className="scanning-overlay">
      <div className="scanning-backdrop"></div>

      {/* Background call screen (dimmed) */}
      <div className="background-call">
        <div className="bg-avatar">📞</div>
        <div className="bg-title">Incoming Call</div>
        <div className="bg-subtitle">Unknown Number</div>
      </div>

      {/* Foreground scanning UI */}
      <div className="scanning-panel">
        <div className="scanning-status-icon">
          <span>🛡️</span>
        </div>

        {error ? (
          <>
            <h2 className="scanning-title scanning-error">Unable to access microphone</h2>
            <p className="scanning-subtitle">{error}</p>
          </>
        ) : (
          <>
            <h2 className="scanning-title">Analyzing first {durationText} of the call</h2>
            <p className="scanning-subtitle">No audio is stored</p>
          </>
        )}

        {/* Audio waveform visualization */}
        <div className={`waveform-container ${isRecording ? 'waveform-active' : ''}`}>
          <div className="waveform-bar"></div>
          <div className="waveform-bar"></div>
          <div className="waveform-bar"></div>
          <div className="waveform-bar"></div>
          <div className="waveform-bar"></div>
          <div className="waveform-bar"></div>
          <div className="waveform-bar"></div>
        </div>

        {/* Progress indicator */}
        <div className="scan-progress">
          <div className="scan-progress-bar">
            <div
              className="scan-progress-fill"
              style={{ width: `${Math.min(progress, 100)}%` }}
            ></div>
          </div>
          <p className="scan-progress-text">
            {error
              ? 'Unable to record'
              : isUploading
                ? 'Uploading for analysis...'
                : progress < 100
                  ? `Listening... ${elapsedSeconds}s / ${recordingDuration || 20}s`
                  : 'Analysis complete'}
          </p>
        </div>
      </div>
    </div>
  );
}

export default ScanningScreen;

