import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion } from "framer-motion";
import WeatherCard from "./WeatherCard";
import ScheduleCard from "./ScheduleCard";
import PestAlertModal from "./PestAlertModal";
import AIChatModal from "./AIChatModal";
import PestImageUpload from "./PestImageUpload";
import DailyAlertsWidget from "./DailyAlertsWidget";
import { classifyMoisture, calculateExpectedYield, getCurrentGrowthStage, calculateDaysToHarvest } from '../utils/calculations';
import crops from '../data/cropDatabase';
import ConfirmDialog from './ConfirmDialog';
import { getText } from '../data/translations';
import { filterPestsByGrowthStage, filterDiseasesByGrowthStage } from '../utils/pestHelpers';
import { getDailyRecommendations, checkDailyWeather, shouldRunDailyCheck } from '../services/weatherAgent';
import * as storageService from '../services/storageService';
import soilTypes from '../data/soilTypes.js';

export default function Dashboard({ 
  setPage, 
  farm, 
  selectedCrop, 
  selectedCropId, 
  setSelectedCropId, 
  lang, 
  loading, 
  isOnline, 
  updateFarm, 
  resetAll, 
  notesText, 
  setNotesText, 
  OPENWEATHER_API_KEY 
}) {
  // Guard: Check if farm setup is complete
  // For legacy farms, default to complete if crops exist but isSetupComplete is not set
  const isFarmSetupComplete = farm?.isSetupComplete !== false && farm?.crops && farm.crops.length > 0;
  
  if (!farm || !isFarmSetupComplete) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="min-h-screen bg-primary-50 p-4 sm:p-6"
      >
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-warning-500">
            <h2 className="text-xl sm:text-2xl font-bold text-warning-800 mb-3">
              ⚠️ {getText(lang, 'dashboard.setupIncomplete')}
            </h2>
            <p className="text-sm sm:text-base text-gray-700 mb-4">
              {getText(lang, 'dashboard.setupIncompleteMessage') || 'Please complete your farm setup to access the dashboard.'}
            </p>
            <button 
              onClick={() => setPage('init-area')} 
              className="w-full px-4 py-3 min-h-[44px] bg-warning-600 hover:bg-warning-700 text-white rounded-lg transition font-semibold text-sm"
            >
              {getText(lang, 'dashboard.completSetup')} →
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  const [moisture, setMoisture] = useState(null);
  const [moisturePercentage, setMoisturePercentage] = useState(50);
  const [sensorValue, setSensorValue] = useState(800);
  const [moistureInputMode, setMoistureInputMode] = useState('slider');
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetClickedAt, setResetClickedAt] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [weatherAlerts, setWeatherAlerts] = useState([]);
  const [showPestAlert, setShowPestAlert] = useState(false);
  const [showAIChat, setShowAIChat] = useState(false);
  const [showPestUpload, setShowPestUpload] = useState(false);
  const [dailyAlerts, setDailyAlerts] = useState([]);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [lastAlertCheck, setLastAlertCheck] = useState(null);
  const [usingDefaultLocation, setUsingDefaultLocation] = useState(false);
  const notesTimeoutRef = useRef(null);

  useEffect(() => {
    if (resetClickedAt) {
      const t = setTimeout(() => setResetClickedAt(null), 5000);
      return () => clearTimeout(t);
    }
  }, [resetClickedAt]);

  const updateCropSchedule = async (fieldName, value) => {
    try {
      // Validate inputs
      if (!selectedCrop || !selectedCrop.id) {
        console.error('[Dashboard] Cannot update crop schedule: invalid selected crop');
        return;
      }

      if (!farm?.crops || !Array.isArray(farm.crops)) {
        console.error('[Dashboard] Cannot update crop schedule: invalid farm data');
        return;
      }

      // Map through crops and update the selected one
      const updatedCrops = farm.crops.map((crop) => {
        if (crop.id === selectedCrop.id) {
          return { ...crop, [fieldName]: value };
        }
        return crop;
      });

      // Call updateFarm with the updated crops array
      const result = await updateFarm({ crops: updatedCrops });
      return result;
    } catch (error) {
      console.error('[Dashboard] Error updating crop schedule:', error);
      throw error;
    }
  };

  // Weather Agent initialization and daily check - use selectedCrop for multi-crop support
  useEffect(() => {
    if (!selectedCrop?.cropKey) {
      setAlertsLoading(false);
      setDailyAlerts([]);
      setWeatherAlerts([]);
      setUsingDefaultLocation(false);
      return;
    }

    const loadDailyWeather = async () => {
      setAlertsLoading(true);

      try {
        const result = await checkDailyWeather(
          { 
            ...farm, 
            crop: selectedCrop.cropKey, 
            plantedDate: selectedCrop.plantedDate,
            coordinates: farm.coordinates
          },
          OPENWEATHER_API_KEY
        );

        // Handle both object return (new) and array return (legacy/error)
        let alerts = [];
        if (result && typeof result === 'object' && !Array.isArray(result)) {
          // New object format
          alerts = result.alerts || [];
          setUsingDefaultLocation(result.usedDefaultLocation || false);
          if (!result.success) {
            console.warn('[Dashboard] Weather check returned error:', result.error);
          }
        } else if (Array.isArray(result)) {
          // Legacy array format
          alerts = result;
          setUsingDefaultLocation(false);
        }

        if (alerts && alerts.length > 0) {
          setDailyAlerts(alerts);
          // Also update weather alerts banner from daily alerts
          const bannerAlerts = alerts.map(alert => ({
            type: alert.type,
            severity: alert.severity,
            icon: alert.icon
          }));
          setWeatherAlerts(bannerAlerts);
          setLastAlertCheck(new Date());
        } else {
          setDailyAlerts([]);
          setWeatherAlerts([]);
        }
      } catch (error) {
        console.error('[Dashboard] Error checking daily weather:', error);
        setDailyAlerts([]);
        setWeatherAlerts([]);
        setUsingDefaultLocation(false);
      } finally {
        setAlertsLoading(false);
      }
    };

    loadDailyWeather();
  }, [selectedCrop?.cropKey, farm.coordinates, selectedCrop?.plantedDate, OPENWEATHER_API_KEY]);

  // Handle refresh of daily alerts
  const handleRefreshAlerts = () => {
    if (!selectedCrop?.cropKey) {
      return;
    }

    const refreshDailyWeather = async () => {
      setAlertsLoading(true);

      try {
        const result = await checkDailyWeather(
          { 
            ...farm, 
            crop: selectedCrop?.cropKey, 
            plantedDate: selectedCrop?.plantedDate,
            coordinates: farm.coordinates
          },
          OPENWEATHER_API_KEY
        );

        // Handle both object return (new) and array return (legacy/error)
        let alerts = [];
        if (result && typeof result === 'object' && !Array.isArray(result)) {
          // New object format
          alerts = result.alerts || [];
          setUsingDefaultLocation(result.usedDefaultLocation || false);
          if (!result.success) {
            console.warn('[Dashboard] Weather check returned error:', result.error);
          }
        } else if (Array.isArray(result)) {
          // Legacy array format
          alerts = result;
          setUsingDefaultLocation(false);
        }

        if (alerts && alerts.length > 0) {
          setDailyAlerts(alerts);
          // Also update weather alerts banner from daily alerts
          const bannerAlerts = alerts.map(alert => ({
            type: alert.type,
            severity: alert.severity,
            icon: alert.icon
          }));
          setWeatherAlerts(bannerAlerts);
          setLastAlertCheck(new Date());
        } else {
          setDailyAlerts([]);
          setWeatherAlerts([]);
        }
      } catch (error) {
        console.error('[Dashboard] Error refreshing alerts:', error);
        setDailyAlerts([]);
        setWeatherAlerts([]);
        setUsingDefaultLocation(false);
      } finally {
        setAlertsLoading(false);
      }
    };

    refreshDailyWeather();
  };

  // Debounce notes update (Comment 5)
  const handleNotesChange = (value) => {
    setNotesText(value);
    if (notesTimeoutRef.current) clearTimeout(notesTimeoutRef.current);
    notesTimeoutRef.current = setTimeout(() => {
      if (updateFarm) {
        setIsSyncing(true);
        updateFarm({ notes: value }).then(() => setIsSyncing(false));
      }
    }, 500);
  };

  // Handle weather alerts from WeatherCard
  const handleWeatherAlertsUpdate = (alerts) => {
    setWeatherAlerts(alerts);
  };

  // Load saved moisture data on component mount
  useEffect(() => {
    const savedMoisture = storageService.getMoistureData?.();
    if (savedMoisture !== null && typeof savedMoisture === 'number') {
      setMoisturePercentage(savedMoisture);
      const classification = classifyMoisture(savedMoisture);
      setMoisture(classification);
      console.log('[Dashboard] Moisture data restored:', savedMoisture);
    }
  }, []);

  // Handle moisture slider change
  const handleMoistureChange = (value) => {
    const percentage = Math.max(0, Math.min(100, value));
    setMoisturePercentage(percentage);
    
    // Classify and update
    const classification = classifyMoisture(percentage);
    setMoisture(classification);
    
    // Save to storage
    if (storageService.saveMoistureData) {
      storageService.saveMoistureData(percentage);
    }
  };

  // Handle sensor value change and convert to percentage
  const handleSensorValueChange = (value) => {
    setSensorValue(value);
    
    // Convert sensor value to percentage based on Arduino calibration:
    // 1000+ = Dry (0%)
    // 880 = Medium/Wet enough (~50%)
    // 600 and below = 100% Wet (100%)
    let percentage;
    if (value >= 1000) {
      percentage = 0; // Dry
    } else if (value <= 400) {
      percentage = 100; // Wet
    } else {
      // Linear interpolation between 1000 (dry) and 600 (wet)
      percentage = ((1000 - value) / (1000 - 400)) * 100;
    }
    
    percentage = Math.max(0, Math.min(100, percentage));
    setMoisturePercentage(percentage);
    
    // Classify and update
    const classification = classifyMoisture(percentage);
    setMoisture(classification);
    
    // Save to storage
    if (storageService.saveMoistureData) {
      storageService.saveMoistureData(percentage);
    }
    
    console.log('[Dashboard] Sensor value converted:', {
      sensorValue: value,
      percentage: Math.round(percentage),
      classification: classification.label
    });
  };

  // Use selectedCrop for calculations instead of farm.crop
  const cropKey = selectedCrop?.cropKey;
  const crop = cropKey ? crops[cropKey] : null;
  const expectedYield = cropKey && crops[cropKey]
    ? calculateExpectedYield(
        Number(selectedCrop?.area || 1),
        selectedCrop?.unit || 'acre',
        { [cropKey]: crops[cropKey].harvest.yield }
      ) * 10
    : 0;
  const growth = getCurrentGrowthStage(selectedCrop?.plantedDate, cropKey) || { stage: 'Unknown', daysGrowth: 0, totalDays: 0, progressPercent: 0 };
  const daysToHarvest = calculateDaysToHarvest(selectedCrop?.plantedDate, cropKey);

  const handleReset = () => {
    if (!resetClickedAt) { 
      setResetClickedAt(Date.now()); 
      return; 
    }
    if (Date.now() - resetClickedAt < 5000) {
      resetAll && resetAll();
      // Navigate back to welcome page after reset
      setPage('welcome');
    } else {
      setResetClickedAt(null);
    }
  };

  // Derive display soil information
  const { displaySoil, soilMeta } = useMemo(() => {
    if (!farm?.soil) return { displaySoil: '-', soilMeta: null };
    
    const soilData = soilTypes[farm.soil];
    if (soilData) {
      return {
        displaySoil: getText(lang, `onboarding.${farm.soil}`) || soilData.name,
        soilMeta: {
          textureType: soilData.textureType,
          phRange: soilData.phRange
        }
      };
    }
    
    return { displaySoil: farm.soil, soilMeta: null };
  }, [farm?.soil, lang]);

  const renderLabourInfo = () => {
    if (!farm?.labour) {
      return <p className="text-gray-600 text-sm">No labour data</p>;
    }

    // Handle legacy string format (backward compatibility)
    if (typeof farm.labour === 'string') {
      return <p className="text-gray-600 text-sm">Labour: {farm.labour}</p>;
    }

    // Handle new object format
    if (typeof farm.labour === 'object' && farm.labour.type) {
      const { type, hoursPerDay, daysPerWeek } = farm.labour;
      
      // Map labour type to readable label
      const labourTypeLabel = {
        'familyOnly': 'Family Labour Only',
        'hiredDaily': 'Hired Daily Workers',
        'machineryAssisted': 'Machinery-Assisted'
      }[type] || type;

      // Build labour description
      let description = labourTypeLabel;
      
      if (type === 'hiredDaily' && hoursPerDay && daysPerWeek) {
        description += `: ${hoursPerDay} hrs/day, ${daysPerWeek} days/week`;
      }

      return <p className="text-gray-600 text-sm">{description}</p>;
    }

    return <p className="text-gray-600 text-sm">Labour data unavailable</p>;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-primary-50 to-primary-100 p-4 sm:p-6 overflow-x-hidden">
      <div className="max-w-4xl mx-auto">
        {/* Header Section */}
        <header className="space-y-3 sm:space-y-0 sm:flex sm:flex-row sm:items-center sm:justify-between mb-6">
          <h1 className="text-xl sm:text-2xl font-bold text-primary-900 mb-3 sm:mb-0">🌾 Fasal Vision {crop ? `- ${crop.name}` : ''}</h1>
          <div className="flex flex-col gap-2 w-full sm:w-auto">
            {/* Sync status badge */}
            <span className="text-xs px-3 py-2 bg-white rounded-lg shadow-sm border border-primary-200 inline-flex items-center justify-center min-h-[44px] sm:min-h-auto sm:py-1 whitespace-nowrap" aria-label="Sync status">
              {loading ? '⏳ Loading...' : isSyncing ? '🔄 Syncing...' : isOnline ? '✓ Online' : '⚠️ Offline'}
            </span>
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <button
                onClick={() => setPage('finance')}
                className="w-full sm:w-auto px-4 py-3 min-h-[44px] bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition font-semibold text-sm"
                aria-label={getText(lang, 'dashboard.finance')}
              >
                {getText(lang, 'dashboard.finance')}
              </button>
              <button
                onClick={() => setPage('crop-detail')}
                className="w-full sm:w-auto px-4 py-3 min-h-[44px] bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition font-semibold text-sm"
                aria-label={getText(lang, 'dashboard.cropGuide')}
              >
                {getText(lang, 'dashboard.cropGuide')}
              </button>
              <button
                onClick={() => setPage('digital-twin')}
                className="w-full sm:w-auto px-4 py-3 min-h-[44px] bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition font-semibold text-sm"
                aria-label={getText(lang, 'dashboard.digitalTwin')}
              >
                {getText(lang, 'dashboard.digitalTwin')}
              </button>
              <button 
                onClick={handleReset} 
                className="w-full sm:w-auto px-4 py-3 min-h-[44px] bg-danger-500 hover:bg-danger-600 text-white rounded-lg transition font-semibold text-sm" 
                aria-label={resetClickedAt ? getText(lang, 'dashboard.confirmReset') : getText(lang, 'dashboard.reset')}
                title="Click twice to reset and return to welcome page"
              >
                {resetClickedAt ? getText(lang, 'dashboard.confirmReset') : getText(lang, 'dashboard.reset')}
              </button>
            </div>
          </div>
        </header>

        {/* Crop Selector */}
        {farm.crops && farm.crops.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6 mb-6 border-l-4 border-primary-500">
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
              <label className="text-sm sm:text-base font-semibold text-primary-800 mb-2 sm:mb-0 whitespace-nowrap">{getText(lang, 'dashboard.selectCrop')}:</label>
              <select
                value={selectedCropId || (farm.crops?.[0]?.id || '')}
                onChange={(e) => setSelectedCropId(e.target.value)}
                className="w-full sm:flex-1 px-4 py-3 min-h-[44px] border border-primary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm sm:text-base bg-white"
              >
                {farm.crops && farm.crops.length > 0 ? (
                  farm.crops.map((c) => (
                    <option key={c.id} value={c.id}>
                      {crops[c.cropKey]?.name || `${c.cropKey} (Unknown)`}
                    </option>
                  ))
                ) : (
                  <option disabled>No crops selected</option>
                )}
              </select>
            </div>
          </div>
        )}

        {/* No crops message */}
        {(!farm.crops || farm.crops.length === 0) && (
          <div className="bg-warning-50 rounded-xl shadow-lg p-4 sm:p-6 mb-6 border-l-4 border-warning-500">
            <p className="text-sm sm:text-base text-warning-800 mb-3">
              {getText(lang, 'dashboard.noCropsAvailable')}
            </p>
            <button 
              onClick={() => setPage('init-area')} 
              className="w-full sm:w-auto px-4 py-3 min-h-[44px] bg-warning-600 hover:bg-warning-700 text-white rounded-lg transition font-semibold text-sm"
            >
              {getText(lang, 'common.next')} →
            </button>
          </div>
        )}

        {/* Weather Alerts Banner */}
        {weatherAlerts && weatherAlerts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`bg-white rounded-xl shadow-lg p-4 sm:p-6 mb-6 border-l-4 ${
              weatherAlerts.some(a => a.severity === 'high') ? 'border-danger-500' :
              weatherAlerts.some(a => a.severity === 'medium') ? 'border-info-500' :
              'border-warning-500'
            }`}
            role="region"
            aria-label="Weather alerts"
          >
            <h3 className="text-base sm:text-lg font-bold text-danger-800 mb-3">⚠️ {getText(lang, 'dashboard.weatherAlerts')}</h3>
            <div className="space-y-3">
              {weatherAlerts.map((alert, idx) => {
                const translationKey = alert.type === 'frost' ? 'weather.frostWarning' :
                                       alert.type === 'rain' ? 'weather.heavyRain' :
                                       'weather.highTemp';
                return (
                  <div key={idx} className="flex items-start gap-3 pb-3 border-b border-gray-200 last:border-b-0">
                    <span className="text-lg sm:text-xl flex-shrink-0" aria-hidden="true">{alert.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm sm:text-base font-semibold text-gray-800">{getText(lang, translationKey)}</p>
                      <p className="text-xs text-gray-600">Severity: {alert.severity}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Weather Location Banner - Show when using default location */}
        {usingDefaultLocation && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-blue-50 rounded-xl shadow-lg p-4 sm:p-6 mb-6 border-l-4 border-blue-500"
            role="region"
            aria-label="Location information"
          >
            <h3 className="text-base sm:text-lg font-semibold text-blue-700 mb-2">📍 {getText(lang, 'dailyAlerts.addLocation')}</h3>
            <p className="text-sm sm:text-base text-gray-600 mb-4">
              Weather alerts are based on Bengaluru location. Add your farm coordinates for localized weather data.
            </p>
            <button 
              onClick={() => setPage('init-area')} 
              className="px-4 py-3 min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition font-semibold text-sm"
            >
              {getText(lang, 'dashboard.editFarmInfo')} →
            </button>
          </motion.div>
        )}

        {/* Daily Alerts Widget */}
        {selectedCrop?.cropKey && (
          <div className="mb-6">
            <DailyAlertsWidget 
              alerts={dailyAlerts} 
              lang={lang} 
              onRefresh={handleRefreshAlerts} 
              loading={alertsLoading}
              lastUpdated={lastAlertCheck}
              isOnline={isOnline}
            />
          </div>
        )}

        {/* Farm Summary Card */}
        <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6 mb-6 border-l-4 border-primary-500">
          <h2 className="text-xl sm:text-2xl font-bold text-primary-800 mb-4">
            {getText(lang, 'dashboard.farmSummary')}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <div>
              <p className="text-gray-600 font-medium text-sm sm:text-base mb-1">📍 {getText(lang, 'onboarding.region')}</p>
              <p className="text-gray-900 font-semibold text-sm sm:text-base">{farm?.region || '-'}</p>
            </div>

            <div>
              <p className="text-gray-600 font-medium text-sm sm:text-base mb-1">📐 {getText(lang, 'onboarding.area')}</p>
              <p className="text-gray-900 font-semibold text-sm sm:text-base">{farm?.area || '-'} {farm?.unit || 'acres'}</p>
            </div>

            <div>
              <p className="text-gray-600 font-medium text-sm sm:text-base mb-1">🧪 {getText(lang, 'onboarding.ph')}</p>
              <p className="text-gray-900 font-semibold text-sm sm:text-base">{farm?.ph || '-'}</p>
            </div>

            <div>
              <p className="text-gray-600 font-medium text-sm sm:text-base mb-1">🌱 {getText(lang, 'onboarding.soilType')}</p>
              <p className="text-gray-900 font-semibold text-sm sm:text-base" title={soilMeta ? `Texture: ${soilMeta.textureType}, pH Range: ${soilMeta.phRange[0]}-${soilMeta.phRange[1]}` : ''}>
                {displaySoil}
              </p>
              {soilMeta && (
                <p className="text-xs text-gray-500 mt-1">
                  {soilMeta.textureType} • pH {soilMeta.phRange[0]}-{soilMeta.phRange[1]}
                </p>
              )}
            </div>

            <div>
              <p className="text-gray-600 font-medium text-sm sm:text-base mb-1">💧 {getText(lang, 'onboarding.irrigation')}</p>
              <p className="text-gray-900 font-semibold text-sm sm:text-base">{farm?.irrigation || '-'}</p>
            </div>

            <div>
              <p className="text-gray-600 font-medium text-sm sm:text-base mb-1">👥 {getText(lang, 'onboarding.labour')}</p>
              <div className="text-gray-900 font-semibold text-sm sm:text-base">{renderLabourInfo()}</div>
            </div>
          </div>

          <button
            onClick={() => setPage('init-area')}
            className="w-full px-4 py-3 min-h-[44px] border border-primary-300 text-primary-700 hover:bg-primary-50 rounded-lg transition font-semibold text-sm"
          >
            {getText(lang, 'dashboard.editFarmInfo')}
          </button>
        </div>

        {/* Dashboard Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6 border-l-4 border-primary-500">
            <h3 className="text-base sm:text-lg font-semibold text-gray-800 mb-4">📊 Farm Details</h3>
            <div className="space-y-2 text-xs sm:text-sm mb-3">
              <p><span className="font-medium">Area:</span> {farm.area} {farm.unit}</p>
              <p><span className="font-medium">Region:</span> {farm.region}</p>
              <p><span className="font-medium">Soil pH:</span> {farm.ph}</p>
              <p><span className="font-medium">Soil Type:</span> {farm.soil}</p>
              <p><span className="font-medium">Irrigation:</span> {farm.irrigation}</p>
            </div>
            <hr className="my-3 border-primary-200" />
            <div className="space-y-3">
              {/* Growth Stage Progress */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <p className="text-xs sm:text-sm font-medium text-primary-800">{getText(lang, 'dashboard.growthStage')}: <span className="badge-primary badge-sm text-xs">{growth?.stage || 'Unknown'}</span></p>
                  <p className="text-xs text-gray-600">{Math.round(growth?.progressPercent || 0)}%</p>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 sm:h-3 overflow-hidden">
                  <div className="bg-gradient-to-r from-primary-400 to-primary-600 h-full transition-all duration-300 progress-animate" style={{ width: `${growth?.progressPercent || 0}%` }}></div>
                </div>
              </div>
              
              {/* Harvest Countdown Progress */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <p className="text-xs sm:text-sm font-medium text-primary-800">{getText(lang, 'dashboard.daysToHarvest')}</p>
                  <p className="text-xs text-gray-600">{daysToHarvest != null ? daysToHarvest + ' days' : '—'}</p>
                </div>
                {daysToHarvest != null && (
                  <div className="w-full bg-gray-200 rounded-full h-2 sm:h-3 overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-300 progress-animate ${
                        daysToHarvest > 30 ? 'bg-gradient-to-r from-green-400 to-green-600' :
                        daysToHarvest > 15 ? 'bg-gradient-to-r from-yellow-400 to-yellow-600' :
                        'bg-gradient-to-r from-red-400 to-red-600'
                      }`}
                      style={{ width: `${Math.max(0, Math.min(100, ((crop?.cycle?.total || 120) - daysToHarvest) / (crop?.cycle?.total || 120) * 100))}%` }}
                    ></div>
                  </div>
                )}
              </div>
              
              {/* Yield Potential Progress */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <p className="text-xs sm:text-sm font-medium text-primary-800">{getText(lang, 'dashboard.expectedYield')}</p>
                  <p className="text-xs text-gray-600">{expectedYield} kg</p>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 sm:h-3 overflow-hidden">
                  <div className="bg-gradient-to-r from-blue-400 to-blue-600 h-full transition-all duration-300 progress-animate" style={{ width: `${Math.min(100, (expectedYield / (1.5 * (crop?.yield?.baseline || 100))) * 100)}%` }}></div>
                </div>
              </div>
            </div>
            
            <div className="mt-4">
              <label className="block text-xs sm:text-sm font-medium text-primary-700 mb-3">{getText(lang, 'dashboard.soilMoisture')}</label>
              
              {/* Moisture Input Method Selector */}
              <div className="flex gap-2 mb-4">
                <button
                  onClick={() => setMoistureInputMode('slider')}
                  className={`flex-1 px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition ${
                    moistureInputMode === 'slider' 
                      ? 'bg-primary-600 text-white' 
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                  aria-label="Switch to percentage slider input"
                >
                  📊 Percentage
                </button>
                <button
                  onClick={() => setMoistureInputMode('sensor')}
                  className={`flex-1 px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition ${
                    moistureInputMode === 'sensor' 
                      ? 'bg-primary-600 text-white' 
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                  aria-label="Switch to raw sensor value input"
                >
                  🔌 Sensor Value
                </button>
              </div>

              {/* Moisture Slider */}
              {moistureInputMode === 'slider' && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-medium text-gray-700">Moisture Level</span>
                    <span className="text-sm font-semibold text-primary-600">{Math.round(moisturePercentage)}%</span>
                  </div>
                  
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={moisturePercentage}
                    onChange={(e) => handleMoistureChange(Number(e.target.value))}
                    className="w-full h-3 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600 hover:accent-primary-700 transition"
                    aria-label="Soil moisture percentage slider"
                    title="Drag to adjust soil moisture percentage"
                  />
                  
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Dry (0%)</span>
                    <span>Moderate (50%)</span>
                    <span>Wet (100%)</span>
                  </div>
                </div>
              )}

              {/* Sensor Value Input */}
              {moistureInputMode === 'sensor' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-2">Raw Sensor Value</label>
                    <input
                      type="number"
                      min="0"
                      max="1023"
                      step="1"
                      value={sensorValue}
                      onChange={(e) => handleSensorValueChange(Number(e.target.value))}
                      placeholder="Enter value (0-1023)"
                      className="w-full px-4 py-3 min-h-[44px] border border-primary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm bg-white"
                      aria-label="Raw sensor moisture value input"
                      title="Enter Arduino sensor value (0-1023)"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      📌 Calibration: Dry ≥ 1000, Medium ~800, Wet ≤ 400
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <button
                      onClick={() => handleSensorValueChange(1000)}
                      className="px-2 py-2 min-h-[40px] bg-red-100 hover:bg-red-200 text-red-800 rounded font-semibold transition"
                      title="Set to dry value"
                    >
                      Dry (1000)
                    </button>
                    <button
                      onClick={() => handleSensorValueChange(880)}
                      className="px-2 py-2 min-h-[40px] bg-yellow-100 hover:bg-yellow-200 text-yellow-800 rounded font-semibold transition"
                      title="Set to medium value"
                    >
                      Medium (880)
                    </button>
                    <button
                      onClick={() => handleSensorValueChange(600)}
                      className="px-2 py-2 min-h-[40px] bg-blue-100 hover:bg-blue-200 text-blue-800 rounded font-semibold transition"
                      title="Set to wet value"
                    >
                      Wet (600)
                    </button>
                  </div>

                  <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                    <p className="text-xs text-blue-800">
                      <strong>Converted:</strong> {Math.round(moisturePercentage)}% • 
                      <strong className="ml-2">Status:</strong> {moisture?.label}
                    </p>
                  </div>
                </div>
              )}

              {/* Current Classification Badge */}
              {typeof moisturePercentage === 'number' && moisturePercentage >= 0 && moisturePercentage <= 100 && moisture && (
                <div className="text-center mt-3">
                  <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold" style={{
                    backgroundColor: moisture.color === 'red' ? '#fee2e2' : 
                                    moisture.color === 'yellow' ? '#fef3c7' : 
                                    moisture.color === 'blue' ? '#dbeafe' : '#f3f4f6',
                    color: moisture.color === 'red' ? '#991b1b' : 
                           moisture.color === 'yellow' ? '#92400e' : 
                           moisture.color === 'blue' ? '#1e40af' : '#374151'
                  }}>
                    {moisture.emoji} {moisture.label}
                  </span>
                </div>
              )}

              {/* Moisture Progress Bar - Visible when moisturePercentage is valid */}
              {typeof moisturePercentage === 'number' && moisturePercentage >= 0 && moisturePercentage <= 100 && (
                <div className="mt-4 space-y-2">
                  <div className="flex justify-between items-center">
                    <p className="text-xs sm:text-sm font-medium text-primary-800">Moisture Status</p>
                    <p className="text-xs text-gray-600">{Math.round(moisturePercentage)}%</p>
                  </div>
                  <div className="progress-bar h-3 sm:h-4 rounded-full overflow-hidden bg-gray-200">
                    <div 
                      className={`progress-fill progress-animate h-full transition-all duration-300 ${
                        moisture?.color === 'red' ? 'bg-gradient-to-r from-danger-400 to-danger-600' :
                        moisture?.color === 'yellow' ? 'bg-gradient-to-r from-warning-400 to-warning-600' :
                        moisture?.color === 'blue' ? 'bg-gradient-to-r from-info-400 to-info-600' :
                        'bg-gradient-to-r from-gray-400 to-gray-600'
                      }`}
                      style={{ width: `${moisturePercentage}%` }}
                    ></div>
                  </div>

                  {/* Recommendation - Only shown when moisture classification exists */}
                  {moisture && (
                    <div className="mt-3 p-3 rounded border-l-4 text-xs sm:text-sm" style={{ 
                      borderColor: moisture.color === 'red' ? '#ef4444' : 
                                 moisture.color === 'yellow' ? '#f59e0b' : 
                                 moisture.color === 'blue' ? '#3b82f6' : '#9ca3af',
                      background: moisture.color === 'red' ? '#fee2e2' : 
                                moisture.color === 'yellow' ? '#fef3c7' : 
                                moisture.color === 'blue' ? '#dbeafe' : '#f3f4f6'
                    }}>
                      <strong>{moisture.emoji} {moisture.label}</strong>
                      <p className="mt-1 text-gray-700">{moisture.rec}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6 border-l-4 border-info-500">
            <h3 className="text-base sm:text-lg font-semibold text-gray-800 mb-4">☁️ Weather Overview</h3>
            <WeatherCard 
              OPENWEATHER_API_KEY={OPENWEATHER_API_KEY} 
              farm={{ ...farm, crop: selectedCrop?.cropKey }} 
              lang={lang} 
              onAlertsUpdate={handleWeatherAlertsUpdate}
              readonly={true}
            />
          </div>

          <ScheduleCard
            crop={selectedCrop}
            lang={lang}
            updateCropSchedule={updateCropSchedule}
            isOnline={isOnline}
          />

          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6 border-l-4 border-primary-500">
            <h3 className="text-base sm:text-lg font-semibold text-gray-800 mb-4">⚡ Quick Actions</h3>
            <div className="flex flex-col gap-2 sm:gap-3">
              <button 
                onClick={() => setPage('crop-detail')} 
                className="w-full px-4 py-3 min-h-[44px] bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition font-semibold text-sm"
                aria-label="View crop guide"
              >
                {getText(lang, 'dashboard.viewCrop')}
              </button>
              <button 
                onClick={() => setPage('finance')} 
                className="w-full px-4 py-3 min-h-[44px] bg-info-500 hover:bg-info-600 text-white rounded-lg transition font-semibold text-sm"
                aria-label="View finance information"
              >
                {getText(lang, 'dashboard.finance')}
              </button>
              <button 
                onClick={() => setShowPestAlert(true)} 
                className="w-full px-4 py-3 min-h-[44px] bg-warning-500 hover:bg-warning-600 text-black rounded-lg transition font-semibold text-sm"
                aria-label="View pest and disease alerts"
              >
                🐛 {getText(lang, 'dashboard.pestAlert')}
              </button>
              <button 
                onClick={() => setShowPestUpload(true)} 
                className="w-full px-4 py-3 min-h-[44px] bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition font-semibold text-sm"
                aria-label="Upload plant image for pest identification"
              >
                📷 {getText(lang, 'pestUpload.uploadButton')}
              </button>
            </div>

            <div className="mt-4">
              <h4 className="text-sm sm:text-base font-semibold text-primary-800 mb-2">{getText(lang, 'common.notes')} {isSyncing && <span className="text-xs text-gray-500">(saving...)</span>}</h4>
              <textarea 
                value={notesText} 
                onChange={(e) => handleNotesChange(e.target.value)} 
                className="w-full min-h-32 border border-primary-300 p-3 rounded-lg form-input-focus text-xs sm:text-sm"
                aria-label="Farm notes"
              />
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog isOpen={!!showResetConfirm} title="Reset Application?" message="This will delete all your farm data and cannot be undone." confirmText="Yes, Reset" cancelText="Cancel" onConfirm={() => { resetAll && resetAll(); setShowResetConfirm(false);} } onCancel={() => setShowResetConfirm(false)} danger={true} />
      
      <PestAlertModal 
        isOpen={showPestAlert}
        onClose={() => setShowPestAlert(false)}
        pests={filterPestsByGrowthStage(crop?.pests || [], growth?.stage || '')}
        diseases={filterDiseasesByGrowthStage(crop?.diseases || [], growth?.stage || '')}
        growthStage={growth?.stage || ''}
        cropName={crop?.name || ''}
        lang={lang}
        setPage={setPage}
      />

      <AIChatModal 
        isOpen={showAIChat} 
        onClose={() => setShowAIChat(false)} 
        farm={farm} 
        cropName={crop?.name || ''} 
        lang={lang} 
      />

      <PestImageUpload 
        isOpen={showPestUpload} 
        onClose={() => setShowPestUpload(false)} 
        farm={farm} 
        cropName={crop?.name || ''} 
        growthStage={growth?.stage || ''} 
        lang={lang} 
        onIdentificationComplete={(_result) => {
        }} 
      />

      {/* Floating AI Chat Button */}
      {!showAIChat && (
        <motion.button
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0 }}
          onClick={() => setShowAIChat(true)}
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-primary-600 hover:bg-primary-700 text-white shadow-lg flex items-center justify-center text-2xl transition-all z-30 focus-visible-ring"
          aria-label="Open AI Assistant"
          title="Open AI Assistant"
        >
          🤖
        </motion.button>
      )}
    </div>
  );
}
