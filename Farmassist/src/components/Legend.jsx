import React from 'react';
import { motion } from 'framer-motion';
import { getText } from '../data/translations';

export default function Legend({ lang, isVisible, onToggle }) {
  if (!isVisible) return null;

  const statusItems = [
    { color: '#22c55e', label: getText(lang, 'digitalTwin.status.healthy') },
    { color: '#eab308', label: getText(lang, 'digitalTwin.status.warning') },
    { color: '#ef4444', label: getText(lang, 'digitalTwin.status.critical') }
  ];

  const moistureItems = [
    { color: '#ef4444', label: getText(lang, 'digitalTwin.moisture.dry') },
    { color: '#f59e0b', label: getText(lang, 'digitalTwin.moisture.medium') },
    { color: '#3b82f6', label: getText(lang, 'digitalTwin.moisture.wet') }
  ];

  return (
    <motion.div
      className="absolute bottom-4 left-4 p-4 bg-white dark:bg-gray-800 rounded-lg shadow-lg max-w-xs border border-gray-200 dark:border-gray-700"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
    >
      <button
        onClick={onToggle}
        className="float-right text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
        aria-label={getText(lang, 'digitalTwin.hideLegend')}
      >
        ✕
      </button>

      <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
        {getText(lang, 'digitalTwin.legend')}
      </h3>

      <div className="space-y-3">
        {/* Status colors */}
        <div>
          <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">
            {getText(lang, 'digitalTwin.legend.cropStatus')}
          </h4>
          <div className="space-y-1">
            {statusItems.map(item => (
              <div key={item.label} className="flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded border border-gray-300"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-xs text-gray-700 dark:text-gray-300">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Moisture levels */}
        <div>
          <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">
            {getText(lang, 'digitalTwin.legend.soilMoisture')}
          </h4>
          <div className="space-y-1">
            {moistureItems.map(item => (
              <div key={item.label} className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-xs text-gray-700 dark:text-gray-300">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Growth progress */}
        <div>
          <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">
            {getText(lang, 'digitalTwin.legend.growthProgress')}
          </h4>
          <p className="text-xs text-gray-700 dark:text-gray-300">
            {getText(lang, 'digitalTwin.legend.growthProgressDesc')}
          </p>
        </div>
      </div>
    </motion.div>
  );
}