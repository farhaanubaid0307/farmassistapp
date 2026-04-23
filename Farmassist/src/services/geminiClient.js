import { GoogleGenerativeAI } from '@google/generative-ai';
import { buildChatContext, calculateRateLimitWaitTime } from '../utils/aiHelpers.js';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

// Rate limit constants (Gemini 1.5 Flash free tier)
const RPM_LIMIT = 15; // Requests per minute
const RPD_LIMIT = 1500; // Requests per day
const RATE_LIMIT_WINDOW = 60000; // 1 minute in milliseconds

let requestTimestamps = [];
let dailyRequestCount = 0;
let lastResetDate = new Date().toDateString();

/**
 * Record a successful API request for rate limiting
 */
function recordRequest() {
  const now = Date.now();
  requestTimestamps.push(now);
  
  // Reset daily count if it's a new day
  const today = new Date().toDateString();
  if (today !== lastResetDate) {
    dailyRequestCount = 0;
    lastResetDate = today;
  }
  
  dailyRequestCount++;
  
  // Keep only timestamps within the last minute
  requestTimestamps = requestTimestamps.filter(ts => now - ts < RATE_LIMIT_WINDOW);
}

/**
 * Check if we're rate limited
 * @returns {{rateLimited: boolean, waitSeconds: number}}
 */
export function checkRateLimit() {
  const now = Date.now();
  const recentRequests = requestTimestamps.filter(ts => now - ts < RATE_LIMIT_WINDOW).length;
  
  // Check daily limit
  if (dailyRequestCount >= RPD_LIMIT) {
    return { rateLimited: true, waitSeconds: 86400 }; // Wait 24 hours
  }
  
  // Check minute limit
  if (recentRequests >= RPM_LIMIT) {
    const oldestTimestamp = requestTimestamps[0];
    const waitMs = RATE_LIMIT_WINDOW - (now - oldestTimestamp);
    const waitSeconds = Math.ceil(waitMs / 1000);
    return { rateLimited: true, waitSeconds };
  }
  
  return { rateLimited: false, waitSeconds: 0 };
}

/**
 * Format API errors into user-friendly messages
 * @param {Error} error - The error object from fetch or API response
 * @returns {string} - User-friendly error message
 */
function formatErrorMessage(error) {
  if (!error) return 'An unexpected error occurred. Please try again.';

  const status = error?.status || error?.response?.status;
  const code = error?.code || error?.response?.data?.error?.code;
  const message = error?.message || error?.response?.data?.error?.message || '';

  // Rate limit errors
  if (status === 429 || code === 'RESOURCE_EXHAUSTED') {
    return 'Rate limit exceeded. Free tier: 15 requests/min, 1500/day. Please wait and try again.';
  }

  // Authentication errors
  if (status === 401 || code === 'UNAUTHENTICATED') {
    return 'Invalid or expired API key. Get a free key at https://ai.google.dev/';
  }

  // Permission errors
  if (status === 403 || code === 'PERMISSION_DENIED') {
    return 'API access denied. Check your API key permissions at https://ai.google.dev/';
  }

  // Safety filter blocks
  if (code === 'SAFETY' || message.includes('Safety')) {
    return 'Content blocked by safety filters. Try rephrasing your question or use a different image.';
  }

  // Network errors
  if (error.name === 'TypeError' && error.message.includes('fetch')) {
    return 'Network connection failed. Check your internet connection and try again.';
  }

  // Generic API error
  if (status) {
    return `Server error (${status}). Please try again later or check your API key.`;
  }

  // Default fallback
  return 'Unable to connect to AI service. Check your API key in .env file or try again later.';
}

/**
 * Check if API key is configured and valid
 * @returns {{configured: boolean, message: string}}
 */
export function checkApiKeyStatus() {
  if (!API_KEY) {
    return {
      configured: false,
      message: 'No API key configured. Add VITE_GEMINI_API_KEY to your .env file.'
    };
  }
  if (API_KEY.length < 20) {
    return {
      configured: false,
      message: 'API key appears invalid (too short). Check your .env file.'
    };
  }
  return {
    configured: true,
    message: 'API key configured'
  };
}

/**
 * Send a chat message to Gemini
 * @param {Array} messages - Array of {role: 'user'|'model', text: string}
 * @param {Object} context - Optional context with farm data
 * @returns {Promise<{success: boolean, text?: string, error?: string, rateLimited?: boolean, waitSeconds?: number, errorDetails?: Object}>}
 */
export async function askChat(messages, context = {}) {
  // Validate API key
  const keyStatus = checkApiKeyStatus();
  if (!keyStatus.configured) {
    return {
      success: false,
      error: 'Gemini API key not configured. Add VITE_GEMINI_API_KEY to your .env file. Get a free key at https://ai.google.dev/'
    };
  }

  // Check rate limit
  const { rateLimited, waitSeconds } = checkRateLimit();
  if (rateLimited) {
    return {
      success: false,
      error: `Rate limited. Please wait ${waitSeconds} seconds before trying again.`,
      rateLimited: true,
      waitSeconds
    };
  }

  try {
    // Build conversation prompt with context
    const conversationText = messages.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n');
    
    const farmContext = context.farm ? `
Farm Context:
- Region: ${context.farm.region}
- Area: ${context.farm.area} ${context.farm.unit}
- Soil Type: ${context.farm.soil}
- pH: ${context.farm.ph}
- Irrigation: ${context.farm.irrigation}
` : '';

    const cropContext = context.cropName ? `
Current Crop: ${context.cropName}
Growth Stage: ${context.growthStage || 'Unknown'}
` : '';

    const systemPrompt = `You are an expert agricultural assistant helping farmers with crop cultivation, pest management, and farm operations. Provide practical, actionable advice based on local conditions. Keep responses concise and helpful.${farmContext}${cropContext}`;

    const requestBody = {
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: systemPrompt + '\n\nConversation:\n' + conversationText
            }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.7,
        topP: 0.95,
        maxOutputTokens: 1024
      }
    };

    const response = await fetch(`${API_URL}?key=${API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const error = new Error(errorData?.error?.message || `API Error ${response.status}`);
      error.status = response.status;
      error.code = errorData?.error?.code;
      throw error;
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated';

    // Record successful request for rate limiting
    recordRequest();

    return { success: true, text };
  } catch (error) {
    console.error('[geminiClient] Error:', error);
    const errMsg = formatErrorMessage(error);
    const { rateLimited, waitSeconds } = checkRateLimit();
    
    return {
      success: false,
      error: errMsg,
      rateLimited,
      waitSeconds,
      errorDetails: { status: error?.status, code: error?.code }
    };
  }
}

/**
 * Identify pest or disease from image
 * @param {string} base64Image - Base64 image data (without data URL prefix)
 * @param {string} mimeType - Image MIME type (e.g., 'image/jpeg')
 * @param {string} cropName - Name of the crop
 * @param {string} growthStage - Current growth stage
 * @returns {Promise<{success: boolean, identification?: Object, error?: string, rateLimited?: boolean, waitSeconds?: number}>}
 */
export async function identifyPestFromImage(base64Image, mimeType, cropName, growthStage) {
  if (!API_KEY) {
    return {
      success: false,
      error: 'Gemini API key not configured',
      rateLimited: false,
    };
  }

  const rateLimitCheck = checkRateLimit();
  if (!rateLimitCheck.allowed) {
    return {
      success: false,
      error: `Rate limit reached. Please wait ${rateLimitCheck.waitSeconds} seconds.`,
      rateLimited: true,
      waitSeconds: rateLimitCheck.waitSeconds,
    };
  }

  try {
    const prompt = `You are an agricultural pest and disease identification expert. Analyze this image of a ${cropName} plant at ${growthStage} growth stage.

Please identify any pests, diseases, or abnormalities visible in the image. For each issue found, provide:
1. Name of the pest/disease
2. Brief description
3. Confidence level (High/Medium/Low)
4. Recommended treatments (organic and chemical options if applicable)
5. Prevention tips

If the image shows a healthy plant with no issues, say so. Be specific and practical. If you cannot determine what it is, describe what you see and ask for more detail.`;

    // Record request timestamp BEFORE API call for rate limit safety
    addRequestTimestamp();

    const result = await model.generateContent({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: mimeType,
                data: base64Image,
              },
            },
          ],
        },
      ],
    });

    const responseText = result.response.text();

    // Try to parse structured data from response
    const identification = {
      rawResponse: responseText,
      name: extractPestName(responseText),
      description: responseText,
      confidence: extractConfidence(responseText),
      recommendations: extractRecommendations(responseText),
    };

    return {
      success: true,
      identification,
      rateLimited: false,
    };
  } catch (error) {
    console.error('Pest identification error:', error);
    const errMsg = formatErrorMessage(error, 'pest-detection');
    return {
      success: false,
      error: errMsg,
      rateLimited: error.status === 429,
      waitSeconds: error.retryAfter || 60,
    };
  }
}

/**
 * Get AI-powered crop recommendations based on farm conditions
 * @param {Object} farmData - Farm data object with ph, soil, region, area, unit, irrigation, coordinates
 * @returns {Promise<{success: boolean, recommendations?: Array, error?: string, rateLimited?: boolean, waitSeconds?: number}>}
 */
export async function getCropRecommendations(farmData) {
  if (!API_KEY) {
    return {
      success: false,
      error: 'Gemini API key not configured',
      rateLimited: false,
    };
  }

  const rateLimitCheck = checkRateLimit();
  if (!rateLimitCheck.allowed) {
    return {
      success: false,
      error: `Rate limit reached. Please wait ${rateLimitCheck.waitSeconds} seconds.`,
      rateLimited: true,
      waitSeconds: rateLimitCheck.waitSeconds,
    };
  }

  try {
    const model = client.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `You are an agricultural expert. Based on these farm conditions, recommend the best crops to grow:

Farm Conditions:
- Soil pH: ${farmData.ph || 'Unknown'}
- Soil Type: ${farmData.soil || 'Unknown'}
- Region: ${farmData.region || 'Unknown'}
- Area: ${farmData.area || 'Unknown'} ${farmData.unit || 'units'}
- Irrigation Method: ${farmData.irrigation || 'Unknown'}
${farmData.coordinates ? `- Coordinates: ${farmData.coordinates}` : ''}

Please provide 3-5 crop recommendations with:
1. Crop name
2. Suitability score (0-100)
3. Reasoning specific to the provided conditions
4. Expected yield range
5. Key growing tips

Format each recommendation clearly with the crop name first.`;

    // Record request timestamp BEFORE API call for rate limit safety
    addRequestTimestamp();

    const result = await model.generateContent({
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
    });

    const responseText = result.response.text();

    const recommendations = parseAICropRecommendations(responseText);

    return {
      success: true,
      recommendations,
      rateLimited: false,
    };
  } catch (error) {
    console.error('Gemini crop recommendations error:', error);
    const errMsg = formatErrorMessage(error);
    const errStr = (error && (error.message || String(error))) || '';
    let rateLimited = false;
    let waitSeconds = 0;
    if (errStr.includes('429') || errStr.includes('RESOURCE_EXHAUSTED') || /rate limit/i.test(errStr)) {
      rateLimited = true;
      waitSeconds = calculateRateLimitWaitTime(requestTimestamps, RPM_LIMIT, ONE_MINUTE);
      if (!waitSeconds) {
        waitSeconds = calculateRateLimitWaitTime(requestTimestamps, RPD_LIMIT, ONE_DAY);
      }
    }

    return {
      success: false,
      error: errMsg,
      rateLimited,
      waitSeconds,
    };
  }
}

/**
 * Extract pest/disease name from response text
 * @param {string} text
 * @returns {string}
 */
function extractPestName(text) {
  const lines = text.split('\n');
  for (const line of lines) {
    if (line.match(/^[*-]\s*\*?\*?[A-Z]/)) {
      const match = line.match(/[*-]\s*\*?\*?([^:\n]+)/);
      if (match) return match[1].trim();
    }
  }
  return 'Unknown';
}

/**
 * Extract confidence level from response
 * @param {string} text
 * @returns {string}
 */
function extractConfidence(text) {
  const match = text.match(/confidence[:\s]*(high|medium|low)/i);
  if (!match) return 0.6; // Default to medium confidence
  
  const confidence = match[1].toLowerCase();
  const confidenceMap = {
    'high': 0.9,
    'medium': 0.6,
    'low': 0.3
  };
  
  return confidenceMap[confidence] || 0.6;
}

/**
 * Extract recommendations from response
 * @param {string} text
 * @returns {Array}
 */
function extractRecommendations(text) {
  const recommendations = [];
  const lines = text.split('\n');
  let inRecSection = false;

  for (const line of lines) {
    if (line.match(/treatment|recommendation|control|prevention/i)) {
      inRecSection = true;
      continue;
    }
    if (inRecSection && line.match(/^[*-]/)) {
      recommendations.push(line.replace(/^[*-]\s*/, '').trim());
    }
  }

  return recommendations.slice(0, 5);
}

/**
 * Parse crop recommendations from AI response
 * @param {string} text
 * @returns {Array}
 */
function parseAICropRecommendations(text) {
  const recommendations = [];
  const cropPattern = /(\d+\.?\s*)?([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)[:\s-]*suitability[:\s]*(\d+)[:\s]*([^\n]+)/gi;

  let match;
  while ((match = cropPattern.exec(text)) !== null) {
    const cropName = match[2].trim();
    const score = parseInt(match[3]);
    const reasoning = match[4].trim();

    if (cropName && score >= 0 && score <= 100) {
      recommendations.push({
        crop: cropName,
        score,
        reasoning,
      });
    }
  }

  // Fallback: if no structured data found, try to extract from text
  if (recommendations.length === 0) {
    const lines = text.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.match(/^[1-5]\.?\s*[A-Z]/)) {
        const cropMatch = line.match(/[1-5]\.?\s*([A-Za-z\s]+)[:\-]?/);
        if (cropMatch) {
          recommendations.push({
            crop: cropMatch[1].trim(),
            score: 75,
            reasoning: lines[i + 1] || line,
          });
        }
      }
    }
  }

  return recommendations.slice(0, 5);
}

export default {
  askChat,
  identifyPestFromImage,
  getCropRecommendations,
  checkRateLimit,
  checkApiKeyStatus,
};
