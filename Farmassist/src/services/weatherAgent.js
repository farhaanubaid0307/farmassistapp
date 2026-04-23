import {
  fetchCurrentWeather,
  fetchWeatherForecast
} from '../utils/weatherHelpers';
import { getCurrentGrowthStage } from '../utils/calculations';
import crops from '../data/cropDatabase';
import storage from './storageService';

const DAILY_ALERTS_KEY = 'fa_daily_weather_alerts';
const LAST_CHECK_KEY = 'fa_weather_check_time';
const CHECK_INTERVAL = 12 * 60 * 60 * 1000; // 12 hours

const BENGALURU_COORDS = { lat: 12.9716, lon: 77.5946 };
const CACHE_KEY = 'fa_bengaluru_avg_weather';

/**
 * Analyze weather data to identify risks
 * @param {Object} currentWeather - Current weather object
 * @param {Array} forecast - 5-day forecast array (collapsed daily format from fetchWeatherForecast)
 * @param {Object} crop - Crop object from database
 * @param {string} stage - Normalized growth stage string (e.g., 'heading', 'flowering')
 * @returns {Array} Array of risk objects
 */
export function analyzeWeatherRisks(currentWeather, forecast, crop, stage) {
  const risks = [];

  if (!forecast || !Array.isArray(forecast)) {
    return risks;
  }

  // Check each day in forecast
  forecast.slice(0, 5).forEach((day, daysAhead) => {
    // Use tempMax and tempMin from collapsed daily forecast
    const tempMax = day.tempMax || 0;
    const tempMin = day.tempMin || 0;
    const condition = (day.condition || '').toLowerCase();
    // Note: fetchWeatherForecast collapses to daily, so humidity/wind data not available
    // If needed, extend fetchWeatherForecast to include aggregated windMax and avgHumidity

    // Frost risk (<5°C)
    if (tempMin < 5) {
      const severity =
        stage === 'heading' || stage === 'flowering'
          ? 'HIGH'
          : stage === 'germination'
          ? 'MEDIUM'
          : 'LOW';
      risks.push({
        type: 'frost',
        severity,
        daysAhead,
        condition: `${tempMin}°C`,
        temp: tempMin,
        icon: '❄️'
      });
    }

    // Heavy rain (>5mm)
    if (day.precipitation > 5) {
      const severity =
        stage === 'maturity' || (stage === 'heading')
          ? 'HIGH'
          : 'MEDIUM';
      risks.push({
        type: 'heavyRain',
        severity,
        daysAhead,
        condition: `${day.precipitation}mm rain`,
        precipitation: day.precipitation,
        icon: '🌧️'
      });
    }

    // Extreme heat (>35°C) - Note: humidity data not available in collapsed forecast
    if (tempMax > 35) {
      const severity = stage === 'grain-filling' ? 'HIGH' : stage === 'flowering' ? 'MEDIUM' : 'LOW';
      risks.push({
        type: 'extremeHeat',
        severity,
        daysAhead,
        condition: `${tempMax}°C`,
        temp: tempMax,
        icon: '🌡️'
      });
    }

    // Storms (thunderstorm in condition) - Note: wind data not available in collapsed forecast
    if (condition.includes('thunder')) {
      const severity = stage === 'maturity' || stage === 'flowering' ? 'HIGH' : 'MEDIUM';
      risks.push({
        type: 'storm',
        severity,
        daysAhead,
        condition: 'Thunderstorm expected',
        icon: '⛈️'
      });
    }
  });

  return risks;
}

/**
 * Generate preventive measures based on risks and crop details
 * @param {Array} risks - Array of risk objects from analyzeWeatherRisks
 * @param {Object} crop - Crop object from database
 * @param {string} stage - Normalized growth stage string (e.g., 'heading', 'flowering')
 * @returns {Array} Array of recommendation objects
 */
export function generatePreventiveMeasures(risks, crop, stage) {
  const recommendations = [];
  const daysText = ['Today', 'Tomorrow', 'In 2 days', 'In 3 days', 'In 4 days'];

  risks.forEach(risk => {
    const when = daysText[risk.daysAhead] || `In ${risk.daysAhead} days`;
    let title, description, action;

    switch (risk.type) {
      case 'frost':
        if (stage === 'heading' || stage === 'flowering') {
          title = `❄️ Frost Warning - ${when}`;
          description = `URGENT: Cover crops or use frost protection methods. ${crop?.name || 'Your crop'} at ${stage} stage is highly vulnerable to frost damage.`;
          action = 'Apply protection';
        } else if (stage === 'germination') {
          title = `❄️ Frost Alert - ${when}`;
          description = `Protect seedlings with mulch or row covers. Temperature will drop to ${risk.temp}°C.`;
          action = 'Prepare covers';
        } else {
          title = `❄️ Cold Night - ${when}`;
          description = `Monitor crops. Temperature dropping to ${risk.temp}°C, but crop should tolerate it at current stage.`;
        }
        break;

      case 'heavyRain':
        if (stage === 'maturity') {
          title = `🌧️ Rain - Harvest Risk - ${when}`;
          description = `Consider early harvest if possible to prevent grain damage. Heavy rain (${risk.precipitation}mm) expected.`;
          action = 'Plan harvest';
        } else if (stage === 'heading') {
          title = `🌧️ Heavy Rain Warning - ${when}`;
          description = `Delay fertilizer application. ${risk.precipitation}mm rain expected, which will leach nutrients and increase disease risk.`;
          action = 'Adjust schedule';
        } else {
          title = `🌧️ Heavy Rain - ${when}`;
          description = `Ensure proper drainage to prevent waterlogging. ${risk.precipitation}mm rain forecast.`;
          action = 'Check drainage';
        }
        break;

      case 'extremeHeat':
        title = `🌡️ Heat Wave - ${when}`;
        description = `Increase irrigation frequency and apply water in early morning or evening. Heat stress (${risk.temp}°C) will increase water demand significantly.`;
        action = 'Increase irrigation';
        break;

      case 'storm':
        if (stage === 'maturity') {
          title = `⛈️ Storm Risk - Harvest Alert - ${when}`;
          description = `Strong winds expected. Harvest as soon as possible if crop is ready to prevent lodging.`;
          action = 'Plan early harvest';
        } else {
          title = `⛈️ Storm Warning - ${when}`;
          description = `Strong winds expected. Ensure adequate support if needed and monitor crops for damage.`;
          action = 'Monitor crops';
        }
        break;

      default:
        return;
    }

    recommendations.push({
      type: risk.type,
      title,
      description,
      severity: risk.severity,
      icon: risk.icon,
      action,
      daysAhead: risk.daysAhead,
      timestamp: Date.now()
    });
  });

  return recommendations;
}

/**
 * Check if a daily weather check should run
 * @returns {boolean} True if more than 12 hours have passed since last check
 */
export function shouldRunDailyCheck() {
  const lastCheck = localStorage.getItem(LAST_CHECK_KEY);
  if (!lastCheck) return true;

  const lastCheckTime = parseInt(lastCheck);
  const now = Date.now();
  return now - lastCheckTime > CHECK_INTERVAL;
}

/**
 * Store daily recommendations in localStorage
 * @param {Object} data - Data object with alerts, recommendations, crop, growthStage, coordinates
 */
export function storeDailyRecommendations(data) {
  const storageData = {
    timestamp: Date.now(),
    alerts: data.alerts || [],
    recommendations: data.recommendations?.recommendations || data.recommendations || [],
    farmSnapshot: {
      crop: data.crop,
      growthStage: data.growthStage,
      coordinates: data.coordinates
    }
  };

  storage.saveJSON(DAILY_ALERTS_KEY, storageData);
  localStorage.setItem(LAST_CHECK_KEY, Date.now().toString());
}

/**
 * Get stored daily recommendations from localStorage
 * @returns {Object|null} Cached recommendations or null if expired
 */
export function getDailyRecommendations() {
  const data = storage.getJSON(DAILY_ALERTS_KEY);

  if (!data) return null;

  // Check if data is less than 24 hours old
  const now = Date.now();
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours

  if (now - data.timestamp > maxAge) {
    return null; // Data is stale
  }

  return data;
}

/**
 * Main function to check daily weather and generate recommendations
 * @param {Object} farmData - Farm data object with coordinates, crop, plantedDate
 * @param {string} apiKey - OpenWeather API key
 * @returns {Promise<{success: boolean, alerts: Array, recommendations: Array, timestamp: number, error?: string}>}
 */
export async function checkDailyWeather(farmData, apiKey) {
  // Validate API key
  if (!apiKey) {
    console.error('[weatherAgent] OpenWeather API key is missing');
    return {
      success: false,
      error: 'Weather API key not configured',
      alerts: []
    };
  }

  // Log farm data for debugging
  if (!farmData) {
    console.warn('[weatherAgent] Farm data is missing, using Bengaluru defaults');
  }

  // Extract coordinates with fallback to Bengaluru
  let lat, lon, usedDefaultLocation = false;
  if (!farmData?.coordinates || typeof farmData.coordinates.lat !== 'number' || typeof farmData.coordinates.lon !== 'number') {
    console.log('[weatherAgent] Using default Bengaluru location for weather data');
    lat = BENGALURU_COORDS.lat;
    lon = BENGALURU_COORDS.lon;
    usedDefaultLocation = true;
  } else {
    lat = farmData.coordinates.lat;
    lon = farmData.coordinates.lon;
  }

  // Extract crop and growth stage
  const crop = farmData?.crop || 'rice';
  const stage = farmData?.plantedDate ? getCurrentGrowthStage(farmData.plantedDate, crop)?.stage : 'Seedling';

  try {
    // Fetch weather data
    const weatherResponse = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`
    );

    if (!weatherResponse.ok) {
      throw new Error(`Weather API error: ${weatherResponse.status}`);
    }

    const weatherData = await weatherResponse.json();

    // Derive currentWeather from weatherData
    const currentWeatherFromData = weatherData.list?.[0];
    const currentWeather = currentWeatherFromData ? {
      temp: currentWeatherFromData.main?.temp || 25,
      humidity: currentWeatherFromData.main?.humidity || 60,
      windSpeed: currentWeatherFromData.wind?.speed || 5,
      condition: currentWeatherFromData.weather?.[0]?.main || 'Clear',
      precipitation: currentWeatherFromData.rain?.['3h'] || 0
    } : {
      temp: 25,
      humidity: 60,
      windSpeed: 5,
      condition: 'Clear',
      precipitation: 0
    };

    // Derive forecast from weatherData - collapse daily data
    const forecastByDay = {};
    if (weatherData.list && Array.isArray(weatherData.list)) {
      weatherData.list.forEach(item => {
        const date = new Date(item.dt * 1000).toLocaleDateString();
        if (!forecastByDay[date]) {
          forecastByDay[date] = {
            tempMax: item.main?.temp_max || item.main?.temp || 25,
            tempMin: item.main?.temp_min || item.main?.temp || 15,
            precipitation: item.rain?.['3h'] || 0,
            condition: item.weather?.[0]?.main || 'Clear'
          };
        } else {
          // Update with max/min values across the day
          forecastByDay[date].tempMax = Math.max(forecastByDay[date].tempMax, item.main?.temp_max || item.main?.temp || 25);
          forecastByDay[date].tempMin = Math.min(forecastByDay[date].tempMin, item.main?.temp_min || item.main?.temp || 15);
          forecastByDay[date].precipitation += item.rain?.['3h'] || 0;
        }
      });
    }
    const forecast = Object.values(forecastByDay).slice(0, 5); // Take first 5 days

    // Analyze weather risks with valid data
    const risks = analyzeWeatherRisks(currentWeather, forecast, crop, stage);

    // Get recommendations
    const recommendations = getDailyRecommendations(currentWeather, forecast, crop, stage, farmData) || [];

    return {
      success: true,
      alerts: risks,
      recommendations,
      timestamp: Date.now(),
      usedDefaultLocation
    };
  } catch (error) {
    console.error('[weatherAgent] Error fetching weather data:', error);
    return {
      success: false,
      error: error.message,
      alerts: [],
      usedDefaultLocation
    };
  }
}

/**
 * Fetch weather data from OpenWeather API with improved error handling
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @param {string} apiKey - OpenWeather API key
 * @returns {Promise<object>} Weather data
 */
export const fetchWeatherFromAPI = async (lat, lon, apiKey) => {
  if (!apiKey) {
    const error = new Error('Weather API key not configured. Please check your .env file.');
    error.code = 'NO_API_KEY';
    throw error;
  }

  if (!lat || !lon) {
    const error = new Error('Invalid coordinates provided');
    error.code = 'INVALID_COORDS';
    throw error;
  }

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });

    // Handle specific HTTP errors
    if (response.status === 401) {
      const error = new Error('Invalid or expired API key (401)');
      error.code = 'INVALID_API_KEY';
      throw error;
    }

    if (response.status === 429) {
      const error = new Error('Rate limit exceeded (429). Please try again later.');
      error.code = 'RATE_LIMIT';
      throw error;
    }

    if (response.status === 404) {
      const error = new Error('Location not found (404)');
      error.code = 'NOT_FOUND';
      throw error;
    }

    if (!response.ok) {
      const error = new Error(`API error: ${response.status} ${response.statusText}`);
      error.code = 'API_ERROR';
      throw error;
    }

    const data = await response.json();
    console.log('[weatherAgent] Weather data fetched successfully:', data);
    return data;

  } catch (error) {
    console.error('[weatherAgent] Weather API fetch error:', error);
    
    // Add network error detection
    if (error instanceof TypeError && error.message.includes('fetch')) {
      const networkError = new Error('Network error: Unable to reach weather service. Please check your internet connection.');
      networkError.code = 'NETWORK_ERROR';
      throw networkError;
    }

    throw error;
  }
};

// Cache for Bengaluru weather data
let cachedBengaluruWeather = null;
let cacheTimestamp = null;
const CACHE_DURATION = 3600000; // 1 hour in milliseconds

const setCachedBengaluruWeather = (data) => {
  cachedBengaluruWeather = data;
  cacheTimestamp = Date.now();
  console.log('[Weather] Cached Bengaluru weather data');
};

export const getCachedBengaluruWeather = () => {
  if (cachedBengaluruWeather && cacheTimestamp) {
    const now = Date.now();
    if (now - cacheTimestamp < CACHE_DURATION) {
      console.log('[Weather] Returning cached Bengaluru weather data');
      return cachedBengaluruWeather;
    }
  }
  return null;
};

export const fetchBengaluruAverageWeather = async (apiKey) => {
  try {
    // Validate API key at the start
    if (!apiKey || typeof apiKey !== 'string' || apiKey.trim() === '') {
      console.warn('[Weather] No API key provided, using default Bengaluru weather data');
      return { ...getDefaultBengaluruWeather(), isDefault: true };
    }

    const url = `https://api.openweathermap.org/data/2.5/weather?q=Bengaluru,IN&appid=${apiKey}&units=metric`;
    
    console.log('[Weather] Fetching Bengaluru weather with API key');
    const response = await fetch(url);

    if (response.status === 401) {
      console.error('[Weather] Invalid API key (401 Unauthorized). Please check your OPENWEATHER_API_KEY in .env file');
      return { ...getDefaultBengaluruWeather(), isDefault: true };
    }

    if (response.status === 429) {
      console.warn('[Weather] API rate limit exceeded (429). Using cached or default data');
      const cached = getCachedBengaluruWeather();
      return cached || { ...getDefaultBengaluruWeather(), isDefault: true };
    }

    if (!response.ok) {
      console.warn(`[Weather] API returned status ${response.status}, using default data`);
      return { ...getDefaultBengaluruWeather(), isDefault: true };
    }

    const data = await response.json();
    console.log('[Weather] Successfully fetched Bengaluru weather from API');
    
    const weatherData = {
      avgTemp: data.main?.temp || 25,
      humidity: data.main?.humidity || 60,
      precipitation: data.clouds?.all || 50,
      sunlight: 12,
      isDefault: false
    };
    
    setCachedBengaluruWeather(weatherData);
    return weatherData;
  } catch (error) {
    console.error('[Weather] Error fetching Bengaluru weather:', error.message);
    return { ...getDefaultBengaluruWeather(), isDefault: true };
  }
};

const getDefaultBengaluruWeather = () => {
  // Karnataka seasonal averages for crop recommendations
  // Designed to enable robust crop recommendations across all seasons
  // Monsoon months (June-Sept) have higher precipitation to reflect actual patterns
  const month = new Date().getMonth() + 1;
  
  const defaults = {
    1: { avgTemp: 25, humidity: 65, precipitation: 10, sunlight: 10.5 },
    2: { avgTemp: 27, humidity: 62, precipitation: 15, sunlight: 11 },
    3: { avgTemp: 30, humidity: 58, precipitation: 20, sunlight: 11.5 },
    4: { avgTemp: 31, humidity: 57, precipitation: 35, sunlight: 12 },
    5: { avgTemp: 28, humidity: 65, precipitation: 90, sunlight: 11.8 },
    6: { avgTemp: 24, humidity: 75, precipitation: 150, sunlight: 10.5 },
    7: { avgTemp: 22, humidity: 78, precipitation: 180, sunlight: 10 },
    8: { avgTemp: 23, humidity: 77, precipitation: 160, sunlight: 10.2 },
    9: { avgTemp: 24, humidity: 74, precipitation: 120, sunlight: 10.8 },
    10: { avgTemp: 25, humidity: 70, precipitation: 60, sunlight: 11.5 },
    11: { avgTemp: 24, humidity: 68, precipitation: 25, sunlight: 11.2 },
    12: { avgTemp: 23, humidity: 66, precipitation: 12, sunlight: 10.3 }
  };
  
  return defaults[month] || defaults[1];
};

/**
 * Fetch weather data for a specific location (latitude, longitude)
 * Uses current weather and 5-day forecast to calculate averages
 * Caches data for 7 days to minimize API calls
 * @param {number} lat - Latitude of the location
 * @param {number} lon - Longitude of the location
 * @param {string} apiKey - OpenWeather API key
 * @returns {Object|null} Weather data object with averages or null on error
 */
export const fetchLocationWeather = async (lat, lon, apiKey) => {
  try {
    // Generate location-specific cache key
    const cacheKey = `fa_weather_${lat}_${lon}`;
    
    // Check cache first
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const { data, timestamp } = JSON.parse(cached);
      const isExpired = Date.now() - timestamp > 7 * 24 * 60 * 60 * 1000; // 7 days
      if (!isExpired) {
        console.log('[WeatherAgent] Using cached location weather for', lat, lon);
        return data;
      }
    }

    console.log('[WeatherAgent] Fetching location weather for', lat, lon);

    // Fetch current weather and forecast
    const currentData = await fetchCurrentWeather(lat, lon, apiKey);
    const forecastData = await fetchWeatherForecast(lat, lon, apiKey);

    // Guard: Check if currentData is null or forecastData is invalid/empty
    if (!currentData || !Array.isArray(forecastData) || forecastData.length === 0) {
      console.error('[WeatherAgent] Failed to fetch location weather data');
      return null;
    }

    // Initialize accumulators for calculations
    let tempSum = 0;
    let tempMin = 999;
    let tempMax = -999;
    let precipSum = 0;
    let forecastCount = 0;

    // Iterate directly over forecastData array using processed helper output shape
    if (Array.isArray(forecastData) && forecastData.length > 0) {
      forecastData.forEach(entry => {
        const temp = (entry.tempMin + entry.tempMax) / 2;
        tempSum += temp;
        tempMin = Math.min(tempMin, entry.tempMin);
        tempMax = Math.max(tempMax, entry.tempMax);
        precipSum += entry.precipitation || 0;
        forecastCount++;
      });
    }

    // Calculate averages using flattened currentData properties
    const avgTemp = forecastCount > 0 ? Math.round(tempSum / forecastCount) : currentData.temp;
    const avgTempMin = tempMin !== 999 ? Math.round(tempMin) : currentData.temp;
    const avgTempMax = tempMax !== -999 ? Math.round(tempMax) : currentData.temp;
    const totalPrecipitation = Math.round(precipSum * 10) / 10;

    const locationWeatherData = {
      avgTemp,
      avgTempMin,
      avgTempMax,
      totalPrecipitation,
      currentTemp: currentData.temp,
      humidity: currentData.humidity,
      timestamp: Date.now()
    };

    // Cache the data
    localStorage.setItem(cacheKey, JSON.stringify({
      data: locationWeatherData,
      timestamp: Date.now()
    }));

    console.log('[WeatherAgent] Location weather data fetched and cached:', locationWeatherData);
    return locationWeatherData;
  } catch (error) {
    console.error('[WeatherAgent] Error fetching location weather:', error);
    return null;
  }
};


export default {
  checkDailyWeather,
  analyzeWeatherRisks,
  generatePreventiveMeasures,
  getDailyRecommendations,
  shouldRunDailyCheck,
  storeDailyRecommendations,
  fetchBengaluruAverageWeather,
  fetchCurrentWeather,
  fetchWeatherForecast,
  getCachedBengaluruWeather,
  fetchLocationWeather,
  fetchWeatherFromAPI
};
