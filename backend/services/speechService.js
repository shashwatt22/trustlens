/**
 * Azure Speech Service
 *
 * Handles speech-to-text transcription using Azure Cognitive Services Speech SDK.
 * Audio is processed in-memory only and discarded after transcription.
 */

const sdk = require('microsoft-cognitiveservices-speech-sdk');

// Azure Speech Service configuration
const AZURE_SPEECH_KEY = process.env.AZURE_SPEECH_KEY;
const AZURE_SPEECH_REGION = process.env.AZURE_SPEECH_REGION;

/**
 * Check if Azure Speech is configured
 * @returns {boolean}
 */
function isConfigured() {
  return !!(AZURE_SPEECH_KEY && AZURE_SPEECH_REGION);
}

/**
 * Transcribe audio buffer to text using Azure Speech SDK
 *
 * @param {Buffer} audioBuffer - The audio data in memory
 * @param {string} [mimeType='audio/wav'] - The MIME type of the audio
 * @returns {Promise<{transcript: string, confidence: number | null, duration: number | null}>}
 */
async function transcribeAudio(audioBuffer, mimeType = 'audio/wav') {
  return new Promise((resolve, reject) => {
    // Check for Azure credentials
    if (!isConfigured()) {
      reject(new Error('Azure Speech credentials not configured. Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION environment variables.'));
      return;
    }

    // Create speech configuration
    const speechConfig = sdk.SpeechConfig.fromSubscription(AZURE_SPEECH_KEY, AZURE_SPEECH_REGION);
    speechConfig.speechRecognitionLanguage = 'en-US';

    // Enable detailed output for confidence scores
    speechConfig.outputFormat = sdk.OutputFormat.Detailed;

    // Determine audio format based on MIME type
    let audioFormat;
    if (mimeType.includes('wav') || mimeType.includes('wave')) {
      // Default WAV format: 16kHz, 16-bit, mono (common for speech)
      audioFormat = sdk.AudioStreamFormat.getWaveFormatPCM(16000, 16, 1);
    } else if (mimeType.includes('webm') || mimeType.includes('ogg')) {
      // For WebM/Ogg, use default format (SDK will attempt to decode)
      audioFormat = sdk.AudioStreamFormat.getDefaultInputFormat();
    } else {
      // Default format for other types
      audioFormat = sdk.AudioStreamFormat.getDefaultInputFormat();
    }

    // Create push audio input stream
    const pushStream = sdk.AudioInputStream.createPushStream(audioFormat);

    // Push the audio buffer to the stream
    pushStream.write(audioBuffer);
    pushStream.close();

    // Create audio configuration from the push stream
    const audioConfig = sdk.AudioConfig.fromStreamInput(pushStream);

    // Create speech recognizer
    const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig);

    let fullTranscript = '';
    let totalDuration = 0;
    let confidenceScores = [];

    // Handle recognized speech (for continuous recognition)
    recognizer.recognized = (s, e) => {
      if (e.result.reason === sdk.ResultReason.RecognizedSpeech) {
        fullTranscript += e.result.text + ' ';

        // Extract duration (in ticks, convert to seconds)
        // Duration is in 100-nanosecond units
        const durationInSeconds = e.result.duration / 10000000;
        totalDuration += durationInSeconds;

        // Try to get confidence from detailed results
        try {
          const detailedResult = JSON.parse(e.result.json);
          if (detailedResult.NBest && detailedResult.NBest[0]) {
            confidenceScores.push(detailedResult.NBest[0].Confidence);
          }
        } catch (parseError) {
          // JSON parsing failed, confidence not available
        }
      }
    };

    // Handle session stopped
    recognizer.sessionStopped = (s, e) => {
      recognizer.stopContinuousRecognitionAsync();

      // Calculate average confidence
      const avgConfidence = confidenceScores.length > 0
        ? confidenceScores.reduce((a, b) => a + b, 0) / confidenceScores.length
        : null;

      // Audio buffer reference is released here - will be garbage collected
      resolve({
        transcript: fullTranscript.trim() || 'No speech detected',
        confidence: avgConfidence !== null ? parseFloat(avgConfidence.toFixed(2)) : null,
        duration: totalDuration > 0 ? parseFloat(totalDuration.toFixed(2)) : null
      });
    };

    // Handle cancellation/errors
    recognizer.canceled = (s, e) => {
      if (e.reason === sdk.CancellationReason.Error) {
        reject(new Error(`Speech recognition error: ${e.errorDetails}`));
      } else {
        // Normal cancellation (end of stream)
        recognizer.stopContinuousRecognitionAsync();
      }
    };

    // Start continuous recognition
    recognizer.startContinuousRecognitionAsync(
      () => {
        console.log('   🎙️  Speech recognition started...');
      },
      (err) => {
        reject(new Error(`Failed to start recognition: ${err}`));
      }
    );
  });
}

/**
 * Get the service name (for logging/debugging)
 * @returns {string}
 */
function getServiceName() {
  return 'Azure Cognitive Services Speech';
}

module.exports = {
  transcribeAudio,
  isConfigured,
  getServiceName
};

