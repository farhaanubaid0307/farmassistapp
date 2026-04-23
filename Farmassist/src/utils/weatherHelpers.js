/**
 * Fetches current weather data from OpenWeatherMap API
 * @param {number} lat - Latitude coordinate
 * @param {number} lon - Longitude coordinate
 * @param {string} apiKey - OpenWeatherMap API key
 * @returns {Object|null} Weather object with temp, feels_like, humidity, wind, condition, etc.
 */
export async function fetchCurrentWeather(lat, lon, apiKey) {
  try {
    const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`);
    const data = await res.json();
    if (data && data.weather) {
      return {
        temp: data.main.temp,
        feels_like: data.main.feels_like,
        humidity: data.main.humidity,
        wind: data.wind.speed,
        condition: data.weather[0].main,
        description: data.weather[0].description,
        precipitation: (data.rain && data.rain['1h']) ? data.rain['1h'] : 0,
        timestamp: new Date(data.dt * 1000)
      };
    }
    return null;
  } catch (e) { console.error('Error fetching current weather:', e); return null; }
}

/**
 * Fetches 5-day weather forecast from OpenWeatherMap API
 * @param {number} lat - Latitude coordinate
 * @param {number} lon - Longitude coordinate
 * @param {string} apiKey - OpenWeatherMap API key
 * @returns {Array} Array of daily forecast objects with date, tempMin, tempMax, condition, precipitation
 */
export async function fetchWeatherForecast(lat, lon, apiKey) {
  try {
    const res = await fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`);
    const data = await res.json();
    if (!data || !data.list) return [];
    // Collapse to daily by taking midday samples roughly
    const days = {};
    data.list.forEach((item) => {
      const d = new Date(item.dt * 1000).toISOString().slice(0,10);
      if (!days[d]) days[d] = { temps: [], conditions: [], precipitation: 0 };
      days[d].temps.push(item.main.temp);
      days[d].conditions.push(item.weather[0].main);
      days[d].precipitation += (item.rain && item.rain['3h']) ? item.rain['3h'] : 0;
    });
    return Object.keys(days).slice(0,5).map((d) => {
      const day = days[d];
      return { date: d, tempMin: Math.min(...day.temps), tempMax: Math.max(...day.temps), condition: day.conditions[0], precipitation: day.precipitation };
    });
  } catch (e) { console.error('Error fetching forecast:', e); return []; }
}

/**
 * Maps weather condition to an emoji icon
 * @param {string} condition - Weather condition string
 * @returns {string} Emoji icon representing the condition
 */
export function getWeatherIcon(condition) {
  if (!condition) return '❓';
  const c = condition.toLowerCase();
  if (c.includes('clear')) return '☀️';
  if (c.includes('cloud')) return '⛅';
  if (c.includes('rain')) return '🌧️';
  if (c.includes('storm') || c.includes('thunder')) return '⛈️';
  if (c.includes('snow')) return '❄️';
  return '🌤️';
}

/**
 * Formats forecast date to day name using Intl.DateTimeFormat for proper localization
 * @param {string} dateString - ISO date string (YYYY-MM-DD)
 * @param {string} lang - Language code ('english', 'hindi', 'kannada')
 * @returns {string} Formatted short day name (e.g., "Mon", "सोम", "ಸೋಮ")
 */
export function formatForecastDate(dateString, lang = 'english') {
  // Map language codes to BCP 47 locales
  const langToLocale = {
    english: 'en-US',
    hindi: 'hi-IN',
    kannada: 'kn-IN'
  };
  
  const locale = langToLocale[lang] || 'en-US';
  const date = new Date(dateString + 'T00:00:00Z');
  
  // Use Intl.DateTimeFormat to get locale-aware short day name
  const formatter = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  return formatter.format(date);
}

/**
 * Determines if irrigation is recommended for today
 * @param {Object} weather - Current weather object
 * @param {string} lastIrrigation - Last irrigation date string
 * @param {string} crop - Crop type
 * @returns {boolean} Whether irrigation is recommended
 */
export function shouldIrrigateToday(weather, lastIrrigation, crop) {
  if (!weather) return true;
  if (weather.precipitation > 1) return false;
  const daysSince = lastIrrigation ? Math.floor((Date.now() - new Date(lastIrrigation)) / (1000*60*60*24)) : 999;
  return daysSince > 5 || weather.temp > 30;
}

/**
 * Determines if fertilization is recommended
 * @param {Object} weather - Current weather object
 * @param {string} lastFertilized - Last fertilization date string
 * @returns {boolean} Whether fertilization is recommended
 */
export function shouldFertilizeToday(weather, lastFertilized) {
  if (!lastFertilized) return true;
  if (weather && weather.precipitation > 2) return false;
  const days = Math.floor((Date.now() - new Date(lastFertilized)) / (1000*60*60*24));
  return days >= 30;
}

/**
 * Generates a structured weather alert object based on current conditions
 * @param {Object} weather - Current weather object
 * @param {string} crop - Crop type
 * @returns {Object|null} Alert object with type, message, severity, icon, or null if no alert
 */
export function getWeatherAlert(weather, crop) {
  if (!weather) return null;
  if (weather.temp < 5) return { type: 'frost', message: 'Frost warning - protect crops', severity: 'high', icon: '❄️' };
  if (weather.precipitation > 5) return { type: 'rain', message: 'Heavy rain expected - postpone fertilizer', severity: 'medium', icon: '🌧️' };
  if (weather.temp > 35 && weather.humidity < 40) return { type: 'heat', message: 'High temperature - increase irrigation', severity: 'high', icon: '🌡️' };
  return null;
}

/**
 * Fetch weather data by coordinates or city name
 * @param {number|string} latOrCity - Latitude (number) or city name (string)
 * @param {number|null} lon - Longitude (number) or null if using city name
 * @param {string} apiKey - OpenWeather API key
 * @returns {Promise<object>} Current weather object
 */
export const getWeather = async (latOrCity, lon, apiKey) => {
  if (!apiKey) {
    throw new Error('401: API key not provided');
  }

  try {
    let url;
    
    // Determine if we're searching by coordinates or city name
    if (typeof latOrCity === 'number' && typeof lon === 'number') {
      // Coordinates search
      url = `https://api.openweathermap.org/data/2.5/weather?lat=${latOrCity}&lon=${lon}&appid=${apiKey}&units=metric`;
    } else if (typeof latOrCity === 'string') {
      // City name search
      url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(latOrCity)}&appid=${apiKey}&units=metric`;
    } else {
      throw new Error('Invalid parameters: provide either coordinates (lat, lon) or city name');
    }

    const response = await fetch(url);

    if (response.status === 401) {
      throw new Error('401: Invalid or expired API key');
    }

    if (response.status === 429) {
      throw new Error('429: Rate limit exceeded');
    }

    if (response.status === 404) {
      throw new Error('404: Location not found');
    }

    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    // Extract current weather
    const currentWeather = {
      temp: data.main?.temp || 0,
      feelsLike: data.main?.feels_like || 0,
      humidity: data.main?.humidity || 0,
      windSpeed: data.wind?.speed || 0,
      description: data.weather?.[0]?.description || 'Unknown',
      name: data.name || '',
      country: data.sys?.country || '',
      lat: data.coord?.lat,
      lon: data.coord?.lon
    };

    return currentWeather;
  } catch (error) {
    console.error('[weatherHelpers] Error fetching weather:', error);
    throw error;
  }
};

/**
 * Check if weather conditions are favorable for planting
 * @param {object} current - Current weather object
 * @param {string} cropKey - Crop key for crop-specific requirements
 * @returns {object} { favorable: boolean, reasons: array, recommendations: array }
 */
export const isFavorableForPlanting = (current, cropKey) => {
  const reasons = [];
  const recommendations = [];
  let favorable = true;

  if (!current) {
    return {
      favorable: false,
      reasons: ['No weather data available'],
      recommendations: ['Fetch weather data and check conditions again']
    };
  }

  // Check temperature
  if (current.temp < 10 || current.temp > 40) {
    favorable = false;
    reasons.push(`Temperature ${current.temp}°C is outside optimal planting range (10-40°C)`);
    recommendations.push('Wait for more favorable temperature conditions');
  } else {
    reasons.push(`Temperature ${current.temp}°C is suitable for planting`);
  }

  // Check humidity
  if (current.humidity < 30) {
    reasons.push('Soil moisture may be low - consider irrigation before planting');
  } else if (current.humidity > 90) {
    reasons.push('High humidity detected - watch for fungal diseases after planting');
  } else {
    reasons.push(`Humidity ${current.humidity}% is good for planting`);
  }

  // Check wind speed
  if (current.windSpeed > 25) {
    recommendations.push('High wind speed detected - avoid planting today');
  }

  return {
    favorable,
    reasons,
    recommendations
  };
};

/**
 * Get weather trend indicator based on price or condition change
 * @param {number} current - Current value
 * @param {number} previous - Previous value
 * @returns {string} Trend indicator: '↑' (up), '↓' (down), '→' (stable)
 */
export const getWeatherTrend = (current, previous) => {
  if (typeof current !== 'number' || typeof previous !== 'number') {
    return '→';
  }

  const difference = current - previous;
  const threshold = Math.abs(previous) * 0.02; // 2% threshold for stability

  if (difference > threshold) {
    return '↑';
  } else if (difference < -threshold) {
    return '↓';
  } else {
    return '→';
  }
};

/**
 * Compute weather alerts from current weather and forecast
 * @param {object} current - Current weather object
 * @param {array} forecast - Forecast array from fetchWeatherForecast
 * @param {string} cropKey - Crop key for crop-specific alerts
 * @returns {array} Array of alert objects
 */
export const getMultipleWeatherAlerts = (current, forecast, cropKey) => {
  const alerts = [];

  if (!current || !forecast) {
    return alerts;
  }

  // Check for frost risk in forecast
  if (forecast.length > 0) {
    const frozenDays = forecast.filter(day => day.tempMin < 5);
    if (frozenDays.length > 0) {
      alerts.push({
        type: 'frost',
        severity: 'high',
        icon: '❄️',
        message: `Frost risk detected in forecast`
      });
    }

    // Check for heavy rain
    const rainDays = forecast.filter(day => day.precipitation > 5);
    if (rainDays.length > 0) {
      alerts.push({
        type: 'rain',
        severity: 'medium',
        icon: '🌧️',
        message: `Heavy rain expected: ${rainDays[0].precipitation}mm`
      });
    }

    // Check for extreme heat
    const hotDays = forecast.filter(day => day.tempMax > 35);
    if (hotDays.length > 0) {
      alerts.push({
        type: 'heat',
        severity: 'medium',
        icon: '🌡️',
        message: `High temperature expected: ${hotDays[0].tempMax}°C`
      });
    }
  }

  return alerts;
}

export default {
  fetchCurrentWeather,
  fetchWeatherForecast,
  getWeatherIcon,
  formatForecastDate,
  shouldIrrigateToday,
  shouldFertilizeToday,
  getWeatherAlert,
  getMultipleWeatherAlerts,
  getWeatherTrend,
  isFavorableForPlanting,
  getWeather
};
