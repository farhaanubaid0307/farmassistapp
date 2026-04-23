import crops from '../data/cropDatabase';

// Debug flag for detailed logging
const DEBUG_CROP_REC = process.env.NODE_ENV === 'development';

/**
 * Normalize soil type for consistent comparison
 * @param {string} soilType - The soil type to normalize
 * @returns {string} Normalized soil type
 */
const normalizeSoilType = (soilType) => {
  if (!soilType) return '';
  return soilType
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
};

/**
 * Calculate crop compatibility score with farm conditions
 * @param {string} cropKey - The crop identifier
 * @param {Object} farmData - Farm conditions object
 * @param {Object} weatherData - Weather data object
 * @returns {Object} Compatibility score with breakdown and reasons
 */
export const calculateCropCompatibility = (cropKey, farmData, weatherData) => {
  if (DEBUG_CROP_REC) {
    console.log('[CropRec] Calculating compatibility for:', cropKey);
  }
  
  try {
    const crop = crops[cropKey];
    if (!crop) {
      console.error('[CropRec] Crop not found in database:', cropKey);
      return { totalScore: 0, breakdown: {}, reasons: [] };
    }

    const breakdown = {
      soil: 0,
      pH: 0,
      irrigation: 0,
      temperature: 0
    };

    const normalizedSoilType = normalizeSoilType(farmData?.soilType);

    // Soil compatibility (0-25 points)
    if (crop.preferredSoilTypes && crop.preferredSoilTypes.includes(normalizedSoilType)) {
      breakdown.soil = 25;
    } else if (crop.preferredSoilTypes && crop.preferredSoilTypes.length > 0) {
      breakdown.soil = 10;
    }
    if (DEBUG_CROP_REC) {
      console.log('[CropRec] Soil match:', breakdown.soil, '- Expected:', normalizedSoilType);
    }

    // pH compatibility (0-25 points)
    if (crop.phRange && farmData.ph >= crop.phRange[0] && farmData.ph <= crop.phRange[1]) {
      breakdown.pH = 25;
    } else if (crop.phRange) {
      const midPH = (crop.phRange[0] + crop.phRange[1]) / 2;
      const distance = Math.abs(farmData.ph - midPH);
      breakdown.pH = Math.max(0, 25 - (distance * 5));
    }
    if (DEBUG_CROP_REC) {
      console.log('[CropRec] pH match:', breakdown.pH, '- Current pH:', farmData.ph);
    }

    // Irrigation compatibility (0-25 points)
    if (crop.favorableIrrigation && crop.favorableIrrigation.includes(farmData.irrigation)) {
      breakdown.irrigation = 25;
    } else if (crop.favorableIrrigation && crop.favorableIrrigation.length > 0) {
      breakdown.irrigation = 10;
    }
    if (DEBUG_CROP_REC) {
      console.log('[CropRec] Irrigation match:', breakdown.irrigation, '- Method:', farmData.irrigation);
    }

    // Temperature compatibility (0-25 points)
    if (weatherData && crop.tempRange) {
      const avgTemp = weatherData.avgTemp || 25;
      if (avgTemp >= crop.tempRange[0] && avgTemp <= crop.tempRange[1]) {
        breakdown.temperature = 25;
      } else {
        const midTemp = (crop.tempRange[0] + crop.tempRange[1]) / 2;
        const distance = Math.abs(avgTemp - midTemp);
        breakdown.temperature = Math.max(0, 25 - (distance * 2));
      }
    }
    if (DEBUG_CROP_REC) {
      console.log('[CropRec] Temperature match:', breakdown.temperature, '- Avg Temp:', weatherData?.avgTemp);
    }

    const totalScore = Object.values(breakdown).reduce((a, b) => a + b, 0);

    // Generate reasons based on breakdown
    const reasons = [];
    if (breakdown.soil >= 20) {
      reasons.push(`${farmData.soilType} soil is ideal for this crop`);
    } else if (breakdown.soil >= 10) {
      reasons.push(`${farmData.soilType} soil is suitable`);
    }

    if (breakdown.pH >= 20) {
      reasons.push(`Soil pH ${farmData.ph} matches crop requirements`);
    }

    if (breakdown.irrigation >= 20) {
      reasons.push(`${farmData.irrigation} irrigation method is suitable`);
    }

    if (breakdown.temperature >= 20) {
      reasons.push(`Temperature range is favorable for this crop`);
    }

    if (reasons.length === 0) {
      reasons.push(`Good compatibility with your farm conditions`);
    }

    if (DEBUG_CROP_REC) {
      console.log('[CropRec] Compatibility calculated:', {
        crop: cropKey,
        totalScore,
        breakdown,
        reasonsCount: reasons.length
      });
    }

    return { 
      totalScore,
      breakdown,
      reasons
    };
  } catch (error) {
    console.error('[CropRec] Error calculating compatibility:', error);
    return { totalScore: 0, breakdown: {}, reasons: [] };
  }
};

/**
 * Generate crop recommendations based on farm and weather data
 * @param {Object} farmData - Farm conditions
 * @param {Object} weatherData - Weather data
 * @param {Object} options - Configuration options
 * @returns {Array} Array of recommended crops with scores
 */
export function recommendCrops(farmData, weatherData, options = {}) {
  const { maxRecommendations = 2, minScoreThreshold = 40 } = options;
  
  if (DEBUG_CROP_REC) {
    console.log('[CropRec] Starting crop recommendations:', {
      soilType: farmData?.soilType,
      ph: farmData?.ph,
      maxRecommendations,
      minScoreThreshold
    });
  }

  try {
    const normalizedSoilType = normalizeSoilType(farmData?.soilType);
    const scores = {};

    // Calculate compatibility for all crops
    Object.keys(crops).forEach(cropKey => {
      const result = calculateCropCompatibility(cropKey, farmData, weatherData);
      scores[cropKey] = result;
    });

    if (DEBUG_CROP_REC) {
      console.log('[CropRec] All crop scores calculated:', Object.entries(scores)
        .map(([key, result]) => ({ crop: key, score: result.totalScore }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
      );
    }

    // Filter and sort by score
    const recommendedList = Object.entries(scores)
      .filter(([_, result]) => result.totalScore >= minScoreThreshold)
      .sort((a, b) => b[1].totalScore - a[1].totalScore)
      .slice(0, maxRecommendations)
      .map(([cropKey, result]) => ({
        cropKey,
        score: {
          totalScore: result.totalScore,
          breakdown: result.breakdown,
          reasons: result.reasons
        }
      }));

    if (DEBUG_CROP_REC) {
      console.log('[CropRec] Generated recommendations:', 
        recommendedList.map(r => ({ cropKey: r.cropKey, score: r.score.totalScore }))
      );
    }

    return recommendedList;
  } catch (error) {
    console.error('[CropRec] Error generating recommendations:', error);
    return [];
  }
}

// Default export for backward compatibility
export default {
  recommendCrops,
  calculateCropCompatibility
};
