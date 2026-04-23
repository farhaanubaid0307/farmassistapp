/**
 * API Validation Utility
 * Provides functions to validate OpenWeather and Gemini API connectivity
 * Used at application startup to provide early feedback about configuration issues
 */

import { GoogleGenerativeAI } from '@google/generative-ai';

const API_VALIDATION_TIMEOUT = 5000; // 5 seconds timeout per API call

/**
 * Validate OpenWeather API connectivity
 * @param {string} apiKey - OpenWeather API key from environment
 * @returns {Promise<{valid: boolean, error?: string}>}
 */
export async function validateOpenWeatherAPI(apiKey) {
  if (!apiKey) {
    return {
      valid: false,
      error: 'VITE_OPENWEATHER_API_KEY is not configured',
    };
  }

  try {
    // Use AbortController for timeout handling
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), API_VALIDATION_TIMEOUT);

    try {
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=London&appid=${apiKey}&units=metric`,
        { signal: controller.signal }
      );

      clearTimeout(timeoutId);

      if (response.status === 200) {
        return { valid: true };
      } else if (response.status === 401) {
        return {
          valid: false,
          error: 'OpenWeather API key is invalid (401 Unauthorized)',
        };
      } else if (response.status === 429) {
        return {
          valid: false,
          error: 'OpenWeather API rate limit exceeded (429)',
        };
      } else {
        return {
          valid: false,
          error: `OpenWeather API returned status ${response.status}`,
        };
      }
    } catch (fetchError) {
      clearTimeout(timeoutId);
      throw fetchError;
    }
  } catch (error) {
    const errorMsg = error.message || String(error);

    if (errorMsg.includes('AbortError') || errorMsg.includes('timeout')) {
      return {
        valid: false,
        error: 'OpenWeather API request timed out (5s)',
      };
    } else if (errorMsg.includes('network') || errorMsg.includes('Network') || errorMsg.includes('fetch')) {
      return {
        valid: false,
        error: 'Network error connecting to OpenWeather API',
      };
    } else {
      return {
        valid: false,
        error: `OpenWeather API validation error: ${errorMsg}`,
      };
    }
  }
}

/**
 * Validate Gemini API connectivity
 * @param {string} apiKey - Gemini API key from environment
 * @returns {Promise<{valid: boolean, error?: string, rateLimited?: boolean}>}
 */
export async function validateGeminiAPI(apiKey) {
  if (!apiKey) {
    return {
      valid: false,
      error: 'VITE_GEMINI_API_KEY is not configured',
      rateLimited: false,
    };
  }

  try {
    const client = new GoogleGenerativeAI(apiKey);
    const model = client.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // Enforce timeout by racing against a timeout promise
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Request timed out')), API_VALIDATION_TIMEOUT)
    );

    try {
      await Promise.race([
        model.generateContent('Hello'),
        timeoutPromise
      ]);
      return { valid: true, rateLimited: false };
    } catch (innerError) {
      throw innerError;
    }
  } catch (error) {
    const errorMsg = error.message || String(error);

    if (errorMsg.includes('AbortError') || errorMsg.includes('timeout')) {
      return {
        valid: false,
        error: 'Gemini API request timed out (5s)',
        rateLimited: false,
      };
    } else if (errorMsg.includes('401') || errorMsg.includes('UNAUTHENTICATED')) {
      return {
        valid: false,
        error: 'Gemini API key is invalid (401 Unauthenticated)',
        rateLimited: false,
      };
    } else if (errorMsg.includes('429') || errorMsg.includes('RESOURCE_EXHAUSTED')) {
      return {
        valid: false,
        error: 'Gemini API rate limit exceeded (429)',
        rateLimited: true,
      };
    } else if (errorMsg.includes('SAFETY') || errorMsg.includes('safety')) {
      return {
        valid: false,
        error: 'Gemini API rejected request due to safety guidelines',
        rateLimited: false,
      };
    } else if (errorMsg.includes('network') || errorMsg.includes('Network') || errorMsg.includes('fetch')) {
      return {
        valid: false,
        error: 'Network error connecting to Gemini API',
        rateLimited: false,
      };
    } else {
      return {
        valid: false,
        error: `Gemini API validation error: ${errorMsg}`,
        rateLimited: false,
      };
    }
  }
}

/**
 * Validate all API keys and endpoints
 * @returns {Promise<object>} Validation results
 */
export async function validateAllAPIs() {
  const results = {
    openWeather: false,
    gemini: false,
    errors: []
  };

  // Validate OpenWeather API
  const openWeatherKey = import.meta.env.VITE_OPENWEATHER_API_KEY;
  if (!openWeatherKey) {
    results.errors.push('OpenWeather API key is missing');
  } else {
    results.openWeather = true;
  }

  // Validate Gemini API
  const geminiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!geminiKey) {
    results.errors.push('Gemini API key is missing');
  } else {
    results.gemini = true;
  }

  return results;
}

export default {
  validateOpenWeatherAPI,
  validateGeminiAPI,
  validateAllAPIs,
};
