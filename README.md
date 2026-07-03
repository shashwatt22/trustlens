# 🛡️ TrustLens

> **Consent-based, early-window fraud interception engine powered by Azure AI Speech and Google Gemini.**

TrustLens provides real-time, privacy-first threat analysis for incoming communications. By screening critical initial windows—such as the first 20 seconds of a voice call, suspicious message blocks, or malicious link configurations—it generates instantaneous risk telemetry before fraud vectors execute.

---

## 🌟 Core Screening Traces

* **🎙️ Voice Call Scan:** Captures the initial 20-second window of active calls via browser-native Web Audio APIs. Transcribes via **Azure Cognitive Services Speech SDK** and maps conversational pressure traits through **Google Gemini**.
* **💬 Message Scan:** Checks incoming SMS, email structures, and messaging blocks against known socio-technical engineering vulnerabilities.
* **🔗 Link Check:** Evaluates raw URL string topologies and domain reputations without executing active web crawls, preventing client-side tracking exposure.

---

## 🏗️ Processing Pipeline & Architecture

```text
Audio Payload ➔ Azure Speech Engine ➔ Raw Transcript ➔ Gemini Prompt Layer ➔ Fraud Result JSON
     ↓
 [In-Memory Only]
     ↓
 [Immediate Purge]

```

### Stack Components

* **Frontend UI:** React 19.2, React Router 7.11 (SPA), Vite 7.2, Web Audio API
* **Backend API:** Node.js + Express, Azure Speech SDK, Google Gemini API, Multer

---

## 🗄️ System Layout

```text
TrustLens/
├── src/                      # Single Page Application
│   ├── components/           # UI Layers (Dashboard, Scanning, Results, Consent Modal)
│   ├── hooks/                # Audio buffer tracking hooks
│   └── main.jsx              # DOM Mounting point
└── backend/                  # Orchestration Layer
    ├── services/             # Abstractions for Azure & Gemini APIs
    ├── prompts/              # Fraud pattern context definitions
    └── server.js             # Express runtime gateways

```

---

## ⚡ Quick Start

### 1. Environmental Variable Bounds (`backend/.env`)

```env
AZURE_SPEECH_KEY=your_speech_key_here
AZURE_SPEECH_REGION=your_datacenter_region
GEMINI_API_KEY=your_gemini_api_key_here
AI_PROVIDER=gemini

```

### 2. Startup Directives

```bash
# Terminal 1: Initialize API Engine
cd backend
npm install
npm start       # Live on port 3001

# Terminal 2: Initialize Web App
npm install
npm run dev     # Live on port 5173

```

---

## 📡 API Interface Surface

### `POST /analyze-audio`

Processes standard multipart form audio streams (`WAV`, `WebM`, `MP3`).

**Response Shape:**

```json
{
  "transcript": "Hello, this is regarding your bank account...",
  "duration": "5.2 seconds",
  "confidence": "0.92",
  "fraudAssessment": {
    "riskLevel": "high",
    "riskScore": 87,
    "summary": "Urgent security threat pattern identified.",
    "indicators": [{ "type": "urgency", "severity": "high", "description": "High pressure tactics" }],
    "recommendation": "Disconnect call immediately"
  }
}

```

### `POST /analyze-text`

Evaluates text string bodies for semantic threats. Input payload: `{"message": "string"}`.

### `POST /analyze-link`

Evaluates a target URL pattern for potential threats. Input payload: `{"url": "string"}`.

---

## 🔒 Privacy Controls & Guardrails

* **Zero Retention Primitives:** No database connectors. Transcripts, audio buffers, and scanned URLs exist strictly inside volatile application memory and are dropped post-response.
* **Probabilistic Telemetry:** Reports threat factors under an **"Early Risk Signal"** banner rather than claiming definitive truth, mitigating false certainties.

---

## 📊 Evaluation Thresholds

| Threat Tier | Core Vector Range | Color State | Action Protocol |
| --- | --- | --- | --- |
| **Low** | `0% - 30%` | 🟢 Green | Standard baseline communication characteristics. |
| **Medium** | `31% - 69%` | 🟡 Yellow | Mild psychological pressure or suspect styling markers. |
| **High** | `70% - 100%` | 🔴 Red | High-severity fraud vectors present. Terminate interaction. |

---

## 📄 License

Distributed under the **MIT License**. Engineered for public portfolio and educational reference frameworks.
