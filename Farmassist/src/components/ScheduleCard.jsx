import React, { useState } from "react";
import { motion } from "framer-motion";
import { getText } from "../data/translations";
import { getNextIrrigationDate, getNextFertilizerDate, getCurrentGrowthStage, getTaskInterval, getDaysUntilDue } from "../utils/calculations";

export default function ScheduleCard({ crop, updateCropSchedule, lang, isOnline }) {
  const [updatingTask, setUpdatingTask] = useState(null);
  const [expandedCategory, setExpandedCategory] = useState(null);

  if (!crop) return null;

  // Helper function to format date
  const formatDate = (date) => {
    if (!date) return getText(lang, 'schedule.never');
    const d = new Date(date);
    return d.toLocaleDateString(lang === 'english' ? 'en-US' : lang === 'hindi' ? 'hi-IN' : 'kn-IN');
  };

  // Get growth stage
  // getCurrentGrowthStage always returns: { stage, daysGrowth, totalDays, progressPercent }
  // For invalid inputs or future dates, returns object with stage='Unknown' or 'Not Started'
  const growthStage = crop ? getCurrentGrowthStage(crop.plantedDate, crop.cropKey) : null;

  // Get next irrigation and fertilizer dates
  let nextIrrigationDate = null;
  let nextFertilizerDate = null;
  
  try {
    if (crop.cropKey && growthStage) {
      nextIrrigationDate = getNextIrrigationDate(crop.lastIrrigation, crop.cropKey, growthStage.stage);
      nextFertilizerDate = getNextFertilizerDate(crop.lastFertilized, crop.cropKey, growthStage.stage);
    }
  } catch (_err) {
    // Error in date calculation
  }

  // Helper function to get task status using exported helpers
  // Comment 3: Return signed daysRemaining (not absolute) and track if due today
  // Comment 6: Use exported getDaysUntilDue helper instead of duplicating logic
  const getTaskStatus = (lastDate, nextDate, taskType) => {
    if (!nextDate || !lastDate) return { status: 'notScheduled', daysRemaining: null, color: 'gray', icon: '❓', isToday: false };
    
    // Get crop-specific interval (Comment 2)
    const interval = getTaskInterval(taskType, crop.cropKey, growthStage?.stage);
    
    // Use exported helper to get signed days remaining (Comment 6)
    const daysRemaining = getDaysUntilDue(lastDate, interval.days);
    
    let status, color, icon;
    if (daysRemaining < 0) {
      status = 'overdue';
      color = 'red';
      icon = '⚠️';
    } else if (daysRemaining === 0) {
      status = 'dueToday';
      color = 'yellow';
      icon = '⏰';
    } else if (daysRemaining <= 2) {
      status = 'dueSoon';
      color = 'yellow';
      icon = '⏰';
    } else {
      status = 'upcoming';
      color = 'green';
      icon = '✓';
    }
    
    return { status, daysRemaining, color, icon, isToday: daysRemaining === 0 };
  };

  // Handle mark complete
  const handleMarkComplete = async (taskType) => {
    try {
      setUpdatingTask(taskType);
      console.log('[ScheduleCard] Marking task complete:', { taskType, cropId: crop.id });

      const fieldName = taskType === 'irrigation' ? 'lastIrrigation' : 'lastFertilized';
      const dateValue = new Date().toISOString();

      await updateCropSchedule(fieldName, dateValue);

      setUpdatingTask(null);
    } catch (_err) {
      console.error('[ScheduleCard] Error marking task complete:', { taskType, error: _err });
      setUpdatingTask(null);
    }
  };

  // Edge case: no planting date
  if (!crop.plantedDate) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="card bg-primary-50 p-3 sm:p-4 text-xs sm:text-sm border-l-4 border-warning-500">
          <h3 className="font-semibold mb-3 text-primary-700 text-lg">📅 {getText(lang, 'dashboard.schedules')}</h3>
          <p className="text-sm text-gray-600">{getText(lang, 'schedule.noPlantingDate')}</p>
        </div>
      </motion.div>
    );
  }

  // Helper function to calculate progress percentage (Comment 2: use crop-specific intervals)
  const getProgressPercent = (lastDate, intervalDays) => {
    if (!lastDate || !intervalDays) return 0;
    const today = new Date();
    const last = new Date(lastDate);
    const daysSince = Math.floor((today - last) / (1000 * 60 * 60 * 24));
    return Math.min(100, (daysSince / intervalDays) * 100);
  };

  // Render a schedule task item
  // Comment 2: Use crop-specific intervals from getTaskInterval
  // Comment 3: Show proper labels for overdue/today/upcoming
  // Comment 4: Show "Set Initial Date" for first-time tasks
  // Comment 6: Use exported helpers to avoid duplicating logic
  const renderScheduleItem = (taskType, icon, taskNameKey, lastDate, nextDate) => {
    // Comment 2: Get crop-specific interval instead of hardcoded values
    const interval = getTaskInterval(taskType, crop.cropKey, growthStage?.stage);
    const intervalDays = interval.days;
    
    // Get status using exported helpers (Comment 6)
    const status = lastDate ? getTaskStatus(lastDate, nextDate, taskType) : { status: 'notScheduled', daysRemaining: null, color: 'gray', icon: '❓', isToday: false };
    
    const progressPercent = getProgressPercent(lastDate, intervalDays);

    const statusColorMap = {
      overdue: 'badge-danger',
      dueToday: 'badge-warning',
      dueSoon: 'badge-warning',
      upcoming: 'badge-success',
      notScheduled: 'bg-gray-100 text-gray-800 border border-gray-300'
    };

    const buttonColorMap = {
      red: 'hover:bg-danger-700',
      yellow: 'hover:bg-warning-700',
      orange: 'hover:bg-warning-700',
      green: 'hover:bg-primary-700',
      gray: 'hover:bg-gray-600'
    };

    const statusColor = statusColorMap[status.status] || statusColorMap.upcoming;
    const buttonColor = buttonColorMap[status.color] || buttonColorMap.green;

    // Comment 4: Determine button label - "Set Initial Date" for first time, "Mark as Complete" otherwise
    const isFirstTime = !lastDate;
    const buttonLabel = isFirstTime ? getText(lang, 'schedule.setInitial') : getText(lang, 'schedule.markComplete');
    const ariaLabel = isFirstTime 
      ? `Set initial ${taskType} date`
      : `Mark ${taskType} as complete`;

    return (
      <div key={taskType} className="mb-6 pb-6 border-b border-primary-200 last:border-b-0 last:mb-0 last:pb-0">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl" aria-hidden="true">{icon}</span>
            <div>
              <h4 className="font-semibold text-gray-800">{getText(lang, taskNameKey)}</h4>
              <p className="text-xs text-gray-500">
                {getText(lang, 'schedule.lastCompleted')}: {formatDate(lastDate)}
              </p>
            </div>
          </div>
          <div className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusColor}`}>
            {status.icon} {getText(lang, `schedule.${status.status}`)}
          </div>
        </div>

        {/* Progress bar - only show if task has been started */}
        {lastDate && (
          <div className="mb-3">
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Next due date with proper label (Comment 3) */}
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-semibold text-gray-700">
            {getText(lang, 'schedule.nextDue')}:
          </span>
          <span className="text-sm text-gray-900">
            {formatDate(nextDate)}
            {status.daysRemaining !== null && (
              <span className="text-xs text-gray-600 ml-2">
                {/* Comment 3: Show different labels based on status */}
                {status.status === 'overdue' && (
                  <>({Math.abs(status.daysRemaining)} {getText(lang, 'schedule.daysOverdue')})</>
                )}
                {status.isToday && (
                  <>({getText(lang, 'schedule.dueToday')})</>
                )}
                {status.status !== 'overdue' && !status.isToday && (
                  <>({status.daysRemaining} {getText(lang, 'schedule.daysRemaining')})</>
                )}
              </span>
            )}
          </span>
        </div>

        {/* Mark complete button - Comment 4: Show "Set Initial Date" for first-time tasks */}
        <button
          onClick={() => handleMarkComplete(taskType)}
          disabled={updatingTask === taskType}
          className={`w-full bg-primary-600 text-white py-2 rounded-lg font-medium transition-all duration-200 ${buttonColor} disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 focus-visible-ring`}
          aria-label={ariaLabel}
        >
          {updatingTask === taskType ? (
            <>
              <span className="animate-spin">⟳</span>
              {getText(lang, 'schedule.updating')}
            </>
          ) : (
            <>
              ✓ {buttonLabel}
            </>
          )}
        </button>
      </div>
    );
  };

  const irrigationDaysRemaining = growthStage?.stage 
    ? getDaysUntilDue(crop.lastIrrigationDate, getTaskInterval('irrigation', crop.cropKey, growthStage.stage).days)
    : null;

  const fertilizerDaysRemaining = growthStage?.stage
    ? getDaysUntilDue(crop.lastFertilizerDate, getTaskInterval('fertilizer', crop.cropKey, growthStage.stage).days)
    : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="card bg-primary-50 p-5 rounded-xl shadow flex flex-col border-l-4 border-primary-500">
        <h3 className="font-semibold mb-4 text-primary-700 text-lg">📅 {getText(lang, 'dashboard.schedules')}</h3>

        {renderScheduleItem(
          'irrigation',
          '💧',
          'schedule.irrigation',
          crop.lastIrrigation,
          nextIrrigationDate
        )}

        {renderScheduleItem(
          'fertilizer',
          '🌱',
          'schedule.fertilizer',
          crop.lastFertilized,
          nextFertilizerDate
        )}

        {growthStage && (
          <div className="text-xs sm:text-sm text-gray-700">
            <strong>Stage:</strong> {growthStage.stage} ({growthStage.progressPercent}%)
          </div>
        )}
      </div>
    </motion.div>
  );
}
