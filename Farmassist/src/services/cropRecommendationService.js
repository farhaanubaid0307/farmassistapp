import soilTypes from '../data/soilTypes';
import crops from '../data/cropDatabase';

const BENGALURU_LAT = 12.9716;
const BENGALURU_LON = 77.5946;
const CACHE_KEY = 'bengaluruWeatherBaseline';
const CACHE_EXPIRY = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Fetch Bengaluru weather baseline data
 * Uses current weather and seasonal averages for recommendations
 */
export const fetchBengaluruWeatherBaseline = async (apiKey) => {
  console.log('[CropRec] Fetching Bengaluru weather baseline');

  try {
    const cachedData = localStorage.getItem(CACHE_KEY);
    if (cachedData) {
      const { data, timestamp } = JSON.parse(cachedData);
      if (Date.now() - timestamp < CACHE_EXPIRY) {
        console.log('[CropRec] Cache hit: Using cached weather data');
        return data;
      }
    }

    console.log('[CropRec] Cache miss or expired, fetching fresh weather data');
    console.log('[CropRec] Calling OpenWeather API for Bengaluru:', {
      lat: BENGALURU_LAT,
      lon: BENGALURU_LON
    });

    try {
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${BENGALURU_LAT}&lon=${BENGALURU_LON}&appid=${apiKey}&units=metric`
      );
      const data = await response.json();

      const baselineData = {
        avgTemp: data.main.temp,
        avgPrecipitation: data.clouds.all || 0,
        totalAnnualRainfall: 960,
        season: getSeason(),
        timestamp: Date.now()
      };

      localStorage.setItem('bengaluruWeatherBaseline', JSON.stringify(baselineData));

      console.log('[CropRec] Weather baseline fetched successfully:', {
        avgTemp: baselineData.avgTemp,
        totalRainfall: baselineData.totalAnnualRainfall,
        season: baselineData.season
      });

      return baselineData;
    } catch (error) {
      console.error('[CropRec] Error fetching weather baseline:', {
        error: error.message,
        stack: error.stack,
        fallback: 'Using seasonal data'
      });
      console.warn('[CropRec] Using fallback seasonal data due to API error');
      return getBengaluruSeasonalData();
    }
  } catch (error) {
    console.error('[CropRec] Service: Error fetching weather baseline:', error);
    return getBengaluruSeasonalData();
  }
};

/**
 * Calculate crop compatibility with farm conditions
 * @param {string} cropKey - The crop key from crop database
 * @param {Object} farmData - Farm conditions (soilType, ph, irrigation, region)
 * @param {Object} weatherData - Weather data (avgTemp, avgPrecipitation, season)
 * @returns {Object} Compatibility score and details
 */
export const calculateCropCompatibility = (cropKey, farmData, weatherData) => {
  console.log('[CropRec] Calculating compatibility for:', cropKey);
  console.log('[CropRec] Inputs:', {
    soilType: farmData?.soilType,
    ph: farmData?.ph,
    irrigation: farmData?.irrigation,
    avgTemp: weatherData?.avgTemp
  });

  try {
    const crop = crops[cropKey];
    if (!crop) {
      console.error('[CropRec] Crop not found in database:', cropKey);
      return { score: 0, details: {} };
    }

    let compatibilityScore = 50;
    const details = {
      soil: { match: false, weight: 25, reason: '' },
      pH: { match: false, weight: 25, reason: '' },
      irrigation: { match: false, weight: 25, reason: '' },
      temperature: { match: false, weight: 25, reason: '' }
    };

    // Soil compatibility
    if (crop.preferredSoilTypes && crop.preferredSoilTypes.includes(farmData.soilType)) {
      details.soil.match = true;
      details.soil.reason = `${farmData.soilType} is ideal for ${crop.name}`;
    } else if (crop.preferredSoilTypes && crop.preferredSoilTypes.length > 0) {
      details.soil.match = false;
      details.soil.reason = `${crop.name} prefers ${crop.preferredSoilTypes.join(', ')}`;
    }
    console.log('[CropRec] Soil match:', details.soil.match, details.soil.reason);

    // pH compatibility
    if (crop.phRange && farmData.ph >= crop.phRange[0] && farmData.ph <= crop.phRange[1]) {
      details.pH.match = true;
      details.pH.reason = `pH ${farmData.ph} is within ideal range ${crop.phRange[0]}-${crop.phRange[1]}`;
    } else if (crop.phRange) {
      details.pH.match = false;
      details.pH.reason = `pH needs to be ${crop.phRange[0]}-${crop.phRange[1]} (current: ${farmData.ph})`;
    }
    console.log('[CropRec] pH match:', details.pH.match, details.pH.reason);

    // Irrigation compatibility
    if (crop.favorableIrrigation && crop.favorableIrrigation.includes(farmData.irrigation)) {
      details.irrigation.match = true;
      details.irrigation.reason = `${farmData.irrigation} is suitable for this crop`;
    } else if (crop.favorableIrrigation && crop.favorableIrrigation.length > 0) {
      details.irrigation.match = false;
      details.irrigation.reason = `Crop prefers ${crop.favorableIrrigation.join(', ')} irrigation`;
    }
    console.log('[CropRec] Irrigation match:', details.irrigation.match, details.irrigation.reason);

    // Temperature compatibility
    if (weatherData && crop.tempRange) {
      const avgTemp = weatherData.avgTemp || 25;
      if (avgTemp >= crop.tempRange[0] && avgTemp <= crop.tempRange[1]) {
        details.temperature.match = true;
        details.temperature.reason = `Average temperature ${avgTemp}°C matches crop requirement`;
      } else {
        details.temperature.match = false;
        details.temperature.reason = `Temperature should be ${crop.tempRange[0]}-${crop.tempRange[1]}°C`;
      }
    }
    console.log('[CropRec] Temperature match:', details.temperature.match, details.temperature.reason);

    // Calculate final score based on weighted matches
    let finalScore = 0;
    let totalWeight = 0;
    Object.values(details).forEach(detail => {
      if (detail.match) {
        finalScore += detail.weight;
      }
      totalWeight += detail.weight;
    });

    compatibilityScore = totalWeight > 0 ? Math.round((finalScore / totalWeight) * 100) : 0;

    console.log('[CropRec] Compatibility calculated:', {
      crop: cropKey,
      score: compatibilityScore,
      matches: Object.entries(details)
        .filter(([_, d]) => d.match)
        .map(([k]) => k)
    });

    return { score: compatibilityScore, details };
  } catch (error) {
    console.error('[CropRec] Error calculating compatibility:', error);
    return { score: 0, details: {} };
  }
};

/**
 * Recommend crops based on farm data and weather
 * @param {Object} farmData - Farm conditions
 * @param {Object} weatherData - Weather data
 * @param {number} count - Number of recommendations (default: 3)
 * @returns {Array} Recommended crops with scores
 */
export const recommendCropsService = (farmData, weatherData, count = 3) => {
  console.log('[CropRec] Service: Starting recommendations:', {
    soilType: farmData?.soilType,
    ph: farmData?.ph,
    count
  });

  try {
    const scores = {};

    Object.keys(crops).forEach(cropKey => {
      const { score } = calculateCropCompatibility(cropKey, farmData, weatherData);
      scores[cropKey] = { score };
    });

    console.log('[CropRec] Service: All crop scores:', Object.entries(scores)
      .map(([key, compat]) => ({ crop: key, score: compat.score }))
      .sort((a, b) => b.score - a.score));

    const sortedCrops = Object.entries(scores)
      .filter(([_, compat]) => compat.score >= 40)
      .sort((a, b) => b[1].score - a[1].score);

    console.log('[CropRec] Service: Crops above threshold (40):', sortedCrops.length, 'crops');

    // Select diverse families
    const families = {};
    const recommended = [];

    sortedCrops.forEach(([cropKey, compat]) => {
      const crop = crops[cropKey];
      const family = crop?.cropFamily || 'other';

      if (!families[family]) {
        families[family] = [];
        if (recommended.length < count) {
          families[family].push(cropKey);
          recommended.push({ crop, score: compat.score });
        }
      }
    });

    console.log('[CropRec] Service: Selected diverse crop families:', Object.keys(families));

    // Fallback to top crops if insufficient diversity
    if (recommended.length < count) {
      console.log('[CropRec] Service: Insufficient diversity, using top crops');
      const topCrops = Object.entries(scores)
        .sort((a, b) => b[1] - a[1])
        .slice(0, count)
        .map(([key, compat]) => ({ crop: crops[key], score: compat.score }));
      recommended.length = 0;
      recommended.push(...topCrops);
    }

    console.log('[CropRec] Service: Final recommendations:', recommended.map(r => ({
      name: r.crop.name,
      score: r.score,
      family: r.crop.cropFamily
    })));

    return recommended;
  } catch (error) {
    console.error('[CropRec] Service: Error generating recommendations:', error);
    return [];
  }
};

/**
 * Generate soil treatment plan for a crop
 * @param {string} cropKey - The crop key
 * @param {Object} farmData - Farm conditions
 * @returns {Object|null} Treatment plan with steps and estimated cost
 */
export const generateSoilTreatmentPlan = (cropKey, farmData) => {
  console.log('[CropRec] Service: Generating soil treatment plan for:', cropKey, 'on', farmData?.soilType);

  try {
    const crop = crops[cropKey];
    if (!crop) {
      console.error('[CropRec] Service: Cannot generate treatment plan, crop not found:', cropKey);
      return null;
    }

    const treatments = [];
    let totalEstimatedCost = 0;

    // Check pH compatibility
    if (crop.phRange) {
      const [minPH, maxPH] = crop.phRange;
      if (farmData.ph < minPH) {
        treatments.push({
          step: 1,
          action: 'Apply Agricultural Lime',
          details: `Add 1-2 tons/acre to increase pH`,
          timeline: '2-4 weeks before planting',
          cost: '₹2,000-3,000'
        });
        totalEstimatedCost += 2500;
      } else if (farmData.ph > maxPH) {
        treatments.push({
          step: 1,
          action: 'Apply Sulfur',
          details: `Add 0.5-1 ton/acre to decrease pH`,
          timeline: '3-4 weeks before planting',
          cost: '₹1,500-2,500'
        });
        totalEstimatedCost += 2000;
      }
    }

    // Add crop-specific soil treatments
    if (crop.soilTreatment && crop.soilTreatment.length > 0) {
      crop.soilTreatment.forEach((treatment, idx) => {
        treatments.push({
          step: treatments.length + 1,
          action: treatment,
          details: `${crop.name} requires: ${treatment}`,
          timeline: '1-2 weeks before planting',
          cost: '₹1,000-2,000'
        });
        totalEstimatedCost += 1500;
      });
    }

    console.log('[CropRec] Service: Treatment plan generated:', {
      crop: crop.name,
      treatments: treatments.length,
      cost: totalEstimatedCost
    });

    return { treatments, estimatedCost: totalEstimatedCost };
  } catch (error) {
    console.error('[CropRec] Service: Error generating treatment plan:', error);
    return null;
  }
};

/**
 * Helper function to get current season
 */
const getSeason = () => {
  return getSeasonForMonth(new Date().getMonth() + 1);
};

/**
 * Helper function to get season for a given month
 */
const getSeasonForMonth = (month) => {
  if (month >= 3 && month <= 5) return 'summer';
  if (month >= 6 && month <= 9) return 'monsoon';
  if (month >= 10 && month <= 11) return 'postMonsoon';
  return 'winter';
};

/**
 * Get static seasonal data for Bengaluru
 */
export const getBengaluruSeasonalData = () => {
  console.log('[CropRec] Service: Using static seasonal data for Bengaluru');

  const currentMonth = new Date().getMonth() + 1;
  const monthlyData = {
    1: { avgTemp: 22, avgRainfall: 2 },
    2: { avgTemp: 24, avgRainfall: 1 },
    3: { avgTemp: 28, avgRainfall: 3 },
    4: { avgTemp: 30, avgRainfall: 15 },
    5: { avgTemp: 28, avgRainfall: 71 },
    6: { avgTemp: 25, avgRainfall: 158 },
    7: { avgTemp: 24, avgRainfall: 162 },
    8: { avgTemp: 23, avgRainfall: 158 },
    9: { avgTemp: 24, avgRainfall: 128 },
    10: { avgTemp: 26, avgRainfall: 91 },
    11: { avgTemp: 24, avgRainfall: 38 },
    12: { avgTemp: 21, avgRainfall: 7 }
  };

  const temps = Object.values(monthlyData).map(m => m.avgTemp);
  const rainfalls = Object.values(monthlyData).map(m => m.avgRainfall);

  const avgTemp = Math.round(temps.reduce((a, b) => a + b) / temps.length);
  const totalRainfall = Math.round(rainfalls.reduce((a, b) => a + b));
  const season = getSeasonForMonth(currentMonth);

  console.log('[CropRec] Service: Seasonal data calculated:', {
    avgTemp,
    totalRainfall,
    season
  });

  return {
    avgTemp,
    totalAnnualRainfall: totalRainfall,
    season,
    source: 'Bengaluru seasonal average'
  };
};
