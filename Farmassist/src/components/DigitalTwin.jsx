import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Sky, Stars, PointerLockControls } from '@react-three/drei';
import { motion } from 'framer-motion';
import { buildGridData, aggregateAlerts, detectUnexpectedChanges, createDemoCropZone } from '../utils/digitalTwinHelpers';
import { getText } from '../data/translations';
import { getCurrentGrowthStage } from '../utils/calculations';
import crops from '../data/cropDatabase';
import CropZone3D from './CropZone3D';

const DigitalTwin = ({ farm, setPage, lang, OPENWEATHER_API_KEY, updateFarm }) => {
  // State management
  const [selectedZone, setSelectedZone] = useState(null);
  const [currentWeather, setCurrentWeather] = useState(null);
  const [previousWeather, setPreviousWeather] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [taskFeedback, setTaskFeedback] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherUnavailable, setWeatherUnavailable] = useState(false);
  const [useFirstPerson, setUseFirstPerson] = useState(false);

  // Guard: setup incomplete only
  if (!farm?.isSetupComplete) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-4 sm:p-6 flex items-center justify-center"
      >
        <div className="text-center max-w-md">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">
            {getText(lang, 'digitalTwin.setupIncomplete')}
          </h2>
          <p className="text-gray-600 mb-6">
            {getText(lang, 'digitalTwin.completeSetupFirst')}
          </p>
          <button
            onClick={() => setPage('dashboard')}
            className="px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-lg transition-colors"
          >
            {getText(lang, 'digitalTwin.completeSetup')}
          </button>
        </div>
      </motion.div>
    );
  }

  // Fetch weather
  useEffect(() => {
    const fetchWeather = async () => {
      if (!OPENWEATHER_API_KEY) {
        setCurrentWeather({
          temp: 25,
          humidity: 60,
          rainfall: 0,
          isMock: true
        });
        setWeatherUnavailable(true);
        return;
      }

      setWeatherLoading(true);
      setWeatherUnavailable(false);
      try {
        const lat = 12.9716;
        const lng = 77.5946;
        const response = await fetch(
          `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}&appid=${OPENWEATHER_API_KEY}&units=metric`
        );
        if (response.ok) {
          const data = await response.json();
          setPreviousWeather(currentWeather);
          setCurrentWeather({
            temp: data.main.temp,
            humidity: data.main.humidity,
            rainfall: data.rain?.['1h'] || 0,
            condition: data.weather[0].main
          });
        } else {
          throw new Error('Weather fetch failed');
        }
      } catch (error) {
        console.error('Weather fetch error:', error);
        setCurrentWeather({
          temp: 25,
          humidity: 60,
          rainfall: 0,
          isMock: true
        });
        setWeatherUnavailable(true);
      } finally {
        setWeatherLoading(false);
      }
    };

    fetchWeather();
    const interval = setInterval(fetchWeather, 600000);
    return () => clearInterval(interval);
  }, [OPENWEATHER_API_KEY]);

  // Aggregate alerts
  useEffect(() => {
    const aggregated = aggregateAlerts(farm.crops, crops, lang);
    setAlerts(aggregated);
  }, [farm.crops, lang]);

  // Detect unexpected changes
  useEffect(() => {
    if (previousWeather && currentWeather) {
      const changes = detectUnexpectedChanges(previousWeather, currentWeather);
      if (changes.length > 0) {
        console.warn('Unexpected weather changes:', changes);
      }
    }
  }, [previousWeather, currentWeather]);

  // Handlers
  const handleZoneClick = useCallback((zoneId) => {
    if (zoneId === 'demo-crop') return;
    setSelectedZone(zoneId);
  }, []);

  const handleMarkIrrigationComplete = useCallback(() => {
    if (!selectedZone) return;
    const updatedCrops = farm.crops.map(c =>
      c.id === selectedZone
        ? { ...c, lastIrrigation: new Date().toISOString() }
        : c
    );
    updateFarm({ crops: updatedCrops });
    setTaskFeedback('✅ Irrigation task marked complete!');
    setTimeout(() => setTaskFeedback(null), 3000);
  }, [selectedZone, farm.crops, updateFarm]);

  const handleMarkFertilizerComplete = useCallback(() => {
    if (!selectedZone) return;
    const updatedCrops = farm.crops.map(c =>
      c.id === selectedZone
        ? { ...c, lastFertilized: new Date().toISOString() }
        : c
    );
    updateFarm({ crops: updatedCrops });
    setTaskFeedback('✅ Fertilizer task marked complete!');
    setTimeout(() => setTaskFeedback(null), 3000);
  }, [selectedZone, farm.crops, updateFarm]);

  const selectedCrop = useMemo(
    () => farm.crops.find(c => c.id === selectedZone),
    [farm.crops, selectedZone]
  );

  const selectedCropDatabaseInfo = useMemo(
    () => selectedCrop ? crops[selectedCrop.cropKey] : null,
    [selectedCrop]
  );

  // Render functions
  const renderWeatherBanner = () => {
    if (!currentWeather) return null;
    
    return (
      <div className="absolute top-4 left-4 right-4 z-10 bg-white/90 backdrop-blur rounded-lg shadow-lg p-3 sm:p-4 max-w-sm">
        <h3 className="text-base sm:text-lg font-bold text-gray-800 mb-2">🌤️ Weather</h3>
        
        <p className="text-xs text-gray-600 mb-2">📍 Bengaluru</p>
        
        {currentWeather?.isMock && (
          <div className="mb-2 bg-yellow-50 border border-yellow-200 rounded p-2">
            <p className="text-yellow-800 text-xs">
              Showing weather for Bengaluru
            </p>
          </div>
        )}
        
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 text-xs sm:text-sm">
          <div>
            <span className="text-gray-600">🌡️ </span>
            <span className="font-semibold">{currentWeather.temp || currentWeather.main?.temp}°C</span>
          </div>
          <div>
            <span className="text-gray-600">💧 </span>
            <span className="font-semibold">{currentWeather.humidity || currentWeather.main?.humidity}%</span>
          </div>
          <div>
            <span className="text-gray-600">🌧️ </span>
            <span className="font-semibold">{currentWeather.rainfall || 0}mm</span>
          </div>
        </div>
      </div>
    );
  };

  const renderAlertsOverlay = () => {
    if (alerts.length === 0) return null;
    
    return (
      <div className="absolute top-24 left-4 right-4 z-10 bg-red-50/90 backdrop-blur border border-red-200 rounded-lg p-3 sm:p-4 max-h-32 sm:max-h-40 overflow-y-auto max-w-sm">
        <h4 className="text-red-800 font-bold text-sm sm:text-base mb-2">🚨 Active Alerts</h4>
        <div className="space-y-1 sm:space-y-2">
          {alerts.slice(0, 5).map((alert, idx) => (
            <p key={idx} className="text-red-700 text-xs sm:text-sm">
              • {alert.message || (typeof alert === 'string' ? alert : JSON.stringify(alert))}
            </p>
          ))}
        </div>
      </div>
    );
  };

  const render3DScene = () => {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    
    // Build gridData with user crops and always include demo crop
    const userCrops = farm?.crops?.length > 0 
      ? buildGridData(farm, farm.crops, currentWeather, alerts) 
      : [];
    const demoCrop = createDemoCropZone();
    const gridData = [...userCrops, demoCrop];
    
    // Derive sky parameters from temperature
    const temp = currentWeather?.temp || currentWeather?.main?.temp || 25;
    const skyInclination = temp < 15 ? 0.75 : temp > 30 ? 0.4 : 0.6;
    const skyTurbidity = temp < 15 ? 1.5 : temp > 30 ? 8 : 5;
    
    return (
      <div className="relative w-full h-screen sm:h-[70vh] rounded-lg overflow-hidden shadow-lg">
        <Canvas
          camera={{ position: useFirstPerson ? [0, 1.6, 0] : [0, 50, 50], fov: 50 }}
          shadows={!isMobile}
        >
          {/* Lighting */}
          <ambientLight intensity={0.6} />
          <directionalLight
            position={[10, 20, 10]}
            intensity={1}
            castShadow={!isMobile}
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
          />
          
          {/* Sky with temperature-based coloring */}
          <Sky
            distance={450000}
            sunPosition={[0, 1, 0]}
            inclination={skyInclination}
            azimuth={0.25}
            turbidity={skyTurbidity}
          />
          <Stars radius={100} depth={50} count={isMobile ? 1000 : 5000} factor={4} saturation={0} fade speed={1} />
          
          {/* Ground plane */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow={!isMobile}>
            <planeGeometry args={[200, 200]} />
            <meshStandardMaterial color="#4ade80" roughness={0.8} />
          </mesh>
          
          {/* Crop zones */}
          {gridData.map((zone) => (
            <CropZone3D
              key={zone.id}
              zone={zone}
              isSelected={selectedZone === zone.id}
              onClick={handleZoneClick}
            />
          ))}
          
          {/* Rain particles */}
          {currentWeather?.rainfall > 0 && (
            <points>
              <bufferGeometry>
                <bufferAttribute
                  attach="attributes-position"
                  count={isMobile ? 500 : 2000}
                  array={new Float32Array(Array.from({ length: (isMobile ? 500 : 2000) * 3 }, () => (Math.random() - 0.5) * 100))}
                  itemSize={3}
                />
              </bufferGeometry>
              <pointsMaterial size={0.1} color="#3b82f6" transparent opacity={0.6} />
            </points>
          )}
          
          {/* Camera controls */}
          {useFirstPerson ? (
            <PointerLockControls
              onLock={() => console.log('Locked')}
              onUnlock={() => console.log('Unlocked')}
            />
          ) : (
            <OrbitControls
              enableDamping
              dampingFactor={0.05}
              enablePan={false}
              minDistance={isMobile ? 10 : 20}
              maxDistance={150}
              maxPolarAngle={Math.PI / 2.2}
              touches={{ ONE: 0, TWO: 2 }}
            />
          )}
        </Canvas>
        
        {/* Camera toggle button */}
        <button
          onClick={() => setUseFirstPerson(!useFirstPerson)}
          className="absolute top-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-auto z-20 bg-white/90 hover:bg-white text-gray-800 font-semibold py-3 px-4 sm:py-2 sm:px-4 rounded-lg shadow-md transition-all min-h-[44px]"
        >
          {useFirstPerson ? '🔄 Orbit' : '👁️ Walk'}
        </button>
        
        {/* Demo crop indicator - always visible */}
        <div className="absolute bottom-4 right-4 z-10 bg-blue-50/90 backdrop-blur border border-blue-200 rounded-lg p-3 shadow-lg max-w-xs">
          <p className="text-blue-800 text-sm font-semibold">🎬 Demo Crop</p>
          <p className="text-blue-700 text-xs mt-1">Showcasing Digital Twin at 100% growth. Your crops appear in the main grid.</p>
        </div>
        
        {/* Floating HUD for selected zone */}
        {selectedCrop && (
          <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur rounded-lg p-3 sm:p-4 shadow-xl border-l-4 border-primary-600 z-20 max-w-sm max-h-[50vh] overflow-y-auto">
            <h3 className="font-bold text-gray-800 mb-2 text-base sm:text-lg">
              {selectedCropDatabaseInfo?.name || selectedCrop.cropKey}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm mb-3">
              <div>
                <span className="text-gray-600">Area: </span>
                <span className="font-semibold">{selectedCrop.area} {selectedCrop.unit || 'acre'}</span>
              </div>
              <div>
                <span className="text-gray-600">Planted: </span>
                <span className="font-semibold">{new Date(selectedCrop.plantedDate).toLocaleDateString()}</span>
              </div>
              <div className="col-span-1 sm:col-span-2">
                <span className="text-primary-600 font-semibold text-xs">
                  Growth: {(() => {
                    const growth = getCurrentGrowthStage(selectedCrop.plantedDate, selectedCrop.cropKey);
                    return growth?.stage || 'Unknown';
                  })()}
                </span>
              </div>
            </div>
            
            {taskFeedback && (
              <p className="text-xs text-green-600 font-semibold mb-2">
                {taskFeedback}
              </p>
            )}
            
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleMarkIrrigationComplete();
                }}
                className="flex-1 bg-blue-500 hover:bg-blue-600 text-white text-xs sm:text-sm font-bold py-2 px-3 sm:px-4 rounded transition-colors min-h-[44px] w-full sm:w-auto"
              >
                💧 Mark Irrigated
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleMarkFertilizerComplete();
                }}
                className="flex-1 bg-green-500 hover:bg-green-600 text-white text-xs sm:text-sm font-bold py-2 px-3 sm:px-4 rounded transition-colors min-h-[44px] w-full sm:w-auto"
              >
                🌱 Mark Fertilized
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-4 sm:p-6"
    >
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-800">
              {getText(lang, 'digitalTwin.title')}
            </h1>
            <p className="text-gray-600 mt-1 text-xs sm:text-sm lg:text-base">
              {getText(lang, 'digitalTwin.subtitle')}
            </p>
          </div>
          <button
            onClick={() => setPage('dashboard')}
            className="w-full sm:w-auto bg-gray-600 hover:bg-gray-700 text-white font-semibold py-3 px-4 sm:py-2 sm:px-4 rounded-lg transition-colors min-h-[44px]"
          >
            ← Back
          </button>
        </div>
        
        {/* 3D Scene Container */}
        <div className="relative mb-6">
          {render3DScene()}
          {renderWeatherBanner()}
          {renderAlertsOverlay()}
        </div>
        
        {/* Instructions */}
        <div className="bg-white rounded-lg p-3 sm:p-4 shadow-md">
          <h3 className="font-bold text-gray-800 mb-2 text-sm sm:text-base">🎮 Controls</h3>
          <ul className="text-xs sm:text-sm text-gray-600 space-y-1 max-h-24 sm:max-h-none overflow-auto">
            <li>• <strong>Rotate (Orbit):</strong> Click and drag (or touch and drag on mobile)</li>
            <li>• <strong>Zoom:</strong> Scroll wheel (or pinch on mobile)</li>
            <li>• <strong>Walk (First-Person):</strong> Click Walk button, then use WASD to move and mouse to look</li>
            <li>• <strong>Select Zone:</strong> Click on a crop zone to view details and manage tasks</li>
            <li>• <strong>Pan:</strong> Right-click and drag (or two-finger drag on mobile)</li>
          </ul>
        </div>
      </div>
    </motion.div>
  );
};

export default DigitalTwin;