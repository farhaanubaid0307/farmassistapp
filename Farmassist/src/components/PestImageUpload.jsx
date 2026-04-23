import { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { getText } from '../data/translations';
import { identifyPestFromImage } from '../services/geminiClient';
import { matchPestWithDatabase, sanitizeImageForUpload } from '../utils/aiHelpers';
import cropDatabase from '../data/cropDatabase';

/**
 * PestImageUpload Component
 * Modal for uploading plant images for pest/disease identification
 */
export default function PestImageUpload({
  isOpen,
  onClose,
  farm,
  cropName,
  growthStage,
  lang,
  onIdentificationComplete,
}) {
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [rateLimitWait, setRateLimitWait] = useState(0);
  const countdownIntervalRef = useRef(null);

  // Handle rate limit countdown
  useEffect(() => {
    if (rateLimitWait > 0) {
      countdownIntervalRef.current = setInterval(() => {
        setRateLimitWait(prev => {
          if (prev <= 1) {
            clearInterval(countdownIntervalRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
    };
  }, [rateLimitWait]);

  const handleImageSelect = async (file) => {
    if (!file) return;
    try {
      // Use centralized sanitizer/validator which returns base64 and mimeType
      const { base64, mimeType } = await sanitizeImageForUpload(file);
      const dataUrl = `data:${mimeType};base64,${base64}`;
      setImagePreview(dataUrl);
      setSelectedImage(file);
      setError('');
      setResult(null);
    } catch (err) {
      // Show friendly translated error if available
      setError(err.message || getText(lang, 'pestUpload.errorMessage'));
    }
  };

  const handleFileInput = e => {
    const file = e.target.files?.[0];
    if (file) handleImageSelect(file);
  };

  const handleDropZone = e => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file) handleImageSelect(file);
  };

  const handleAnalyze = async () => {
    if (!selectedImage || !cropName) return;

    // Check if rate limited
    if (rateLimitWait > 0) {
      setError(
        getText(lang, 'aiChat.rateLimitError')?.replace('{seconds}', rateLimitWait) ||
        `Rate limit reached. Please wait ${rateLimitWait} seconds.`
      );
      return;
    }

    setIsAnalyzing(true);
    setError('');

    try {
      // Sanitize and convert image
      const { base64, mimeType } = await sanitizeImageForUpload(selectedImage);

      // Call Gemini API
      const response = await identifyPestFromImage(
        base64,
        mimeType,
        cropName,
        growthStage
      );

      if (response.success && response.identification) {
        const identification = response.identification;

        // Try to match with database
        let databaseMatch = null;
        if (cropName && cropDatabase) {
          // Find crop key
          const cropKey = Object.keys(cropDatabase).find(
            key =>
              cropDatabase[key].name.toLowerCase() ===
              cropName.toLowerCase()
          );

          if (cropKey) {
            databaseMatch = matchPestWithDatabase(
              identification.name,
              cropKey
            );
          }
        }

        setResult({
          ...identification,
          databaseMatch,
          fileName: selectedImage.name,
          fileSize: (selectedImage.size / 1024).toFixed(1),
        });

        if (onIdentificationComplete) {
          onIdentificationComplete({
            ...identification,
            databaseMatch,
            fileName: selectedImage.name,
          });
        }
      } else if (response.rateLimited) {
        setRateLimitWait(response.waitSeconds);
        setError(
          getText(lang, 'aiChat.rateLimitError')?.replace('{seconds}', response.waitSeconds) ||
          `Rate limit reached. Please wait ${response.waitSeconds} seconds.`
        );
      } else {
        setError(response.error || getText(lang, 'pestUpload.errorMessage'));
      }
    } catch (err) {
      setError(err.message || getText(lang, 'pestUpload.errorMessage'));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setSelectedImage(null);
    setImagePreview('');
    setResult(null);
    setError('');
  };

  const handleClose = () => {
    handleReset();
    onClose();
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
            onClick={handleClose}
            className="fixed inset-0 bg-black/50 z-30"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 max-w-[calc(100vw-32px)] bg-white rounded-lg shadow-2xl z-40 max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="sticky top-0 bg-gradient-to-r from-primary-600 to-primary-700 text-white p-4 rounded-t-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">
                    {getText(lang, 'pestUpload.title')}
                  </h3>
                  <p className="text-sm opacity-90">
                    {getText(lang, 'pestUpload.subtitle')}
                  </p>
                </div>
                <button
                  onClick={handleClose}
                  className="text-white hover:bg-white/20 rounded-full p-2 transition-colors"
                  aria-label="Close"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {/* Upload Section */}
              {!imagePreview && !result && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-3"
                >
                  {/* Dropzone */}
                  <div
                    onDrop={handleDropZone}
                    onDragOver={e => e.preventDefault()}
                    className="border-2 border-dashed border-primary-300 rounded-lg p-6 text-center cursor-pointer hover:bg-primary-50 transition-colors"
                    onClick={() => document.getElementById('imageInput')?.click()}
                  >
                    <p className="text-3xl mb-2">📷</p>
                    <p className="text-sm font-semibold text-gray-700">
                      {getText(lang, 'pestUpload.uploadButton')}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {getText(lang, 'pestUpload.dragDropHint')}
                    </p>
                    <input
                      id="imageInput"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileInput}
                      className="hidden"
                    />
                  </div>

                  {/* Camera button for mobile */}
                  <button
                    onClick={() => {
                      const input = document.createElement('input');
                      input.type = 'file';
                      input.accept = 'image/*';
                      input.capture = 'environment';
                      input.onchange = e => {
                        const file = e.target.files?.[0];
                        if (file) handleImageSelect(file);
                      };
                      input.click();
                    }}
                    className="w-full border border-primary-300 bg-white text-primary-600 rounded-lg py-3 font-semibold text-sm hover:bg-primary-50 transition-colors min-h-[44px]"
                  >
                    📸 {getText(lang, 'pestUpload.takePhoto')}
                  </button>
                </motion.div>
              )}

              {/* Preview Section */}
              {imagePreview && !result && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-3"
                >
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full h-48 object-cover rounded-lg"
                  />
                  <p className="text-xs text-gray-600">
                    {selectedImage?.name} (
                    {(selectedImage?.size / 1024).toFixed(1)}KB)
                  </p>

                  <div className="flex gap-2">
                    <button
                      onClick={handleReset}
                      className="flex-1 border border-gray-300 bg-white text-gray-700 rounded-lg py-2 font-semibold text-sm hover:bg-gray-50 transition-colors min-h-[44px]"
                    >
                      {getText(lang, 'pestUpload.changeImage')}
                    </button>
                    <button
                      onClick={handleAnalyze}
                      disabled={isAnalyzing || rateLimitWait > 0}
                      className="flex-1 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-300 text-white rounded-lg py-2 font-semibold text-sm transition-colors min-h-[44px]"
                    >
                      {isAnalyzing
                        ? getText(lang, 'pestUpload.analyzing')
                        : getText(lang, 'pestUpload.analyzeButton')}
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Loading State */}
              {isAnalyzing && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-8"
                >
                  <div className="flex justify-center mb-4">
                    <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
                  </div>
                  <p className="text-sm text-gray-600">
                    {getText(lang, 'pestUpload.analyzing')}
                  </p>
                </motion.div>
              )}

              {/* Results Section */}
              {result && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-4"
                >
                  <img
                    src={imagePreview}
                    alt="Analyzed"
                    className="w-full h-40 object-cover rounded-lg"
                  />

                  <div className="bg-info-50 border border-info-300 rounded-lg p-4 space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-gray-600 uppercase">
                        {getText(lang, 'pestUpload.identified')}
                      </p>
                      <p className="text-lg font-bold text-primary-700">
                        {result.name}
                      </p>
                    </div>

                    {result.confidence && (
                      <div>
                        <p className="text-xs font-semibold text-gray-600 uppercase">
                          {getText(lang, 'pestUpload.confidence')}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex-1 bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-primary-600 h-2 rounded-full transition-all"
                              style={{
                                width: `${Math.min(100, (parseFloat(result.confidence) || 0) * 100)}%`,
                              }}
                            />
                          </div>
                          <span className="text-sm font-semibold text-primary-700">
                            {Math.round(parseFloat(result.confidence) * 100)}%
                          </span>
                        </div>
                      </div>
                    )}

                    {result.description && (
                      <div>
                        <p className="text-xs font-semibold text-gray-600 uppercase mb-1">
                          {getText(lang, 'pestUpload.description')}
                        </p>
                        <p className="text-sm text-gray-700">
                          {result.description}
                        </p>
                      </div>
                    )}

                    {result.recommendations && (
                      <div>
                        <p className="text-xs font-semibold text-gray-600 uppercase mb-2">
                          {getText(lang, 'pestUpload.recommendations')}
                        </p>
                        <ul className="space-y-1">
                          {(Array.isArray(result.recommendations)
                            ? result.recommendations
                            : [result.recommendations]
                          ).map((rec, idx) => (
                            <li
                              key={idx}
                              className="text-sm text-gray-700 flex gap-2"
                            >
                              <span className="text-primary-600">•</span>
                              <span>{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {result.databaseMatch && (
                      <div className="bg-white rounded p-2 border border-primary-200">
                        <p className="text-xs font-semibold text-primary-700">
                          {getText(lang, 'pestUpload.matched')}
                        </p>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={handleReset}
                    className="w-full bg-primary-600 hover:bg-primary-700 text-white rounded-lg py-2 font-semibold text-sm transition-colors min-h-[44px]"
                  >
                    {getText(lang, 'pestUpload.tryAnother')}
                  </button>
                </motion.div>
              )}

              {/* Rate Limit Countdown Banner */}
              {rateLimitWait > 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-warning-50 border border-warning-300 rounded-lg p-3"
                >
                  <p className="text-sm text-warning-700">
                    ⏱️ Please wait {rateLimitWait} seconds before trying again
                  </p>
                </motion.div>
              )}

              {/* Error Banner */}
              {error && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-red-50 border border-red-200 rounded-lg p-3"
                >
                  <p className="text-sm text-red-700">{error}</p>
                  <button
                    onClick={() => setError('')}
                    className="text-sm text-red-600 hover:text-red-800 font-semibold mt-2"
                  >
                    {getText(lang, 'pestUpload.retry')}
                  </button>
                </motion.div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
