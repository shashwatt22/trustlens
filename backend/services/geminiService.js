/**
 * Google Gemini AI Service
 *
 * Handles text reasoning and fraud assessment using Google Gemini API.
 * This module is designed to be easily swappable with OpenAI or other providers.
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
const { buildFraudPrompt, buildTextFraudPrompt, buildLinkFraudPrompt } = require('../prompts/fraudPrompts');

// Initialize Gemini client
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

let genAI = null;
let model = null;

/**
 * Initialize the Gemini client
 * Call this before using other functions
 */
function initializeGemini() {
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY environment variable is not set');
  }

  genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
  model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash-lite',
    generationConfig: {
      responseMimeType: 'application/json',
    },
  });

  return true;
}

/**
 * Check if Gemini is configured
 * @returns {boolean}
 */
function isConfigured() {
  return !!GEMINI_API_KEY;
}


/**
 * Analyze a transcript for potential fraud using Gemini
 * @param {string} transcript - The call transcript from speech-to-text
 * @param {string} duration - Duration of the audio
 * @param {string} confidence - Speech recognition confidence score
 * @returns {Promise<Object>} Fraud assessment result
 */
async function analyzeFraud(transcript, duration, confidence) {
  // Ensure Gemini is initialized
  if (!model) {
    initializeGemini();
  }

  // Build the prompt with context
  const prompt = buildFraudPrompt({ transcript, duration, confidence });

  console.log('   🤖 Sending transcript to Gemini for fraud analysis...');

  try {
    // Generate content using Gemini
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Parse the JSON response
    let fraudAssessment;
    try {
      // Try to parse the response directly
      fraudAssessment = JSON.parse(text);
    } catch (parseError) {
      // If direct parsing fails, try to extract JSON from the response
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        fraudAssessment = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('Failed to parse Gemini response as JSON');
      }
    }

    // Validate required fields
    const requiredFields = ['riskLevel', 'riskScore', 'summary', 'indicators', 'recommendation', 'confidence'];
    for (const field of requiredFields) {
      if (!(field in fraudAssessment)) {
        throw new Error(`Missing required field in response: ${field}`);
      }
    }

    // Validate riskLevel values
    const validRiskLevels = ['low', 'medium', 'high', 'critical', 'unknown'];
    if (!validRiskLevels.includes(fraudAssessment.riskLevel)) {
      fraudAssessment.riskLevel = 'medium'; // Default to medium if invalid
    }

    // Ensure riskScore is a number between 0-100
    fraudAssessment.riskScore = Math.max(0, Math.min(100, Number(fraudAssessment.riskScore) || 0));
    fraudAssessment.confidence = Math.max(0, Math.min(100, Number(fraudAssessment.confidence) || 0));

    // Ensure indicators is an array
    if (!Array.isArray(fraudAssessment.indicators)) {
      fraudAssessment.indicators = [];
    }

    console.log(`   ✅ Gemini analysis complete: Risk Level = ${fraudAssessment.riskLevel} (${fraudAssessment.riskScore}%)`);

    return fraudAssessment;

  } catch (error) {
    console.error('   ❌ Gemini analysis error:', error.message);

    // Return a fallback response on error
    return {
      riskLevel: 'unknown',
      riskScore: 0,
      summary: 'Unable to complete fraud analysis due to an error',
      indicators: [],
      recommendation: 'Please try again or manually review the call',
      confidence: 0,
      error: error.message
    };
  }
}

/**
 * Get the provider name (for logging/debugging)
 * @returns {string}
 */
function getProviderName() {
  return 'Google Gemini';
}

/**
 * Analyze a text message for potential fraud using Gemini
 * @param {string} message - The message text to analyze
 * @returns {Promise<Object>} Fraud assessment result
 */
async function analyzeTextMessage(message) {
  // Ensure Gemini is initialized
  if (!model) {
    initializeGemini();
  }

  // Build the prompt for text analysis
  const prompt = buildTextFraudPrompt({ message });

  console.log('   🤖 Sending message to Gemini for fraud analysis...');

  try {
    // Generate content using Gemini
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Parse the JSON response
    let fraudAssessment;
    try {
      fraudAssessment = JSON.parse(text);
    } catch (parseError) {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        fraudAssessment = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('Failed to parse Gemini response as JSON');
      }
    }

    // Validate required fields
    const requiredFields = ['riskLevel', 'riskScore', 'summary', 'indicators', 'recommendation', 'confidence'];
    for (const field of requiredFields) {
      if (!(field in fraudAssessment)) {
        throw new Error(`Missing required field in response: ${field}`);
      }
    }

    // Validate and normalize values
    const validRiskLevels = ['low', 'medium', 'high', 'critical', 'unknown'];
    if (!validRiskLevels.includes(fraudAssessment.riskLevel)) {
      fraudAssessment.riskLevel = 'medium';
    }

    fraudAssessment.riskScore = Math.max(0, Math.min(100, Number(fraudAssessment.riskScore) || 0));
    fraudAssessment.confidence = Math.max(0, Math.min(100, Number(fraudAssessment.confidence) || 0));

    if (!Array.isArray(fraudAssessment.indicators)) {
      fraudAssessment.indicators = [];
    }

    console.log(`   ✅ Gemini analysis complete: Risk Level = ${fraudAssessment.riskLevel} (${fraudAssessment.riskScore}%)`);

    return fraudAssessment;

  } catch (error) {
    console.error('   ❌ Gemini analysis error:', error.message);

    return {
      riskLevel: 'unknown',
      riskScore: 0,
      summary: 'Unable to complete fraud analysis due to an error',
      indicators: [],
      recommendation: 'Please try again or manually review the message',
      confidence: 0,
      error: error.message
    };
  }
}

/**
 * Analyze a URL for potential fraud using Gemini
 * IMPORTANT: Does NOT fetch or visit the URL - analysis based on URL string only
 * @param {string} url - The URL string to analyze
 * @returns {Promise<Object>} Fraud assessment result
 */
async function analyzeLinkUrl(url) {
  // Ensure Gemini is initialized
  if (!model) {
    initializeGemini();
  }

  // Build the prompt for link analysis
  const prompt = buildLinkFraudPrompt({ url });

  console.log('   🤖 Sending URL to Gemini for fraud analysis (string-only, no fetch)...');

  try {
    // Generate content using Gemini
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Parse the JSON response
    let fraudAssessment;
    try {
      fraudAssessment = JSON.parse(text);
    } catch (parseError) {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        fraudAssessment = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('Failed to parse Gemini response as JSON');
      }
    }

    // Validate required fields
    const requiredFields = ['riskLevel', 'riskScore', 'summary', 'indicators', 'recommendation', 'confidence'];
    for (const field of requiredFields) {
      if (!(field in fraudAssessment)) {
        throw new Error(`Missing required field in response: ${field}`);
      }
    }

    // Validate and normalize values
    const validRiskLevels = ['low', 'medium', 'high', 'critical', 'unknown'];
    if (!validRiskLevels.includes(fraudAssessment.riskLevel)) {
      fraudAssessment.riskLevel = 'medium';
    }

    fraudAssessment.riskScore = Math.max(0, Math.min(100, Number(fraudAssessment.riskScore) || 0));
    fraudAssessment.confidence = Math.max(0, Math.min(100, Number(fraudAssessment.confidence) || 0));

    if (!Array.isArray(fraudAssessment.indicators)) {
      fraudAssessment.indicators = [];
    }

    console.log(`   ✅ Gemini analysis complete: Risk Level = ${fraudAssessment.riskLevel} (${fraudAssessment.riskScore}%)`);

    return fraudAssessment;

  } catch (error) {
    console.error('   ❌ Gemini analysis error:', error.message);

    return {
      riskLevel: 'unknown',
      riskScore: 0,
      summary: 'Unable to complete fraud analysis due to an error',
      indicators: [],
      recommendation: 'Please try again or manually review the link',
      confidence: 0,
      error: error.message
    };
  }
}

module.exports = {
  initializeGemini,
  isConfigured,
  analyzeFraud,
  analyzeTextMessage,
  analyzeLinkUrl,
  getProviderName
};

