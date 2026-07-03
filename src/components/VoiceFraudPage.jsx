import { useState, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import IncomingCallScreen from './IncomingCallScreen'
import ConsentModal from './ConsentModal'
import ScanningScreen from './ScanningScreen'
import ResultScreen from './ResultScreen'
import useAudioCapture from '../hooks/useAudioCapture'
import { API_BASE_URL } from '../config'

function VoiceFraudPage() {
  const navigate = useNavigate()
  const [currentScreen, setCurrentScreen] = useState('incoming')
  const [isUploading, setIsUploading] = useState(false)
  const [fraudResult, setFraudResult] = useState(null)
  const {
    isRecording,
    audioBlob,
    error: audioError,
    progress,
    startRecording,
    stopRecording,
    resetAudio,
    recordingDuration,
  } = useAudioCapture()

  // Upload audio to backend
  const uploadAudio = useCallback(async (blob) => {
    setIsUploading(true)

    try {
      const formData = new FormData()
      formData.append('audio', blob, 'recording.wav')

      const response = await fetch(`${API_BASE_URL}/analyze-audio`, {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.status}`)
      }

      const result = await response.json()
      console.log('Backend response:', result)

      // Map backend fraudAssessment to UI format
      const assessment = result.fraudAssessment || {}

      // Convert indicators to reasons array for UI display
      const reasons = (assessment.indicators || []).map(indicator =>
        indicator.description || indicator.type
      )

      // Add recommendation as a reason if no indicators
      if (reasons.length === 0 && assessment.recommendation) {
        reasons.push(assessment.recommendation)
      }

      setFraudResult({
        // Risk assessment from Gemini
        riskLevel: assessment.riskLevel === 'high' || assessment.riskLevel === 'critical' ? 'high' : 'low',
        confidence: assessment.riskScore || 0, // This is the "Early Risk Signal" percentage
        reasons: reasons,
        // Debug info from speech-to-text
        transcript: result.transcript,
        transcriptDuration: result.duration,
        transcriptConfidence: result.confidence,
        // Full assessment for debugging
        fullAssessment: assessment
      })
      setCurrentScreen('result')
    } catch (error) {
      console.error('Failed to upload audio:', error)
      // Show error state - no mock data
      setFraudResult({
        riskLevel: 'low',
        confidence: 0,
        reasons: ['Unable to analyze call - please try again'],
        transcript: null,
        transcriptDuration: null,
        transcriptConfidence: null
      })
      setCurrentScreen('result')
    } finally {
      setIsUploading(false)
    }
  }, [])

  const handleConsentAccept = useCallback(async () => {
    setCurrentScreen('scanning')
    await startRecording()
  }, [startRecording])

  const handleScanComplete = useCallback(async () => {
    stopRecording()
    // Note: audioBlob may not be immediately available after stopRecording
    // The upload will be triggered by the useEffect below when audioBlob is ready
  }, [stopRecording])

  // When audioBlob becomes available after recording, upload it
  useEffect(() => {
    if (audioBlob && currentScreen === 'scanning' && !isUploading) {
      uploadAudio(audioBlob)
    }
  }, [audioBlob, currentScreen, isUploading, uploadAudio])

  const handleReset = useCallback(() => {
    resetAudio()
    setFraudResult(null)
    navigate('/dashboard')
  }, [resetAudio, navigate])

  const renderScreen = () => {
    switch (currentScreen) {
      case 'incoming':
        return (
          <IncomingCallScreen
            onAnswer={() => setCurrentScreen('incoming')}
            onEnableSafeScan={() => setCurrentScreen('consent')}
            onBackToDashboard={() => navigate('/dashboard')}
          />
        )
      case 'consent':
        return (
          <ConsentModal
            onAccept={handleConsentAccept}
            onDecline={() => setCurrentScreen('incoming')}
          />
        )
      case 'scanning':
        return (
          <ScanningScreen
            onComplete={handleScanComplete}
            isRecording={isRecording}
            progress={progress}
            error={audioError}
            recordingDuration={recordingDuration}
            isUploading={isUploading}
          />
        )
      case 'result':
        return (
          <ResultScreen
            onReset={handleReset}
            fraudResult={fraudResult}
          />
        )
      default:
        return null
    }
  }

  return renderScreen()
}

export default VoiceFraudPage

