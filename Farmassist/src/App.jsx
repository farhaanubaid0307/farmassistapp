import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { generateCropId } from './utils/id.js';
import { motion, AnimatePresence } from 'framer-motion';
import { getText } from './data/translations.js';
import crops from './data/cropDatabase.js';
import calc from './utils/calculations.js';
import WelcomePage from './components/WelcomePage.jsx';
import AboutUs from './components/AboutUs.jsx';
import LanguageSelect from './components/LanguageSelect.jsx';
import Dashboard from './components/Dashboard';
import Finance from './components/Finance';
import CropDetail from './components/CropDetail';
import DigitalTwin from './components/DigitalTwin';
import Onboarding from './components/Onboarding';
import Login from './components/Login';
import { useAuth } from './hooks/useAuth';
import { getFarmDataLocal, saveFarmDataLocal, deleteFarmDataLocal } from './services/storageService.js';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

const OPENWEATHER_API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY || "";

// Define all onboarding page steps
const ONBOARDING_PAGES = [
    'init-intro',
    'init-area',
    'init-region',
    'init-ph',
    'init-soil',
    'init-irrigation',
    'init-labour',
    'init-crop-choice',
    'init-crop-recommend',
    'init-crop-select',
    'init-crop-details',
    'init-crop-treatment',
    'init-crop-planting',
    'init-crop-confirm'
  ];

export default function App() {
  const [page, setPage] = useState('welcome');
  const [farm, setFarm] = useState(null);
  const [lang, setLang] = useState('english');
  // Auth hook uses local storage by default (see useAuth.js)
  // Backend API auth is disabled for offline demo mode
  const { login, register, loginAsGuest } = useAuth();
  const [displayLang, setDisplayLang] = useState('english'); // Force English for post-onboarding
  const [autoDetect, setAutoDetect] = useState(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [selectedCrops, setSelectedCrops] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [rateLimitWait, setRateLimitWait] = useState(0);
  const [locationButtonText, setLocationButtonText] = useState('Use Location');
  const [notesText, setNotesText] = useState(() => {
    try {
      const savedFarm = getFarmDataLocal();
      return savedFarm?.notes || '';
    } catch {
      return '';
    }
  });
  const [loading, setLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [selectedCropId, setSelectedCropId] = useState(null);
  const countdownIntervalRef = useRef(null);
  const [direction, setDirection] = useState('forward');
  const [isNavigating, setIsNavigating] = useState(false);
  const [validationError, setValidationError] = useState('');

  const selectedCrop = useMemo(() => {
    if (!farm || !farm.crops || farm.crops.length === 0) return null;
    if (selectedCropId) {
      return farm.crops.find(c => c.id === selectedCropId) || farm.crops[0];
    }
    return farm.crops[0];
  }, [farm, farm?.crops, selectedCropId]);

  const updateField = (key, value) => setFarm(prev => ({ ...prev, [key]: value }));

  const resetAll = () => {
    setFarm({});
    setSelectedCrops([]);
    setNotesText('');
    setSelectedCropId(null);
    try {
      deleteFarmDataLocal();
    } catch (err) {
      console.error('Error deleting farm data:', err);
    }
    setPage('login');
  };

  const updateFarm = async (partialFarmData) => {
    const updatedFarm = { ...farm, ...partialFarmData };
    setFarm(updatedFarm);
    try {
      saveFarmDataLocal(updatedFarm);
      return updatedFarm;
    } catch (err) {
      console.error('Error saving farm data:', err);
      throw err;
    }
  };

  const refreshFarm = async () => {
    setLoading(true);
    try {
      const savedFarm = getFarmDataLocal();
      if (savedFarm) {
        setFarm(savedFarm);
        setNotesText(savedFarm.notes || '');
        if (savedFarm.crops && savedFarm.crops.length > 0) {
          setSelectedCrops(savedFarm.crops);
          setSelectedCropId(savedFarm.crops[0].id);
        }
      }
    } catch (err) {
      console.error('Error loading farm data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    try {
      console.log('[App] Initializing farm state from localStorage');
      const storedFarmData = localStorage.getItem('farmData');
      
      if (storedFarmData) {
        const parsedFarmData = JSON.parse(storedFarmData);
        console.log('[App] Farm data loaded:', parsedFarmData);
        setFarm(parsedFarmData);
        
        if (parsedFarmData.crops && parsedFarmData.crops.length > 0) {
          const cropsWithIds = parsedFarmData.crops.map((crop, idx) => ({
            id: crop.id || `crop-${idx}`,
            cropKey: crop.cropKey,
            area: crop.area,
            unit: crop.unit,
            plantedDate: crop.plantedDate,
            lastIrrigation: crop.lastIrrigation,
            lastFertilized: crop.lastFertilized,
            treatmentCompleted: crop.treatmentCompleted || false,
            notes: crop.notes || '',
          }));
          setSelectedCrops(cropsWithIds);
          console.log('[App] Crops loaded:', cropsWithIds);
        }
      } else {
        console.log('[App] No farm data found in localStorage');
        setFarm(null);
      }
    } catch (error) {
      console.error('[App] Error initializing farm state:', error);
      setFarm(null);
    }
  }, []);

  useEffect(() => {
    // Initialize farm state if entering onboarding and farm is null
    if (ONBOARDING_PAGES.includes(page) && !farm) {
      setFarm({
        area: null,
        unit: 'acre',
        region: '',
        soilType: '',
        ph: null,
        irrigationType: '',
        labourAvailable: false,
        notes: '',
        crops: [],
      });
    }
  }, [page, farm]);

  useEffect(() => {
    if (farm && farm.crops && farm.crops.length > 0 && selectedCropId === null) {
      setSelectedCropId(farm.crops[0].id);
    }
  }, [farm, farm?.crops, selectedCropId]);

  // Auto-redirect based on auth and farm setup state
  useEffect(() => {
    // Only auto-redirect if farm setup is COMPLETE
    // Don't auto-redirect to onboarding just because farm exists
    if (farm?.isSetupComplete === true) {
      setPage('dashboard');
    }
  }, [farm?.isSetupComplete]);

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
    } else {
      clearInterval(countdownIntervalRef.current);
    }
    return () => clearInterval(countdownIntervalRef.current);
  }, [rateLimitWait]);

  const handleUseLocation = async () => {
    setGeoLoading(true);
    setLocationButtonText('Getting location...');

    try {
      const isNative = Capacitor.isNativePlatform();
      let latitude, longitude;

      if (isNative) {
        // Native platform: request permissions first
        try {
          const permissionStatus = await Geolocation.requestPermissions();
          
          if (permissionStatus.location !== 'granted') {
            setLocationButtonText('Permission Denied');
            setGeoLoading(false);
            setTimeout(() => setLocationButtonText('Use Location'), 3000);
            return;
          }
        } catch (permError) {
          console.error('Permission request error:', permError);
          setLocationButtonText('Permission Denied');
          setGeoLoading(false);
          setTimeout(() => setLocationButtonText('Use Location'), 3000);
          return;
        }

        // Get position on native platform
        try {
          const position = await Geolocation.getCurrentPosition({
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0,
          });
          latitude = position.coords.latitude;
          longitude = position.coords.longitude;
        } catch (geoError) {
          console.error('Geolocation error:', geoError);
          
          if (geoError.message.includes('Location services are not enabled')) {
            setLocationButtonText('Location services disabled');
          } else if (geoError.message.includes('Permission denied')) {
            setLocationButtonText('Permission Denied');
          } else {
            setLocationButtonText('Location error');
          }
          
          setGeoLoading(false);
          setTimeout(() => setLocationButtonText('Use Location'), 3000);
          return;
        }
      } else {
        // Web platform: use navigator geolocation
        await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              latitude = position.coords.latitude;
              longitude = position.coords.longitude;
              resolve();
            },
            (error) => {
              reject(error);
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
          );
        });
      }

      // Update coordinates field
      updateField('coordinates', { lat: latitude, lon: longitude });

      // Reverse geocode to get region/city name
      try {
        const response = await fetch(
          `https://api.openweathermap.org/geo/1.0/reverse?lat=${latitude}&lon=${longitude}&limit=1&appid=${import.meta.env.VITE_OPENWEATHER_API_KEY}`
        );
        const data = await response.json();
        if (data.length > 0) {
          const cityName = data[0].name;
          updateField('region', cityName);
        }
      } catch (geocodeError) {
        console.error('Reverse geocoding error:', geocodeError);
      }

      setLocationButtonText('Location Set ✓');
      setGeoLoading(false);
      setTimeout(() => setLocationButtonText('Use Location'), 3000);
    } catch (error) {
      console.error('Unexpected error in handleUseLocation:', error);
      setLocationButtonText('Location error');
      setGeoLoading(false);
      setTimeout(() => setLocationButtonText('Use Location'), 3000);
    }
  };

  const getStepTitle = () => {
    const titleMap = {
      'login': 'login.welcome',
      'init-area': 'onboarding.area',
      'init-region': 'onboarding.region',
      'init-ph': 'onboarding.ph',
      'init-soil': 'onboarding.soilType',
      'init-irrigation': 'onboarding.irrigation',
      'init-labour': 'onboarding.labour',
      'init-crop-choice': 'onboarding.selectedCrops',
      'init-crop-select': 'onboarding.selectedCrops',
      'init-crop-details': 'onboarding.cropDetails',
      'init-crop-treatment': 'onboarding.treatmentForAllCrops',
      'init-crop-planting': 'onboarding.plantingInstructionsForAll',
      'init-crop-confirm': 'onboarding.confirmAllCrops'
    };
    return titleMap[page] || 'login.welcome';
  };

  const addCropToSelection = (cropKey, forceAdd = false) => {
    setSelectedCrops(prevCrops => {
      const cropExists = prevCrops.some(c => c.cropKey === cropKey);
      
      if (forceAdd) {
        // Force-add mode: only add if not already present
        if (cropExists) {
          return prevCrops; // Do nothing if crop already exists
        }
        // Add new crop
        const newCrop = {
          id: Date.now() + Math.random(),
          cropKey: cropKey,
          area: null,
          unit: 'acre',
          plantedDate: null
        };
        return [...prevCrops, newCrop];
      } else {
        // Toggle mode (original behavior for manual selection)
        if (cropExists) {
          return prevCrops.filter(c => c.cropKey !== cropKey);
        } else {
          const newCrop = {
            id: Date.now() + Math.random(),
            cropKey: cropKey,
            area: null,
            unit: 'acre',
            plantedDate: null
          };
          return [...prevCrops, newCrop];
        }
      }
    });
  };

  // Navigation guard: Check if farm setup is complete
  const isSetupComplete = farm?.isSetupComplete !== false && farm?.crops && farm.crops.length > 0;

  // Handle page navigation with setup guards
  const handleSetPage = (newPage) => {
    // Pages that require setup
    const setupRequiredPages = ['dashboard', 'finance', 'crop-detail', 'digital-twin'];
    
    if (setupRequiredPages.includes(newPage) && !isSetupComplete) {
      console.warn('[App] Setup incomplete, redirecting to onboarding');
      setPage('init-area');
      return;
    }
    
    setPage(newPage);
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      <AnimatePresence mode="wait">
        {page === 'welcome' && (
          <motion.div
            key="welcome"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <WelcomePage setPage={handleSetPage} lang={lang} />
          </motion.div>
        )}

        {page === 'language-select' && (
          <motion.div
            key="language-select"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <LanguageSelect setPage={handleSetPage} setLang={setLang} lang={lang} />
          </motion.div>
        )}

        {page === 'about-us' && (
          <motion.div
            key="about-us"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <AboutUs setPage={handleSetPage} lang={lang} />
          </motion.div>
        )}

        {/* Authentication login page */}
        {page === 'auth-login' && (
          <motion.div
            key="auth-login"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Login
              setPage={handleSetPage}
              lang={lang}
              login={login}
              register={register}
              loginAsGuest={loginAsGuest}
              appName="Fasal Vision"
            />
          </motion.div>
        )}

        {/* Onboarding pages - only render if farm is initialized */}
        {ONBOARDING_PAGES.includes(page) && farm && (
          <motion.div 
            key="onboarding"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Onboarding 
              page={page}
              setPage={setPage}
              farm={farm}
              setFarm={setFarm}
              lang={lang}
              OPENWEATHER_API_KEY={OPENWEATHER_API_KEY}
              updateField={updateField}
              selectedCrops={selectedCrops}
              setSelectedCrops={setSelectedCrops}
              addCropToSelection={addCropToSelection}
              handleUseLocation={handleUseLocation}
              geoLoading={geoLoading}
              locationButtonText={locationButtonText}
              fieldErrors={fieldErrors}
              setFieldErrors={setFieldErrors}
              isOnline={isOnline}
            />
          </motion.div>
        )}

        {/* Post-onboarding pages */}
        {page === 'dashboard' && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Dashboard 
              setPage={handleSetPage}
              farm={farm}
              selectedCrop={selectedCrop}
              selectedCropId={selectedCropId}
              setSelectedCropId={setSelectedCropId}
              lang={lang}
              loading={loading}
              isOnline={isOnline}
              updateFarm={updateFarm}
              resetAll={resetAll}
              notesText={notesText}
              setNotesText={setNotesText}
              OPENWEATHER_API_KEY={OPENWEATHER_API_KEY}
            />
          </motion.div>
        )}
        {page === 'finance' && (
          <motion.div
            key="finance"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Finance 
              setPage={handleSetPage}
              farm={farm}
              selectedCrop={selectedCrop}
              selectedCropId={selectedCropId}
              setSelectedCropId={setSelectedCropId}
              lang={lang}
            />
          </motion.div>
        )}
        {page === 'crop-detail' && (
          <motion.div
            key="crop-detail"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <CropDetail 
              setPage={handleSetPage}
              farm={farm}
              selectedCrop={selectedCrop}
              selectedCropId={selectedCropId}
              setSelectedCropId={setSelectedCropId}
              lang={lang}
            />
          </motion.div>
        )}
        {page === 'digital-twin' && (
          <motion.div
            key="digital-twin"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <DigitalTwin
              farm={farm}
              setPage={setPage}
              lang={lang}
              OPENWEATHER_API_KEY={OPENWEATHER_API_KEY}
              updateFarm={updateFarm}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
