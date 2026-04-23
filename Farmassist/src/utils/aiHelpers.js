/**
 * AI Helper Utilities for FarmAssist
 * Provides utility functions for working with AI features
 */

import cropDatabase from '../data/cropDatabase.js';
import soilTypes from '../data/soilTypes.js';

/**
 * Fuzzy match an identified pest/disease name with database entries
 * @param {string} identifiedName - Pest/disease name from AI
 * @param {string} cropKey - Crop key from database
 * @returns {Object|null} - Matched pest/disease object or null
 */
export function matchPestWithDatabase(identifiedName, cropKey) {
  if (!identifiedName || !cropKey) return null;

  const crop = cropDatabase[cropKey];
  if (!crop) return null;

  const normalizedId = normalizeString(identifiedName);

  // Check pests
  for (const pest of crop.pests || []) {
    if (matchStringSimilarity(normalizedId, normalizeString(pest.name)) > 0.7) {
      return { ...pest, type: 'pest' };
    }
  }

  // Check diseases
  for (const disease of crop.diseases || []) {
    if (matchStringSimilarity(normalizedId, normalizeString(disease.name)) > 0.7) {
      return { ...disease, type: 'disease' };
    }
  }

  return null;
}

/**
 * Normalize string for comparison
 * @param {string} str
 * @returns {string}
 */
function normalizeString(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim();
}

/**
 * Calculate string similarity score (0-1)
 * @param {string} str1
 * @param {string} str2
 * @returns {number}
 */
function matchStringSimilarity(str1, str2) {
  if (str1 === str2) return 1;
  if (!str1 || !str2) return 0;

  // Check if one contains the other
  if (str1.includes(str2) || str2.includes(str1)) return 0.8;

  // Simple Levenshtein-like similarity
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  const editDistance = getEditDistance(shorter, longer);
  const similarity = (longer.length - editDistance) / longer.length;

  return Math.max(0, similarity);
}

/**
 * Calculate Levenshtein edit distance
 * @param {string} s1
 * @param {string} s2
 * @returns {number}
 */
function getEditDistance(s1, s2) {
  const costs = [];
  for (let i = 0; i <= s1.length; i++) {
    let lastValue = i;
    for (let j = 0; j <= s2.length; j++) {
      if (i === 0) {
        costs[j] = j;
      } else if (j > 0) {
        let newValue = costs[j - 1];
        if (s1.charAt(i - 1) !== s2.charAt(j - 1)) {
          newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
        }
        costs[j - 1] = lastValue;
        lastValue = newValue;
      }
    }
    if (i > 0) costs[s2.length] = lastValue;
  }
  return costs[s2.length];
}

/**
 * Build farm context string for AI
 * @param {Object} farm - Farm object
 * @param {Object} crop - Crop object from database
 * @param {string} growthStage - Current growth stage
 * @returns {string}
 */
export function buildChatContext(farm, crop, growthStage) {
  // Enhanced soil information
  let soilInfo = '';
  if (farm.soil) {
    const soilData = soilTypes[farm.soil];
    if (soilData) {
      soilInfo = `${soilData.name} (${soilData.textureType} texture)`;
      if (farm.ph) {
        soilInfo += ` with pH ${farm.ph}`;
      }
    } else {
      soilInfo = farm.soil;
    }
  }

  const context = `
    Farm Details:
    - Location: ${farm.region || 'Not specified'}
    - Farm Size: ${farm.area || 'Not specified'} ${farm.unit || 'acres'}
    - Soil: ${soilInfo}
    - pH Level: ${farm.ph || 'Not specified'}
    - Irrigation: ${farm.irrigation || 'Not specified'}
    - Current Crop Stage: ${growthStage || 'Not specified'}
    
    Crop Information:
    - Crop: ${crop?.name || 'Not specified'}
    - Area: ${crop?.area || 'Not specified'} ${crop?.unit || 'acres'}
    - Planted: ${crop?.plantedDate || 'Not specified'}
  `;

  return context.trim();
}

/**
 * Sanitize and validate image file for upload
 * @param {File} file - File object
 * @returns {Promise<{base64: string, mimeType: string}>}
 */
export function sanitizeImageForUpload(file) {
  return new Promise((resolve, reject) => {
    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      reject(new Error('Please upload a valid image file (JPEG, PNG, WebP)'));
      return;
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      reject(new Error('File size must be less than 5MB'));
      return;
    }

    // Convert to base64
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target.result;
      // Strip the data URL prefix to get just the base64 string
      const base64 = dataUrl.split(',')[1];
      resolve({
        base64,
        mimeType: file.type,
      });
    };
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Calculate rate limit wait time
 * @param {Array<number>} timestamps - Array of request timestamps in ms
 * @param {number} limit - Rate limit (e.g., 10)
 * @param {number} windowMs - Time window in ms (e.g., 60000 for 1 minute)
 * @returns {number} - Wait time in seconds, or 0 if under limit
 */
export function calculateRateLimitWaitTime(timestamps, limit, windowMs) {
  const now = Date.now();
  const recentTimestamps = timestamps.filter(ts => now - ts < windowMs);

  if (recentTimestamps.length < limit) {
    return 0;
  }

  const oldestTimestamp = recentTimestamps[0];
  const waitMs = windowMs - (now - oldestTimestamp);
  return Math.ceil(waitMs / 1000);
}

/**
 * Parse AI crop recommendations from raw response
 * @param {string} rawResponse - Raw text response from AI
 * @returns {Array} - Array of {cropKey, cropName, aiScore, reasoning}
 */
export function parseAICropRecommendations(rawResponse) {
  const recommendations = [];

  // Try to extract structured recommendations
  const lines = rawResponse.split('\n');
  let currentCrop = null;

  for (const line of lines) {
    // Look for numbered items or bullet points with crop names
    const cropMatch = line.match(
      /^[\d*\-]+\.?\s*\*?\*?([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\*?\*?/
    );

    if (cropMatch) {
      currentCrop = {
        cropName: cropMatch[1],
        aiScore: 75,
        reasoning: line,
      };

      // Try to extract score from same line
      const scoreMatch = line.match(/(\d{2,3})[%]?/);
      if (scoreMatch) {
        currentCrop.aiScore = parseInt(scoreMatch[1]);
      }

      recommendations.push(currentCrop);
    } else if (
      currentCrop &&
      (line.match(/^[\s]*-/) || line.match(/^[\s]*\*/))
    ) {
      // Add to reasoning
      currentCrop.reasoning += ' ' + line.replace(/^[\s\-*]+/, '');
    }
  }

  // Clean up and limit to 5 recommendations
  return recommendations
    .map(r => ({
      ...r,
      reasoning: r.reasoning.substring(0, 200).trim(),
    }))
    .slice(0, 5);
}

/**
 * Format Gemini API response for display
 * @param {string} rawResponse - Raw text response
 * @returns {Object} - Formatted response object
 */
export function formatAIResponse(rawResponse) {
  if (!rawResponse) {
    return { success: false, error: 'Empty response' };
  }

  // If it starts with { or [, try to parse as JSON
  if (rawResponse.trim().startsWith('{') || rawResponse.trim().startsWith('[')) {
    try {
      return { success: true, data: JSON.parse(rawResponse) };
    } catch (e) {
      // Not valid JSON, treat as text
    }
  }

  // Return as formatted text
  return {
    success: true,
    data: rawResponse,
    text: rawResponse,
  };
}

export default {
  matchPestWithDatabase,
  buildChatContext,
  sanitizeImageForUpload,
  calculateRateLimitWaitTime,
  parseAICropRecommendations,
  formatAIResponse,
};
