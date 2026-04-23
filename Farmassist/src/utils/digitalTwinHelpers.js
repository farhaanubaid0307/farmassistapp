import { getCurrentGrowthStage, classifyMoisture } from './calculations';
import crops from '../data/cropDatabase';
import { getText } from '../data/translations';

export function buildGridData(farm, cropsArray, weather, alerts) {
  if (!cropsArray || cropsArray.length === 0) return [];

  const layout = calculate3DGridLayout(cropsArray, 100, 100);
  
  return cropsArray.map((crop, index) => {
    const zoneAlerts = alerts.filter(a => a.zoneId === crop.id || !a.zoneId);
    const status = calculateZoneStatus(crop, zoneAlerts, weather);
    const position = layout.positions[index];
    
    // Lookup crop metadata from database
    const cropMetadata = crops[crop.cropKey];
    const cropName = crop.cropName || cropMetadata?.name || `Crop ${index + 1}`;
    const cropIcon = crop.icon || cropMetadata?.icon || '🌾';

    // Get growth stage
    const growthData = getCurrentGrowthStage(crop.plantedDate, crop.cropKey);
    const growthStage = growthData?.stage || 'Unknown';
    const growthPercent = calculateGrowthPercent(crop.plantedDate, growthData?.daysToMaturity || 120);

    // Calculate harvest date
    const harvestDate = crop.harvestDate || calculateHarvestDate(crop.plantedDate, growthData?.daysToMaturity || 120).toISOString();

    return {
      id: crop.id,
      cropKey: crop.cropKey,
      cropName,
      cropIcon,
      area: crop.area || 1,
      growthStage,
      growthPercent,
      moistureLevel: getMoistureStatus(crop.soilMoisture?.value || 50),
      status,
      alerts: zoneAlerts,
      position,
      plantedDate: crop.plantedDate,
      lastIrrigation: crop.lastIrrigation,
      lastFertilized: crop.lastFertilized,
      harvestDate
    };
  });
}

export function calculateZoneStatus(crop, alerts, weather) {
  const hasHighAlert = alerts.some(a => a.severity === 'HIGH');
  if (hasHighAlert) return 'critical';

  const hasMediumAlert = alerts.some(a => a.severity === 'MEDIUM');
  if (hasMediumAlert) return 'warning';

  return 'healthy';
}

export function detectUnexpectedChanges(previousWeather, currentWeather) {
  const changes = [];

  if (!previousWeather || !currentWeather) {
    return changes;
  }

  // Extract normalized values handling both raw OpenWeather format and normalized format
  const getPrevTemp = () => previousWeather.main?.temp ?? previousWeather.temp;
  const getCurrTemp = () => currentWeather.main?.temp ?? currentWeather.temp;
  
  const getPrevHumidity = () => previousWeather.main?.humidity ?? previousWeather.humidity;
  const getCurrHumidity = () => currentWeather.main?.humidity ?? currentWeather.humidity;

  const prevTemp = getPrevTemp();
  const currTemp = getCurrTemp();
  const prevHumidity = getPrevHumidity();
  const currHumidity = getCurrHumidity();

  // Detect sudden temperature changes (>5°C difference)
  if (prevTemp !== undefined && currTemp !== undefined) {
    const tempDiff = Math.abs(currTemp - prevTemp);
    if (tempDiff > 5) {
      changes.push(`Sudden temperature change: ${tempDiff.toFixed(1)}°C`);
    }
  }

  // Detect sudden humidity changes (>20% difference)
  if (prevHumidity !== undefined && currHumidity !== undefined) {
    const humidityDiff = Math.abs(currHumidity - prevHumidity);
    if (humidityDiff > 20) {
      changes.push(`Sudden humidity change: ${humidityDiff.toFixed(1)}%`);
    }
  }

  return changes;
}

export function aggregateAlerts(crops, cropDatabase, lang) {
  const alerts = [];

  if (!crops || !Array.isArray(crops)) {
    return alerts;
  }

  crops.forEach(crop => {
    const cropData = cropDatabase[crop.cropKey];
    if (!cropData) return;

    const growth = getCurrentGrowthStage(crop.plantedDate, crop.cropKey);
    if (!growth || !growth.stage) return;

    const currentStage = growth.stage;

    // Add pest alerts
    if (cropData.pests && Array.isArray(cropData.pests)) {
      const vulnerablePests = filterPestsByGrowthStage(cropData.pests, currentStage);
      vulnerablePests.forEach(pest => {
        alerts.push({
          zoneId: crop.id,
          severity: 'HIGH',
          message: `🐛 ${crop.cropKey}: ${pest.name} risk in ${currentStage} stage`
        });
      });
    }

    // Add disease alerts
    if (cropData.diseases && Array.isArray(cropData.diseases)) {
      const vulnerableDiseases = filterDiseasesByGrowthStage(cropData.diseases, currentStage);
      vulnerableDiseases.forEach(disease => {
        alerts.push({
          zoneId: crop.id,
          severity: 'HIGH',
          message: `🦠 ${crop.cropKey}: ${disease.name} risk in ${currentStage} stage`
        });
      });
    }

    // Add irrigation schedule alerts
    if (cropData.schedule?.irrigation && currentStage) {
      const irrigationInterval = cropData.schedule.irrigation[currentStage];
      if (irrigationInterval) {
        const lastIrrigation = crop.lastIrrigation ? new Date(crop.lastIrrigation) : new Date(crop.plantedDate);
        const daysSinceIrrigation = Math.floor((new Date() - lastIrrigation) / (1000 * 60 * 60 * 24));
        if (daysSinceIrrigation >= irrigationInterval) {
          alerts.push({
            zoneId: crop.id,
            severity: 'MEDIUM',
            message: `💧 ${crop.cropKey}: Due for irrigation (${daysSinceIrrigation} days since last)`
          });
        }
      }
    }

    // Add fertilizer schedule alerts
    if (cropData.schedule?.fertilizer && currentStage) {
      const fertilizerInterval = cropData.schedule.fertilizer[currentStage];
      if (fertilizerInterval) {
        const lastFertilizer = crop.lastFertilized ? new Date(crop.lastFertilized) : new Date(crop.plantedDate);
        const daysSinceFertilizer = Math.floor((new Date() - lastFertilizer) / (1000 * 60 * 60 * 24));
        if (daysSinceFertilizer >= fertilizerInterval) {
          alerts.push({
            zoneId: crop.id,
            severity: 'MEDIUM',
            message: `🌱 ${crop.cropKey}: Due for fertilizer (${daysSinceFertilizer} days since last)`
          });
        }
      }
    }
  });

  return alerts;
}

export function calculateGridLayout(cropsArray, containerWidth = 800, containerHeight = 600) {
  const cols = Math.ceil(Math.sqrt(cropsArray.length));
  const rows = Math.ceil(cropsArray.length / cols);
  const cellWidth = containerWidth / cols;
  const cellHeight = containerHeight / rows;
  const padding = 20;

  const positions = cropsArray.map((crop, index) => {
    const row = Math.floor(index / cols);
    const col = index % cols;
    return {
      x: col * cellWidth + padding / 2,
      y: row * cellHeight + padding / 2,
      width: cellWidth - padding,
      height: cellHeight - padding
    };
  });

  return {
    width: containerWidth,
    height: containerHeight,
    positions
  };
}

/**
 * Calculate 3D grid layout for crop zones
 * @param {Array} cropsArray - Array of crop objects
 * @param {number} gridWidth - Total width of farm area (default 100 units)
 * @param {number} gridDepth - Total depth of farm area (default 100 units)
 * @returns {Object} Layout with width, depth, and positions array
 */
export function calculate3DGridLayout(cropsArray, gridWidth = 100, gridDepth = 100) {
  if (!cropsArray || cropsArray.length === 0) {
    return { width: gridWidth, depth: gridDepth, positions: [] };
  }

  const cols = Math.ceil(Math.sqrt(cropsArray.length));
  const rows = Math.ceil(cropsArray.length / cols);
  const cellWidth = gridWidth / cols;
  const cellDepth = gridDepth / rows;
  const padding = 2;

  const positions = cropsArray.map((crop, index) => {
    const row = Math.floor(index / cols);
    const col = index % cols;
    
    const x = (col - cols / 2) * cellWidth + cellWidth / 2;
    const z = (row - rows / 2) * cellDepth + cellDepth / 2;
    
    return {
      x,
      y: 0,
      z,
      width: cellWidth - padding,
      depth: cellDepth - padding
    };
  });

  return {
    width: gridWidth,
    depth: gridDepth,
    positions
  };
}

/**
 * Calculate 3D spiral layout for crop zones (optional advanced layout)
 * @param {Array} cropsArray - Array of crop objects
 * @param {number} startRadius - Starting radius of spiral (default 5)
 * @param {number} radiusIncrement - How much radius increases per crop (default 3)
 * @returns {Object} Layout with positions array
 */
export function calculate3DSpiralLayout(cropsArray, startRadius = 5, radiusIncrement = 3) {
  if (!cropsArray || cropsArray.length === 0) {
    return { positions: [] };
  }

  const positions = cropsArray.map((crop, index) => {
    const angle = index * (Math.PI / 3);
    const radius = startRadius + index * radiusIncrement;
    
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    
    const size = Math.sqrt(crop.area || 1) * 3;
    
    return {
      x,
      y: 0,
      z,
      width: size,
      depth: size
    };
  });

  return { positions };
}

export function getMoistureStatus(value) {
  const classified = classifyMoisture(value);
  
  // Map classifyMoisture output to simplified status
  if (classified.status === 'dry' || value < 30) return 'dry';
  if (classified.status === 'wet' || value > 70) return 'wet';
  return 'medium';
}

export function formatAlertForDisplay(alert, lang) {
  return {
    ...alert,
    formattedTime: new Date(alert.timestamp).toLocaleDateString(
      lang === 'hindi' ? 'hi-IN' : lang === 'kannada' ? 'kn-IN' : 'en-IN'
    )
  };
}

export function calculateGrowthPercent(plantedDate, daysToMaturity) {
  if (!plantedDate || !daysToMaturity) return 0;
  const elapsed = Math.floor((new Date() - new Date(plantedDate)) / (1000 * 60 * 60 * 24));
  return Math.min(100, Math.round((elapsed / daysToMaturity) * 100));
}

export function calculateHarvestDate(plantedDate, daysToMaturity) {
  if (!plantedDate || !daysToMaturity) return new Date();
  const harvest = new Date(plantedDate);
  harvest.setDate(harvest.getDate() + daysToMaturity);
  return harvest;
}

export function filterPestsByGrowthStage(pests, stage) {
  return pests.filter(pest => pest.vulnerableStages?.includes(stage));
}

export function filterDiseasesByGrowthStage(diseases, stage) {
  return diseases.filter(disease => disease.vulnerableStages?.includes(stage));
}

/**
 * Create a demo crop zone for showcasing Digital Twin functionality
 * @returns {Object} Demo crop zone object with all required properties
 */
export function createDemoCropZone() {
  const now = new Date();
  const plantedDate = new Date(now.getTime() - (120 * 24 * 60 * 60 * 1000)); // 120 days ago
  const lastIrrigation = new Date(now.getTime() - (2 * 24 * 60 * 60 * 1000)); // 2 days ago
  const lastFertilized = new Date(now.getTime() - (10 * 24 * 60 * 60 * 1000)); // 10 days ago

  return {
    id: 'demo-crop',
    cropKey: 'rice',
    cropName: 'Demo Crop (Rice)',
    cropIcon: '🌾',
    area: 1,
    growthStage: 'Maturity',
    growthPercent: 100,
    moistureLevel: 'medium',
    status: 'healthy',
    alerts: [],
    position: { x: -60, y: 0, z: -60, width: 8, depth: 8 },
    plantedDate: plantedDate.toISOString(),
    lastIrrigation: lastIrrigation.toISOString(),
    lastFertilized: lastFertilized.toISOString(),
    harvestDate: now.toISOString()
  };
}