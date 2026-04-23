import { useState, useEffect } from 'react';
import { getWeather, fetchWeatherForecast, getMultipleWeatherAlerts } from '../utils/weatherHelpers';
import { getText } from '../data/translations';

export default function WeatherCard({ 
  farm, 
  lang = 'english', 
  OPENWEATHER_API_KEY,
  onAlertsUpdate,
  readonly = false
}) {
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [autoLoading, setAutoLoading] = useState(false);
  const [autoLoadError, setAutoLoadError] = useState(null);

  // Helper function to get localized error message
  const getLocalizedErrorMessage = (err) => {
    if (!err) return getText(lang, 'weather.apiError') || 'Unable to fetch weather data.';
    
    const message = err.message || '';
    
    if (message.includes('401')) {
      return getText(lang, 'weather.invalidApiKey') || 'Weather service configuration error.';
    } else if (message.includes('429')) {
      return getText(lang, 'weather.rateLimitExceeded') || 'Weather service temporarily unavailable.';
    } else if (message.includes('404')) {
      return getText(lang, 'weather.cityNotFound') || 'City not found. Please try another location.';
    } else if (message.includes('network') || message.includes('fetch')) {
      return getText(lang, 'weather.apiError') || 'Unable to fetch weather data. Please check your internet connection.';
    }
    
    return getText(lang, 'weather.apiError') || 'Unable to fetch weather data.';
  };

  // Auto-load weather when component mounts if coordinates exist
  useEffect(() => {
    if (!farm?.coordinates?.lat || !farm?.coordinates?.lon || !OPENWEATHER_API_KEY) {
      return;
    }

    console.log('[WeatherCard] Auto-loading weather for coordinates:', farm.coordinates);
    setAutoLoading(true);
    setAutoLoadError(null);
    setError(null);

    const fetchAutoWeather = async () => {
      try {
        // Fetch current weather
        const currentData = await getWeather(farm.coordinates.lat, farm.coordinates.lon, OPENWEATHER_API_KEY);
        setWeather(currentData);

        // Fetch forecast
        const forecastData = await fetchWeatherForecast(farm.coordinates.lat, farm.coordinates.lon, OPENWEATHER_API_KEY);
        setForecast(forecastData || []);

        // Compute and emit alerts
        const alerts = getMultipleWeatherAlerts(currentData, forecastData, farm.crop);
        if (onAlertsUpdate && alerts.length > 0) {
          onAlertsUpdate(alerts);
        }

        console.log('[WeatherCard] Auto-load successful');
      } catch (err) {
        console.error('[WeatherCard] Auto-load weather error:', err);
        setAutoLoadError(getLocalizedErrorMessage(err));
        setWeather(null);
        setForecast([]);
      } finally {
        setAutoLoading(false);
      }
    };

    fetchAutoWeather();
  }, [farm?.coordinates?.lat, farm?.coordinates?.lon, OPENWEATHER_API_KEY, lang, farm?.crop, onAlertsUpdate]);

  return (
    <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl shadow-lg p-4 sm:p-6 border border-blue-200">
      <h3 className="text-lg sm:text-xl font-bold text-blue-900 mb-4 flex items-center gap-2">
        🌤️ {getText(lang, 'dashboard.weather') || 'Weather & Forecast'}
      </h3>

      {/* Auto-load status */}
      {autoLoading && (
        <div className="bg-blue-100 border border-blue-300 rounded-lg p-4 mb-4 text-center">
          <p className="text-sm text-blue-800 font-medium">
            ⏳ {getText(lang, 'weather.autoLoading') || 'Loading weather for your location...'}
          </p>
        </div>
      )}

      {/* Auto-load error */}
      {autoLoadError && !autoLoading && (
        <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-4 mb-4">
          <p className="text-sm text-yellow-800 mb-3">
            ⚠️ {autoLoadError}
          </p>
          <p className="text-xs text-yellow-700">
            {getText(lang, 'weather.autoLoadFailed') || 'Could not load weather for your farm location.'}
          </p>
        </div>
      )}

      {/* Weather data display */}
      {weather && !autoLoading && (
        <div className="space-y-4">
          <div className="bg-white rounded-lg p-4 border border-blue-200">
            <p className="text-xs text-gray-500 mb-2">{weather.name}{weather.country ? `, ${weather.country}` : ''}</p>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-4xl font-bold text-blue-900">{Math.round(weather.temp)}°C</p>
                <p className="text-sm text-gray-700 mt-1 capitalize">{weather.description}</p>
              </div>
              <div className="text-right text-sm text-gray-600 space-y-1">
                <p>💧 {Math.round(weather.humidity)}%</p>
                <p>💨 {Math.round(weather.windSpeed)} m/s</p>
                <p>🌡️ Feels {Math.round(weather.feelsLike)}°C</p>
              </div>
            </div>
          </div>

          {/* Forecast display */}
          {forecast && forecast.length > 0 && (
            <div className="bg-white rounded-lg p-4 border border-blue-200">
              <h4 className="text-sm font-semibold text-gray-800 mb-3">5-Day Forecast</h4>
              <div className="grid grid-cols-5 gap-2">
                {forecast.slice(0, 5).map((day, idx) => (
                  <div key={idx} className="text-center p-2 rounded bg-blue-50 border border-blue-100">
                    <p className="text-xs font-medium text-gray-600 mb-1">
                      {['Today', 'Tomorrow', '+2d', '+3d', '+4d'][idx]}
                    </p>
                    <p className="text-lg mb-1">
                      {day.condition && day.condition.toLowerCase().includes('rain') ? '🌧️' : 
                       day.condition && day.condition.toLowerCase().includes('cloud') ? '☁️' : 
                       day.condition && day.condition.toLowerCase().includes('clear') ? '☀️' : '🌤️'}
                    </p>
                    <p className="text-xs text-gray-700 font-semibold">
                      {Math.round(day.tempMax)}°
                    </p>
                    <p className="text-xs text-gray-500">
                      {Math.round(day.tempMin)}°
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* No location message */}
      {!farm?.coordinates?.lat || !farm?.coordinates?.lon ? (
        <div className="bg-gray-50 rounded-lg p-6 text-center border border-gray-200">
          <p className="text-sm text-gray-700 mb-3">
            📍 {getText(lang, 'weather.noLocation') || 'Please add your farm location to see weather data.'}
          </p>
          <p className="text-xs text-gray-600">
            {getText(lang, 'weather.locationNote') || 'Farm location was set during farm setup and is used for weather forecasting.'}
          </p>
        </div>
      ) : !weather && !autoLoading && !autoLoadError ? (
        <div className="bg-gray-50 rounded-lg p-6 text-center">
          <p className="text-sm text-gray-600">
            {getText(lang, 'weather.noData') || 'No weather data available.'}
          </p>
        </div>
      ) : null}
    </div>
  );
}