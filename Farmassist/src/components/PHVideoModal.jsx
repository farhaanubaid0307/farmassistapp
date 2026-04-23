import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getText } from '../data/translations';

/**
 * PHVideoModal Component
 * Displays educational video for soil pH strip testing
 * Includes accessibility features: focus management and focus trap
 */
export default function PHVideoModal({ isOpen, onClose, lang = 'english' }) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    // Focus management: move focus to close button when modal opens
    if (closeButtonRef.current) {
      setTimeout(() => closeButtonRef.current?.focus(), 100);
    }

    const handleKeyDown = (e) => {
      // Handle Escape key
      if (e.key === 'Escape') {
        onClose();
        return;
      }

      // Basic focus trap: Tab/Shift+Tab within modal
      if (e.key === 'Tab') {
        const focusableElements = dialogRef.current?.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        
        if (focusableElements && focusableElements.length > 0) {
          const firstElement = focusableElements[0];
          const lastElement = focusableElements[focusableElements.length - 1];
          const activeElement = document.activeElement;

          if (e.shiftKey) {
            // Shift+Tab - move to previous element
            if (activeElement === firstElement) {
              e.preventDefault();
              lastElement?.focus();
            }
          } else {
            // Tab - move to next element
            if (activeElement === lastElement) {
              e.preventDefault();
              firstElement?.focus();
            }
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <AnimatePresence mode="wait">
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black bg-opacity-50 z-40"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 flex items-center justify-center z-50 p-4"
          >
            <div
              ref={dialogRef}
              className="bg-white rounded-xl shadow-lg w-full max-w-3xl max-h-[90vh] overflow-y-auto"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ph-video-title"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-primary-600 to-primary-700 text-white p-4 sm:p-6 rounded-t-xl flex items-center justify-between sticky top-0">
                <h2 id="ph-video-title" className="text-lg sm:text-xl font-bold">
                  {getText(lang, 'onboarding.phVideo.title') || 'How to Test Soil pH'}
                </h2>
                <button
                  ref={closeButtonRef}
                  onClick={onClose}
                  className="text-white hover:bg-primary-700 p-2 rounded-lg transition"
                  aria-label={getText(lang, 'onboarding.phVideo.close') || 'Close'}
                >
                  ✕
                </button>
              </div>

              {/* Video Container */}
              <div className="p-4 sm:p-6">
                <div className="aspect-video w-full bg-black rounded-lg overflow-hidden">
                  <iframe
                    width="100%"
                    height="100%"
                    src="https://www.youtube.com/embed/i89FINXASZk?rel=0&modestbranding=1&cc_load_policy=1"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    title={getText(lang, 'onboarding.phVideo.title') || 'How to Test Soil pH'}
                  />
                </div>

                {/* Description */}
                <div className="mt-4 sm:mt-6">
                  <p className="text-sm text-gray-600">
                    {getText(lang, 'onboarding.phVideo.description') || 'This video demonstrates how to test your soil pH using simple pH test strips. pH testing helps determine soil acidity/alkalinity, which is crucial for crop selection and soil treatment.'}
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="bg-gray-100 p-4 sm:p-6 rounded-b-xl flex gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 px-4 py-2 min-h-[44px] bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition font-semibold text-sm"
                >
                  {getText(lang, 'onboarding.phVideo.close') || 'Close'}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
