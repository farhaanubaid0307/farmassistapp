import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { getText } from '../data/translations';

export default function AlertPanel({ alerts, onAlertClick, lang }) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [filter, setFilter] = useState('all');

  const filteredAlerts = filter === 'all'
    ? alerts
    : alerts.filter(alert => alert.severity === filter);

  const groupedAlerts = {
    HIGH: filteredAlerts.filter(a => a.severity === 'HIGH'),
    MEDIUM: filteredAlerts.filter(a => a.severity === 'MEDIUM'),
    LOW: filteredAlerts.filter(a => a.severity === 'LOW')
  };

  const severityColors = {
    HIGH: 'bg-red-100 text-red-800 border-red-300',
    MEDIUM: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    LOW: 'bg-blue-100 text-blue-800 border-blue-300'
  };

  const severityIcons = {
    HIGH: '🔴',
    MEDIUM: '🟡',
    LOW: '🔵'
  };

  return (
    <motion.div
      className="alert-panel absolute bottom-4 left-4 right-4 md:max-w-md bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700"
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
    >
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-4 flex items-center justify-between font-semibold text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        aria-label={getText(lang, 'digitalTwin.alerts.title')}
      >
        <span className="flex items-center gap-2">
          🚨 {getText(lang, 'digitalTwin.alerts.title')} ({filteredAlerts.length})
        </span>
        <span>{isExpanded ? '▼' : '▶'}</span>
      </button>

      {isExpanded && (
        <motion.div
          className="border-t border-gray-200 dark:border-gray-700 p-4"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
        >
          {filteredAlerts.length === 0 ? (
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {getText(lang, 'digitalTwin.alerts.noAlerts')}
            </p>
          ) : (
            <motion.div className="space-y-2 max-h-64 overflow-y-auto">
              {['HIGH', 'MEDIUM', 'LOW'].map(severity =>
                groupedAlerts[severity].length > 0 && (
                  <div key={severity}>
                    {groupedAlerts[severity].map((alert, idx) => (
                      <motion.div
                        key={alert.id}
                        className={`p-3 rounded border ${severityColors[severity]}`}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.05 }}
                      >
                        <div className="flex items-start gap-2">
                          <span className="text-lg">{severityIcons[severity]}</span>
                          <div className="flex-1">
                            <div className="font-semibold text-sm">
                              {alert.title}
                              {alert.isUnexpected && (
                                <span className="ml-2 text-xs bg-red-500 text-white px-2 py-1 rounded">
                                  {getText(lang, 'digitalTwin.alerts.unexpected')}
                                </span>
                              )}
                            </div>
                            <p className="text-xs mt-1">{alert.description}</p>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )
              )}
            </motion.div>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}