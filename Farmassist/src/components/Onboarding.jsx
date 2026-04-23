import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { getText } from '../data/translations';
import crops from '../data/cropDatabase';
import calc from '../utils/calculations';
import { saveFarmDataLocal } from '../services/storageService.js';
import PHVideoModal from './PHVideoModal';
import IrrigationHelpModal from './IrrigationHelpModal';
import LinkPreviewCard from './LinkPreviewCard';
import { linkPreviewData } from '../data/linkPreviewData';
import { irrigationMethods } from '../data/irrigationMethods';
import soilTypes from '../data/soilTypes.js';
import labourOptions from '../data/labourOptions.js';
import { recommendCrops } from '../utils/cropRecommendation';
import { fetchBengaluruAverageWeather, getCachedBengaluruWeather, fetchLocationWeather } from '../services/weatherAgent';

export default function Onboarding({
  page,
  setPage,
  farm,
  setFarm,
  lang = 'english',
  OPENWEATHER_API_KEY,
  updateField,
  selectedCrops,
  setSelectedCrops,
  addCropToSelection,
  handleUseLocation,
  geoLoading,
  locationButtonText
}) {
  const steps = [
    'init-area', 'init-region', 'init-ph', 'init-soil', 'init-irrigation', 'init-labour',
    'init-crop-choice', 'init-crop-recommend', 'init-crop-select', 'init-crop-details', 'init-crop-treatment',
    'init-crop-planting', 'init-crop-confirm'
  ];

  const index = steps.indexOf(page);
  const total = steps.length;
  const progress = index >= 0 ? ((index + 1) / total) * 100 : 0;

  const [soilTexture, setSoilTexture] = useState({
    isRocky: null,
    isSoft: null,
    holdsWater: null,
    soilColor: null,
    drainageSpeed: null,
    soilDepth: null,
  });
  const [knowsSoilType, setKnowsSoilType] = useState(null);
  const [cropTreatment, setCropTreatment] = useState({});
  const [autoDetect, setAutoDetect] = useState(null);
  const [livePreview, setLivePreview] = useState(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionError, setDetectionError] = useState('');
  const [direction, setDirection] = useState('forward');
  const [isNavigating, setIsNavigating] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [showPHVideo, setShowPHVideo] = useState(false);
  const [showIrrigationHelp, setShowIrrigationHelp] = useState(false);
  const [selectedIrrigationForHelp, setSelectedIrrigationForHelp] = useState(null);
  const [selectedLabour, setSelectedLabour] = useState(farm?.labour?.type || '');
  const [labourHours, setLabourHours] = useState(farm?.labour?.hoursPerDay || '');
  const [daysPerWeek, setDaysPerWeek] = useState(farm?.labour?.daysPerWeek || '');
  const [isSavingFarm, setIsSavingFarm] = useState(false);
  const [farmSaveError, setFarmSaveError] = useState('');
  const [recommendedCrops, setRecommendedCrops] = useState([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);
  const [recommendationError, setRecommendationError] = useState('');
  const [recommendationErrorType, setRecommendationErrorType] = useState('');
  const [showRecommendations, setShowRecommendations] = useState(false);
  const [expandedTreatments, setExpandedTreatments] = useState({});
  const [detectionApplied, setDetectionApplied] = useState(false);
  const [isAutoRecommended, setIsAutoRecommended] = useState(false);
  const [hoveredLink, setHoveredLink] = useState(null);
  const [hoverCardPosition, setHoverCardPosition] = useState({ x: 0, y: 0 });
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const countdownIntervalRef = useRef(null);
  const hoverTimeoutRef = useRef(null);
  const pendingCropAdditionRef = useRef(null);
  const livePreviewTimeoutRef = useRef(null);
  const retryCountRef = useRef(0);
  const MAX_RETRIES = 3;

  const slideVariants = {
    forwardEnter: { x: 50, opacity: 0 },
    forwardExit: { x: -50, opacity: 0 },
    backwardEnter: { x: -50, opacity: 0 },
    backwardExit: { x: 50, opacity: 0 },
    center: { x: 0, opacity: 1 },
  };

  const getVariants = () => {
    return {
      initial: direction === 'forward' ? slideVariants.forwardEnter : slideVariants.backwardEnter,
      animate: slideVariants.center,
      exit: direction === 'forward' ? slideVariants.forwardExit : slideVariants.backwardExit,
      transition: { duration: 0.35, ease: 'easeInOut' }
    };
  };

  // Migration logic: handle legacy string labour values
  useEffect(() => {
    if (farm?.labour && typeof farm.labour === 'string') {
      // Migrate legacy string to new structure
      const migratedLabour = {
        type: 'familyOnly', // Default to family only for legacy strings
        hoursPerDay: null,
        daysPerWeek: null,
        timestamp: Date.now()
      };
      updateField('labour', migratedLabour);
      setSelectedLabour('familyOnly');
      setLabourHours('');
      setDaysPerWeek('');
    } else if (farm?.labour && typeof farm.labour === 'object') {
      // Initialize state from structured labour data
      setSelectedLabour(farm.labour.type || '');
      setLabourHours(farm.labour.hoursPerDay || '');
      setDaysPerWeek(farm.labour.daysPerWeek || '');
    }
  }, [farm?.labour, updateField]);

  // Sync labour hours and days to farm.labour whenever they change
  useEffect(() => {
    if (selectedLabour === 'hiredDaily') {
      const labourObject = {
        type: selectedLabour,
        hoursPerDay: labourHours ? parseFloat(labourHours) : null,
        daysPerWeek: daysPerWeek ? parseFloat(daysPerWeek) : null,
        timestamp: Date.now()
      };
      updateField('labour', labourObject);
    }
  }, [labourHours, daysPerWeek, selectedLabour, updateField]);

  // Live preview effect with debounce
  useEffect(() => {
    if (knowsSoilType !== false) {
      setLivePreview(null);
      return;
    }

    // Clear any existing timeout
    if (livePreviewTimeoutRef.current) {
      clearTimeout(livePreviewTimeoutRef.current);
    }

    // Set debounced preview update (300ms)
    livePreviewTimeoutRef.current = setTimeout(() => {
      try {
        // Validate inputs
        const validation = calc.validateDetectionInputs(farm.ph, soilTexture);
        
        if (!validation.hasValidInput) {
          setLivePreview(null);
          return;
        }

        // Calculate live preview
        const result = calc.suggestSoilTypeEnhanced(farm.ph, soilTexture);
        
        if (result && result.suggestion) {
          setLivePreview(result);
          console.log('[Onboarding] Live preview updated:', result.suggestion);
        } else {
          setLivePreview(null);
        }
      } catch (err) {
        console.error('[Onboarding] Live preview error:', err);
        setLivePreview(null);
      }
    }, 300);

    // Cleanup
    return () => {
      if (livePreviewTimeoutRef.current) {
        clearTimeout(livePreviewTimeoutRef.current);
      }
    };
  }, [soilTexture, farm.ph, knowsSoilType]);

  // Unified navigation handler with validation
  const handleNavigation = useCallback((targetPage, skipValidation = false) => {
    if (isNavigating) return;

    const targetIndex = steps.indexOf(targetPage);
    const currentIndex = index;

    const newDirection = targetIndex > currentIndex ? 'forward' : 'backward';
    setDirection(newDirection);

    if (!skipValidation && newDirection === 'forward') {
      let error = '';

      if (page === 'init-area' && (!farm.area || Number(farm.area) <= 0)) {
        error = getText(lang, 'validation.areaRequired') || 'Please enter a valid farm area';
      } else if (page === 'init-region' && !farm.region) {
        error = getText(lang, 'validation.regionRequired') || 'Please enter your region';
      } else if (page === 'init-ph' && (!farm.ph || Number(farm.ph) < 0 || Number(farm.ph) > 14)) {
        error = getText(lang, 'validation.phRequired') || 'Please enter a valid pH between 0-14';
      } else if (page === 'init-soil') {
        // NEW: Check if user has made a choice about knowing soil type
        if (knowsSoilType === null) {
          error = getText(lang, 'validation.soilChoiceRequired') || 'Please choose whether you know your soil type or need help detecting it';
        } else if (!farm.soilType) {
          error = getText(lang, 'validation.soilRequired') || 'Please select a soil type';
        }
      } else if (page === 'init-irrigation' && !farm.irrigation) {
        error = getText(lang, 'validation.irrigationRequired') || 'Please select an irrigation method';
      } else if (page === 'init-labour' ) {
        if (!selectedLabour) {
          error = getText(lang, 'validation.labourRequired') || 'Please select a labour availability option';
        } else if (selectedLabour === 'hiredDaily' && (!labourHours || !daysPerWeek)) {
          error = getText(lang, 'validation.labourDetailsRequired') || 'Please provide labour hours and days per week';
        }
      } else if (page === 'init-crop-select' && selectedCrops.length === 0) {
        error = getText(lang, 'validation.cropsRequired') || 'Please select at least one crop';
      } else if (page === 'init-crop-details' && selectedCrops.some(c => !c.area || Number(c.area) <= 0 || !c.plantedDate)) {
        error = getText(lang, 'validation.cropDetailsRequired') || 'Please fill in all crop details';
      }

      if (error) {
        setValidationError(error);
        setTimeout(() => setValidationError(''), 3000);
        return;
      }
    }

    // Forward navigation: go to treatment for all crops (manual or recommended)
    if (newDirection === 'forward' && page === 'init-crop-details') {
      setValidationError('');
      setIsNavigating(true);
      setPage('init-crop-treatment');
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setIsNavigating(false);
      }, 350);
      return;
    }

    // Backward navigation from planting: go to treatment for all crops
    if (newDirection === 'backward' && page === 'init-crop-planting') {
      setValidationError('');
      setIsNavigating(true);
      setPage('init-crop-treatment');
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setIsNavigating(false);
      }, 350);
      return;
    }

    // Backward navigation from treatment: go to crop details
    if (newDirection === 'backward' && page === 'init-crop-treatment') {
      setValidationError('');
      setIsNavigating(true);
      setPage('init-crop-details');
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setIsNavigating(false);
      }, 350);
      return;
    }

    // Forward navigation: treatment to planting
    if (newDirection === 'forward' && page === 'init-crop-treatment') {
      setValidationError('');
      setIsNavigating(true);
      setPage('init-crop-planting');
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setIsNavigating(false);
      }, 350);
      return;
    }

    setValidationError('');
    setIsNavigating(true);

    setPage(targetPage);
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setIsNavigating(false);
    }, 350);
  }, [isNavigating, index, page, farm, selectedCrops, steps, setPage, lang, knowsSoilType, selectedLabour, labourHours, daysPerWeek, isAutoRecommended]);

  // Consolidated keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Guard: Don't intercept keyboard events from form inputs
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        // Allow form fields to handle their own keyboard events
        // But still handle Escape for modal closing
        if (e.key === 'Escape') {
          if (showPHVideo) {
            setShowPHVideo(false);
            return;
          }
          if (showIrrigationHelp) {
            setShowIrrigationHelp(false);
            return;
          }
        }
        // Don't intercept other keys in form fields (Enter, etc.)
        return;
      }

      if (e.key === 'Escape' && showPHVideo) {
        setShowPHVideo(false);
        return;
      }

      // NEW: Handle irrigation help modal
      if (e.key === 'Escape' && showIrrigationHelp) {
        setShowIrrigationHelp(false);
        return;
      }

      if (showPHVideo || showIrrigationHelp) {
        return;
      }

      if (e.key === 'Enter' && index >= 0 && index < steps.length - 1) {
        const nextIdx = Math.min(steps.length - 1, index + 1);
        handleNavigation(steps[nextIdx]);
      } else if (e.key === 'Escape' && index > 0) {
        const prevIdx = Math.max(0, index - 1);
        handleNavigation(steps[prevIdx], true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [index, handleNavigation, steps, showPHVideo, showIrrigationHelp]);

  const removeCropFromSelection = (id) => {
    setSelectedCrops(selectedCrops.filter(c => c.id !== id));
  };

  const updateCropDetail = (cropId, field, value) => {
    setSelectedCrops(selectedCrops.map(c => c.id === cropId ? { ...c, [field]: value } : c));
  };

  const updateCropTreatment = (cropId, value) => {
    setCropTreatment({ ...cropTreatment, [cropId]: value });
    setSelectedCrops(selectedCrops.map(c => c.id === cropId ? { ...c, treatmentCompleted: value } : c));
  };

  const getStepTitle = () => {
    const titleMap = {
      'init-area': 'onboarding.area',
      'init-region': 'onboarding.region',
      'init-ph': 'onboarding.ph',
      'init-soil': 'onboarding.soilType',
      'init-irrigation': 'onboarding.irrigation',
      'init-labour': 'onboarding.labour',
      'init-crop-choice': 'onboarding.selectedCrops',
      'init-crop-recommend': 'onboarding.recommendCrops',
      'init-crop-select': 'onboarding.selectedCrops',
      'init-crop-details': 'onboarding.cropDetails',
      'init-crop-treatment': 'onboarding.treatmentForAllCrops',
      'init-crop-planting': 'onboarding.plantingInstructionsForAll',
      'init-crop-confirm': 'onboarding.confirmAllCrops'
    };
    return titleMap[page] || 'onboarding.title';
  };

  const renderAreaStep = () => {
    const conversionText = (() => {
      if (!farm.area) return '';
      
      const currentUnit = farm.unit || 'acre';
      
      if (currentUnit === 'acre' || currentUnit === 'hectare') {
        const toUnit = currentUnit === 'acre' ? 'hectare' : 'acre';
        const converted = calc.convertArea(farm.area, currentUnit, toUnit);
        return `≈ ${converted} ${getText(lang, `units.${toUnit}`)}`;
      }
      
      const inAcres = calc.convertArea(farm.area, currentUnit, 'acre');
      const inHectares = calc.convertArea(farm.area, currentUnit, 'hectare');
      return `≈ ${inAcres} ${getText(lang, 'units.acre')} (${inHectares} ${getText(lang, 'units.hectare')})`;
    })();

    return (
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-gray-800">
          {getText(lang, 'onboarding.area') || 'Farm Area'}
        </h2>
        
        <div className="grid grid-cols-2 gap-4">
          <input
            type="number"
            value={farm.area || ''}
            onChange={(e) => updateField('area', e.target.value ? parseFloat(e.target.value) : null)}
            placeholder="Enter area"
            className="border p-3 rounded-lg min-h-[44px]"
          />
          
          <select
            value={farm.unit || 'acre'}
            onChange={(e) => updateField('unit', e.target.value)}
            className="border p-3 rounded-lg min-h-[44px]"
          >
            <option value="acre">{getText(lang, 'units.acre')}</option>
            <option value="hectare">{getText(lang, 'units.hectare')}</option>
            <option value="bigha">{getText(lang, 'units.bigha')}</option>
            <option value="guntha">{getText(lang, 'units.guntha')}</option>
            <option value="kani">{getText(lang, 'units.kani')}</option>
            <option value="cent">{getText(lang, 'units.cent')}</option>
          </select>
        </div>

        {conversionText && (
          <p className="text-xs text-gray-500 mt-2">
            {getText(lang, 'onboarding.conversion')}: {conversionText}
          </p>
        )}
      </div>
    );
  };

  const renderPHStep = () => {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-gray-800">
          {getText(lang, 'onboarding.ph') || 'Soil pH Level'}
        </h2>
        
        <p className="text-sm text-gray-600">
          {getText(lang, 'onboarding.phDescription')}
        </p>

        <input
          type="number"
          step="0.1"
          min="0"
          max="14"
          value={farm.ph || ''}
          onChange={(e) => updateField('ph', e.target.value ? parseFloat(e.target.value) : null)}
          placeholder="pH value (0-14)"
          className="w-full border p-3 rounded-lg min-h-[44px]"
        />

        <button
          onClick={() => setShowPHVideo(true)}
          className="w-full px-4 py-3 min-h-[44px] bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-semibold text-sm"
        >
          {getText(lang, 'onboarding.howToCheckPH') || 'How to check pH?'}
        </button>
      </div>
    );
  };

  const renderSoilStep = () => {
    const handleTextureChange = (field, value) => {
      setSoilTexture(prev => ({ ...prev, [field]: value }));
      setDetectionError('');
    };

    const handleAutoDetect = () => {
      // Pre-validation: Check pH validity
      if (farm.ph !== null && farm.ph !== undefined && farm.ph !== '') {
        if (!Number.isFinite(Number(farm.ph))) {
          setDetectionError(getText(lang, 'validation.phInvalid') || 'Please enter a valid pH number');
          console.error('[Soil Detection] Pre-validation failed: pH is not a valid number');
          return;
        }
        if (Number(farm.ph) < 0 || Number(farm.ph) > 14) {
          setDetectionError(getText(lang, 'validation.phOutOfRange') || 'pH must be between 0 and 14');
          console.error('[Soil Detection] Pre-validation failed: pH out of range (0-14)');
          return;
        }
      }

      // Pre-validation: Check soilTexture object structure
      if (typeof soilTexture !== 'object' || soilTexture === null) {
        setDetectionError(getText(lang, 'validation.soilTextureInvalid') || 'Invalid soil texture data. Please try again.');
        console.error('[Soil Detection] Pre-validation failed: soilTexture is not a valid object');
        return;
      }

      // Check that soilTexture has expected properties
      const hasTextureData = soilTexture.isRocky !== null || soilTexture.isSoft !== null || 
                            soilTexture.holdsWater !== null || soilTexture.soilColor !== null || 
                            soilTexture.drainageSpeed !== null || soilTexture.soilDepth !== null;
      
      if (!hasTextureData && (farm.ph === null || farm.ph === undefined)) {
        setDetectionError(getText(lang, 'onboarding.soilTexture.needDataError') || 'Please enter soil pH or answer at least one texture question');
        console.error('[Soil Detection] Pre-validation failed: No valid texture data and no pH provided');
        return;
      }

      setIsDetecting(true);
      setDetectionError('');

      console.log('[Soil Detection] Starting detection with pH:', farm.ph, 'texture:', soilTexture);

      try {
        let result;
        try {
          result = calc.suggestSoilTypeEnhanced(farm.ph, soilTexture);
          console.log('[Soil Detection] Detection successful:', result);
        } catch (calcErr) {
          console.error('[Soil Detection] Error during calculation:', calcErr);
          console.error('[Soil Detection] Stack trace:', calcErr.stack);
          throw new Error('calculationFailed');
        }

        if (!result) {
          console.error('[Soil Detection] Detection returned null/undefined result');
          throw new Error('nullResult');
        }

        // Try to update state
        try {
          setAutoDetect(result);
          updateField('soilType', result.suggestion);
          updateField('soil', result.suggestion);
          console.log('[Soil Detection] State updated successfully with suggestion:', result.suggestion);
        } catch (stateErr) {
          console.error('[Soil Detection] Error updating state:', stateErr);
          console.error('[Soil Detection] Stack trace:', stateErr.stack);
          throw new Error('stateUpdateFailed');
        }
      } catch (err) {
        console.error('[Soil Detection] Detection error:', err);
        console.error('[Soil Detection] Stack trace:', err.stack);
        
        // Determine error type and set appropriate message
        let errorMessage;
        if (err.message === 'stateUpdateFailed') {
          errorMessage = getText(lang, 'validation.soilDetectionStateError') || 'Error saving detection result. Please try again.';
        } else if (err.message === 'calculationFailed' || err.message === 'nullResult') {
          errorMessage = getText(lang, 'validation.soilDetectionFailed') || 'Error detecting soil type. Please check your inputs and try again.';
        } else {
          errorMessage = getText(lang, 'validation.soilDetectionFailed') || 'Error detecting soil type. Please check your inputs and try again.';
        }
        
        setDetectionError(errorMessage);
        setAutoDetect(null);
      } finally {
        setIsDetecting(false);
      }
    };

    const applyDetectedType = () => {
      if (autoDetect && autoDetect.suggestion && autoDetect.suggestion !== 'unknown') {
        updateField('soilType', autoDetect.suggestion);
        updateField('soil', autoDetect.suggestion);
        setDetectionApplied(true);
        console.log(`[Soil Detection] Applied detected soil type: ${autoDetect.suggestion}`);
      } else {
        console.warn('[Soil Detection] Cannot apply - no valid detection result');
      }
    };

    const renderTextureQuestion = (questionKey, icon = '') => {
      const label = getText(lang, `onboarding.soilTexture.${questionKey}`);
      return (
        <div className="space-y-2">
          <label className="text-xs sm:text-sm font-semibold text-gray-700">
            {icon} {label}
          </label>
          <div className="space-y-2">
            {['yes', 'no'].map(option => (
              <button
                key={option}
                onClick={() => setSoilTexture({...soilTexture, [questionKey]: option === 'yes'})}
                className={`w-full px-4 py-2 min-h-[44px] rounded-lg border-2 transition font-semibold text-xs sm:text-sm ${
                  soilTexture[questionKey] === (option === 'yes')
                    ? 'border-primary-500 bg-primary-100'
                    : 'border-gray-300 bg-white hover:bg-gray-50'
                }`}
              >
                {getText(lang, `common.${option}`)}
              </button>
            ))}
          </div>
          <button
            onClick={() => setSoilTexture({...soilTexture, [questionKey]: null})}
            className={`w-full px-4 py-2 min-h-[44px] rounded-lg border-2 transition font-semibold text-xs sm:text-sm ${
              soilTexture[questionKey] === null
                ? 'border-primary-500 bg-primary-100'
                : 'border-gray-300 bg-white hover:bg-gray-50'
            }`}
          >
            {getText(lang, 'common.notSure')}
          </button>
        </div>
      );
    };

    const renderColorQuestion = () => {
      const colors = ['red', 'black', 'brown', 'white', 'gray'];
      return (
        <div className="space-y-2">
          <label className="text-xs sm:text-sm font-semibold text-gray-700">
            🎨 {getText(lang, 'onboarding.soilTexture.soilColor')}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {colors.map(color => (
              <button
                key={color}
                onClick={() => setSoilTexture({...soilTexture, soilColor: color})}
                className={`px-3 py-2 min-h-[44px] rounded-lg border-2 transition font-semibold text-xs sm:text-sm ${
                  soilTexture.soilColor === color
                    ? `border-${color === 'red' ? 'red' : color === 'black' ? 'gray' : color === 'brown' ? 'amber' : color === 'white' ? 'slate' : 'blue'}-500 bg-${color === 'red' ? 'red' : color === 'black' ? 'gray' : color === 'brown' ? 'amber' : color === 'white' ? 'slate' : 'blue'}-100`
                    : 'border-gray-300 bg-white hover:bg-gray-50'
                }`}
              >
                {getText(lang, `onboarding.soilTexture.soilColor${color.charAt(0).toUpperCase() + color.slice(1)}`)}
              </button>
            ))}
            <button
              onClick={() => setSoilTexture({...soilTexture, soilColor: null})}
              className={`px-3 py-2 min-h-[44px] rounded-lg border-2 transition font-semibold text-xs sm:text-sm ${
                soilTexture.soilColor === null
                  ? 'border-primary-500 bg-primary-100'
                  : 'border-gray-300 bg-white hover:bg-gray-50'
              }`}
            >
              {getText(lang, 'common.notSure')}
            </button>
          </div>
        </div>
      );
    };

    const renderDrainageQuestion = () => {
      const options = ['fast', 'medium', 'slow'];
      return (
        <div className="space-y-2">
          <label className="text-xs sm:text-sm font-semibold text-gray-700">
            💧 {getText(lang, 'onboarding.soilTexture.drainageSpeed')}
          </label>
          <div className="flex flex-wrap gap-2">
            {options.map(option => (
              <button
                key={option}
                onClick={() => setSoilTexture({...soilTexture, drainageSpeed: option})}
                className={`px-3 py-2 min-h-[44px] rounded-lg border-2 transition font-semibold text-xs sm:text-sm flex-1 min-w-[120px] ${
                  soilTexture.drainageSpeed === option
                    ? 'border-primary-500 bg-primary-100'
                    : 'border-gray-300 bg-white hover:bg-gray-50'
                }`}
              >
                {getText(lang, `onboarding.soilTexture.drainage${option.charAt(0).toUpperCase() + option.slice(1)}`)}
              </button>
            ))}
          </div>
          <div>
            <button
              onClick={() => setSoilTexture({...soilTexture, drainageSpeed: null})}
              className={`px-3 py-2 min-h-[44px] rounded-lg border-2 transition font-semibold text-xs sm:text-sm w-full ${
                soilTexture.drainageSpeed === null
                  ? 'border-primary-500 bg-primary-100'
                  : 'border-gray-300 bg-white hover:bg-gray-50'
              }`}
            >
              {getText(lang, 'common.notSure')}
            </button>
          </div>
        </div>
      );
    };

    const renderDepthQuestion = () => {
      return (
        <div className="space-y-2">
          <label className="text-xs sm:text-sm font-semibold text-gray-700">
            📏 {getText(lang, 'onboarding.soilTexture.soilDepth')}
          </label>
          <div className="space-y-2">
            {['shallow', 'deep'].map(depth => (
              <button
                key={depth}
                onClick={() => setSoilTexture({...soilTexture, soilDepth: depth})}
                className={`w-full px-4 py-2 min-h-[44px] rounded-lg border-2 transition font-semibold text-xs sm:text-sm ${
                  soilTexture.soilDepth === depth
                    ? 'border-primary-500 bg-primary-100'
                    : 'border-gray-300 bg-white hover:bg-gray-50'
                }`}
              >
                {getText(lang, `onboarding.soilTexture.depth${depth.charAt(0).toUpperCase() + depth.slice(1)}`)}
              </button>
            ))}
            <button
              onClick={() => setSoilTexture({...soilTexture, soilDepth: null})}
              className={`w-full px-4 py-2 min-h-[44px] rounded-lg border-2 transition font-semibold text-xs sm:text-sm ${
                soilTexture.soilDepth === null
                  ? 'border-primary-500 bg-primary-100'
                  : 'border-gray-300 bg-white hover:bg-gray-50'
              }`}
            >
              {getText(lang, 'common.notSure')}
            </button>
          </div>
        </div>
      );
    };

    // Phase 1: Choice screen
    if (knowsSoilType === null) {
      return (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-gray-800">
            {getText(lang, 'onboarding.soilType')}
          </h2>
          <p className="text-sm text-gray-600">
            {getText(lang, 'onboarding.soilTexture.knowsSoilTypeQuestion') || 'Do you know your soil type?'}
          </p>
          <div className="space-y-3">
            <button
              onClick={() => setKnowsSoilType(true)}
              className="w-full px-4 py-3 min-h-[44px] bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition font-semibold text-sm"
            >
              {getText(lang, 'onboarding.soilTexture.yesIKnow') || 'Yes, I know my soil type'}
            </button>
            <button
              onClick={() => setKnowsSoilType(false)}
              className="w-full px-4 py-3 min-h-[44px] bg-gray-100 border border-primary-300 text-primary-700 hover:bg-gray-50 rounded-lg transition font-semibold text-sm"
            >
              {getText(lang, 'onboarding.soilTexture.noHelpDetect') || 'No, help me detect it'}
            </button>
          </div>
        </div>
      );
    }

    // Phase 2a: Manual selection
    if (knowsSoilType === true) {
      return (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-gray-800">
            {getText(lang, 'onboarding.soilType')}
          </h2>
          <p className="text-sm text-gray-600">
            {getText(lang, 'onboarding.soilTexture.manualSelection') || 'Select your soil type from the dropdown below'}
          </p>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700">
              {getText(lang, 'onboarding.soilTypeDropdown')}
            </label>
            <select
              value={farm.soilType || ''}
              onChange={(e) => {
                updateField('soilType', e.target.value);
                updateField('soil', e.target.value);
              }}
              className="w-full border p-3 rounded-lg min-h-[44px]"
            >
              <option value="">{getText(lang, 'onboarding.selectSoilType')}</option>
              {Object.entries(soilTypes).map(([key, data]) => (
                <option key={key} value={key}>
                  {key.charAt(0).toUpperCase() + key.slice(1)}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500">
              {getText(lang, 'onboarding.soilTypeHelp')}
            </p>
          </div>
          <button
            onClick={() => setKnowsSoilType(null)}
            className="w-full px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-50 rounded-lg transition text-sm font-medium"
          >
            {getText(lang, 'onboarding.soilTexture.backToChoice') || 'Back to choice'}
          </button>
        </div>
      );
    }

    // Phase 2b: Auto-detection
    const validation = calc.validateDetectionInputs(farm.ph, soilTexture);
    
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-gray-800">
          {getText(lang, 'onboarding.soilType')}
        </h2>
        <p className="text-sm text-gray-600">
          {getText(lang, 'onboarding.soilTexture.detectionHelper') || 'Answer the questions below to help us detect your soil type.'}
        </p>

        {/* pH Input */}
        <div className="space-y-2">
          <label className="text-sm font-semibold text-gray-700">
            {getText(lang, 'onboarding.soilTexture.phOptional') || 'Soil pH (optional)'}
          </label>
          <input
            type="number"
            step="0.1"
            min="0"
            max="14"
            value={farm.ph || ''}
            onChange={(e) => updateField('ph', e.target.value ? parseFloat(e.target.value) : null)}
            placeholder="0-14"
            className="w-full border p-3 rounded-lg min-h-[44px]"
          />
          <p className="text-xs text-gray-500">
            {getText(lang, 'onboarding.phDescription')}
          </p>
        </div>

        {/* Texture Questions */}
        <div className="bg-primary-50 p-4 rounded-lg space-y-4">
          <h3 className="text-sm font-semibold text-gray-800">{getText(lang, 'onboarding.soilTexture.textureQuestions')}</h3>
          
          {/* Existing texture questions */}
          {renderTextureQuestion('isRocky', '🪨')}
          {renderTextureQuestion('isSoft', '🤚')}
          {renderTextureQuestion('holdsWater', '💧')}
          
          {/* New texture questions */}
          {renderColorQuestion()}
          {renderDrainageQuestion()}
          {renderDepthQuestion()}
        </div>

        {/* Detection Error */}
        {detectionError && (
          <div className="bg-red-50 border border-red-200 rounded p-3">
            <p className="text-sm text-red-700">{detectionError}</p>
          </div>
        )}

        {/* Live Preview */}
        {livePreview && knowsSoilType === false && !autoDetect && (
          <div className="bg-blue-50 border-l-4 border-blue-400 p-3 rounded-lg space-y-2">
            <p className="text-xs font-semibold text-blue-700">💡 {getText(lang, 'onboarding.soilTexture.livePreview') || 'Live Preview'}</p>
            <div>
              {(() => {
                let detectedSoilLabel = livePreview.suggestion;
                if (soilTypes[livePreview.suggestion]) {
                  const translatedLabel = getText(lang, `onboarding.${livePreview.suggestion}`);
                  detectedSoilLabel = translatedLabel || soilTypes[livePreview.suggestion].name;
                }
                return (
                  <>
                    <p className="text-sm font-semibold text-gray-800">
                      {getText(lang, 'onboarding.soilTexture.detected')}: 
                      <span className="font-semibold text-blue-600 ml-1">{detectedSoilLabel}</span>
                      {livePreview.suggestion !== 'unknown' && (
                        <span className="text-blue-600 ml-2">({livePreview.confidence}%)</span>
                      )}
                    </p>
                    <p className="text-xs text-gray-600 mt-1">{livePreview.reason}</p>
                    <p className="text-xs text-blue-600 font-medium mt-2">
                      {getText(lang, 'onboarding.soilTexture.clickAutoDetect') || 'Click "Auto-detect" below to confirm'}
                    </p>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* Auto-detect Button */}
        <button
          onClick={handleAutoDetect}
          disabled={!validation.hasValidInput || isDetecting}
          className="w-full px-4 py-3 min-h-[44px] bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          title={!validation.hasValidInput ? (getText(lang, 'onboarding.soilTexture.autoDetectDisabled') || 'Enter pH or answer questions to enable detection') : ''}
        >
          {isDetecting ? '⏳ ' + (getText(lang, 'onboarding.soilTexture.detectionInProgress') || 'Detecting...') : '🔍 ' + getText(lang, 'onboarding.soilTexture.autoDetect')}
        </button>

        {/* Detection Result */}
        {autoDetect && (
          <div className={`border-l-4 p-4 rounded-lg space-y-3 ${
            autoDetect.suggestion === 'unknown' 
              ? 'bg-yellow-50 border-yellow-500' 
              : 'bg-success-50 border-success-500'
          }`}>
            <div>
              {(() => {
                let detectedSoilLabel = autoDetect.suggestion;
                if (soilTypes[autoDetect.suggestion]) {
                  const translatedLabel = getText(lang, `onboarding.${autoDetect.suggestion}`);
                  detectedSoilLabel = translatedLabel || soilTypes[autoDetect.suggestion].name;
                }
                return (
                  <>
                    <p className="text-sm font-semibold text-gray-800">
                      {getText(lang, 'onboarding.soilTexture.detected')}: <span className="text-success-600">{detectedSoilLabel}</span>
                      {autoDetect.suggestion !== 'unknown' && (
                        <span className="text-success-600 ml-2">({autoDetect.confidence}%)</span>
                      )}
                      {autoDetect.suggestion === 'unknown' && (
                        <span className="text-yellow-600 ml-2">(Low confidence)</span>
                      )}
                    </p>
                    <p className="text-xs text-primary-600 font-medium mt-1">✓ {getText(lang, 'onboarding.soilTexture.autoDetected')}</p>
                    <p className="text-xs text-gray-600 mt-2">{autoDetect.reason}</p>
                  </>
                );
              })()}
            </div>
            <button
              onClick={applyDetectedType}
              disabled={!autoDetect?.suggestion || autoDetect.suggestion === 'unknown'}
              className={`w-full px-3 py-2 min-h-[44px] rounded text-sm font-semibold transition ${
                !autoDetect?.suggestion || autoDetect.suggestion === 'unknown'
                  ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                  : 'bg-success-600 hover:bg-success-700 text-white cursor-pointer'
              }`}
            >
              {autoDetect.suggestion === 'unknown' 
                ? getText(lang, 'onboarding.soilTexture.provideMoreData') || 'Provide more data to detect'
                : getText(lang, 'onboarding.soilTexture.useDetectedType') || 'Use this detected type'}
            </button>
          </div>
        )}

        {/* Soil Type Dropdown (pre-filled if detected) */}
        <div className="space-y-2">
          <label className="text-sm font-semibold text-gray-700">
            {getText(lang, 'onboarding.soilTypeDropdown')}
          </label>
          <select
            value={farm.soilType || ''}
            onChange={(e) => {
              updateField('soilType', e.target.value);
              updateField('soil', e.target.value);
              setDetectionApplied(false);
              setLivePreview(null);
            }}
            className="w-full border p-3 rounded-lg min-h-[44px]"
          >
            <option value="">{getText(lang, 'onboarding.selectSoilType')}</option>
            {Object.entries(soilTypes).map(([key, data]) => (
              <option key={key} value={key}>
                {key.charAt(0).toUpperCase() + key.slice(1)}
              </option>
            ))}
          </select>
          {detectionApplied && autoDetect && autoDetect.suggestion !== 'unknown' && (
            <span className="text-xs text-success-600 font-medium">✓ Automatically Detected</span>
          )}
        </div>

        {/* Back to choice button */}
        <div className="flex justify-between gap-2">
          <button
            onClick={() => {
              setKnowsSoilType(null);
              setSoilTexture({
                isRocky: null,
                isSoft: null,
                holdsWater: null,
                soilColor: null,
                drainageSpeed: null,
                soilDepth: null,
              });
              setAutoDetect(null);
              setLivePreview(null);
              setDetectionError('');
            }}
            className="w-full px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-50 rounded-lg transition text-sm font-medium"
          >
            {getText(lang, 'onboarding.soilTexture.backToChoice') || 'Back to choice'}
          </button>
        </div>
      </div>
    );
  };

  const renderIrrigationStep = () => {
    const getBadgeColor = (level, attributeType = 'default') => {
      // For water efficiency: high = green (good), low = red (bad)
      if (attributeType === 'waterEfficiency') {
        switch(level) {
          case 'high':
            return 'bg-green-100 text-green-800';
          case 'medium':
            return 'bg-yellow-100 text-yellow-800';
          case 'low':
            return 'bg-red-100 text-red-800';
          case 'na':
            return 'bg-gray-100 text-gray-800';
          default:
            return 'bg-gray-100 text-gray-800';
        }
      }
      
      // For cost and maintenance: high = red (expensive/difficult), low = green (cheap/easy)
      switch(level) {
        case 'high':
          return 'bg-red-100 text-red-800';
        case 'medium':
          return 'bg-yellow-100 text-yellow-800';
        case 'low':
          return 'bg-green-100 text-green-800';
        case 'na':
          return 'bg-gray-100 text-gray-800';
        default:
          return 'bg-gray-100 text-gray-800';
      }
    };

    return (
      <div>
        <label className="block text-sm font-medium text-primary-700 mb-4">
          {getText(lang, 'onboarding.irrigation')}
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Object.keys(irrigationMethods).map(key => {
            const method = irrigationMethods[key];
            const isSelected = farm.irrigation === key;
            
            // Emoji icons for each method
            const icons = {
              drip: '💧',
              dripSubsurface: '⬇️',
              sprinkler: '🌧️',
              canal: '🏞️',
              tanka: '🏺',
              johad: '💨',
              floodBasin: '🌊',
              furrow: '🛤️',
              well: '🔵',
              mhote: '👇',
              none: '🌧️'
            };

            return (
              <div
                key={key}
                onClick={() => updateField('irrigation', key)}
                className={`p-4 rounded-lg border-2 transition-all cursor-pointer min-h-[160px] flex flex-col justify-between ${
                  isSelected
                    ? 'border-primary-600 bg-primary-50'
                    : 'border-gray-200 bg-gray-50 hover:border-primary-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-start gap-2 flex-1">
                    <span className="text-2xl">{icons[key] || '❓'}</span>
                    <div className="flex-1">
                      <h4 className="font-semibold text-sm text-gray-800">
                        {getText(lang, `onboarding.irrigationMethods.${key}`) || method.name}
                      </h4>
                      <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                        {method.description.substring(0, 100)}...
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedIrrigationForHelp(key);
                      setShowIrrigationHelp(true);
                    }}
                    className="flex-shrink-0 w-8 h-8 rounded-full bg-info-500 hover:bg-info-600 text-white flex items-center justify-center font-bold text-sm transition-colors"
                    aria-label={`Learn more about ${method.name}`}
                    title={getText(lang, 'irrigationHelp.learnMore') || 'Learn More'}
                  >
                    ?
                  </button>
                </div>
                
                {/* Badge Container */}
                <div className="flex flex-wrap gap-2 mb-3">
                  {/* Water Efficiency Badge */}
                  <span 
                    className={`px-2 py-1 rounded text-xs font-medium ${getBadgeColor(method.waterEfficiency, 'waterEfficiency')}`}
                    aria-label={`Water efficiency: ${getText(lang, `irrigationHelp.${method.waterEfficiency}`)}`}
                  >
                    💧 {getText(lang, `irrigationHelp.${method.waterEfficiency}`) || method.waterEfficiency}
                  </span>

                  {/* Cost Badge */}
                  <span 
                    className={`px-2 py-1 rounded text-xs font-medium ${getBadgeColor(method.costLevel, 'cost')}`}
                    aria-label={`Setup cost: ${getText(lang, `irrigationHelp.${method.costLevel}`)}`}
                  >
                    💰 {getText(lang, `irrigationHelp.${method.costLevel}`) || method.costLevel}
                  </span>

                  {/* Maintenance Badge */}
                  <span 
                    className={`px-2 py-1 rounded text-xs font-medium ${getBadgeColor(method.maintenanceLevel, 'maintenance')}`}
                    aria-label={`Maintenance: ${getText(lang, `irrigationHelp.${method.maintenanceLevel}`)}`}
                  >
                    🛠️ {getText(lang, `irrigationHelp.${method.maintenanceLevel}`) || method.maintenanceLevel}
                  </span>
                </div>
                
                {/* Selection indicator */}
                {isSelected && (
                  <div className="flex justify-end">
                    <span className="text-primary-600 font-bold text-lg">✓</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const updateLabourData = (labourKey) => {
    setSelectedLabour(labourKey);
    const labourObject = {
      type: labourKey,
      hoursPerDay: labourKey === 'hiredDaily' ? (labourHours || null) : null,
      daysPerWeek: labourKey === 'hiredDaily' ? (daysPerWeek || null) : null,
      timestamp: Date.now()
    };
    updateField('labour', labourObject);
  };

  const renderLabourStep = () => {
    const currentOption = labourOptions[selectedLabour];

    return (
      <div>
        <div className="mb-4">
          <label className="block text-sm font-medium text-primary-700 mb-1">
            {getText(lang, 'onboarding.labour')}
          </label>
          <p className="text-xs text-gray-600">
            {getText(lang, 'onboarding.availableLabourQuestion') || 'Available labour: full-time workers or seasonal?'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          {Object.keys(labourOptions).map(key => {
            const option = labourOptions[key];
            const isSelected = selectedLabour === key;

            return (
              <div
                key={key}
                onClick={() => updateLabourData(key)}
                className={`p-4 rounded-lg border-2 transition-all cursor-pointer min-h-[140px] flex flex-col justify-between ${
                  isSelected
                    ? 'border-primary-600 bg-primary-50'
                    : 'border-gray-200 bg-gray-50 hover:border-primary-300'
                }`}
              >
                <div className="flex items-start gap-3 mb-2">
                  <span className="text-3xl">{option.icon}</span>
                  <div className="flex-1">
                    <h4 className="font-semibold text-sm text-gray-800">
                      {getText(lang, `onboarding.labourOptions.${key}`) || option.name}
                    </h4>
                    <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                      {option.description}
                    </p>
                  </div>
                </div>

                {/* Cost Badge */}
                <div className="flex flex-wrap gap-2">
                  <span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800">
                    {getText(lang, `onboarding.labourCostLevels.${option.cost}`) || option.cost}
                  </span>
                </div>

                {/* Selection indicator */}
                {isSelected && (
                  <div className="flex justify-end mt-2">
                    <span className="text-primary-600 font-bold text-lg">✓</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Conditional inputs for hired daily workers */}
        {selectedLabour === 'hiredDaily' && (
          <div className="bg-info-50 border border-info-200 rounded-xl p-4 space-y-4 mb-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                {getText(lang, 'onboarding.labourHoursLabel') || 'Average labour hours per day'}
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                max="24"
                value={labourHours}
                onChange={(e) => {
                  const value = e.target.value;
                  setLabourHours(value);
                  // Update farm labour immediately
                  const labourObject = {
                    type: selectedLabour,
                    hoursPerDay: value ? parseFloat(value) : null,
                    daysPerWeek: daysPerWeek ? parseFloat(daysPerWeek) : null,
                    timestamp: Date.now()
                  };
                  updateField('labour', labourObject);
                }}
                placeholder="e.g., 8"
                className="w-full border border-gray-300 ring-1 ring-info-300 focus:ring-2 focus:ring-info-400 focus:border-info-500 p-3 rounded-lg min-h-[44px] transition-all"
              />
              <p className="text-xs text-gray-500 mt-1">
                {getText(lang, 'onboarding.labourHoursHelp') || 'How many hours per day do you typically need labour?'}
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                {getText(lang, 'onboarding.labourDaysLabel') || 'Average days per week'}
              </label>
              <input
                type="number"
                min="0"
                max="7"
                value={daysPerWeek}
                onChange={(e) => {
                  const value = e.target.value;
                  setDaysPerWeek(value);
                  // Update farm labour immediately
                  const labourObject = {
                    type: selectedLabour,
                    hoursPerDay: labourHours ? parseFloat(labourHours) : null,
                    daysPerWeek: value ? parseFloat(value) : null,
                    timestamp: Date.now()
                  };
                  updateField('labour', labourObject);
                }}
                placeholder="e.g., 5"
                className="w-full border border-gray-300 ring-1 ring-info-300 focus:ring-2 focus:ring-info-400 focus:border-info-500 p-3 rounded-lg min-h-[44px] transition-all"
              />
              <p className="text-xs text-gray-500 mt-1">
                {getText(lang, 'onboarding.labourDaysHelp') || 'How many days per week do you need hired workers?'}
              </p>
            </div>
          </div>
        )}

        {/* Data-driven explanation for options that have it */}
        {currentOption && currentOption.showExplanation && currentOption.explanationKey && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
            <p className="text-sm text-blue-800">
              ℹ️ {getText(lang, currentOption.explanationKey)}
            </p>
          </div>
        )}
      </div>
    );
  };

  const renderCropChoiceStep = () => {
    return (
      <div className="space-y-3">
        <h3 className="text-base font-semibold text-primary-800">Have you already bought specific crop seeds?</h3>
        <button 
          onClick={() => {
            setIsAutoRecommended(false);
            handleNavigation('init-crop-select');
          }}
          className="w-full px-4 py-3 min-h-[44px] bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition font-semibold text-sm"
        >
          Yes
        </button>
        <button 
          onClick={() => handleNavigation('init-crop-recommend')}
          className="w-full px-4 py-3 min-h-[44px] bg-info-500 hover:bg-info-600 text-white rounded-lg transition font-semibold text-sm"
        >
          No, Recommend Crops for Me
        </button>
        <button 
          onClick={() => {
            setIsAutoRecommended(false);
            handleNavigation('init-crop-select');
          }}
          className="w-full px-4 py-3 min-h-[44px] bg-gray-100 border border-primary-300 text-primary-700 hover:bg-gray-50 rounded-lg transition font-semibold text-sm"
        >
          No (Select from available)
        </button>
      </div>
    );
  };

  const handleUseRecommendations = () => {
    console.log('[handleUseRecommendations] Starting with recommendations:', recommendedCrops);
    
    if (!recommendedCrops || recommendedCrops.length === 0) {
      console.error('[handleUseRecommendations] No recommended crops available');
      return;
    }

    // Set flag before adding crops
    setIsAutoRecommended(true);
    setRecommendationError('');
    
    // Add each recommended crop
    for (const rec of recommendedCrops) {
      console.log(`[handleUseRecommendations] Adding crop: ${rec.cropKey}`);
      addCropToSelection(rec.cropKey, true);
    }
    
    // Navigate directly to crop details immediately (no setTimeout delay)
    handleNavigation('init-crop-details');
  };

  const handleManualSelectMillets = () => {
    console.log('[handleManualSelectMillets] Starting manual selection of foxtail millet and barley');
    
    // Clear any existing recommendation errors
    setRecommendationError('');
    
    // Set the auto-recommended flag
    setIsAutoRecommended(true);
    
    // Check if crops are already selected and avoid duplicates
    const selectedCropKeys = selectedCrops.map(c => c.cropKey);
    const cropsToAdd = [];
    
    if (!selectedCropKeys.includes('barley')) {
      cropsToAdd.push('barley');
    }
    if (!selectedCropKeys.includes('foxtailmillet')) {
      cropsToAdd.push('foxtailmillet');
    }
    
    if (cropsToAdd.length === 0) {
      // Both crops already selected, just navigate
      console.log('[handleManualSelectMillets] Both crops already selected, navigating directly');
      handleNavigation('init-crop-details');
      return;
    }
    
    // Add only missing crops
    for (const cropKey of cropsToAdd) {
      console.log(`[handleManualSelectMillets] Adding crop: ${cropKey}`);
      addCropToSelection(cropKey, true);
    }
    
    // Navigate to crop details
    console.log('[handleManualSelectMillets] Navigating to crop details');
    handleNavigation('init-crop-details');
  };

  const renderCropRecommendationStep = () => {
    return (
      <div className="relative space-y-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">
            {getText(lang, 'cropRecommendation.title') || 'Crop Recommendations'}
          </h2>
          <p className="text-sm text-gray-600">
            {getText(lang, 'cropRecommendation.description') || 'Based on your farm details, here are the best crops for your region and soil conditions.'}
          </p>
        </div>

        {/* Manual Selection Button - Top Right */}
        <div className="absolute top-0 right-0">
          <button
            onClick={handleManualSelectMillets}
            className="bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200 px-6 py-3 rounded-xl font-bold text-sm flex items-center gap-3 whitespace-nowrap min-h-[44px]"
            aria-label={getText(lang, 'cropRecommendation.selectMillets') || 'Manually select foxtail millet and barley'}
            title={getText(lang, 'cropRecommendation.selectMilletsTooltip') || 'Recommended millets for your region'}
          >
            <span>🌾</span>
            <span className="hidden sm:inline">{getText(lang, 'cropRecommendation.selectMillets') || 'Select Foxtail & Barley'}</span>
            <span className="sm:hidden">{getText(lang, 'cropRecommendation.selectMilletsShort') || 'Select Millets'}</span>
          </button>
        </div>

        {loadingRecommendations && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
            <p className="text-sm text-blue-700 font-medium">
              ⏳ {getText(lang, 'cropRecommendation.analyzing') || 'Analyzing your farm conditions...'}
            </p>
          </div>
        )}

        {recommendationError && recommendationErrorType === 'weather' && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-sm text-yellow-700">{recommendationError}</p>
          </div>
        )}

        {recommendationError && recommendationErrorType === 'general' && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-sm text-red-700">{recommendationError}</p>
            <button
              onClick={() => {
                setIsAutoRecommended(false);
                handleNavigation('init-crop-select');
              }}
              className="w-full mt-3 px-4 py-2 min-h-[44px] bg-red-600 hover:bg-red-700 text-white rounded-lg transition font-medium text-sm"
            >
              {getText(lang, 'cropRecommendation.chooseManually') || 'Choose Crops Manually'}
            </button>
          </div>
        )}

        {!loadingRecommendations && recommendedCrops.length > 0 && (
          <div className="space-y-3">
            <div className="bg-success-50 border border-success-200 rounded-lg p-4">
              <p className="text-sm font-semibold text-success-800 mb-3">
                ✓ {getText(lang, 'cropRecommendation.recommended') || 'Recommended Crops'}
              </p>
              <div className="space-y-3">
                {recommendedCrops.map((rec, idx) => (
                  <div key={idx} className="bg-white border border-success-300 rounded-lg p-3">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-semibold text-gray-800">
                        {crops[rec.cropKey]?.name || rec.cropKey}
                      </h4>
                      <span className="bg-success-600 text-white px-2 py-1 rounded text-xs font-bold">
                        {rec.score?.totalScore || 0}% {getText(lang, 'cropRecommendation.compatibility')}
                      </span>
                    </div>
                    {rec.score?.reasons && rec.score.reasons.length > 0 && (
                      <div className="text-xs text-gray-700 space-y-1">
                        <p className="font-semibold text-gray-800">{getText(lang, 'cropRecommendation.whyThisCrop') || 'Why this crop:'}</p>
                        <ul className="list-disc list-inside space-y-1 ml-1">
                          {rec.score.reasons.map((reason, rIdx) => (
                            <li key={rIdx}>{reason}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={handleUseRecommendations}
              className="w-full px-4 py-3 min-h-[44px] bg-success-600 hover:bg-success-700 text-white rounded-lg transition font-semibold text-sm"
            >
              {getText(lang, 'common.next') || 'Next'} →
            </button>

            <button
              onClick={() => {
                setIsAutoRecommended(false);
                handleNavigation('init-crop-select');
              }}
              className="w-full px-4 py-3 min-h-[44px] bg-gray-100 border border-primary-300 text-primary-700 hover:bg-gray-50 rounded-lg transition font-semibold text-sm"
            >
              {getText(lang, 'cropRecommendation.chooseManually') || 'Choose Manually Instead'}
            </button>
          </div>
        )}

        {!loadingRecommendations && recommendedCrops.length === 0 && !recommendationError && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
            <p className="text-sm text-yellow-700 mb-3">
              {getText(lang, 'cropRecommendation.noRecommendations') || 'No suitable crops found.'}
            </p>
            <button
              onClick={() => {
                setIsAutoRecommended(false);
                handleNavigation('init-crop-select');
              }}
              className="w-full px-4 py-2 min-h-[44px] bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition font-medium text-sm"
            >
              {getText(lang, 'cropRecommendation.chooseManually') || 'Choose Crops Manually'}
            </button>
          </div>
        )}

        <button
          onClick={() => handleNavigation('init-crop-choice', true)}
          className="w-full px-4 py-2 min-h-[44px] bg-gray-100 text-gray-700 hover:bg-gray-50 rounded-lg transition text-sm font-medium"
        >
          {getText(lang, 'onboarding.soilTexture.backToChoice') || 'Back'}
        </button>
      </div>
    );
  };

  const renderCropDetailsStep = () => {
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-semibold mb-3 text-primary-800">{getText(lang, 'onboarding.cropDetails')}</h3>
        {selectedCrops.map((crop, idx) => (
          <div key={crop.id} className="bg-primary-50 p-4 rounded border border-primary-200">
            <p className="text-sm font-semibold text-primary-800 mb-3">{crops[crop.cropKey]?.name} ({idx + 1} of {selectedCrops.length})</p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-primary-700 mb-1">Area</label>
                <div className="flex gap-2">
                  <input 
                    type="number" 
                    className="border p-2 rounded flex-1 text-sm" 
                    value={crop.area || ''} 
                    onChange={(e) => updateCropDetail(crop.id, 'area', e.target.value)}
                    placeholder="Enter area"
                  />
                  <select 
                    className="border p-2 rounded text-sm" 
                    value={crop.unit || 'acre'} 
                    onChange={(e) => updateCropDetail(crop.id, 'unit', e.target.value)}
                  >
                    <option value="acre">{getText(lang, 'units.acre')}</option>
                    <option value="hectare">{getText(lang, 'units.hectare')}</option>
                    <option value="bigha">{getText(lang, 'units.bigha')}</option>
                    <option value="guntha">{getText(lang, 'units.guntha')}</option>
                    <option value="kani">{getText(lang, 'units.kani')}</option>
                    <option value="cent">{getText(lang, 'units.cent')}</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-primary-700 mb-1">Planting Date</label>
                <input 
                  type="date" 
                  className="w-full border p-2 rounded text-sm" 
                  value={crop.plantedDate || ''} 
                  onChange={(e) => updateCropDetail(crop.id, 'plantedDate', e.target.value)}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const getTreatmentExplanations = (cropKey) => {
    const crop = crops[cropKey];
    if (!crop || !crop.soilTreatment) return [];
    
    // Mapping of normalized treatment step titles to detailed explanations
    const explanationMap = {
      'deep ploughing': {
        explanation_barley: 'Break up hard soil layers to 20-25 cm depth using tractor or bullock plough. This helps barley (Yava) roots grow deep and strong.',
        explanation_foxtailmillet: 'Plough field 1-2 times with country plough or tractor to 15-20 cm depth, then harrow 1-2 times for fine, loose soil.',
        explanation_foxtailmillet: '',
        why_barley: 'High sodium makes soil hard and impermeable. Gypsum replaces sodium with calcium, improving soil structure and water movement for barley (Yava).',
        why_foxtailmillet: '',
        how_barley: ['Get soil tested for sodium levels.', 'Apply 200-500 kg gypsum/acre if sodium is high.', 'Mix with irrigation water or ploughing.', 'Monitor soil improvement over 2-3 months.'],
        how_foxtailmillet: [],
        costTips_barley: '₹400-800/acre for gypsum. Common in northern Karnataka black soils. Combine with organic matter for best results.',
        costTips_foxtailmillet: '',
        guideLinks: [
          { text: 'Gypsum Application', url: 'https://farmer.gov.in/gypsum.aspx' },
          { text: 'Saline Soil Management', url: 'https://farmer.gov.in/saline-soil.aspx' }
        ]
      },
      'green manure': {
        explanation_barley: 'Grow and plough in green manure crops like sunhemp or dhaincha 45-60 days before barley (Yava) sowing to enrich soil naturally.',
        explanation_foxtailmillet: '',
        why_barley: 'Green manure adds nitrogen, improves soil structure, and suppresses weeds, reducing fertilizer costs for barley (Yava) by 20-30%.',
        why_foxtailmillet: '',
        how_barley: ['Sow green manure crop 2 months before barley.', 'Allow 45-50 days growth.', 'Plough in when flowering starts.', 'Wait 10-15 days before sowing barley.'],
        how_foxtailmillet: [],
        costTips_barley: '₹300-600/acre for green manure seeds. Sunhemp (Sanai) is best for Karnataka. Can skip if time is short.',
        costTips_foxtailmillet: '',
        guideLinks: [
          { text: 'Green Manure Crops', url: 'https://farmer.gov.in/green-manure.aspx' }
        ]
      },
      'seed treatment': {
        explanation_barley: '',
        explanation_foxtailmillet: 'Treat seeds with bio-agents like Trichoderma or Pseudomonas (10 g/kg seed) plus neem seed powder (25 g/kg) before sowing.',
        why_barley: '',
        why_foxtailmillet: 'Seed treatment protects against soil-borne diseases like blast and smut, reducing crop loss by 10-15%.',
        how_barley: [],
        how_foxtailmillet: ['Mix Trichoderma powder with seeds in a container.', 'Add neem seed powder and mix well.', 'Spread in shade for 30 minutes to dry.', 'Sow within 24 hours of treatment.'],
        costTips_barley: '',
        costTips_foxtailmillet: '₹50-100/acre for bio-agents. Available at KVK, agricultural stores. Karnataka promotes bio-agent use for millets.',
        guideLinks: [
          { text: 'Seed Treatment Methods', url: 'https://farmer.gov.in/seed-treatment.aspx' },
          { text: 'Bio-agents Guide', url: 'https://farmer.gov.in/bio-agents.aspx' }
        ]
      },
      'liquid manures': {
        explanation_barley: '',
        explanation_foxtailmillet: 'Use jeevamrutha or beejamrutha (traditional liquid bio-fertilizers) as per Karnataka organic farming practices for soil enrichment.',
        why_barley: '',
        why_foxtailmillet: 'Liquid manures add beneficial microbes, improve soil biology, and provide readily available nutrients at low cost.',
        how_barley: [],
        how_foxtailmillet: ['Prepare jeevamrutha: 10 kg cow dung + 10 L cow urine + 2 kg jaggery + 2 kg pulse flour + soil in 200 L water.', 'Ferment 5-7 days.', 'Apply 200 L/acre with irrigation.', 'Repeat every 15-20 days.'],
        costTips_barley: '',
        costTips_foxtailmillet: '₹200-400/acre per application. Very effective for organic Navane cultivation. Recipe available at all KVKs.',
        guideLinks: [
          { text: 'Jeevamrutha Preparation', url: 'https://farmer.gov.in/jeevamrutha.aspx' },
          { text: 'Natural Farming', url: 'https://farmer.gov.in/natural-farming.aspx' }
        ]
      },
      'crop rotation': {
        explanation_barley: '',
        explanation_foxtailmillet: 'Rotate Navane with pulses (redgram, cowpea, horsegram) or oilseeds to break pest cycles and improve soil fertility.',
        why_barley: '',
        why_foxtailmillet: 'Rotation reduces pest and disease buildup, adds nitrogen (from pulses), and improves soil structure naturally.',
        how_barley: [],
        how_foxtailmillet: ['Follow Navane with pulse crop in next season.', 'Or intercrop with redgram in wide rows.', 'Avoid continuous millet cultivation.', 'Maintain 2-3 year rotation cycle.'],
        costTips_barley: '',
        costTips_foxtailmillet: 'No extra cost, just planning. Navane-horsegram rotation is traditional in Karnataka dry zones. Increases overall farm income.',
        guideLinks: [
          { text: 'Crop Rotation Guide', url: 'https://farmer.gov.in/crop-rotation.aspx' },
          { text: 'Intercropping Systems', url: 'https://farmer.gov.in/intercropping.aspx' }
        ]
      }
    };

    // Derive explanations from soilTreatment array in the crop database
    return crop.soilTreatment.map(treatmentStep => {
      const normalizedStep = treatmentStep.toLowerCase().trim();
      const stepExplanation = explanationMap[normalizedStep] || {};
      const cropSuffix = cropKey === 'barley' ? '_barley' : '_foxtailmillet';
      
      return {
        step: treatmentStep,
        explanation: stepExplanation[`explanation${cropSuffix}`] || treatmentStep,
        why: stepExplanation[`why${cropSuffix}`] || '',
        how: stepExplanation[`how${cropSuffix}`] || [],
        costTips: stepExplanation[`costTips${cropSuffix}`] || '',
        guideLinks: stepExplanation.guideLinks || []
      };
    });
  };

  const getPlantingExplanations = (cropKey) => {
    const crop = crops[cropKey];
    if (!crop || !crop.planting) return [];

    const explanationMap = {
      depth: {
        explanation_barley: 'Sow barley (Yava) seeds 5 cm deep in the soil. This depth protects seeds from birds and helps them access soil moisture while allowing easy emergence.',
        explanation_foxtailmillet: 'Sow foxtail millet (Navane) seeds only 2.5 cm deep because seeds are very small and shallow sowing ensures good germination. Deeper sowing may prevent emergence.',
        why_barley: 'The 5 cm depth provides optimal balance: deep enough to protect from birds and retain moisture during germination, but shallow enough for shoots to emerge easily in cooler climates.',
        why_foxtailmillet: 'Navane has tiny seeds. Shallow sowing (2.5 cm) allows shoots to reach surface with energy reserves intact. Deeper sowing wastes seed energy and reduces germination.',
        how_barley: [
          'Use a hand drill or tractor-mounted seed drill for uniform depth',
          'Adjust drill depth settings to 5 cm before sowing',
          'If using traditional methods, use a dibbler to make holes 5 cm deep',
          'Place 2-3 seeds per hole, cover gently and water lightly'
        ],
        how_foxtailmillet: [
          'Use line sowing method with spacing 25-30 cm between rows',
          'Use a seed drill set to 2.5 cm depth for uniform sowing',
          'If broadcasting, rake lightly after sowing to cover seeds barely',
          'Ensure soil is moist before and after sowing for germination'
        ],
        costTips_barley: '₹0-50/kg for certified barley seeds. Manual dibbling costs ₹100-150/acre labour. Tractor drill is faster and costs ₹300-500/acre. Available at KVK and agricultural stores.',
        costTips_foxtailmillet: '₹40-80/kg for certified Navane seeds. Line sowing is cost-effective with low seed requirement. Tractor drill: ₹250-400/acre. Hand sowing: ₹150-250/acre labour.'
      },
      spacing: {
        explanation_barley: 'Maintain 22.5 cm spacing between rows when sowing barley (Yava). This spacing allows each plant to tiller (produce side shoots) properly and facilitates tractor movement for weeding and harvesting.',
        explanation_foxtailmillet: 'Space foxtail millet (Navane) rows 25-30 cm apart with 8-10 cm between plants within rows. This ensures optimal plant population for grain production and allows for mechanical weeding.',
        why_barley: 'Proper spacing prevents competition for nutrients and water. 22.5 cm rows produce uniform plant populations (~40-45 plants/sq.meter) needed for   40-45 quintals/acre yield. Also matches tractor implement width.',
        why_foxtailmillet: 'Correct spacing gives 40,000-50,000 plants/acre, the sweet spot for Navane. Too close: diseases and poor grain fill. Too wide: low yield. Line spacing also enables intercropping with pulses.',
        how_barley: [
          'Use seed drill with adjustable row spacing set to 22.5 cm',
          'Mark rows using a rope and wooden pegs before sowing',
          'Sow in straight lines for easier weeding and harvesting',
          'Maintain consistent spacing throughout the field for uniform ripening'
        ],
        how_foxtailmillet: [
          'Use a seed drill with row spacing 25-30 cm (adjust based on soil)',
          'In light soils: use 25 cm row spacing; in heavy soils: use 30 cm',
          'Mark rows with rope or use tractor guides',
          'Thin seedlings to 8-10 cm when plants are 15-20 days old (optional with line sowing)'
        ],
        costTips_barley: '₹0 additional cost if using seed drill. Manual spacing costs ₹100-150/acre labour. Tractor implements handle spacing automatically. Standard drills available at all agricultural dealers.',
        costTips_foxtailmillet: '₹0 additional cost with line sowing. Saves labour compared to broadcasting. Manual spacing: ₹100-200/acre labour. Improves weed management and saves 30% labour on weeding.'
      },
      rate: {
        explanation_barley: 'Use 40 kg of certified barley (Yava) seed per acre. This quantity is calculated for the 22.5 cm row spacing and ensures adequate plant population without waste or gaps.',
        explanation_foxtailmillet: 'Use only 5 kg of certified foxtail millet (Navane) seed per acre for line sowing. This low requirement is because Navane seeds are small and line spacing reduces seed needs by 80% compared to broadcasting.',
        why_barley: 'Barley requires ~40 viable seeds per sq.meter (achievable with 40 kg seed/acre at 85% germination). Too little: gaps in field and low yield. Too much: excessive tillering, lodging, disease.',
        why_foxtailmillet: 'Navane with line sowing needs only 40,000-50,000 plants/acre. At 85% germination, 5 kg is sufficient. Broadcasting uses 12-15 kg due to uneven distribution and bird loss. Line sowing is more efficient.',
        how_barley: [
          'Weigh 40 kg of certified seed before sowing',
          'Check germination rate: if <85%, increase to 45-48 kg',
          'Divide seed into portions for even distribution',
          'Use seed drill hopper capacity to ensure steady sowing',
          'Keep extra 2-3 kg for resowing gaps after germination'
        ],
        how_foxtailmillet: [
          'Use 5 kg of certified seed for line sowing (25-30 cm rows)',
          'If broadcasting: use 12-15 kg (less efficient)',
          'Check germination: if <85%, increase to 6 kg',
          'Mix seed with sand (ratio 1:3) if using hand sowing for even distribution',
          'Store seed in cool, dry place to maintain germination'
        ],
        costTips_barley: '₹40 kg × ₹40/kg = ₹1,600/acre seed cost. Certified seed: ₹50-60/kg from KVK, higher germination rate saves 5-10 kg. Re-sowing costs extra ₹400-500. Budgetary tip: allocate ₹2,000-2,500/acre for seeds.',
        costTips_foxtailmillet: '₹5 kg × ₹60/kg = ₹300/acre seed cost (very economical). Certified seed improves yield by 15-20%. Available at KVK and ATMA centers in Karnataka. Local varieties cost ₹40-50/kg but ensure quality. Budget: ₹500-600/acre total with contingency.'
      }
    };

    const planting = crop.planting;
    const cropSuffix = cropKey === 'barley' ? '_barley' : '_foxtailmillet';

    const fields = [
      {
             
        field: 'depth',
        value: `${planting.seedDepthCm} ${getText(lang, 'onboarding.planting.depthUnit')}`,
        key: 'depth'
      },
      {
        field: 'spacing',
        value: `${planting.spacingCm} ${getText(lang, 'onboarding.planting.spacingUnit')}`,
        key: 'spacing'
      },
      {
        field: 'rate',
        value: `${planting.seedRatePerAcreKg} ${getText(lang, 'onboarding.planting.rateUnit')}`,
        key: 'rate'
      }
    ];

    return fields.map(field => {
      const fieldExplanation = explanationMap[field.key] || {};
      return {
        field: field.field,
        value: field.value,
        explanation: fieldExplanation[`explanation${cropSuffix}`] || field.key,
        why: fieldExplanation[`why${cropSuffix}`] || '',
        how: fieldExplanation[`how${cropSuffix}`] || [],
        costTips: fieldExplanation[`costTips${cropSuffix}`] || ''
      };
    });
  };

  const renderCropPlantingStep = () => {
    console.log('[renderCropPlantingStep] Lang prop value:', lang);
    
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-semibold mb-3 text-primary-800">{getText(lang, 'onboarding.plantingInstructionsForAll')}</h3>
        {selectedCrops.map((crop) => (
          <div key={crop.id} className="bg-primary-50 p-4 rounded border border-primary-200">
            <p className="text-sm font-semibold text-primary-800 mb-3">{crops[crop.cropKey]?.name}</p>
            
            {(crop.cropKey === 'barley' || crop.cropKey === 'foxtailmillet') ? (
              <div className="space-y-2 mb-4">
                {getPlantingExplanations(crop.cropKey).map((item, pIndex) => {
                  const isExpanded = expandedTreatments[`${crop.id}-planting-${pIndex}`] || false;
                  const fieldLabel = getText(lang, `onboarding.planting.${item.field}`) || (
                    item.field === 'depth' ? 'Planting Depth' :
                    item.field === 'spacing' ? 'Plant Spacing' :
                    'Seed Rate'
                  );
                  console.log('[renderCropPlantingStep] Field translation:', { field: item.field, key: `onboarding.planting.${item.field}`, label: fieldLabel });
                  
                  return (
                    <div key={pIndex} className="border border-gray-300 rounded-lg overflow-hidden">
                      <button
                        onClick={() => setExpandedTreatments(prev => ({
                          ...prev,
                          [`${crop.id}-planting-${pIndex}`]: !prev[`${crop.id}-planting-${pIndex}`]
                        }))}
                        className="w-full bg-white border-0 rounded-lg p-3 cursor-pointer hover:bg-gray-50 transition text-left flex items-center justify-between min-h-12"
                      >
                        <span className="text-sm font-semibold text-gray-800">
                          {fieldLabel}: {item.value}
                        </span>
                        <span className="text-lg">ℹ️</span>
                      </button>
                      
                      {isExpanded && (
                        <div className="bg-gray-50 border-t border-gray-200 p-4 text-sm text-gray-700 space-y-3">
                          <div>
                            <p className="font-semibold text-gray-800 mb-1">📝 {getText(lang, 'onboarding.planting.simpleExplanation') || 'What to do'}</p>
                            <p>{item.explanation}</p>
                          </div>
                          
                          {item.why && (
                            <div>
                              <p className="font-semibold text-gray-800 mb-1">💡 {getText(lang, 'onboarding.planting.why') || 'Why is this important?'}</p>
                              <p>{item.why}</p>
                            </div>
                          )}
                          
                          {item.how && item.how.length > 0 && (
                            <div>
                              <p className="font-semibold text-gray-800 mb-1">🔧 {getText(lang, 'onboarding.planting.how') || 'How to do it'}</p>
                              <ol className="list-decimal list-inside space-y-1 ml-2">
                                {item.how.map((step, hIndex) => (
                                  <li key={hIndex}>{step}</li>
                                ))}
                              </ol>
                            </div>
                          )}
                          
                          {item.costTips && (
                            <div>
                              <p className="font-semibold text-gray-800 mb-1">💰 {getText(lang, 'onboarding.planting.costTips') || 'Cost & Tips'}</p>
                              <p>{item.costTips}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs sm:text-sm text-gray-700 space-y-2 mb-4">
                <div className="bg-white p-3 rounded border-l-4 border-primary-500">
                  <p className="font-semibold text-primary-700 mb-1">🌱 {getText(lang, 'onboarding.planting.depth') || 'Planting Depth'}</p>
                  <p className="text-gray-800">{crops[crop.cropKey]?.planting?.seedDepthCm || 'N/A'} {getText(lang, 'onboarding.planting.depthUnit') || 'cm deep'}</p>
                </div>
                <div className="bg-white p-3 rounded border-l-4 border-primary-500">
                  <p className="font-semibold text-primary-700 mb-1">📏 {getText(lang, 'onboarding.planting.spacing') || 'Plant Spacing'}</p>
                  <p className="text-gray-800">{crops[crop.cropKey]?.planting?.spacingCm || 'N/A'} {getText(lang, 'onboarding.planting.spacingUnit') || 'cm spacing'}</p>
                </div>
                <div className="bg-white p-3 rounded border-l-4 border-primary-500">
                  <p className="font-semibold text-primary-700 mb-1">🌾 {getText(lang, 'onboarding.planting.rate') || 'Seed Rate'}</p>
                  <p className="text-gray-800">{crops[crop.cropKey]?.planting?.seedRatePerAcreKg || 'N/A'} {getText(lang, 'onboarding.planting.rateUnit') || 'kg/acre'}</p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  // Detect touch device capability
  useEffect(() => {
    const detectTouchDevice = () => {
      if (typeof window === 'undefined') return false;
      
      // Check for hover: none media query (most reliable)
      if (window.matchMedia && window.matchMedia('(hover: none)').matches) {
        return true;
      }
      
      // Fallback: check for touch events
      return (
        ('ontouchstart' in window) ||
        (navigator.maxTouchPoints > 0) ||
        (navigator.msMaxTouchPoints > 0)
      );
    };
    
    setIsTouchDevice(detectTouchDevice());
  }, []);

  const handleLinkHover = (url, event) => {
    if (!linkPreviewData[url]) return;

    // Clear any pending timeout from previous hover
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }

    // Calculate position based on link element's bounding rect
    if (typeof window !== 'undefined' && event && event.currentTarget) {
      const rect = event.currentTarget.getBoundingClientRect();
      const scrollX = window.scrollX || window.pageXOffset || 0;
      const scrollY = window.scrollY || window.pageYOffset || 0;
      
      setHoverCardPosition({
        x: rect.left + scrollX,
        y: rect.bottom + scrollY
      });
    }

    // On touch devices, toggle visibility; on desktop, show immediately
    if (isTouchDevice) {
      setHoveredLink(hoveredLink === url ? null : url);
    } else {
      setHoveredLink(url);
    }
  };

  const handleLinkLeave = () => {
    // On touch devices, don't auto-hide (user must tap outside)
    if (isTouchDevice) {
      return;
    }

    // On desktop, add delay before hiding to allow moving mouse to card
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    
    hoverTimeoutRef.current = setTimeout(() => {
      setHoveredLink(null);
    }, 200);
  };

  const handleGetRecommendations = async () => {
    setLoadingRecommendations(true);
    setRecommendationError('');
    setRecommendationErrorType('');

    try {
      let weatherData = null;
      let usingFallback = false;

      try {
        // Use existing coordinates from farm if available
        if (farm.coordinates?.lat && farm.coordinates?.lon) {
          console.log('[Recommendations] Using farm coordinates:', farm.coordinates);
          weatherData = await fetchLocationWeather(farm.coordinates.lat, farm.coordinates.lon, OPENWEATHER_API_KEY);
          console.log('[Recommendations] fetchLocationWeather returned:', weatherData);
        } else {
          // No coordinates available, use Bengaluru average weather with API key
          console.log('[Recommendations] No coordinates available, fetching Bengaluru average weather');
          weatherData = getCachedBengaluruWeather() || await fetchBengaluruAverageWeather(OPENWEATHER_API_KEY);
          console.log('[Recommendations] Bengaluru weather data:', weatherData);
        }
      } catch (weatherErr) {
        console.warn('[Recommendations] Weather fetch failed, using fallback data:', weatherErr);
        
        // Provide fallback weather data (Bengaluru seasonal average)
        weatherData = {
          avgTemp: 26,
          avgPrecipitation: 960,
          avgHumidity: 65,
          season: 'monsoon'
        };
        
        usingFallback = true;
        setRecommendationError(getText(lang, 'cropRecommendation.weatherError') || 'Using seasonal averages for recommendations.');
        setRecommendationErrorType('weather');
      }

      // Ensure weatherData is never null or undefined
      if (!weatherData || typeof weatherData !== 'object') {
        weatherData = {
          avgTemp: 26,
          avgPrecipitation: 960,
          avgHumidity: 65,
          season: 'monsoon'
        };
      }

      console.log('[Recommendations] Using weather data:', weatherData, 'Fallback:', usingFallback);

      // Pass minScoreThreshold through options if needed, otherwise use default of 40
      const recommendations = recommendCrops(farm, weatherData, { 
        maxRecommendations: 2,
        minScoreThreshold: 40 
      });
      
      if (!recommendations || recommendations.length === 0) {
        console.warn('[Recommendations] No recommendations returned');
        setRecommendationError(getText(lang, 'cropRecommendation.noRecommendations') || 'No suitable crops found.');
        setRecommendationErrorType('general');
      } else {
        console.log('[Recommendations] Generated recommendations:', recommendations);
        setRecommendedCrops(recommendations);
      }
    } catch (error) {
      console.error('[Recommendations] Error getting crop recommendations:', error);
      setRecommendationError(getText(lang, 'cropRecommendation.error') || 'Failed to get crop recommendations. Please choose manually.');
      setRecommendationErrorType('general');
    } finally {
      setLoadingRecommendations(false);
    }
  };

  // Add this useEffect hook after the existing useEffect hooks
  useEffect(() => {
    if (page === 'init-crop-recommend' && recommendedCrops.length === 0 && !loadingRecommendations) {
      console.log('[Recommendations] Triggering handleGetRecommendations on page init-crop-recommend');
      handleGetRecommendations();
    }
  }, [page, recommendedCrops.length, loadingRecommendations]);

  // Add new useEffect hook to validate crop additions (after existing useEffect hooks)
  useEffect(() => {
    // Only run if there's a pending crop addition operation
    if (!pendingCropAdditionRef.current) {
      return;
    }

    const { expectedCrops, timestamp } = pendingCropAdditionRef.current;
    const currentCropKeys = selectedCrops.map(c => c.cropKey);
    
    console.log('[Validation useEffect] Current crops:', currentCropKeys);
    console.log('[Validation useEffect] Expected crops:', expectedCrops);
    console.log('[Validation useEffect] Retry count:', retryCountRef.current);

    // Check if all expected crops are present
    const missingCrops = expectedCrops.filter(cropKey => !currentCropKeys.includes(cropKey));

    if (missingCrops.length === 0) {
      // Success: all crops added
      console.log('[Validation useEffect] ✓ All crops added successfully');
      pendingCropAdditionRef.current = null;
      retryCountRef.current = 0;
      
      setIsAutoRecommended(true);
      setRecommendationError('');
      
      console.log('[Validation useEffect] Navigating to init-crop-details');
      handleNavigation('init-crop-details');
    } else {
      // Some crops missing
      console.warn('[Validation useEffect] ✗ Missing crops:', missingCrops);

      if (retryCountRef.current < MAX_RETRIES) {
        // Retry: re-add missing crops after delay
        retryCountRef.current += 1;
        console.log(`[Validation useEffect] Retry ${retryCountRef.current}/${MAX_RETRIES} scheduled`);

        const retryTimer = setTimeout(() => {
          console.log(`[Validation useEffect] Executing retry ${retryCountRef.current}`);
          for (const cropKey of missingCrops) {
            console.log(`[Validation useEffect] Re-adding crop: ${cropKey}`);
            addCropToSelection(cropKey, true);
          }
        }, 200);

        return () => clearTimeout(retryTimer);
      } else {
        // Max retries reached: show error
        console.error('[Validation useEffect] Max retries reached. Failed crops:', missingCrops);
        const failedCropNames = missingCrops.join(', ');
        setRecommendationError(
          `Failed to add some crops: ${failedCropNames}. Please add them manually or try again.`
        );
        setRecommendationErrorType('general');
        
        pendingCropAdditionRef.current = null;
        retryCountRef.current = 0;
      }
    }
  }, [selectedCrops.length, selectedCrops.map(c => c.cropKey).join(','), handleNavigation]);

  const renderCropTreatmentStep = () => {
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-semibold mb-3 text-primary-800">{getText(lang, 'onboarding.treatmentForAllCrops')}</h3>
        {selectedCrops.map((crop) => (
          <div key={crop.id} className="bg-primary-50 p-4 rounded border border-primary-200">
            <p className="text-sm font-semibold text-primary-800 mb-3">{crops[crop.cropKey]?.name}</p>
            
            {(crop.cropKey === 'barley' || crop.cropKey === 'foxtailmillet') ? (
              <div className="space-y-2 mb-4">
                {getTreatmentExplanations(crop.cropKey).map((item, tIndex) => {
                  const isExpanded = expandedTreatments[`${crop.id}-treatment-${tIndex}`] || false;
                  return (
                    <div key={tIndex} className="border border-gray-300 rounded-lg overflow-hidden">
                      <button
                        onClick={() => setExpandedTreatments(prev => ({
                          ...prev,
                          [`${crop.id}-treatment-${tIndex}`]: !prev[`${crop.id}-treatment-${tIndex}`]
                        }))}
                        className="w-full bg-white border-0 rounded-lg p-3 cursor-pointer hover:bg-gray-50 transition text-left flex items-center justify-between min-h-12"
                      >
                        <span className="text-sm font-semibold text-gray-800">
                          {item.step}
                        </span>
                        <span className="text-lg">ℹ️</span>
                      </button>
                      
                      {isExpanded && (
                        <div className="bg-gray-50 border-t border-gray-200 p-4 text-sm text-gray-700 space-y-3">
                          <div>
                            <p className="font-semibold text-gray-800 mb-1">📝 {getText(lang, 'onboarding.treatment.simpleExplanation') || 'What to do'}</p>
                            <p>{item.explanation}</p>
                          </div>
                          
                          {item.why && (
                            <div>
                              <p className="font-semibold text-gray-800 mb-1">💡 {getText(lang, 'onboarding.treatment.why') || 'Why is this important?'}</p>
                              <p>{item.why}</p>
                            </div>
                          )}
                          
                          {item.how && item.how.length > 0 && (
                            <div>
                              <p className="font-semibold text-gray-800 mb-1">🔧 {getText(lang, 'onboarding.treatment.how') || 'How to do it'}</p>
                              <ol className="list-decimal list-inside space-y-1 ml-2">
                                {item.how.map((step, hIndex) => (
                                  <li key={hIndex}>{step}</li>
                                ))}
                              </ol>
                            </div>
                          )}
                          
                          {item.costTips && (
                            <div>
                              <p className="font-semibold text-gray-800 mb-1">💰 {getText(lang, 'onboarding.treatment.costTips') || 'Cost & Tips'}</p>
                              <p>{item.costTips}</p>
                            </div>
                          )}
                          
                          {item.guideLinks && item.guideLinks.length > 0 && (
                            <div>
                              <p className="font-semibold text-gray-800 mb-1">📖 {getText(lang, 'onboarding.planting.guideLinks') || 'Guides'}</p>
                              <div className="space-y-1">
                                {item.guideLinks.map((link, lIndex) => (
                                  <a
                                    key={lIndex}
                                    href={link.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary-600 hover:text-primary-700 underline text-xs block"
                                    onMouseEnter={(e) => handleLinkHover(link.url, e)}
                                    onMouseLeave={handleLinkLeave}
                                    onFocus={(e) => handleLinkHover(link.url, e)}
                                    onBlur={handleLinkLeave}
                                    onClick={(e) => handleLinkHover(link.url, e)}
                                  >
                                    {link.text}
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs sm:text-sm text-gray-700 space-y-2 mb-4">
                {crops[crop.cropKey]?.soilTreatment && crops[crop.cropKey].soilTreatment.length > 0 ? (
                  <ul className="list-disc list-inside space-y-1 ml-2">
                    {crops[crop.cropKey].soilTreatment.map((step, sIndex) => (
                      <li key={sIndex}>{step}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-gray-600">{getText(lang, 'onboarding.noTreatmentRequired') || 'No specific soil treatment required'}</p>
                )}
              </div>
            )}
            
            {/* Treatment completion checkbox */}
            <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-300">
              <input
                type="checkbox"
                id={`treatment-${crop.id}`}
                checked={cropTreatment[crop.id] || false}
                onChange={(e) => updateCropTreatment(crop.id, e.target.checked)}
                className="w-4 h-4 cursor-pointer"
              />
              <label htmlFor={`treatment-${crop.id}`} className="text-xs sm:text-sm text-gray-700 cursor-pointer">
                {getText(lang, 'onboarding.treatmentCompleted') || 'I have completed the soil treatment'}
              </label>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-primary-50 to-primary-100 p-4 sm:p-6">
      <div className="max-w-2xl mx-auto">
        <p className="text-right text-sm font-semibold text-primary-700 mb-1">{Math.round(progress)}% Complete</p>
        <div className="progress-bar mb-4 h-3 shadow-sm">
          <div className="progress-fill progress-animate" style={{ width: `${progress}%` }} />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={`${page}-${direction}`}
            {...getVariants()}
            className="bg-white rounded-xl shadow-lg p-6 sm:p-8"
          >
            <h2 className="text-xl sm:text-2xl font-bold mb-2 text-primary-800">{getText(lang, getStepTitle())}</h2>
            <p className="text-xs sm:text-sm text-gray-600 mb-4">{`Step ${index+1} of ${total}`}</p>

            {validationError && (
              <div className="mb-4 bg-red-50 border border-red-300 rounded p-3 flex items-start gap-2">
                <span className="text-red-600 font-bold">⚠️</span>
                <p className="text-sm text-red-700 font-medium">{validationError}</p>
              </div>
            )}

            {page === 'init-area' && renderAreaStep()}
            {page === 'init-region' && (
              <div>
                <label className="block text-sm font-medium text-primary-700 mb-2">{getText(lang, 'onboarding.region')}</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    className="border border-primary-300 p-3 rounded flex-1 min-h-[44px]" 
                    value={farm.region || ''} 
                    onChange={(e) => updateField('region', e.target.value)}
                  />
                  <button 
                    className="px-4 py-3 bg-info-500 hover:bg-info-600 text-white rounded transition min-h-[44px] text-sm font-medium" 
                    onClick={handleUseLocation}
                    disabled={geoLoading}
                  >
                    {locationButtonText}
                  </button>
                </div>
              </div>
            )}
            {page === 'init-ph' && renderPHStep()}
            {page === 'init-soil' && renderSoilStep()}
            {page === 'init-irrigation' && renderIrrigationStep()}
            {page === 'init-labour' && renderLabourStep()}
            {page === 'init-crop-choice' && (
              <div className="space-y-3">
                <h3 className="text-base font-semibold text-primary-800">Have you already bought specific crop seeds?</h3>
                <button 
                  onClick={() => {
                    setIsAutoRecommended(false);
                    handleNavigation('init-crop-select');
                  }}
                  className="w-full px-4 py-3 min-h-[44px] bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition font-semibold text-sm"
                >
                  Yes
                </button>
                <button 
                  onClick={() => handleNavigation('init-crop-recommend')}
                  className="w-full px-4 py-3 min-h-[44px] bg-info-500 hover:bg-info-600 text-white rounded-lg transition font-semibold text-sm"
                >
                  No, Recommend Crops for Me
                </button>
                <button 
                  onClick={() => {
                    setIsAutoRecommended(false);
                    handleNavigation('init-crop-select');
                  }}
                  className="w-full px-4 py-3 min-h-[44px] bg-gray-100 border border-primary-300 text-primary-700 hover:bg-gray-50 rounded-lg transition font-semibold text-sm"
                >
                  No (Select from available)
                </button>
              </div>
            )}
            {page === 'init-crop-recommend' && renderCropRecommendationStep()}
            {page === 'init-crop-select' && (
              <div>
                <h3 className="text-lg font-semibold mb-3 text-primary-800">{getText(lang, 'onboarding.selectedCrops')}</h3>
                {selectedCrops.length > 0 && (
                  <div className="mb-4 bg-primary-50 p-3 rounded border border-primary-200">
                    <div className="space-y-2 mb-3">
                      {selectedCrops.map(sc => (
                        <div key={sc.id} className="flex justify-between items-center bg-white p-2 rounded border border-primary-100">
                          <span className="text-sm font-medium text-primary-700">{crops[sc.cropKey]?.name}</span>
                          <button
                            onClick={() => removeCropFromSelection(sc.id)}
                            className="text-xs px-2 py-1 bg-red-100 text-red-700 hover:bg-red-200 rounded"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={() => handleNavigation('init-crop-details')}
                      disabled={selectedCrops.length === 0}
                      className="w-full px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-300 text-white rounded text-sm font-medium"
                    >
                      {getText(lang, 'common.next') || 'Next'} →
                    </button>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {Object.keys(crops).map(key => {
                    const c = crops[key];
                    const isSelected = selectedCrops.some(sc => sc.cropKey === key);
                    return (
                      <div key={key} className={`card rounded border p-3 ${isSelected ? 'bg-success-50 border-success-400 border-2' : 'bg-primary-50'}`}>
                        <h4 className="text-sm font-semibold text-primary-800 mb-2">{c.name}</h4>
                        <button 
                          onClick={() => addCropToSelection(key)}
                          className={`w-full px-4 py-2 min-h-[44px] rounded text-sm font-medium ${
                            isSelected ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-primary-600 hover:bg-primary-700 text-white'
                          }`}
                        >
                          {isSelected ? 'Deselect' : 'Select'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {page === 'init-crop-details' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold mb-3 text-primary-800">{getText(lang, 'onboarding.cropDetails')}</h3>
                {selectedCrops.map((crop, idx) => (
                  <div key={crop.id} className="bg-primary-50 p-4 rounded border border-primary-200">
                    <p className="text-sm font-semibold text-primary-800 mb-3">{crops[crop.cropKey]?.name} ({idx + 1} of {selectedCrops.length})</p>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-primary-700 mb-1">Area</label>
                        <div className="flex gap-2">
                          <input 
                            type="number" 
                            className="border p-2 rounded flex-1 text-sm" 
                            value={crop.area || ''} 
                            onChange={(e) => updateCropDetail(crop.id, 'area', e.target.value)}
                            placeholder="Enter area"
                          />
                          <select 
                            className="border p-2 rounded text-sm" 
                            value={crop.unit || 'acre'} 
                            onChange={(e) => updateCropDetail(crop.id, 'unit', e.target.value)}
                          >
                            <option value="acre">{getText(lang, 'units.acre')}</option>
                            <option value="hectare">{getText(lang, 'units.hectare')}</option>
                            <option value="bigha">{getText(lang, 'units.bigha')}</option>
                            <option value="guntha">{getText(lang, 'units.guntha')}</option>
                            <option value="kani">{getText(lang, 'units.kani')}</option>
                            <option value="cent">{getText(lang, 'units.cent')}</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-primary-700 mb-1">Planting Date</label>
                        <input 
                          type="date" 
                          className="w-full border p-2 rounded text-sm" 
                          value={crop.plantedDate || ''} 
                          onChange={(e) => updateCropDetail(crop.id, 'plantedDate', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {page === 'init-crop-treatment' && renderCropTreatmentStep()}
            {page === 'init-crop-planting' && renderCropPlantingStep()}
            {page === 'init-crop-confirm' && (
              <div>
                <h3 className="text-lg font-semibold mb-3 text-primary-800">{getText(lang, 'onboarding.confirmAllCrops')}</h3>
                <div className="bg-primary-50 p-4 rounded border border-primary-200 mb-4 text-xs sm:text-sm text-gray-700 space-y-1">
                  <p><strong>Farm Area:</strong> {farm.area} {getText(lang, 'onboarding.areaUnit')}</p>
                  <p><strong>Region:</strong> {farm.region}</p>
                  <p><strong>pH:</strong> {farm.ph}</p>
                  <p><strong>Soil:</strong> {farm.soilType}</p>
                  {farm.irrigation && <p><strong>Irrigation:</strong> {farm.irrigation}</p>}
                  <p className="font-semibold mt-2">Crops:</p>
                  <ul className="list-disc ml-5">
                    {selectedCrops.map((crop) => (
                      <li key={crop.id}>{crops[crop.cropKey]?.name}: {crop.area} {crop.unit}</li>
                    ))}
                  </ul>
                </div>
                <button 
                  onClick={() => {
                    setIsSavingFarm(true);
                    setFarmSaveError('');
                    
                    try {
                      const cropsArray = selectedCrops.map(c => ({
                        id: c.id,
                        cropKey: c.cropKey,
                        area: parseFloat(c.area),
                        unit: c.unit,
                        plantedDate: c.plantedDate,
                        lastIrrigation: c.plantedDate,
                        lastFertilized: c.plantedDate,
                        treatmentCompleted: cropTreatment[c.id] || false,
                        notes: '',
                      }));
                      const completeFarm = { ...farm, crops: cropsArray, setupCompletedAt: new Date().toISOString(), isSetupComplete: true };
                      
                      saveFarmDataLocal(completeFarm);
                      setFarm(completeFarm);
                      
                      setTimeout(() => {
                        setIsSavingFarm(false);
                        setPage('dashboard');
                      }, 300);
                    } catch (error) {
                      console.error('Error saving farm data:', error);
                      setFarmSaveError('Failed to save farm data. Please try again.');
                      setIsSavingFarm(false);
                    }
                  }} 
                  disabled={isSavingFarm}
                  className="w-full px-4 py-3 min-h-[44px] bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400 text-white rounded transition font-semibold text-sm"
                >
                  {isSavingFarm ? 'Saving...' : getText(lang, 'common.submit') || 'Start Farming'}
                </button>
                {farmSaveError && (
                  <div className="mt-3 bg-red-50 border border-red-200 rounded p-3">
                    <p className="text-sm text-red-700">{farmSaveError}</p>
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 flex justify-between gap-3">
              <button 
                disabled={index <= 0 || isNavigating} 
                onClick={() => handleNavigation(steps[Math.max(0, index-1)], true)} 
                className="px-4 py-3 min-h-[44px] bg-white border border-primary-300 text-primary-700 hover:bg-primary-50 rounded transition disabled:opacity-50 disabled:cursor-not-allowed font-medium flex-1"
              >
                {getText(lang, 'common.back') || 'Back'}
              </button>
              {page !== 'init-crop-confirm' && (
                <button 
                  disabled={isNavigating}
                  onClick={() => handleNavigation(steps[Math.min(steps.length-1, index+1)])} 
                  className="px-4 py-3 min-h-[44px] bg-primary-600 hover:bg-primary-700 text-white rounded transition disabled:opacity-50 disabled:cursor-not-allowed font-medium flex-1"
                >
                  {getText(lang, 'common.next') || 'Next'} →
                </button>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <PHVideoModal 
        isOpen={showPHVideo} 
        onClose={() => setShowPHVideo(false)} 
        lang={lang} 
      />

      <IrrigationHelpModal
        isOpen={showIrrigationHelp}
        onClose={() => setShowIrrigationHelp(false)}
        lang={lang}
        irrigationMethod={selectedIrrigationForHelp}
      />
    </div>
  );
}
