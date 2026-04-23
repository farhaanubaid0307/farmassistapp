import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { getWeatherIcon } from '../utils/weatherHelpers';
import { getText } from '../data/translations';

export default function WeatherOverlay({ weather, lang }) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!weather) return null;

  const temp = Math.round(weather.main.temp);
  const humidity = weather.main.humidity;
  const windSpeed = Math.round(weather.wind.speed * 3.6); // m/s to km/h
  const description = weather.weather[0].main;

  return (
    <div className="bg-primary-50 dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-5">
      <motion.div
        className="weather-overlay absolute top-4 right-4 p-4 bg-primary-50 dark:bg-gray-800 rounded-lg shadow-lg z-10"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
      >
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center justify-between w-full"
          aria-label={getText(lang, 'digitalTwin.weather.toggle')}
        >
          <div className="flex items-center gap-2">
            <span className="text-3xl">{getWeatherIcon(weather.weather[0].icon)}</span>
            <div className="text-left">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {temp}°C
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {description}
              </div>
            </div>
          </div>
          <span className="text-gray-400">
            {isExpanded ? '▼' : '▶'}
          </span>
        </button>

        {isExpanded && (
          <motion.div
            className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 mb-2">
              <span>💧</span>
              <span>{getText(lang, 'digitalTwin.weather.humidity')}: {humidity}%</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <span>💨</span>
              <span>{getText(lang, 'digitalTwin.weather.wind')}: {windSpeed} km/h</span>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}