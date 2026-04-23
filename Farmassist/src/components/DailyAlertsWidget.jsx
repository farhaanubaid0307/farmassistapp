import { useState } from 'react';
import { motion } from 'framer-motion';
import { getText } from '../data/translations';

/**
 * DailyAlertsWidget Component
 * Displays daily weather alerts and crop-specific preventive recommendations
 */
export default function DailyAlertsWidget({
  alerts = [],
  lang = 'english',
  onRefresh,
  loading = false,
  lastUpdated = null,
  isOnline = true
}) {
  const [expandedAlerts, setExpandedAlerts] = useState([]);

  const toggleAlert = (index) => {
    setExpandedAlerts((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  const formatTimeAgo = (timestamp) => {
    if (!timestamp) return '';

    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);

    if (minutes < 1) return getText(lang, 'dailyAlerts.justNow') || 'Just now';
    if (minutes < 60) {
      const text = getText(lang, 'dailyAlerts.minutesAgo') || '{minutes} minutes ago';
      return text.replace('{minutes}', minutes);
    }
    if (hours < 24) {
      const text = getText(lang, 'dailyAlerts.hoursAgo') || '{hours} hours ago';
      return text.replace('{hours}', hours);
    }

    return '';
  };

  // Loading state
  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-primary-50 rounded-xl shadow-md p-4 sm:p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base sm:text-lg font-semibold text-primary-800">
            📅 Daily Alerts
          </h3>
          <div className="w-6 h-6 border-3 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
        </div>
        <p className="text-sm text-gray-600">Checking for alerts...</p>
      </motion.div>
    );
  }

  // Empty state
  if (!alerts || alerts.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-primary-50 rounded-xl shadow-md p-4 sm:p-6"
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base sm:text-lg font-semibold text-primary-800">
            📅 Daily Alerts
          </h3>
          <button
            onClick={onRefresh}
            disabled={!isOnline}
            className="text-primary-600 hover:text-primary-700 disabled:text-gray-400 p-2 hover:bg-primary-50 rounded-full transition-colors"
            aria-label="Refresh"
            title="Refresh"
          >
            🔄
          </button>
        </div>
        <div className="text-center py-6">
          <p className="text-2xl mb-2">✅</p>
          <p className="text-sm text-gray-600">
            No weather alerts. Conditions are favorable!
          </p>
        </div>
        {lastUpdated && (
          <p className="text-xs text-gray-500 text-center mt-3">
            Last Updated: {formatTimeAgo(lastUpdated)}
          </p>
        )}
        {!isOnline && (
          <p className="text-xs text-warning-600 text-center mt-2">
            You are offline. Data may not be current.
          </p>
        )}
      </motion.div>
    );
  }

  // Alerts list
  return (
    <div className="card bg-primary-50 rounded-xl p-3 sm:p-4 md:p-6 shadow border-l-4 border-warning-500">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-gray-800">
            Daily Alerts
          </h2>
          <p className="text-xs sm:text-sm text-gray-600">
            Weather alerts and recommendations
          </p>
        </div>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="w-full sm:w-auto px-3 py-2 min-h-[44px] min-w-[44px] bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition font-semibold text-sm disabled:opacity-50 flex items-center justify-center"
        >
          {loading ? '⏳' : '🔄'}
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <p className="text-xs sm:text-sm text-gray-600">
          Checking for alerts...
        </p>
      )}

      {/* Offline Note */}
      {!isOnline && (
        <p className="text-xs sm:text-sm text-yellow-700 bg-yellow-50 p-2 rounded-lg mb-3">
          You are offline. Data may not be current.
        </p>
      )}

      {/* Alerts List */}
      <div className="space-y-2 sm:space-y-3">
        {alerts.length === 0 ? (
          <p className="text-xs sm:text-sm text-gray-600">
            No alerts at this time
          </p>
        ) : (
          alerts.map((alert, index) => (
            <div
              key={index}
              className="bg-gray-50 rounded-lg p-2 sm:p-3 border border-gray-200"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 flex-1 min-w-0">
                  <span className="text-lg sm:text-xl flex-shrink-0">{alert.icon}</span>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-800 text-xs sm:text-sm">
                      {alert.title}
                    </h4>
                    <p className="text-xs text-gray-600 mt-0.5 break-words">{alert.message}</p>
                  </div>
                </div>
                <button
                  onClick={() => toggleAlert(index)}
                  className="flex-shrink-0 p-2 min-h-[44px] min-w-[44px] hover:bg-gray-200 rounded-lg transition"
                >
                  {expandedAlerts.includes(index) ? '▲' : '▼'}
                </button>
              </div>

              {/* Expanded Content */}
              {expandedAlerts.includes(index) && alert.details && (
                <div className="mt-2 pl-8 sm:pl-10 text-xs sm:text-sm text-gray-700 space-y-1">
                  {alert.details}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Last Updated */}
      {lastUpdated && (
        <p className="text-xs text-gray-500 mt-3">
          Last Updated: {lastUpdated}
        </p>
      )}
    </div>
  );
}
