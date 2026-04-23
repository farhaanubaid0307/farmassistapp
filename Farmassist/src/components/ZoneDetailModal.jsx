import React from 'react';
import { motion } from 'framer-motion';
import { getText } from '../data/translations';

export default function ZoneDetailModal({
  isOpen,
  onClose,
  zone,
  lang,
  onIrrigationComplete,
  onFertilizerComplete
}) {
  if (!isOpen || !zone) return null;

  const daysToHarvest = zone.harvestDate
    ? Math.max(0, Math.ceil((new Date(zone.harvestDate) - new Date()) / (1000 * 60 * 60 * 24)))
    : 'N/A';
  const lastIrrigationDays = zone.lastIrrigation
    ? Math.floor((new Date() - new Date(zone.lastIrrigation)) / (1000 * 60 * 60 * 24))
    : 'N/A';
  const lastFertilizedDays = zone.lastFertilized
    ? Math.floor((new Date() - new Date(zone.lastFertilized)) / (1000 * 60 * 60 * 24))
    : 'N/A';

  return (
    <>
      {/* Backdrop */}
      <motion.div
        className="fixed inset-0 bg-black bg-opacity-50 z-40"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />

      {/* Modal */}
      <motion.div
        className="fixed inset-0 flex items-center justify-center z-50 p-4"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
      >
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full max-h-screen overflow-y-auto">
          {/* Header */}
          <div className="bg-gradient-to-r from-primary-600 to-primary-700 text-white p-4 sm:p-6 rounded-t-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">
                  {zone.cropName}
                </h2>
                <p className="text-primary-100 text-sm">
                  {zone.area} acres
                </p>
              </div>
              <button
                onClick={onClose}
                className="text-white hover:bg-primary-700 p-2 rounded-lg transition"
                aria-label={getText(lang, 'common.cancel')}
              >
                ✕
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="p-4 space-y-4">
            {/* Growth Stage */}
            <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded">
              <h3 className="font-semibold text-gray-900 dark:text-white text-sm mb-2">
                {getText(lang, 'digitalTwin.modal.growthStage')}
              </h3>
              <div className="flex items-center justify-between">
                <span className="text-gray-700 dark:text-gray-300">
                  {zone.growthStage}
                </span>
                <span className="text-lg font-bold text-primary-600">
                  {zone.growthPercent}%
                </span>
              </div>
              <div className="w-full bg-gray-300 dark:bg-gray-600 rounded-full h-2 mt-2">
                <div
                  className="bg-primary-600 h-2 rounded-full transition-all"
                  style={{ width: `${zone.growthPercent}%` }}
                />
              </div>
            </div>

            {/* Days to Harvest */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded">
                <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {getText(lang, 'digitalTwin.modal.daysToHarvest')}
                </div>
                <div className="text-2xl font-bold text-yellow-600">
                  {daysToHarvest}
                </div>
              </div>
              <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded">
                <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {getText(lang, 'digitalTwin.modal.soilMoisture')}
                </div>
                <div className="text-lg font-bold capitalize text-blue-600">
                  {getText(lang, `digitalTwin.moisture.${zone.moistureLevel}`)}
                </div>
              </div>
            </div>

            {/* Last Operations */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-600 dark:text-gray-400">
                  {getText(lang, 'digitalTwin.modal.lastIrrigation')}:
                </span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {lastIrrigationDays === 'N/A' 
                    ? getText(lang, 'digitalTwin.modal.never') 
                    : `${lastIrrigationDays} ${getText(lang, 'digitalTwin.modal.daysAgo')}`}
                </span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-600 dark:text-gray-400">
                  {getText(lang, 'digitalTwin.modal.lastFertilized')}:
                </span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {lastFertilizedDays === 'N/A' 
                    ? getText(lang, 'digitalTwin.modal.never') 
                    : `${lastFertilizedDays} ${getText(lang, 'digitalTwin.modal.daysAgo')}`}
                </span>
              </div>
            </div>

            {/* Active Alerts */}
            {zone.alerts && zone.alerts.length > 0 && (
              <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded">
                <h4 className="font-semibold text-red-700 dark:text-red-300 mb-2">
                  {getText(lang, 'digitalTwin.modal.activeAlerts')}
                </h4>
                <ul className="space-y-1">
                  {zone.alerts.map(alert => (
                    <li key={alert.id} className="text-sm text-red-600 dark:text-red-400">
                      • {alert.title}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="sticky bottom-0 bg-gray-100 dark:bg-gray-700 p-4 space-y-2 border-t border-gray-200 dark:border-gray-600">
            <button
              onClick={onIrrigationComplete}
              className="flex-1 px-3 py-2 min-h-[44px] bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition font-semibold text-sm"
            >
              {getText(lang, 'digitalTwin.actions.markIrrigation')}
            </button>
            <button
              onClick={onFertilizerComplete}
              className="flex-1 px-3 py-2 min-h-[44px] bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-semibold text-sm"
            >
              {getText(lang, 'digitalTwin.actions.markFertilizer')}
            </button>
            <button
              onClick={onClose}
              className="flex-1 px-3 py-2 min-h-[44px] bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition font-semibold text-sm"
            >
              {getText(lang, 'digitalTwin.modal.close')}
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}