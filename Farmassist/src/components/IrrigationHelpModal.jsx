import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getText } from '../data/translations';
import { irrigationMethods } from '../data/irrigationMethods';

export default function IrrigationHelpModal({
  isOpen = false,
  onClose,
  lang = 'english',
  irrigationMethod = null
}) {
  // Get method data
  const methodData = irrigationMethod ? irrigationMethods[irrigationMethod] : null;

  // Auto-close if modal is open but no method provided
  useEffect(() => {
    if (isOpen && !methodData) {
      const timer = setTimeout(() => {
        onClose();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isOpen, methodData, onClose]);

  // Handle Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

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
            className="fixed inset-0 bg-black bg-opacity-50 z-40"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          >
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              {/* Fallback UI - No method selected */}
              {!methodData ? (
                <>
                  {/* Header */}
                  <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
                    <h2 className="text-xl sm:text-2xl font-bold text-primary-800">
                      {getText(lang, 'irrigationHelp.title') || 'Irrigation Method Information'}
                    </h2>
                    <button
                      onClick={onClose}
                      className="p-2 hover:bg-gray-100 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary-600"
                      aria-label={getText(lang, 'irrigationHelp.close') || 'Close'}
                    >
                      ✕
                    </button>
                  </div>

                  {/* Content */}
                  <div className="p-6 sm:p-8">
                    <div className="text-center py-8">
                      <p className="text-3xl mb-4">ℹ️</p>
                      <p className="text-lg font-semibold text-gray-800 mb-2">
                        No irrigation method selected
                      </p>
                      <p className="text-sm text-gray-600">
                        Please select an irrigation method from the cards to view detailed information.
                      </p>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex justify-end">
                    <button
                      onClick={onClose}
                      className="px-4 py-2 min-h-[44px] bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-primary-600"
                    >
                      {getText(lang, 'irrigationHelp.close') || 'Close'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Header */}
                  <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
                    <h2 className="text-xl sm:text-2xl font-bold text-primary-800">
                      {methodData.name}
                    </h2>
                    <button
                      onClick={onClose}
                      className="p-2 hover:bg-gray-100 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary-600"
                      aria-label={getText(lang, 'irrigationHelp.close') || 'Close'}
                    >
                      ✕
                    </button>
                  </div>

                  {/* Content */}
                  <div className="p-6 space-y-6">
                    {/* Video */}
                    {methodData.videoUrl && (
                      <div className="aspect-video rounded-lg overflow-hidden bg-gray-900">
                        <iframe
                          width="100%"
                          height="100%"
                          src={methodData.videoUrl}
                          title={methodData.name}
                          frameBorder="0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="w-full h-full"
                        />
                      </div>
                    )}

                    {/* Description */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800 mb-2">
                        {getText(lang, 'irrigationHelp.description') || 'Description'}
                      </h3>
                      <p className="text-sm text-gray-700 leading-relaxed">
                        {methodData.description}
                      </p>
                    </div>

                    {/* Pros and Cons */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Pros */}
                      <div>
                        <h3 className="text-lg font-semibold text-green-700 mb-3">
                          ✓ {getText(lang, 'irrigationHelp.pros') || 'Advantages'}
                        </h3>
                        <ul className="space-y-2">
                          {methodData.pros.map((pro, idx) => (
                            <li key={idx} className="flex gap-2 text-sm text-gray-700">
                              <span className="text-green-600 font-bold flex-shrink-0">•</span>
                              <span>{pro}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Cons */}
                      <div>
                        <h3 className="text-lg font-semibold text-red-700 mb-3">
                          ✗ {getText(lang, 'irrigationHelp.cons') || 'Disadvantages'}
                        </h3>
                        <ul className="space-y-2">
                          {methodData.cons.map((con, idx) => (
                            <li key={idx} className="flex gap-2 text-sm text-gray-700">
                              <span className="text-red-600 font-bold flex-shrink-0">•</span>
                              <span>{con}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Suitable Crops */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800 mb-3">
                        {getText(lang, 'irrigationHelp.suitableCrops') || 'Suitable Crops'}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {methodData.suitableCrops.map((crop, idx) => (
                          <span
                            key={idx}
                            className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm font-medium"
                          >
                            {crop}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Specifications */}
                    <div className="grid grid-cols-3 gap-4 bg-gray-50 p-4 rounded-lg">
                      <div>
                        <p className="text-xs text-gray-600 font-semibold">
                          {getText(lang, 'irrigationHelp.waterEfficiency') || 'Water Efficiency'}
                        </p>
                        <p className="text-sm font-bold text-primary-700 mt-1">
                          {getText(lang, `irrigationHelp.${methodData.waterEfficiency}`) || 
                           methodData.waterEfficiency}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600 font-semibold">
                          {getText(lang, 'irrigationHelp.costLevel') || 'Setup Cost'}
                        </p>
                        <p className="text-sm font-bold text-warning-700 mt-1">
                          {getText(lang, `irrigationHelp.${methodData.costLevel}`) || 
                           methodData.costLevel}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600 font-semibold">
                          {getText(lang, 'irrigationHelp.maintenanceLevel') || 'Maintenance'}
                        </p>
                        <p className="text-sm font-bold text-info-700 mt-1">
                          {getText(lang, `irrigationHelp.${methodData.maintenanceLevel}`) || 
                           methodData.maintenanceLevel}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex gap-3 justify-end">
                    <button
                      onClick={onClose}
                      className="px-4 py-2 min-h-[44px] bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-primary-600"
                    >
                      {getText(lang, 'irrigationHelp.close') || 'Close'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
