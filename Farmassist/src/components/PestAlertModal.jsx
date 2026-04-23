import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { getText } from "../data/translations";
import { getPestIcon, getDiseaseIcon } from "../utils/pestHelpers";

export default function PestAlertModal({
  isOpen,
  onClose,
  pests = [],
  diseases = [],
  growthStage = '',
  cropName = '',
  lang = 'english',
  setPage = null
}) {
  const [expandedItems, setExpandedItems] = useState({});

  // Handle Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  // Handle backdrop click
  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleViewFullGuide = () => {
    if (setPage) setPage('crop-detail');
    onClose();
  };

  const toggleExpanded = (itemId) => {
    setExpandedItems(prev => ({
      ...prev,
      [itemId]: !prev[itemId]
    }));
  };

  const hasContent = (pests && pests.length > 0) || (diseases && diseases.length > 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end sm:items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="bg-white rounded-t-lg sm:rounded-lg w-full sm:max-w-2xl max-h-[90vh] sm:max-h-[85vh] m-4 sm:m-0 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="border-b border-gray-200 p-3 sm:p-4 md:p-6">
              <div className="flex items-start justify-between gap-2 mb-2">
                <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-800">
                  {getText(lang, 'pestAlert.title')}
                </h2>
                <button
                  onClick={onClose}
                  className="text-gray-500 hover:text-gray-700"
                  aria-label="Close"
                >
                  ✕
                </button>
              </div>
              <p className="text-xs sm:text-sm text-gray-600">
                {getText(lang, 'pestAlert.subtitle')
                  .replace('{crop}', cropName || '')
                  .replace('{stage}', growthStage || '')}
              </p>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 space-y-6">
              {/* Pests Section */}
              {pests && pests.length > 0 && (
                <div>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-800 mb-3">
                    {getText(lang, 'cropDetail.commonPests')}
                  </h3>
                  <div className="space-y-3">
                    {pests.map((pest) => {
                      const isExpanded = !!expandedItems[pest.id];
                      return (
                        <div key={pest.id} className="bg-gray-50 rounded-lg p-2 sm:p-3 border border-gray-200">
                          <div className="flex items-start gap-3">
                            <span className="text-xl mt-1 flex-shrink-0" aria-hidden="true">{getPestIcon(pest.id)}</span>
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <h4 className="font-semibold text-gray-800">{pest.name}</h4>
                                <button
                                  onClick={() => toggleExpanded(pest.id)}
                                  className="text-xs text-gray-600"
                                >
                                  {isExpanded ? '▼' : '▶'}
                                </button>
                              </div>
                              <p className="text-sm text-gray-600 mt-1">{pest.description}</p>
                              <div className="mt-2 flex flex-wrap gap-2">
                                <span className="badge-success badge-sm">
                                  🌿 {pest.organic}
                                </span>
                                <span className="badge-warning badge-sm">
                                  🧪 {pest.chemical}
                                </span>
                              </div>

                              {/* Expandable Image & Prevention Tips */}
                              <AnimatePresence>
                                {isExpanded && (
                                  <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="mt-3 space-y-2"
                                  >
                                    {pest.imageUrl && (
                                      <img
                                        src={pest.imageUrl}
                                        alt={`${pest.name} pest identification`}
                                        className="w-full h-24 object-cover rounded border border-warning-200"
                                      />
                                    )}
                                    {pest.preventionTips && pest.preventionTips.length > 0 && (
                                      <div className="p-2 bg-warning-50 rounded text-xs">
                                        <strong className="text-warning-900">{getText(lang, 'cropDetail.identification')}:</strong>
                                        <ul className="text-gray-700 ml-4 mt-1 space-y-1">
                                          {pest.preventionTips.map((tip, j) => (
                                            <li key={j} className="list-disc">{tip}</li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Diseases Section */}
              {diseases && diseases.length > 0 && (
                <div>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-800 mb-3">
                    {getText(lang, 'cropDetail.commonDiseases')}
                  </h3>
                  <div className="space-y-3">
                    {diseases.map((disease) => {
                      const isExpanded = !!expandedItems[disease.id];
                      return (
                        <div key={disease.id} className="bg-gray-50 rounded-lg p-2 sm:p-3 border border-gray-200">
                          <div className="flex items-start gap-3">
                            <span className="text-xl mt-1 flex-shrink-0" aria-hidden="true">{getDiseaseIcon(disease.id)}</span>
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <h4 className="font-semibold text-gray-800">{disease.name}</h4>
                                <button
                                  onClick={() => toggleExpanded(disease.id)}
                                  className="text-xs text-gray-600"
                                >
                                  {isExpanded ? '▼' : '▶'}
                                </button>
                              </div>
                              <div className="mt-2">
                                <p className="text-sm text-gray-600">
                                  <span className="font-semibold">🩺 {getText(lang, 'cropDetail.symptoms')}:</span> {disease.symptoms}
                                </p>
                                <p className="text-sm text-gray-600 mt-1">
                                  <span className="font-semibold">🛡️ {getText(lang, 'cropDetail.prevention')}:</span> {disease.prevention}
                                </p>
                              </div>

                              {/* Expandable Image & Prevention Tips */}
                              <AnimatePresence>
                                {isExpanded && (
                                  <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="mt-3 space-y-2"
                                  >
                                    {disease.imageUrl && (
                                      <img
                                        src={disease.imageUrl}
                                        alt={`${disease.name} disease identification`}
                                        className="w-full h-24 object-cover rounded border border-info-200"
                                      />
                                    )}
                                    {disease.preventionTips && disease.preventionTips.length > 0 && (
                                      <div className="p-2 bg-info-50 rounded text-xs">
                                        <strong className="text-info-900">{getText(lang, 'cropDetail.prevention')}:</strong>
                                        <ul className="text-gray-700 ml-4 mt-1 space-y-1">
                                          {disease.preventionTips.map((tip, j) => (
                                            <li key={j} className="list-disc">{tip}</li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {!pests?.length && !diseases?.length && (
                <p className="text-xs sm:text-sm text-gray-600">
                  {getText(lang, 'pestAlert.noPests')}
                </p>
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-gray-200 p-3 sm:p-4 md:p-6 flex flex-col gap-2 sm:flex-row sm:gap-3 bg-gray-50">
              <button
                onClick={onClose}
                className="w-full sm:w-auto px-4 py-3 min-h-[44px] bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition font-semibold text-sm sm:text-base"
              >
                {getText(lang, 'pestAlert.close')}
              </button>
              <button
                onClick={() => { setPage('crop-detail'); onClose(); }}
                className="w-full sm:w-auto px-4 py-3 min-h-[44px] bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-semibold text-sm sm:text-base"
              >
                {getText(lang, 'pestAlert.viewFullGuide')}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
