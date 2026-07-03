# TrustLens Backend

A Node.js Express backend for audio analysis with Azure Speech-to-Text and Google Gemini fraud detection.

## Features

- **POST /analyze-audio** - Accept audio via multipart/form-data
  - Audio is processed in memory only (never saved to disk)
  - Converts speech to text using Azure Cognitive Services
  - Analyzes transcript for fraud using Google Gemini AI
  - Extracts transcript, duration, confidence, and fraud assessment
  - Audio is immediately discarded after processing
  
- **GET /health** - Health check endpoint

## Architecture

The backend uses a modular AI service architecture that supports easy switching between AI providers:

```
server.js
├── Azure Speech SDK (speech-to-text)
└── services/
    ├── aiService.js (provider abstraction)
    ├── speechService.js (Azure Speech integration)
    └── geminiService.js (Google Gemini integration)
```

### Processing Pipeline

```
Audio → Azure Speech → Transcript → Gemini → Fraud Result
```

To switch AI providers, set the `AI_PROVIDER` environment variable (default: `gemini`).

## Prerequisites

- Node.js 16+
- Azure Cognitive Services Speech subscription
- Google Gemini API key

## Installation

```bash
cd backend
npm install
```

## Azure Setup

1. Create an Azure account at [portal.azure.com](https://portal.azure.com)
2. Create a Speech resource in Azure Cognitive Services
3. Copy your subscription key and region

## Google Gemini Setup

1. Go to [Google AI Studio](https://aistudio.google.com/apikey)
2. Create an API key
3. Copy your API key

## Environment Configuration

Create a `.env` file in the backend folder:

```env
# Azure Speech Service
AZURE_SPEECH_KEY=your_azure_speech_key_here
AZURE_SPEECH_REGION=your_azure_region_here

# Google Gemini AI
GEMINI_API_KEY=your_gemini_api_key_here

# AI Provider (optional, default: gemini)
AI_PROVIDER=gemini
```

Example regions: `eastus`, `westus2`, `westeurope`, `southeastasia`

## Running the Server

```bash
# Production
npm start

# Development (with auto-reload)
npm run dev
```

The server runs on `http://localhost:3001` by default.

## API Usage

### Analyze Audio

```bash
curl -X POST http://localhost:3001/analyze-audio \
  -F "audio=@your-audio-file.wav"
```

**Response:**
```json
{
  "transcript": "Hello, this is a test recording.",
  "duration": "3.45 seconds",
  "confidence": "0.95",
  "fraudAssessment": {
    "riskLevel": "low",
    "riskScore": 15,
    "summary": "No significant fraud indicators detected.",
    "indicators": [],
    "recommendation": "This call appears to be legitimate.",
    "confidence": 85
  }
}
```

### Health Check

```bash
curl http://localhost:3001/health
```

**Response:**
```json
{
  "status": "ok",
  "message": "TrustLens backend is running"
}
```

## Supported Audio Formats

- WAV (recommended for best accuracy)
- WebM
- MP3
- OGG

## Security Notes

- No audio files are saved to disk
- No transcripts are stored after processing
- No database is used
- No authentication (add as needed)
- CORS is enabled for frontend communication
- API credentials are stored in environment variables

