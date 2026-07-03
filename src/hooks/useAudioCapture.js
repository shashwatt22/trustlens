import { useState, useRef, useCallback } from 'react';

const RECORDING_DURATION_MS = 20000; // 20 seconds
const SAMPLE_RATE = 16000; // 16kHz for Azure Speech
const NUM_CHANNELS = 1; // Mono
const BITS_PER_SAMPLE = 16; // 16-bit

/**
 * Converts Float32Array audio samples to 16-bit PCM
 * @param {Float32Array} float32Array - Audio samples in range [-1, 1]
 * @returns {Int16Array} - 16-bit PCM samples
 */
function floatTo16BitPCM(float32Array) {
  const int16Array = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    // Clamp values to [-1, 1] range and convert to 16-bit
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    int16Array[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }
  return int16Array;
}

/**
 * Downsamples audio from source sample rate to target sample rate
 * @param {Float32Array} audioData - Original audio samples
 * @param {number} sourceSampleRate - Original sample rate
 * @param {number} targetSampleRate - Target sample rate
 * @returns {Float32Array} - Downsampled audio
 */
function downsampleAudio(audioData, sourceSampleRate, targetSampleRate) {
  if (sourceSampleRate === targetSampleRate) {
    return audioData;
  }

  const ratio = sourceSampleRate / targetSampleRate;
  const newLength = Math.round(audioData.length / ratio);
  const result = new Float32Array(newLength);

  for (let i = 0; i < newLength; i++) {
    const sourceIndex = Math.round(i * ratio);
    result[i] = audioData[sourceIndex];
  }

  return result;
}

/**
 * Creates a WAV file blob from audio samples
 * @param {Int16Array} samples - 16-bit PCM audio samples
 * @param {number} sampleRate - Sample rate in Hz
 * @param {number} numChannels - Number of audio channels
 * @returns {Blob} - WAV file blob
 */
function createWavBlob(samples, sampleRate, numChannels) {
  const byteRate = sampleRate * numChannels * (BITS_PER_SAMPLE / 8);
  const blockAlign = numChannels * (BITS_PER_SAMPLE / 8);
  const dataSize = samples.length * (BITS_PER_SAMPLE / 8);
  const headerSize = 44;
  const totalSize = headerSize + dataSize;

  const buffer = new ArrayBuffer(totalSize);
  const view = new DataView(buffer);

  // RIFF header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, totalSize - 8, true); // File size - 8
  writeString(view, 8, 'WAVE');

  // fmt sub-chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 = PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, BITS_PER_SAMPLE, true);

  // data sub-chunk
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  // Write audio samples
  const offset = 44;
  for (let i = 0; i < samples.length; i++) {
    view.setInt16(offset + i * 2, samples[i], true);
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

/**
 * Helper to write a string to DataView
 */
function writeString(view, offset, string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

function useAudioCapture() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState(0);

  const audioContextRef = useRef(null);
  const streamRef = useRef(null);
  const processorRef = useRef(null);
  const audioChunksRef = useRef([]);
  const progressIntervalRef = useRef(null);
  const startTimeRef = useRef(null);
  const sourceRef = useRef(null);
  const isRecordingRef = useRef(false);

  const cleanup = useCallback(() => {
    // Stop progress tracking
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }

    // Disconnect processor
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }

    // Disconnect source
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }

    // Close audio context
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    // Stop all tracks on the stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    audioChunksRef.current = [];
  }, []);

  const processAudioData = useCallback(() => {
    // Combine all audio chunks
    const totalLength = audioChunksRef.current.reduce((sum, chunk) => sum + chunk.length, 0);
    const combinedAudio = new Float32Array(totalLength);

    let offset = 0;
    for (const chunk of audioChunksRef.current) {
      combinedAudio.set(chunk, offset);
      offset += chunk.length;
    }

    // Get source sample rate from audio context
    const sourceSampleRate = audioContextRef.current?.sampleRate || 44100;

    // Downsample to 16kHz
    const downsampledAudio = downsampleAudio(combinedAudio, sourceSampleRate, SAMPLE_RATE);

    // Convert to 16-bit PCM
    const pcmSamples = floatTo16BitPCM(downsampledAudio);

    // Create WAV blob
    const wavBlob = createWavBlob(pcmSamples, SAMPLE_RATE, NUM_CHANNELS);

    return wavBlob;
  }, []);

  const stopRecording = useCallback(() => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }

    isRecordingRef.current = false;

    // Process collected audio and create WAV blob
    if (audioChunksRef.current.length > 0) {
      const wavBlob = processAudioData();
      setAudioBlob(wavBlob);
    }

    setIsRecording(false);
    setProgress(100);

    // Cleanup resources
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }

    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
  }, [processAudioData]);

  const startRecording = useCallback(async () => {
    try {
      setError(null);
      setAudioBlob(null);
      setProgress(0);
      audioChunksRef.current = [];

      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          channelCount: NUM_CHANNELS,
        },
      });

      streamRef.current = stream;

      // Create audio context
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = audioContext;

      // Create source from stream
      const source = audioContext.createMediaStreamSource(stream);
      sourceRef.current = source;

      // Create ScriptProcessor for capturing audio data
      // Buffer size of 4096 is a good balance between latency and performance
      const processor = audioContext.createScriptProcessor(4096, NUM_CHANNELS, NUM_CHANNELS);
      processorRef.current = processor;

      processor.onaudioprocess = (event) => {
        if (!isRecordingRef.current) return;

        // Get audio data from input channel
        const inputData = event.inputBuffer.getChannelData(0);
        // Copy the data since the buffer will be reused
        const audioChunk = new Float32Array(inputData.length);
        audioChunk.set(inputData);
        audioChunksRef.current.push(audioChunk);
      };

      // Connect nodes: source -> processor -> destination
      source.connect(processor);
      processor.connect(audioContext.destination);

      isRecordingRef.current = true;
      setIsRecording(true);
      startTimeRef.current = Date.now();

      // Track progress
      progressIntervalRef.current = setInterval(() => {
        const elapsed = Date.now() - startTimeRef.current;
        const progressPercent = Math.min((elapsed / RECORDING_DURATION_MS) * 100, 100);
        setProgress(progressPercent);

        // Auto-stop after duration
        if (elapsed >= RECORDING_DURATION_MS) {
          stopRecording();
        }
      }, 100);

    } catch (err) {
      console.error('Error accessing microphone:', err);
      if (err.name === 'NotAllowedError') {
        setError('Microphone access denied. Please allow microphone access to use this feature.');
      } else if (err.name === 'NotFoundError') {
        setError('No microphone found. Please connect a microphone.');
      } else {
        setError('Could not access microphone. Please try again.');
      }
      setIsRecording(false);
      cleanup();
    }
  }, [cleanup, stopRecording]);

  const resetAudio = useCallback(() => {
    cleanup();
    setAudioBlob(null);
    setError(null);
    setProgress(0);
    setIsRecording(false);
  }, [cleanup]);

  return {
    isRecording,
    audioBlob,
    error,
    progress,
    startRecording,
    stopRecording,
    resetAudio,
    recordingDuration: RECORDING_DURATION_MS / 1000, // in seconds
  };
}

export default useAudioCapture;

