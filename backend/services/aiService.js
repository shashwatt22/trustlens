/**
 * AI Service Provider
 *
 * This module provides a unified interface for AI-powered fraud analysis.
 * It allows easy switching between different AI providers (Gemini, OpenAI, etc.)
 *
 * To switch providers:
 * 1. Set the AI_PROVIDER environment variable to 'gemini' or 'openai'
 * 2. Ensure the corresponding API key is set
 */

const geminiService = require('./geminiService');
// Future: const openaiService = require('./openaiService');

// Determine which AI provider to use (default to Gemini)
const AI_PROVIDER = process.env.AI_PROVIDER || 'gemini';

/**
 * Get the active AI service based on configuration
 * @returns {Object} The AI service module
 */
function getActiveService() {
  switch (AI_PROVIDER.toLowerCase()) {
    case 'gemini':
      return geminiService;

    // Uncomment when OpenAI service is implemented
    // case 'openai':
    //   return openaiService;

    default:
      console.warn(`Unknown AI provider: ${AI_PROVIDER}, falling back to Gemini`);
      return geminiService;
  }
}

/**
 * Initialize the active AI provider
 */
function initialize() {
  const service = getActiveService();
  if (service.initializeGemini) {
    service.initializeGemini();
  }
  console.log(`   🤖 AI Provider: ${service.getProviderName()}`);
}

/**
 * Check if the AI service is configured
 * @returns {boolean}
 */
function isConfigured() {
  return getActiveService().isConfigured();
}

/**
 * Analyze transcript for fraud
 * @param {string} transcript - The call transcript
 * @param {string} duration - Call duration
 * @param {string} confidence - Speech recognition confidence
 * @returns {Promise<Object>} Fraud assessment
 */
async function analyzeFraud(transcript, duration, confidence) {
  return getActiveService().analyzeFraud(transcript, duration, confidence);
}

/**
 * Analyze text message for fraud
 * @param {string} message - The message text to analyze
 * @returns {Promise<Object>} Fraud assessment
 */
async function analyzeTextMessage(message) {
  return getActiveService().analyzeTextMessage(message);
}

/**
 * Analyze URL/link for fraud
 * IMPORTANT: Does NOT fetch or visit the URL - analysis based on URL string only
 * @param {string} url - The URL string to analyze
 * @returns {Promise<Object>} Fraud assessment
 */
async function analyzeLinkUrl(url) {
  return getActiveService().analyzeLinkUrl(url);
}

/**
 * Get the current provider name
 * @returns {string}
 */
function getProviderName() {
  return getActiveService().getProviderName();
}

module.exports = {
  initialize,
  isConfigured,
  analyzeFraud,
  analyzeTextMessage,
  analyzeLinkUrl,
  getProviderName,
  AI_PROVIDER
};

