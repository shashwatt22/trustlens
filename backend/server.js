const express = require('express');
const multer = require('multer');
const cors = require('cors');
require('dotenv').config();

// Services
const speechService = require('./services/speechService');
const aiService = require('./services/aiService');

const app = express();
const PORT = process.env.PORT || 3001;

// Enable CORS for frontend communication
const allowedOrigins = [
  'http://localhost:5173', // Vite dev server
  'http://localhost:3000', // Alternative dev server
  process.env.FRONTEND_URL, // Production frontend URL (Vercel)
].filter(Boolean); // Remove undefined values

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);

    if (allowedOrigins.indexOf(origin) !== -1 || origin.includes('vercel.app')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

// Configure multer to store files in memory (not on disk)
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB max file size
  },
});

/**
 * POST /analyze-audio
 *
 * Accepts audio data via multipart/form-data.
 * Pipeline: Audio → Azure Speech → Transcript → Gemini → Fraud Result
 *
 * - Reads audio into memory only (never saved to disk)
 * - Converts speech to text using Azure Speech SDK
 * - Analyzes transcript for fraud using AI (Gemini/OpenAI)
 * - Immediately discards audio after processing
 * - Returns JSON with fraud assessment results
 */
app.post('/analyze-audio', upload.single('audio'), async (req, res) => {
  try {
    // Check if audio file was provided
    if (!req.file) {
      return res.status(400).json({
        status: 'error',
        message: 'No audio file provided. Please send audio via multipart/form-data with field name "audio".',
      });
    }

    // Get audio buffer from memory
    const audioBuffer = req.file.buffer;
    const audioSize = audioBuffer.length;
    const mimeType = req.file.mimetype;
    const originalName = req.file.originalname;

    // Log audio information
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🎤 Audio received for analysis');
    console.log(`   📁 Original filename: ${originalName}`);
    console.log(`   📦 Size: ${(audioSize / 1024).toFixed(2)} KB (${audioSize} bytes)`);
    console.log(`   🎵 MIME type: ${mimeType}`);

    // Step 1: Speech-to-text using Azure Speech Service
    console.log('   🔄 Processing with Azure Speech Service...');

    if (!speechService.isConfigured()) {
      return res.status(500).json({
        status: 'error',
        message: 'Azure Speech Service not configured. Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION.',
      });
    }

    const speechResult = await speechService.transcribeAudio(audioBuffer, mimeType);

    // Audio buffer is no longer needed - will be garbage collected

    console.log(`   📝 Transcript: "${speechResult.transcript.substring(0, 100)}${speechResult.transcript.length > 100 ? '...' : ''}"`);
    console.log(`   ⏱️  Duration: ${speechResult.duration !== null ? speechResult.duration + 's' : 'N/A'}`);
    console.log(`   📊 Confidence: ${speechResult.confidence !== null ? speechResult.confidence : 'N/A'}`);

    // Step 2: Fraud analysis using AI service (Gemini)
    let fraudAssessment;
    if (aiService.isConfigured()) {
      fraudAssessment = await aiService.analyzeFraud(
        speechResult.transcript,
        speechResult.duration !== null ? `${speechResult.duration} seconds` : 'N/A',
        speechResult.confidence !== null ? String(speechResult.confidence) : 'N/A'
      );
    } else {
      console.log('   ⚠️  AI service not configured - skipping fraud analysis');
      fraudAssessment = {
        riskLevel: 'unknown',
        riskScore: 0,
        summary: 'AI service not configured - unable to perform fraud analysis',
        indicators: [],
        recommendation: 'Configure GEMINI_API_KEY to enable fraud analysis',
        confidence: 0
      };
    }

    console.log('   ✅ Audio processed in-memory only (not saved to disk)');
    console.log('   🗑️  Audio buffer discarded after processing');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    // Return fraud analysis result
    // Transcript is only held in memory for this request, not stored
    return res.json({
      transcript: speechResult.transcript,
      duration: speechResult.duration,
      confidence: speechResult.confidence,
      fraudAssessment: fraudAssessment
    });
  } catch (error) {
    console.error('Error processing audio:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || 'Failed to process audio',
    });
  }
});

/**
 * POST /analyze-text
 *
 * Accepts text message for fraud analysis.
 * Pipeline: Text → Gemini → Fraud Result
 *
 * - Accepts JSON body with 'message' field
 * - Analyzes text for fraud patterns using AI (Gemini)
 * - Returns JSON with fraud assessment results
 */
app.use(express.json());

app.post('/analyze-text', async (req, res) => {
  try {
    const { message } = req.body;

    // Validate input
    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        status: 'error',
        message: 'No message provided. Please send JSON with "message" field.',
      });
    }

    if (message.trim().length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Message cannot be empty.',
      });
    }

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('💬 Text message received for analysis');
    console.log(`   📝 Message length: ${message.length} characters`);
    console.log(`   📄 Preview: "${message.substring(0, 80)}${message.length > 80 ? '...' : ''}"`);

    // Check AI service configuration
    if (!aiService.isConfigured()) {
      return res.status(500).json({
        status: 'error',
        message: 'AI service not configured. Set GEMINI_API_KEY environment variable.',
      });
    }

    // Analyze text for fraud using AI service
    const fraudAssessment = await aiService.analyzeTextMessage(message);

    console.log('   ✅ Text analyzed successfully');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    return res.json({
      status: 'success',
      fraudAssessment: fraudAssessment
    });

  } catch (error) {
    console.error('Error analyzing text:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || 'Failed to analyze text',
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'TrustLens backend is running' });
});

/**
 * POST /analyze-link
 *
 * Accepts URL for fraud analysis.
 * Pipeline: URL String → Gemini → Fraud Result
 *
 * IMPORTANT: Does NOT fetch, visit, or crawl the URL
 * Analysis is based ONLY on the URL string itself
 *
 * - Accepts JSON body with 'url' field
 * - Analyzes URL patterns for fraud using AI (Gemini)
 * - Returns JSON with fraud assessment results
 */
app.post('/analyze-link', async (req, res) => {
  try {
    const { url } = req.body;

    // Validate input
    if (!url || typeof url !== 'string') {
      return res.status(400).json({
        status: 'error',
        message: 'No URL provided. Please send JSON with "url" field.',
      });
    }

    if (url.trim().length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'URL cannot be empty.',
      });
    }

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🔗 URL received for analysis (string-only, no fetch)');
    console.log(`   🌐 URL: "${url.substring(0, 100)}${url.length > 100 ? '...' : ''}"`);
    console.log(`   📏 Length: ${url.length} characters`);

    // Check AI service configuration
    if (!aiService.isConfigured()) {
      return res.status(500).json({
        status: 'error',
        message: 'AI service not configured. Set GEMINI_API_KEY environment variable.',
      });
    }

    // Analyze URL for fraud using AI service
    const fraudAssessment = await aiService.analyzeLinkUrl(url);

    console.log('   ✅ URL analyzed successfully');
    console.log('   ⚠️  Note: URL was NOT fetched or visited');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    return res.json({
      status: 'success',
      fraudAssessment: fraudAssessment
    });

  } catch (error) {
    console.error('Error analyzing link:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || 'Failed to analyze link',
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log('');
  console.log('🛡️  TrustLens Backend Server');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`   🚀 Server running on http://localhost:${PORT}`);
  console.log(`   📡 POST /analyze-audio - Submit audio for analysis`);
  console.log(`   📡 POST /analyze-text  - Submit text for analysis`);
  console.log(`   📡 POST /analyze-link  - Submit URL for analysis`);
  console.log(`   ❤️  GET /health - Health check`);
  console.log('');
  console.log('   Pipeline: Audio → Speech → Transcript → AI → Fraud Result');
  console.log('   Pipeline: Text → AI → Fraud Result');
  console.log('   Pipeline: URL String → AI → Fraud Result (no fetch)');
  console.log('');
  console.log('   Configuration:');
  console.log(`   🎙️  Speech: ${speechService.isConfigured() ? `✅ ${speechService.getServiceName()}` : '❌ Not configured'}`);
  console.log(`   🤖 AI: ${aiService.isConfigured() ? `✅ ${aiService.getProviderName()}` : '❌ Not configured'}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('');
});
