import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { getText } from '../data/translations';

/**
 * NotificationPermissionPrompt Component
 * Modal for requesting notification permissions on first app launch
 */
export default function NotificationPermissionPrompt({
  isOpen = false,
  onClose,
  onPermissionGranted,
  onPermissionDenied,
  lang = 'english'
}) {
  const [requesting, setRequesting] = useState(false);

  const handleEnableNotifications = async () => {
    setRequesting(true);

    try {
      const permission = await Notification.requestPermission();

      if (permission === 'granted') {
        onPermissionGranted?.();
      } else if (permission === 'denied') {
        onPermissionDenied?.();
      }

      onClose?.();
    } catch (error) {
      console.error('Notification permission error:', error);
      onClose?.();
    } finally {
      setRequesting(false);
    }
  };

  const handleMaybeLater = () => {
    onPermissionDenied?.();
    onClose?.();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-40"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 max-w-[calc(100vw-32px)] bg-white rounded-lg shadow-2xl z-50 max-h-[90vh] overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-labelledby="notification-title"
          >
            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl leading-none p-1"
              aria-label="Close dialog"
            >
              ✕
            </button>

            {/* Content */}
            <div className="p-6 sm:p-8 space-y-4">
              {/* Icon */}
              <div className="text-center mb-4">
                <div className="text-6xl mb-3">🔔</div>
              </div>

              {/* Title */}
              <h2
                id="notification-title"
                className="text-xl sm:text-2xl font-bold text-center text-primary-800"
              >
                {getText(lang, 'notifications.permissionTitle') ||
                  'Stay Informed About Weather Risks'}
              </h2>

              {/* Description */}
              <p className="text-sm sm:text-base text-center text-gray-700 leading-relaxed">
                {getText(lang, 'notifications.permissionDescription') ||
                  'Get timely alerts about frost, storms, and extreme weather to protect your crops.'}
              </p>

              {/* Benefits List */}
              <div className="bg-primary-50 rounded-lg p-4 space-y-2">
                <p className="text-xs font-semibold text-primary-700 mb-2">
                  {getText(lang, 'common.benefits') || "You'll get alerts for:"}
                </p>
                <div className="space-y-1 text-xs text-primary-700">
                  <div className="flex items-center gap-2">
                    <span className="text-primary-500">✓</span>
                    <span>
                      {getText(lang, 'notifications.benefits.weather') ||
                        'Weather risk alerts'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-primary-500">✓</span>
                    <span>
                      {getText(lang, 'notifications.benefits.irrigation') ||
                        'Irrigation reminders'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-primary-500">✓</span>
                    <span>
                      {getText(lang, 'notifications.benefits.fertilizer') ||
                        'Fertilizer reminders'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Privacy Note */}
              <p className="text-xs text-center text-gray-600 bg-gray-50 rounded-lg p-3 italic">
                {getText(lang, 'notifications.privacyNote') ||
                  "We'll only send important farming alerts. You can turn this off anytime."}
              </p>

              {/* Buttons */}
              <div className="flex gap-3 mt-6 pt-4">
                <button
                  onClick={handleMaybeLater}
                  className="flex-1 px-4 py-3 min-h-[44px] bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg font-semibold text-sm sm:text-base transition-colors"
                  aria-label={getText(lang, 'notifications.maybeLater') || 'Maybe Later'}
                >
                  {getText(lang, 'notifications.maybeLater') || 'Maybe Later'}
                </button>
                <button
                  onClick={handleEnableNotifications}
                  disabled={requesting}
                  className="flex-1 px-4 py-3 min-h-[44px] bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400 text-white rounded-lg font-semibold text-sm sm:text-base transition-colors flex items-center justify-center gap-2"
                  aria-label={getText(lang, 'notifications.enableButton') || 'Enable Notifications'}
                >
                  {requesting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span className="hidden sm:inline">
                        {getText(lang, 'common.loading') || 'Enabling...'}
                      </span>
                    </>
                  ) : (
                    getText(lang, 'notifications.enableButton') || 'Enable Notifications'
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
