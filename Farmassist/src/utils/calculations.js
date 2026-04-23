import { DEFAULT_INTERVALS } from '../data/cropDatabase.js';
import cropData from '../data/cropDatabase.js';
import soilTypes, { 
  getSoilTypesByTexture, 
  getSoilTypeByPH,
  normalizeTexture,
  fuzzyMatchTexture
} from '../data/soilTypes.js';

const crops = cropData;

// Conversion factors: all units converted to acres as base unit
const UNIT_TO_ACRE_FACTORS = {
  acre: 1,
  hectare: 2.47105,
  bigha: 0.62,      // 1 bigha ≈ 0.62 acres (North Indian standard)
  guntha: 0.025,    // 1 guntha = 1/40 acre
  kani: 3.125,      // 1 kani ≈ 3.125 acres (South Indian)
  cent: 0.01        // 1 cent = 1/100 acre
};

const calc = {
  /**
   * Convert area between units
   * @param {number} value - Area value
   * @param {string} fromUnit - Source unit (acre or hectare)
   * @param {string} toUnit - Target unit (acre or hectare)
   * @returns {number} Converted area
   */
  convertArea(value, fromUnit = 'acre', toUnit = 'hectare') {
    // Validate units
    if (!UNIT_TO_ACRE_FACTORS[fromUnit] || !UNIT_TO_ACRE_FACTORS[toUnit]) {
      return value;
    }
    
    // If same unit, return unchanged
    if (fromUnit === toUnit) {
      return value;
    }
    
    // Convert: fromUnit → acres → toUnit
    const valueInAcres = value * UNIT_TO_ACRE_FACTORS[fromUnit];
    const result = valueInAcres / UNIT_TO_ACRE_FACTORS[toUnit];
    
    return parseFloat(result.toFixed(2));
  },

  /**
   * Suggest soil type based on pH (updated for Indian soil types)
   * @param {number} ph - Soil pH value
   * @returns {object} Suggestion with reason
   */
  suggestSoilType(ph) {
    const phValue = Number(ph);
    const matches = getSoilTypeByPH(phValue);

    if (matches.length === 0) {
      const unknownSoil = soilTypes['unknown'];
      return { 
        suggestion: 'unknown', 
        reason: 'Unable to determine soil type from pH alone. Please answer soil texture questions for better accuracy.' 
      };
    }

    const primaryMatch = matches[0];
    const soilData = soilTypes[primaryMatch];
    return { 
      suggestion: primaryMatch, 
      reason: `Based on pH ${phValue}, ${soilData.name} is a likely soil type in your region.` 
    };
  },

  /**
   * Calculate expected harvest date
   * @param {string} plantedDate - Date planted (ISO format)
   * @param {number} cropCycleDays - Days until harvest
   * @returns {string} Expected harvest date
   */
  calculateHarvestDate(plantedDate, cropCycleDays) {
    const planted = new Date(plantedDate);
    const harvest = new Date(planted.getTime() + cropCycleDays * 24 * 60 * 60 * 1000);
    return harvest.toISOString().split('T')[0];
  },

  /**
   * Calculate expected yield
   * @param {number} area - Farm area
   * @param {string} areaUnit - Unit of area (acre or hectare)
   * @param {number} yieldPerUnit - Yield per unit
   * @returns {number} Expected total yield
   */
  calculateExpectedYield(area, areaUnit = 'acre', yieldPerUnit) {
    // Normalize area to acres
    const acres = (area * (UNIT_TO_ACRE_FACTORS[areaUnit] || 1));
    return parseFloat((acres * yieldPerUnit).toFixed(2));
  },

  /**
   * Classify moisture level
   * @param {number} moistureLevel - Moisture level percentage
   * @returns {string} Moisture category (Dry, Moderate, Wet)
   */
  classifyMoisture(moistureLevel) {
    // simple classification used by dashboard
    if (typeof moistureLevel !== 'number' || !Number.isFinite(moistureLevel)) return 'Unknown';
    if (moistureLevel < 30) return 'Dry';
    if (moistureLevel < 60) return 'Moderate';
    return 'Wet';
  },

  // DEPRECATED: Legacy classifyMoisture that returned a string.
  // Use the standalone classifyMoisture() function instead, which returns a structured object.
  // Kept for backward compatibility only; do not use in new code.
  classifyMoistureLegacy: (sensorValue) => {
    console.warn('[Deprecated] calc.classifyMoistureLegacy is deprecated. Use the standalone classifyMoisture() function instead.');
    // Legacy implementation that returned strings
    const moisturePercent = Math.max(0, Math.min(100, (1023 - Number(sensorValue)) / 1023 * 100));
    if (moisturePercent < 30) return 'Dry';
    if (moisturePercent >= 30 && moisturePercent <= 60) return 'Moderate';
    return 'Wet';
  },
};

export function calculateHarvestDate(plantedDate, cropKey) {
  try {
    const crop = crops[cropKey];
    const planted = new Date(plantedDate);
    if (!crop || isNaN(planted)) return null;
    const days = Array.isArray(crop.harvest.daysToMaturity) ? crop.harvest.daysToMaturity[0] : 90;
    const dt = new Date(planted);
    dt.setDate(dt.getDate() + days);
    return dt;
  } catch (e) { return null; }
}

export const calculateExpectedYield = (area, unit = 'acre', cropsYield = {}) => {
  // Normalize area to acres using conversion factors
  const acres = area * (UNIT_TO_ACRE_FACTORS[unit] || 1);
  
  // Calculate total yield from crop yields
  let totalYield = 0;
  for (const cropKey in cropsYield) {
    totalYield += acres * cropsYield[cropKey];
  }
  
  return parseFloat(totalYield.toFixed(2));
};

export const classifyMoisture = (moisturePercentage) => {
  // Input validation
  if (typeof moisturePercentage !== 'number' || !Number.isFinite(moisturePercentage)) {
    return {
      label: 'Unknown',
      color: 'gray',
      emoji: '❓',
      rec: 'Unable to classify moisture. Please enter a valid percentage.',
      percentage: 0
    };
  }

  // Ensure percentage is within bounds
  const normalizedPercentage = Math.max(0, Math.min(100, moisturePercentage));

  // Classification thresholds
  if (normalizedPercentage < 30) {
    return {
      label: 'Dry',
      color: 'red',
      emoji: '🔥',
      rec: 'Immediate irrigation needed. Soil is too dry for optimal crop growth.',
      percentage: normalizedPercentage
    };
  } else if (normalizedPercentage >= 30 && normalizedPercentage <= 60) {
    return {
      label: 'Moderate',
      color: 'yellow',
      emoji: '💧',
      rec: 'Optimal moisture level. Continue monitoring. Irrigate when it drops below 30%.',
      percentage: normalizedPercentage
    };
  } else {
    return {
      label: 'Wet',
      color: 'blue',
      emoji: '💦',
      rec: 'Soil is too wet. Reduce watering and ensure proper drainage to prevent waterlogging.',
      percentage: normalizedPercentage
    };
  }
};

export function validateDetectionInputs(pH, textureData) {
  const isValidPH = pH !== null && pH !== undefined && pH !== '';
  
  const hasTextureData = textureData && (
    textureData.isRocky !== null ||
    textureData.isSoft !== null ||
    textureData.holdsWater !== null ||
    textureData.soilColor !== null ||
    textureData.drainageSpeed !== null ||
    textureData.soilDepth !== null
  );

  const answeredTextureCount = [
    textureData?.isRocky !== null,
    textureData?.isSoft !== null,
    textureData?.holdsWater !== null,
    textureData?.soilColor !== null,
    textureData?.drainageSpeed !== null,
    textureData?.soilDepth !== null
  ].filter(Boolean).length;

  // Require at least 2 inputs total (pH + 1 texture, or 2 textures)
  const hasValidInput = isValidPH ? answeredTextureCount >= 1 : answeredTextureCount >= 2;
  
  const missingInputs = [];
  if (!isValidPH && answeredTextureCount < 2) {
    missingInputs.push('pH or at least 2 texture questions');
  }

  return {
    hasValidInput,
    isValidPH,
    hasTextureData,
    missingInputs,
    answeredTextureCount
  };
}

// Multi-criteria scoring for matched soils
const scoreMatchedSoils = (matchedSoils, winningTexture, validatedPH, textureData) => {
  const scoredSoils = Object.entries(matchedSoils).map(([key, soil]) => {
    let score = 0;
    const breakdown = {
      texture: 0,
      pH: 0,
      characteristics: 0
    };

    // Texture match quality (0-40 points)
    if (soil.matchQuality >= 100) {
      breakdown.texture = 40;
      score += 40;
    } else if (soil.matchQuality >= 80) {
      breakdown.texture = 30;
      score += 30;
    } else {
      breakdown.texture = 20;
      score += 20;
    }

    // pH compatibility (0-30 points)
    if (validatedPH !== null && Array.isArray(soil.phRange) && soil.phRange.length === 2) {
      const [minPH, maxPH] = soil.phRange;
      if (validatedPH >= minPH && validatedPH <= maxPH) {
        breakdown.pH = 30;
        score += 30;
      } else if (Math.abs(validatedPH - minPH) <= 0.5 || Math.abs(validatedPH - maxPH) <= 0.5) {
        breakdown.pH = 20;
        score += 20;
      } else if (Math.abs(validatedPH - minPH) <= 1.0 || Math.abs(validatedPH - maxPH) <= 1.0) {
        breakdown.pH = 10;
        score += 10;
      }
    }

    // Texture characteristics alignment (0-30 points)
    if (Array.isArray(soil.characteristics)) {
      const characteristics = soil.characteristics.map(c => c.toLowerCase());
      
      if (textureData.drainageSpeed === 'fast' && characteristics.some(c => c.includes('well-drain'))) {
        breakdown.characteristics += 10;
      }
      if (textureData.holdsWater && characteristics.some(c => c.includes('retention') || c.includes('water'))) {
        breakdown.characteristics += 10;
      }
      if (textureData.drainageSpeed === 'slow' && characteristics.some(c => c.includes('clay'))) {
        breakdown.characteristics += 10;
      }
      
      score += Math.min(breakdown.characteristics, 30);
    }

    console.log('[SoilDetection] Soil scoring:', { soil: key, totalScore: score, breakdown });

    return { key, soil, score, breakdown };
  });

  return scoredSoils.sort((a, b) => b.score - a.score);
};

export const suggestSoilTypeEnhanced = (pH, textureData) => {
  // Preserve original textureData for validation
  const rawTextureData = textureData;

  // Validate and normalize input parameters
  if (pH === null || pH === undefined || pH === '') {
    pH = null;
  }
  if (textureData === null || textureData === undefined) {
    textureData = {};
  }
  if (typeof textureData !== 'object' || Array.isArray(textureData)) {
    console.warn('[SoilDetection] Invalid textureData parameter, expected object:', textureData);
    textureData = {};
  }

  const warnings = [];
  const debugInfo = {
    inputValidation: {},
    matchedSoilsCount: 0,
    phValidated: false,
    fallbackUsed: false
  };

  // Validate and normalize pH
  let validatedPH = null;
  if (pH !== null && pH !== undefined) {
    const phNum = Number(pH);
    if (!Number.isFinite(phNum)) {
      console.warn('[SoilDetection] Invalid pH value (not a finite number), ignoring:', pH);
      warnings.push('Invalid pH value provided');
      validatedPH = null;
    } else if (phNum < 0 || phNum > 14) {
      console.warn('[SoilDetection] Invalid pH value (out of range 0-14), ignoring:', pH);
      warnings.push('pH value out of valid range (0-14)');
      validatedPH = null;
    } else {
      validatedPH = phNum;
      debugInfo.phValidated = true;
    }
  }

  try {
    // Validate inputs using existing validation function with raw textureData
    const validation = validateDetectionInputs(validatedPH, rawTextureData);
    debugInfo.inputValidation = validation;
    
    if (!validation.hasValidInput) {
      return {
        suggestion: 'unknown',
        confidence: 0,
        reason: 'Insufficient data provided for soil type detection.',
        breakdown: {},
        debugInfo,
        warnings
      };
    }

    // Calculate texture scores
    const scores = {};
    const textureKeys = ['isRocky', 'isSoft', 'holdsWater', 'soilColor', 'drainageSpeed', 'soilDepth'];
    let validAnswers = 0;

    textureKeys.forEach(key => {
      const value = textureData[key];
      if (value !== null && value !== undefined) {
        validAnswers++;
        
        // Scoring logic using canonical texture categories
        if (key === 'isRocky') {
          scores['rocky'] = (scores['rocky'] || 0) + (value ? 2 : 1);
        } else if (key === 'isSoft') {
          scores['loamy'] = (scores['loamy'] || 0) + (value ? 2 : 1);
        } else if (key === 'holdsWater') {
          scores['clay'] = (scores['clay'] || 0) + (value ? 2 : 1);
          scores['sandy'] = (scores['sandy'] || 0) + (value ? 0.5 : 1);
        } else if (key === 'soilColor') {
          if (value === 'red') {
            scores['sandy'] = (scores['sandy'] || 0) + 1.5;
          } else if (value === 'black') {
            scores['clay'] = (scores['clay'] || 0) + 2;
          } else if (value === 'brown') {
            scores['loamy'] = (scores['loamy'] || 0) + 1.5;
          } else if (value === 'gray') {
            scores['clay'] = (scores['clay'] || 0) + 1;
          } else if (value === 'white') {
            scores['sandy'] = (scores['sandy'] || 0) + 1;
          }
        } else if (key === 'drainageSpeed') {
          if (value === 'fast') {
            scores['sandy'] = (scores['sandy'] || 0) + 2;
          } else if (value === 'slow') {
            scores['clay'] = (scores['clay'] || 0) + 2;
          } else if (value === 'medium') {
            scores['loamy'] = (scores['loamy'] || 0) + 2;
          }
        } else if (key === 'soilDepth') {
          if (value === 'shallow') {
            scores['rocky'] = (scores['rocky'] || 0) + 1;
          } else if (value === 'deep') {
            scores['loamy'] = (scores['loamy'] || 0) + 1;
          }
        }
      }
    });

    let winningTexture = null;
    let maxScore = -1;

    for (const [texture, score] of Object.entries(scores)) {
      if (score > maxScore) {
        maxScore = score;
        winningTexture = texture;
      }
    }

    // Normalize winning texture
    const normalizedWinningTexture = normalizeTexture(winningTexture);
    console.log('[SoilDetection] Texture scores:', scores, 'Winner:', { original: winningTexture, normalized: normalizedWinningTexture });
    console.log('[SoilDetection] Calling getSoilTypesByTexture with:', normalizedWinningTexture, '(type:', typeof normalizedWinningTexture, ')');

    // Match soils by winning texture
    let matchedSoils = [];
    let suggestion = null;
    let soilTypeScore = 0;
    let isFallback = false;
    let matchType = 'none';

    if (normalizedWinningTexture) {
      try {
        const soilsObject = getSoilTypesByTexture(normalizedWinningTexture);
        matchedSoils = Object.keys(soilsObject);
        debugInfo.matchedSoilsCount = matchedSoils.length;
        console.log('[SoilDetection] Matched soils for texture "' + normalizedWinningTexture + '":', matchedSoils, '(count:', matchedSoils.length + ')');

        // Multi-match scoring if multiple soils match
        if (matchedSoils.length > 1) {
          console.log('[SoilDetection] Multiple matches found, using scoring');
          const scoredSoils = scoreMatchedSoils(soilsObject, normalizedWinningTexture, validatedPH, textureData);
          const topSoil = scoredSoils[0];
          suggestion = topSoil.key;
          soilTypeScore = topSoil.score;
          debugInfo.matchScoring = scoredSoils.map(s => ({ soil: s.key, score: s.score, breakdown: s.breakdown }));
          console.log('[SoilDetection] Scoring results:', scoredSoils.map(s => ({ soil: s.key, score: s.score })));
          matchType = 'scored';
        } else if (matchedSoils.length === 1) {
          suggestion = matchedSoils[0];
          matchType = 'single';
        }
      } catch (err) {
        console.error('[SoilDetection] Error filtering soils by texture:', err);
        warnings.push('Error during texture-based soil matching');
        matchedSoils = [];
      }
    }

    // Enhanced fallback logic
    if (matchedSoils.length === 0) {
      console.log('[SoilDetection] No exact matches, trying fuzzy matching with relaxed threshold');
      try {
        // Guard: only attempt fuzzy matching if normalizedWinningTexture is non-empty
        if (normalizedWinningTexture && normalizedWinningTexture.trim() !== '') {
          const fuzzyMatches = {};
          for (const [key, soil] of Object.entries(soilTypes || {})) {
            if (!soil || !soil.textureType) continue;
            const fuzzyResult = fuzzyMatchTexture(normalizedWinningTexture, soil.textureType, 5);
            if (fuzzyResult.match) {
              fuzzyMatches[key] = { ...soil, matchQuality: 75 };
            }
          }

          if (Object.keys(fuzzyMatches).length > 0) {
            console.log('[SoilDetection] Fuzzy matches found:', Object.keys(fuzzyMatches));
            const scoredFuzzy = scoreMatchedSoils(fuzzyMatches, normalizedWinningTexture, validatedPH, textureData);
            suggestion = scoredFuzzy[0].key;
            soilTypeScore = scoredFuzzy[0].score;
            isFallback = false;
            matchType = 'fuzzy';
            console.log('[SoilDetection] Using fuzzy match:', suggestion);
          } else {
            throw new Error('No fuzzy matches');
          }
        } else {
          console.log('[SoilDetection] Empty winning texture, skipping fuzzy matching');
          throw new Error('Empty texture');
        }
      } catch (err) {
        console.log('[SoilDetection] Fuzzy matching failed, returning unknown');
        
        // Return unknown instead of forcing alluvial fallback
        console.warn('[SoilDetection] Insufficient data for soil type detection, returning unknown');
        return {
          suggestion: 'unknown',
          confidence: 20,
          reason: 'Insufficient soil texture information provided. Please provide more details about your soil characteristics (color, drainage, depth, texture feel) for accurate detection.',
          breakdown: { winningTexture: normalizedWinningTexture, validAnswers, soilTypeScore: 0, matchType: 'unknown' },
          debugInfo: { ...debugInfo, reason: 'Fuzzy matching failed, no matches found' },
          warnings: [...warnings, 'Unable to detect soil type with provided information']
        };
      }
    } else if (validatedPH !== null && matchedSoils.length > 0 && matchType !== 'scored') {
      // pH refinement only runs if scoring hasn't already occurred
      console.log('[SoilDetection] Applying pH refinement (no prior scoring)');
      try {
        const phMatchedKeys = getSoilTypeByPH(validatedPH);
        const phMatchedSoils = matchedSoils.filter(key => phMatchedKeys.includes(key));

        if (phMatchedSoils.length > 0) {
          // Score soils by pH compatibility
          const phScoredSoils = phMatchedSoils.map(key => {
            try {
              const soil = soilTypes[key];
              if (!soil || !Array.isArray(soil.phRange) || soil.phRange.length !== 2) {
                return { key, soil, phScore: 50 };
              }

              const [minPH, maxPH] = soil.phRange;
              if (!Number.isFinite(minPH) || !Number.isFinite(maxPH)) {
                return { key, soil, phScore: 50 };
              }

              let phScore = 0;
              if (validatedPH >= minPH && validatedPH <= maxPH) {
                phScore = 100;
              } else if (validatedPH < minPH) {
                phScore = Math.max(0, 100 - (minPH - validatedPH) * 10);
              } else {
                phScore = Math.max(0, 100 - (validatedPH - maxPH) * 10);
              }

              return { key, soil, phScore };
            } catch (err) {
              console.error('[SoilDetection] Error scoring pH for soil', key, err);
              return { key, soil: soilTypes[key], phScore: 50 };
            }
          });

          if (phScoredSoils.length > 0) {
            const bestSoil = phScoredSoils.reduce((best, current) =>
              current.phScore > best.phScore ? current : best
            );
            suggestion = bestSoil.key;
            soilTypeScore = bestSoil.phScore;
            matchType = 'pH-refined';
          } else {
            suggestion = matchedSoils[0];
          }
        } else {
          suggestion = matchedSoils[0];
        }
      } catch (err) {
        console.error('[SoilDetection] Error during pH refinement:', err);
        warnings.push('Error during pH matching');
        suggestion = matchedSoils[0];
      }
    } else if (matchType === 'scored') {
      // Scoring already determined the suggestion, skip pH refinement
      console.log('[SoilDetection] Skipping pH refinement (scoring already applied)');
    } else if (matchedSoils.length > 0) {
      if (matchedSoils.length === 0) {
        console.warn('[SoilDetection] Unexpected empty matchedSoils in else branch');
        return {
          suggestion: 'unknown',
          confidence: 0,
          reason: 'Error during soil matching.',
          breakdown: {},
          debugInfo,
          warnings: [...warnings, 'Unexpected empty matched soils']
        };
      }
      suggestion = matchedSoils[0];
    }

    // Calculate final confidence based on scoring metrics
    let finalConfidence = 50; // Base confidence starting point

    // Adjust confidence based on match type and scoring metrics
    if (matchType === 'scored' && soilTypeScore !== undefined) {
      // Use the actual compatibility score (0-100) as confidence
      finalConfidence = Math.round(soilTypeScore * 0.8); // Scale to 0-80 range
      console.log('[SoilDetection] Confidence from multi-criteria scoring:', finalConfidence);
    } else if (matchType === 'pH-refined' && soilTypeScore !== undefined) {
      // Use pH score (0-100) as basis
      finalConfidence = Math.round(soilTypeScore * 0.7); // Scale to 0-70 range
      console.log('[SoilDetection] Confidence from pH refinement:', finalConfidence);
    } else if (matchType === 'single') {
      // Single match has reasonable confidence
      finalConfidence = 60 + (validAnswers * 5); // 60-100 based on answers
      console.log('[SoilDetection] Confidence from single match:', finalConfidence);
    } else if (matchType === 'fuzzy') {
      // Fuzzy matches are less certain
      finalConfidence = 50 + (validAnswers * 3); // 50-80 based on answers
      console.log('[SoilDetection] Confidence from fuzzy match:', finalConfidence);
    } else if (matchType === 'fallback' || isFallback) {
      // Fallback selection has low confidence
      finalConfidence = 35 + (validAnswers * 2); // 35-50 based on answers
      console.log('[SoilDetection] Confidence from fallback:', finalConfidence);
    }

    // Apply penalty for invalid or missing pH if detected matches expected pH
    if (validatedPH === null && matchType !== 'unknown') {
      console.log('[SoilDetection] pH not provided, reducing confidence by 10 points');
      finalConfidence = Math.max(30, finalConfidence - 10);
    }

    // Ensure confidence is within bounds
    finalConfidence = Math.max(0, Math.min(100, Math.round(finalConfidence)));

    // Build reason string
    let reason = '';
    const reasonParts = [];

    if (normalizedWinningTexture) {
      reasonParts.push(`Soil texture analysis suggests ${normalizedWinningTexture} soil`);
    }

    if (matchType === 'scored' && debugInfo.matchScoring) {
      reasonParts.push(`Selected from ${debugInfo.matchScoring.length} matching soil types based on pH and characteristics`);
    }

    if (matchType === 'fuzzy') {
      reasonParts.push(`Fuzzy match used for texture "${normalizedWinningTexture}"`);
    }

    if (validatedPH !== null) {
      const phSoil = soilTypes[suggestion];
      if (phSoil && Array.isArray(phSoil.phRange) && phSoil.phRange.length === 2) {
        reasonParts.push(`pH ${validatedPH} is compatible with ${phSoil.name || suggestion}`);
      }
    }

    if (textureData.isRocky === true) {
      reasonParts.push('High rock content detected');
    }
    if (textureData.isSoft === true) {
      reasonParts.push('Soft soil structure observed');
    }
    if (textureData.holdsWater === true) {
      reasonParts.push('Good water retention');
    }
    if (textureData.drainageSpeed === 'fast') {
      reasonParts.push('Fast drainage rate');
    } else if (textureData.drainageSpeed === 'slow') {
      reasonParts.push('Slow drainage rate');
    }

    reason = reasonParts.length > 0 
      ? reasonParts.join('. ') + '.' 
      : 'Soil type detected based on available data.';

    if (isFallback) {
      reason += ' (defaulting to common alluvial soil due to mixed characteristics)';
    }

    console.log('[SoilDetection] Final suggestion:', suggestion, 'Confidence:', finalConfidence, 'Match type:', matchType);

    return {
      suggestion,
      confidence: finalConfidence,
      reason,
      breakdown: { winningTexture: normalizedWinningTexture, validAnswers, soilTypeScore, matchType },
      debugInfo,
      warnings: warnings.length > 0 ? warnings : undefined
    };
  } catch (err) {
    console.error('[SoilDetection] Calculation error:', err);
    console.error('[SoilDetection] Stack trace:', err.stack);
    return {
      suggestion: 'unknown',
      confidence: 0,
      reason: 'Error during soil type calculation. Please try again.',
      error: err.message,
      breakdown: {},
      debugInfo,
      warnings: [...warnings, 'Calculation error: ' + err.message]
    };
  }
};

/**
 * Gets current growth stage based on planted date and crop type
 * @param {string} plantedDate - Date string in format 'YYYY-MM-DD'
 * @param {string} cropKey - Key referencing crop in cropDatabase
 * @returns {Object} Always returns { stage, daysGrowth, totalDays, progressPercent }. 
 *                   For invalid inputs or future dates, returns default object with stage='Unknown' or 'Not Started'
 */
export const getCurrentGrowthStage = (plantedDate, cropKey) => {
  // Validate planted date
  if (!plantedDate || plantedDate === '') {
    console.warn('[getCurrentGrowthStage] No planted date provided');
    return { stage: 'Unknown', daysGrowth: 0, totalDays: 0, progressPercent: 0 };
  }

  const planted = new Date(plantedDate);
  if (isNaN(planted.getTime())) {
    console.warn('[getCurrentGrowthStage] Invalid planted date format:', plantedDate);
    return { stage: 'Unknown', daysGrowth: 0, totalDays: 0, progressPercent: 0 };
  }

  const today = new Date();
  const daysGrowth = Math.floor((today - planted) / (1000 * 60 * 60 * 24));

  // Handle future planted dates
  if (daysGrowth < 0) {
    console.warn('[getCurrentGrowthStage] Planted date is in the future:', plantedDate);
    return { stage: 'Not Started', daysGrowth: 0, totalDays: 0, progressPercent: 0 };
  }

  // Get crop data and normalize maturity days (handle both scalar and array formats)
  const crop = crops[cropKey];
  let maturityDays = 120; // default fallback
  
  if (crop && crop.harvest) {
    if (Array.isArray(crop.harvest.daysToMaturity)) {
      // Array format: use average
      maturityDays = Math.round(
        crop.harvest.daysToMaturity.reduce((sum, val) => sum + val, 0) / 
        crop.harvest.daysToMaturity.length
      );
    } else if (typeof crop.harvest.daysToMaturity === 'number') {
      // Scalar format: use directly
      maturityDays = crop.harvest.daysToMaturity;
    }
  }

  // Validate maturity days
  let cropGrowthDays = maturityDays;
  if (!Number.isFinite(cropGrowthDays) || cropGrowthDays <= 0) {
    console.warn('[getCurrentGrowthStage] Invalid crop growth days for', cropKey, ', using default 120');
    cropGrowthDays = 120;
  }

  const growthStages = crop?.growthStages || [
    { name: 'Early Growth', days: cropGrowthDays * 0.25 },
    { name: 'Mid Growth', days: cropGrowthDays * 0.50 },
    { name: 'Late Growth', days: cropGrowthDays * 0.75 },
    { name: 'Maturity', days: cropGrowthDays }
  ];

  let currentStage = 'Maturity';
  let stageDays = cropGrowthDays;
  for (const stage of growthStages) {
    if (daysGrowth < stage.days) {
      currentStage = stage.name;
      stageDays = stage.days;
      break;
    }
  }

  // Ensure progressPercent is bounded between 0-100
  const progressPercent = Math.max(0, Math.min(100, Math.round((daysGrowth / cropGrowthDays) * 100)));

  return {
    stage: currentStage,
    daysGrowth,
    totalDays: cropGrowthDays,
    progressPercent
  };
};

export const getDaysUntilDue = (lastDate, intervalDays = 30) => {
  if (!lastDate) return null;
  
  try {
    const last = new Date(lastDate);
    if (isNaN(last.getTime())) return null;
    
    const dueDate = new Date(last.getTime() + intervalDays * 24 * 60 * 60 * 1000);
    const today = new Date();
    
    // Compare dates only (ignore time component)
    today.setHours(0, 0, 0, 0);
    dueDate.setHours(0, 0, 0, 0);
    
    const daysUntilDue = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
    return daysUntilDue;
  } catch (_err) {
    return null;
  }
};

export const getTaskInterval = (taskType, cropKey, stage) => {
  try {
    if (!taskType) {
      return { days: DEFAULT_INTERVALS.fertilizer || 30, description: 'Default fertilizer interval' };
    }
    
    // Try to lookup crop-specific interval
    if (cropKey && crops && crops[cropKey]) {
      const crop = crops[cropKey];
      if (crop.schedule && crop.schedule[taskType]) {
        const scheduleData = crop.schedule[taskType];
        
        // Check if stage-specific data exists
        if (stage && typeof scheduleData === 'object' && scheduleData[stage]) {
          return { days: scheduleData[stage], description: `${taskType} interval for ${stage} stage` };
        }
        
        // Use general crop interval if available
        if (typeof scheduleData === 'number') {
          return { days: scheduleData, description: `Crop-specific ${taskType} interval` };
        }
      }
    }
    
    // Fall back to default intervals
    if (taskType === 'irrigation') {
      return { days: DEFAULT_INTERVALS.irrigation || 7, description: 'Default irrigation interval' };
    } else if (taskType === 'fertilizer') {
      return { days: DEFAULT_INTERVALS.fertilizer || 30, description: 'Default fertilizer interval' };
    }
    
    return { days: 30, description: 'Default interval' };
  } catch (_err) {
    if (taskType === 'irrigation') {
      return { days: DEFAULT_INTERVALS.irrigation || 7, description: 'Default irrigation interval' };
    } else if (taskType === 'fertilizer') {
      return { days: DEFAULT_INTERVALS.fertilizer || 30, description: 'Default fertilizer interval' };
    }
    return { days: 30, description: 'Default interval' };
  }
};

export const getNextIrrigationDate = (lastDate, cropKey, stage) => {
  try {
    if (!lastDate) return null;
    
    const parsedDate = new Date(lastDate);
    if (isNaN(parsedDate.getTime())) return null;
    
    const interval = getTaskInterval('irrigation', cropKey, stage);
    
    // Validate interval data
    if (!interval || !Number.isFinite(Number(interval.days))) {
      return null;
    }
    
    const nextDate = new Date(parsedDate);
    nextDate.setDate(nextDate.getDate() + interval.days);
    
    return nextDate.toISOString();
  } catch (_err) {
    return null;
  }
};

export const getNextFertilizerDate = (lastDate, cropKey, stage) => {
  try {
    if (!lastDate) return null;
    
    const parsedDate = new Date(lastDate);
    if (isNaN(parsedDate.getTime())) return null;
    
    const interval = getTaskInterval('fertilizer', cropKey, stage);
    
    // Validate interval data
    if (!interval || !Number.isFinite(Number(interval.days))) {
      return null;
    }
    
    const nextDate = new Date(parsedDate);
    nextDate.setDate(nextDate.getDate() + interval.days);
    
    return nextDate.toISOString();
  } catch (_err) {
    return null;
  }
};

export const calculateDaysToHarvest = (plantedDate, cropKey) => {
  try {
    if (!plantedDate || !cropKey) return null;
    
    const crop = crops[cropKey];
    if (!crop || !crop.harvest || !crop.harvest.daysToMaturity) return null;
    
    const planted = new Date(plantedDate);
    if (isNaN(planted.getTime())) return null;
    
    const maturityDays = Array.isArray(crop.harvest.daysToMaturity) 
      ? crop.harvest.daysToMaturity[0] 
      : crop.harvest.daysToMaturity;
    
    const today = new Date();
    const daysSincePlanting = Math.floor((today - planted) / (1000 * 60 * 60 * 24));
    
    // Return signed value: positive for upcoming, negative for overdue
    return maturityDays - daysSincePlanting;
  } catch (_err) {
    return null;
  }
};

/**
 * Convert area between different units
 * @param {number} value - The area value to convert
 * @param {string} fromUnit - Source unit ('acre', 'hectare', 'bigha', 'guntha', 'kani', 'cent')
 * @param {string} toUnit - Target unit
 * @returns {number} Converted area value
 */
export const convertArea = (value, fromUnit, toUnit) => {
  if (!value || fromUnit === toUnit) return value;

  // Conversion factors to hectares (standard base unit)
  const toHectare = {
    'hectare': 1,
    'acre': 0.404686,
    'bigha': 0.667,      // 1 bigha ≈ 0.667 hectare (varies by region)
    'guntha': 0.0101,    // 1 guntha ≈ 0.0101 hectare
    'kani': 0.2023,      // 1 kani ≈ 0.2023 hectare (Kerala)
    'cent': 0.00404      // 1 cent ≈ 0.00404 hectare
  };

  // Convert to hectares first
  const inHectares = (value || 0) * (toHectare[fromUnit] || 1);

  // Convert from hectares to target unit
  const targetFactor = toHectare[toUnit] || 1;
  const result = inHectares / targetFactor;

  return Math.round(result * 100) / 100; // Round to 2 decimal places
};

export default {
  convertArea,
  ...calc,
  suggestSoilTypeEnhanced,
  validateDetectionInputs,
};
