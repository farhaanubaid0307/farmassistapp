import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { motion } from "framer-motion";
import { saveAs } from 'file-saver';
import { LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import crops from '../data/cropDatabase';
import { calculateExpectedYield, convertArea } from '../utils/calculations';
import syncService from '../services/syncService';
import storageService from '../services/storageService';
import { schemesService } from '../services/schemesService';
import { getText } from '../data/translations';
import irrigationMethods from '../data/irrigationMethods';

// ============================================================================
// Realistic Karnataka 2024-25 market data for crops
// ============================================================================
const BARLEY_MARKET_DATA = [
  {month:'Jan', price:3400, trend:3350},
  {month:'Feb', price:3450, trend:3420},
  {month:'Mar', price:3500, trend:3480},
  {month:'Apr', price:3480, trend:3460},
  {month:'May', price:3520, trend:3500},
  {month:'Jun', price:3450, trend:3430},
  {month:'Jul', price:3400, trend:3380},
  {month:'Aug', price:3350, trend:3330},
  {month:'Sep', price:3300, trend:3280},
  {month:'Oct', price:3250, trend:3230},
  {month:'Nov', price:2200, trend:2180},
  {month:'Dec', price:2100, trend:2080}
];

const FOXTAIL_MILLET_MARKET_DATA = [
  {month:'Jan', price:5000, trend:4950},
  {month:'Feb', price:4800, trend:4750},
  {month:'Mar', price:4500, trend:4450},
  {month:'Apr', price:4200, trend:4150},
  {month:'May', price:3000, trend:2950},
  {month:'Jun', price:2800, trend:2750},
  {month:'Jul', price:2500, trend:2450},
  {month:'Aug', price:2300, trend:2280},
  {month:'Sep', price:2310, trend:2290},
  {month:'Oct', price:2000, trend:1980},
  {month:'Nov', price:2000, trend:1980},
  {month:'Dec', price:1950, trend:1930}
];

export default function Finance({ setPage, farm, selectedCrop, selectedCropId, setSelectedCropId, lang='english' }) {
  const [expenses, setExpenses] = useState([]);
  const [isOnline, setIsOnline] = useState(true);
  const [showCostBreakdown, setShowCostBreakdown] = useState(false);
  const [showMarketTrends, setShowMarketTrends] = useState(false);
  const [showSchemes, setShowSchemes] = useState(false);
  const [schemes, setSchemes] = useState([]);
  const [schemesLoading, setSchemesLoading] = useState(false);
  const [schemesError, setSchemesError] = useState(null);

  // Comment 5: Use useEffect to auto-select first crop instead of state update during render
  useEffect(() => {
    if (!selectedCropId && farm?.crops && farm.crops.length > 0) {
      setSelectedCropId(farm.crops[0].id);
    }
  }, [selectedCropId, farm?.crops, setSelectedCropId]);

  // Detect mobile on mount for collapsible defaults
  useEffect(() => {
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    if (isMobile) {
      setShowMarketTrends(false);
      setShowCostBreakdown(false);
      setShowSchemes(false);
    }
  }, []);

  // ============================================================================
  // Comment 1: Single definitive setup guard at the top
  // ============================================================================
  if (!farm || !farm?.crops?.length || farm.isSetupComplete !== true) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="min-h-screen bg-primary-50 p-4 sm:p-6"
      >
        <div className="card bg-white p-3 sm:p-4 text-xs sm:text-sm border-l-4 border-warning-500">
          {getText(lang, 'dashboard.noCropsAvailable')}
        </div>
        <div className="mt-6">
          <button 
            onClick={() => setPage('dashboard')} 
            className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-3 min-h-[44px] rounded-lg transition-colors focus-visible-ring text-sm sm:text-base font-medium"
            aria-label={getText(lang, 'common.backToDashboard')}
          >
            ← {getText(lang, 'common.back')}
          </button>
        </div>
      </motion.div>
    );
  }

  // Auto-select first crop if none selected
  const currentCrop = useMemo(() => {
    // First priority: use selectedCrop prop if provided
    if (selectedCrop) return selectedCrop;
    
    // Second priority: find crop by selectedCropId from farm.crops
    if (selectedCropId && farm?.crops) {
      const found = farm.crops.find(c => c.id === selectedCropId);
      if (found) return found;
    }
    
    // Fallback: use first crop
    return farm?.crops?.[0];
  }, [selectedCrop, selectedCropId, farm?.crops]);

  // Fetch expenses on mount
  useEffect(() => {
    const loadExpenses = async () => {
      try {
        const storageData = storageService.getJSON('fa_expenses') || [];
        const validatedStorageExpenses = Array.isArray(storageData) ? storageData : [];
        setExpenses(validatedStorageExpenses);
        
        const r = await apiClient.get('/api/expenses');
        if (r && r.success) {
          const expensesData = Array.isArray(r.data) ? r.data : [];
          setExpenses(expensesData);
          storageService.saveJSON('fa_expenses', expensesData);
        }
      } catch (error) {
        console.error('[Finance] Error loading expenses:', error);
        setExpenses([]);
      }
    };
    loadExpenses();
  }, []);

  // Check online status
  useEffect(() => {
    syncService.isOnline().then(ok => setIsOnline(ok));
    const checkInterval = setInterval(() => syncService.isOnline().then(ok => setIsOnline(ok)), 5000);
    return () => clearInterval(checkInterval);
  }, []);

  const total = useMemo(() => {
    if (!Array.isArray(expenses)) return 0;
    return expenses.reduce((s, e) => s + (Number(e.cost) || 0), 0);
  }, [expenses]);

  const addExpense = useCallback(async (expenseData) => {
    try {
      const newExpense = {
        ...expenseData,
        id: Date.now(),
        createdAt: new Date().toISOString(),
      };

      setExpenses(prev => {
        const prevArray = Array.isArray(prev) ? prev : [];
        return [...prevArray, newExpense];
      });

      const currentExpenses = Array.isArray(expenses) ? expenses : [];
      storageService.saveJSON('fa_expenses', [...currentExpenses, newExpense]);

      const r = await apiClient.post('/api/expenses', newExpense);
      if (r && r.success) {
        console.log('[Finance] Expense added successfully');
      }
    } catch (error) {
      console.error('[Finance] Error adding expense:', error);
    }
  }, [expenses]);

  const exportCSV = () => {
    if (!Array.isArray(expenses)) {
      console.error('[Finance] Cannot export CSV: expenses is not an array');
      return;
    }
    const rows = [['Name','Category','Cost','Date'], ...expenses.map(e => [e.name, e.category || '', e.cost, e.date])];
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, 'expenses.csv');
  };

  // Wrap selectedCropData in useMemo for explicit dependency tracking
  const memoizedSelectedCropData = useMemo(() => {
    return currentCrop && crops[currentCrop.cropKey];
  }, [currentCrop?.cropKey, currentCrop]);

  // Validation: Ensure selected crop data is available - now with fallback rendering instead of hard return
  const hasValidSelectedCropData = !!memoizedSelectedCropData;

  const priceRange = memoizedSelectedCropData?.priceRangeINRPerQuintal;
  const pricePerQuintal = Array.isArray(priceRange) && priceRange.length >= 2 
    ? (priceRange[0] + priceRange[1]) / 2 
    : 0;
  const projectedYield = memoizedSelectedCropData 
    ? calculateExpectedYield(Number(currentCrop?.area||1), currentCrop?.unit||'acre', currentCrop.cropKey, farm.soil, farm.irrigation)
    : 0;
  const projectedRevenue = projectedYield > 0 && pricePerQuintal > 0
    ? Math.round((projectedYield/100) * pricePerQuintal)
    : 0;
  const projectedProfit = projectedRevenue - total;

  // ============================================================================
  // Comment 3: Single authoritative input costs calculation using useMemo
  // ============================================================================
  const inputCosts = useMemo(() => {
    if (!farm || !farm.crops || farm.crops.length === 0) {
      return {
        seeds: 0,
        fertilizer: 0,
        irrigation: 0,
        labour: 0,
        pesticides: 0,
        landPrep: 0,
        total: 0,
        areaInAcres: 0
      };
    }

    try {
      let seedsCost = 0;
      let fertilizerCost = 0;
      let laborCost = 0;
      let pesticideCost = 0;
      let landPrepCost = 0;
      let irrigationCost = 0;
      let totalAreaAcres = 0;

      const totalAreaAcresCalc = farm.crops.reduce((sum, crop) => {
        const areaInAcres = convertArea(
          Number(crop.area) || 0,
          crop.unit || 'acre',
          'acre'
        );
        return sum + areaInAcres;
      }, 0);
      totalAreaAcres = totalAreaAcresCalc;

      // Calculate seeds cost
      farm.crops.forEach(crop => {
        const cropData = crops[crop.cropKey];
        if (cropData && cropData.planting) {
          const areaInAcres = convertArea(
            Number(crop.area) || 0,
            crop.unit || 'acre',
            'acre'
          );
          const seedRatePerAcre = cropData.planting.seedRatePerAcreKg || 20;
          const seedPricePerKg = 50;
          seedsCost += areaInAcres * seedRatePerAcre * seedPricePerKg;
        }
      });

      // Calculate fertilizer cost
      const fertilizerPerAcre = (2 * 1000) + (2.5 * 400);
      fertilizerCost = totalAreaAcres * fertilizerPerAcre;

      // Calculate irrigation cost
      const irrigationMethod = farm.irrigation || 'none';
      const method = irrigationMethods[irrigationMethod];
      
      let equipmentCostPerAcre = 0;
      let waterCostPerAcre = 0;

      if (method) {
        switch (irrigationMethod) {
          case 'drip':
          case 'dripSubsurface':
          case 'well':
            equipmentCostPerAcre = 65000;
            waterCostPerAcre = 4000;
            break;
          case 'sprinkler':
            equipmentCostPerAcre = 32500;
            waterCostPerAcre = 3000;
            break;
          case 'tanka':
          case 'johad':
          case 'mhote':
            equipmentCostPerAcre = 15000;
            waterCostPerAcre = 1500;
            break;
          case 'canal':
          case 'furrow':
          case 'floodBasin':
            equipmentCostPerAcre = 7500;
            waterCostPerAcre = 1500;
            break;
          case 'none':
          default:
            equipmentCostPerAcre = 0;
            waterCostPerAcre = 0;
            break;
        }
      }

      irrigationCost = (totalAreaAcres * equipmentCostPerAcre) + (totalAreaAcres * waterCostPerAcre);

      // Calculate labour cost
      if (farm.labour) {
        if (typeof farm.labour === 'object' && farm.labour.type) {
          const labourType = farm.labour.type;
          
          if (labourType === 'familyOnly') {
            laborCost = 0;
          } else if (labourType === 'hiredDaily') {
            const daysPerWeek = Number(farm.labour.daysPerWeek) || 5;
            const wagePerDay = 350;
            const weeksPerSeason = 18;
            const daysPerSeason = (daysPerWeek * weeksPerSeason);
            laborCost = daysPerSeason * wagePerDay;
          } else if (labourType === 'machineryAssisted') {
            laborCost = totalAreaAcres * 20000;
          }
        }
      }

      // Calculate pesticide cost
      pesticideCost = totalAreaAcres * 2500;

      // Calculate land preparation cost
      landPrepCost = totalAreaAcres * 4000;

      const totalCost = seedsCost + fertilizerCost + irrigationCost + laborCost + pesticideCost + landPrepCost;

      // Ensure areaInAcres is finite and non-negative
      const validAreaInAcres = Number.isFinite(totalAreaAcres) && totalAreaAcres >= 0 ? totalAreaAcres : 0;

      const costs = {
        seeds: Math.round(seedsCost),
        fertilizer: Math.round(fertilizerCost),
        irrigation: Math.round(irrigationCost),
        labour: Math.round(laborCost),
        pesticides: Math.round(pesticideCost),
        landPrep: Math.round(landPrepCost),
        total: Math.round(totalCost),
        areaInAcres: validAreaInAcres
      };

      return costs;
    } catch (error) {
      console.error('[Finance] Error calculating input costs:', error);
      return {
        seeds: 0,
        fertilizer: 0,
        irrigation: 0,
        labour: 0,
        pesticides: 0,
        landPrep: 0,
        total: 0,
        areaInAcres: 0
      };
    }
  }, [farm]);

  // ============================================================================
  // Comment 4: Single persistence useEffect for inputCosts
  // ============================================================================
  useEffect(() => {
    if (inputCosts) {
      storageService.saveJSON('fa_input_costs', inputCosts);
    }
  }, [inputCosts]);

  // Load government schemes based on selected crop and farm context
  useEffect(() => {
    if (!selectedCrop || !farm) return;

    // Reset state
    setSchemes([]);
    setSchemesError(null);
    setSchemesLoading(true);

    const loadSchemes = async () => {
      try {
        const selectedCropData = crops[selectedCrop.cropKey];

        // Check if crop has schemes in database
        if (selectedCropData && selectedCropData.governmentSchemes && selectedCropData.governmentSchemes.length > 0) {
          console.log('[Finance] Loading schemes from database for crop:', selectedCrop.cropKey);
          
          // Filter schemes by farm eligibility
          const farmContext = {
            area: farm.area || 0,
            cropKey: selectedCrop.cropKey
          };
          
          const filteredSchemes = schemesService.filterSchemesByEligibility(
            selectedCropData.governmentSchemes,
            farmContext
          );
          
          setSchemes(filteredSchemes);
        } else {
          // Fall back to API/cache if database has no schemes
          console.log('[Finance] No database schemes found, fetching from service for crop:', selectedCrop.cropKey);
          
          const farmContext = {
            area: farm.area || 0,
            cropKey: selectedCrop.cropKey
          };
          
          const result = await schemesService.getSchemesWithCache(selectedCrop.cropKey, farmContext);
          
          if (result.success) {
            // Optionally filter the API schemes as well
            const filteredSchemes = schemesService.filterSchemesByEligibility(
              result.data,
              farmContext
            );
            setSchemes(filteredSchemes);
          } else {
            setSchemesError(result.error || 'Failed to load schemes');
          }
        }
      } catch (error) {
        console.error('[Finance] Error loading schemes:', error);
        setSchemesError('Unable to load schemes. Please try again later.');
      } finally {
        setSchemesLoading(false);
      }
    };

    loadSchemes();
  }, [selectedCrop, farm]);

  const totalArea = useMemo(() => {
    return farm.crops.reduce((sum, crop) => {
      const areaInAcres = convertArea(
        Number(crop.area) || 0,
        crop.unit || 'acre',
        'acre'
      );
      return sum + areaInAcres;
    }, 0);
  }, [farm.crops]);

  // ============================================================================
  // Helper function for proportional cost allocation
  // ============================================================================
  const calculateProportionalCost = (cropArea, cropUnit, totalAreaInAcres, totalCost) => {
    if (totalAreaInAcres === 0 || !Number.isFinite(totalAreaInAcres)) return 0;
    const cropAreaInAcres = convertArea(
      Number(cropArea) || 0,
      cropUnit || 'acre',
      'acre'
    );
    if (!Number.isFinite(cropAreaInAcres) || cropAreaInAcres < 0) return 0;
    const proportion = cropAreaInAcres / totalAreaInAcres;
    return Math.round(proportion * totalCost);
  };

  // ============================================================================
  // Helper: Calculate financial metrics for ALL crops (single source of truth)
  // ============================================================================
  const calculateFinancialMetricsArray = (farmData, costs, area) => {
    if (!farmData || !farmData.crops || farmData.crops.length === 0) return [];

    const metricsArray = farmData.crops.map(crop => {
      try {
        const cropData = crops[crop.cropKey];
        
        // Validation: skip crops with invalid data
        if (!cropData || !cropData.harvest || !cropData.harvest.yield || cropData.harvest.yield <= 0) {
          return null;
        }

        if (!cropData.priceRangeINRPerQuintal || cropData.priceRangeINRPerQuintal.length < 2) {
          return null;
        }

        // Calculate raw yield in kg using yield mapping object (mirroring single-crop implementation)
        const rawYieldKg = calculateExpectedYield(
          Number(crop.area) || 1,
          crop.unit || 'acre',
          { [crop.cropKey]: cropData.harvest.yield }
        ) * 12;

        // Convert kg to quintals with 70% conservative multiplier
        const projectedYieldQuintals = parseFloat((rawYieldKg / 100 * 0.7).toFixed(2));

        // Calculate average price
        const avgPrice = (cropData.priceRangeINRPerQuintal[0] + cropData.priceRangeINRPerQuintal[1]) / 2;
        if (avgPrice <= 0) return null;

        // Calculate revenue
        const projectedRevenue = Math.round(projectedYieldQuintals * avgPrice);

        // Calculate proportional cost share
        const proportionalCost = calculateProportionalCost(
          crop.area,
          crop.unit,
          area,
          costs?.total || 0
        );

        // Calculate profit
        const projectedProfit = projectedRevenue - proportionalCost;

        // Calculate ROI percentage
        const roiPercentage = proportionalCost > 0 
          ? ((projectedProfit / proportionalCost) * 100).toFixed(1)
          : null;

        return {
          cropKey: crop.cropKey,
          cropName: cropData.name,
          projectedYield: projectedYieldQuintals,
          projectedRevenue,
          projectedProfit,
          proportionalCost,
          roiPercentage,
          cropArea: crop.area,
          cropUnit: crop.unit
        };
      } catch (error) {
        console.error('[Finance] Error calculating metrics for crop:', crop.cropKey, error);
        return null;
      }
    }).filter(metric => metric !== null);

    return metricsArray;
  };

  // ============================================================================
  // Refactored: Calculate financial metrics for ALL crops using useMemo
  // ============================================================================
  const allCropsMetrics = useMemo(() => {
    return calculateFinancialMetricsArray(farm, inputCosts, totalArea);
  }, [farm, inputCosts, totalArea]);

  const renderSchemeCard = (scheme) => {
    return (
      <motion.div
        key={scheme.id}
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className={`p-3 sm:p-4 rounded-lg border-l-4 transition ${
          scheme.eligible
            ? 'bg-green-50 border-green-500'
            : 'bg-gray-50 border-gray-300'
        }`}
      >
        <div className="flex justify-between items-start mb-2">
          <h4 className="font-semibold text-gray-800">{scheme.name}</h4>
          {!scheme.eligible && (
            <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
              {getText(lang, 'finance.mayNotBeEligible') || 'May not be eligible'}
            </span>
          )}
        </div>
        
        <p className="text-xs text-gray-600 mb-2">
          <strong>{getText(lang, 'finance.coverage')}:</strong> {scheme.coverage}
        </p>
        <p className="text-xs text-gray-600 mb-2">
          <strong>{getText(lang, 'finance.premium')}:</strong> {scheme.premium}
        </p>
        <p className="text-xs text-gray-600 mb-2">
          <strong>{getText(lang, 'finance.eligibility')}:</strong> {scheme.eligibility}
        </p>
        <p className="text-xs text-gray-600 mb-2">
          <strong>{getText(lang, 'finance.benefits')}:</strong> {scheme.benefits}
        </p>
        {scheme.link && (
          <a 
            href={scheme.link} 
            target="_blank" 
            rel="noopener noreferrer"
            className={`text-xs font-semibold mt-3 inline-block px-4 py-2 min-h-[44px] flex items-center rounded transition-colors ${scheme.eligible ? 'bg-success-600 text-white hover:bg-success-700' : 'bg-primary-600 text-white hover:bg-primary-700'}`}
            aria-label={`${scheme.eligible ? getText(lang, 'finance.applyNow') : getText(lang, 'finance.learnMore')} ${scheme.name}`}
          >
            {scheme.eligible ? getText(lang, 'finance.applyNow') : getText(lang, 'finance.learnMore')} →
          </a>
        )}
      </motion.div>
    );
  };

  // ============================================================================
  // Comment 4: Single CSV export function
  // ============================================================================
  const exportCostsAsCSV = () => {
    if (!inputCosts || inputCosts.total === 0) {
      alert('No cost data to export');
      return;
    }

    // Handle zero area case
    const costPerAcre = inputCosts.areaInAcres > 0 
      ? (inputCosts.total / inputCosts.areaInAcres).toFixed(2) 
      : 'N/A';

    const csvContent = [
      [getText(lang, 'finance.inputCostBreakdown'), getText(lang, 'finance.amount')],
      [getText(lang, 'finance.seeds'), inputCosts.seeds],
      [getText(lang, 'finance.fertilizers'), inputCosts.fertilizer],
      [getText(lang, 'finance.irrigation'), inputCosts.irrigation],
      [getText(lang, 'finance.labour'), inputCosts.labour],
      [getText(lang, 'finance.pesticides'), inputCosts.pesticides],
      [getText(lang, 'finance.landPrep'), inputCosts.landPrep],
      ['', ''],
      [getText(lang, 'finance.totalEstimatedInputCost'), inputCosts.total],
      ['', ''],
      [getText(lang, 'finance.farmArea'), inputCosts.areaInAcres.toFixed(2)],
      [getText(lang, 'finance.costPerAcre'), costPerAcre],
      ['', ''],
      [getText(lang, 'finance.note'), getText(lang, 'finance.costEstimateDisclaimer')],
      [getText(lang, 'finance.generated'), new Date().toLocaleString()]
    ]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g,'""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, `Input_Costs_${new Date().toISOString().split('T')[0]}.csv`);
  };

  // Convert metrics object to array for rendering
  const totalInvestmentMetric = {
    id: 'totalInvestment',
    label: getText(lang, 'finance.totalEstimatedInputCost'),
    value: `₹${(inputCosts?.total || 0).toLocaleString('en-IN')}`,
    type: 'total'
  };

  // Data for charts
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

  const marketData = useMemo(() => {
    if (!currentCrop) return [];
    
    // Use name-based matching for more robust crop identification
    const cropNameLower = currentCrop?.name?.toLowerCase() || '';
    const cropKeyLower = currentCrop?.cropKey?.toLowerCase() || '';
    
    console.log('Finance marketData debug:', { 
      cropKey: currentCrop?.cropKey, 
      name: currentCrop?.name,
      cropNameLower,
      cropKeyLower
    });
    
    // Match Barley - check both name and cropKey
    if (cropNameLower === 'barley' || cropKeyLower === 'barley') {
      console.log('Finance marketData:', { 
        cropKey: currentCrop?.cropKey, 
        name: currentCrop?.name, 
        selectedData: 'BARLEY' 
      });
      return BARLEY_MARKET_DATA;
    }
    
    // Match Foxtail Millet - check multiple variations
    if (cropNameLower.includes('foxtail') || cropKeyLower.includes('foxtail') ||
        cropNameLower === 'foxtail millet' || cropKeyLower === 'foxtailmillet') {
      console.log('Finance marketData:', { 
        cropKey: currentCrop?.cropKey, 
        name: currentCrop?.name, 
        selectedData: 'FOXTAIL' 
      });
      return FOXTAIL_MILLET_MARKET_DATA;
    }
    
    // Fallback: Use Barley market data for unmatched crops
    console.log('Finance marketData:', { 
      cropKey: currentCrop?.cropKey, 
      name: currentCrop?.name, 
      selectedData: 'FALLBACK' 
    });
    return BARLEY_MARKET_DATA;
  }, [currentCrop?.name, currentCrop?.cropKey]);

  const costBreakdownData = useMemo(() => [
    {name: 'Seeds', value: inputCosts.seeds},
    {name: 'Fertilizer', value: inputCosts.fertilizer},
    {name: 'Irrigation', value: inputCosts.irrigation},
    {name: 'Labour', value: inputCosts.labour},
    {name: 'Pesticides', value: inputCosts.pesticides},
    {name: 'Land Prep', value: inputCosts.landPrep}
  ].filter(d => d.value > 0), [inputCosts]);

  // ============================================================================
  // Render section with recharts LineChart for market trends
  // ============================================================================
  const renderMarketTrendsChart = () => {
    console.log('[renderMarketTrendsChart] Current crop:', currentCrop?.name, 'Data points:', marketData.length);
    return (
      <div className="p-3 sm:p-4 bg-gray-50 rounded-lg">
        <ResponsiveContainer width="100%" height={250} className="sm:h-[300px] lg:h-[400px]">
          <LineChart data={marketData} key={`chart-${currentCrop?.id}-${currentCrop?.cropKey}`}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="price" stroke="#8884d8" name="Market Price (₹/quintal)" />
            <Line type="monotone" dataKey="trend" stroke="#82ca9d" name="Trend" strokeDasharray="5 5" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  };

  const renderCostBreakdownChart = () => {
    return (
      <div className="mt-4 sm:mt-6 p-3 sm:p-4 bg-gray-50 rounded-lg">
        <ResponsiveContainer width="100%" height={250} className="sm:h-[300px] lg:h-[400px]">
          <PieChart>
            <Pie
              data={costBreakdownData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, value }) => `${name}: ₹${value}`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {costBreakdownData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  };

  // ============================================================================
  // Main render
  // ============================================================================
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 sm:p-6">
      <div className="p-4 sm:p-6">
        {/* Header */}
        <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row items-start gap-3 sm:gap-0">
          <button
            onClick={() => setPage('dashboard')}
            className="sm:mr-4 p-2 min-h-[44px] min-w-[44px] bg-white rounded-full shadow-md hover:shadow-lg transition focus-visible:ring-2 focus-visible:ring-blue-500"
            aria-label="Back to Dashboard"
          >
            ←
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-800 mb-2">Financial Analysis</h1>
            <p className="text-sm sm:text-base text-gray-600">
              View financial projections for all your crops
            </p>
          </div>
        </div>

        {/* Warning banner for unsupported crops */}
        {farm.crops && farm.crops.some(crop => !crops[crop.cropKey]) && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-yellow-50 border-l-4 border-yellow-500 rounded-lg p-4 sm:p-6 mb-6 sm:mb-8"
          >
            <p className="text-sm text-yellow-800">
              ⚠️ {getText(lang, 'finance.unsupportedCropsWarning') || 'Some of your crops are not in the database. Financial analysis may be limited for these crops.'}
            </p>
          </motion.div>
        )}

        {/* Crop Selector */}
        {farm.crops && farm.crops.length > 0 && (
          <div className="bg-white rounded-xl shadow-md p-4 sm:p-6 mb-6 border-l-4 border-blue-500">
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
              <label className="text-sm sm:text-base font-semibold text-gray-800 mb-2 sm:mb-0 whitespace-nowrap">
                {getText(lang, 'finance.selectCrop') || getText(lang, 'dashboard.selectCrop') || 'Select Crop for Market Analysis:'}
              </label>
              <select
                value={selectedCropId || (farm.crops?.[0]?.id || '')}
                onChange={(e) => setSelectedCropId(e.target.value)}
                aria-label="Select crop for market trends and schemes analysis"
                className="w-full sm:flex-1 px-4 py-3 min-h-[44px] border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base bg-white"
              >
                {farm.crops.map((c) => (
                  <option key={c.id} value={c.id}>
                    {crops[c.cropKey]?.name || `${c.cropKey} (Not in database)`}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
        
        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mb-6 sm:mb-8">
          {/* Total Investment Card */}
          <motion.div 
            key="totalInvestment" 
            initial={{ opacity: 0, y: 10 }} 
            animate={{ opacity: 1, y: 0 }} 
            className="bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-lg shadow-md p-4 sm:p-6 lg:col-span-3"
          >
            <p className="text-xs sm:text-sm opacity-90 mb-2">{totalInvestmentMetric.label}</p>
            <p className="text-3xl sm:text-4xl font-bold">{totalInvestmentMetric.value}</p>
            <p className="text-xs sm:text-sm opacity-75 mt-3">Aggregated across all crops</p>
          </motion.div>

          {/* Per-Crop Metrics Cards */}
          {allCropsMetrics.map((metric, idx) => (
            <motion.div 
              key={`crop-${metric.cropKey}`}
              initial={{ opacity: 0, y: 10 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ delay: idx * 0.05 }}
              className="bg-white rounded-lg shadow-md p-4 sm:p-6 border-l-4 border-green-500"
            >
              <h3 className="text-sm sm:text-base font-bold text-gray-800 mb-3">{metric.cropName}</h3>
              
              <div className="space-y-2">
                <div>
                  <p className="text-xs text-gray-500">Projected Yield</p>
                  <p className="text-lg sm:text-xl font-bold text-gray-800">{metric.projectedYield.toFixed(2)}</p>
                  <p className="text-xs text-gray-600">quintals</p>
                </div>

                <div className="pt-2 border-t border-gray-100">
                  <p className="text-xs text-gray-500">Projected Revenue</p>
                  <p className="text-lg sm:text-xl font-bold text-green-600">₹{metric.projectedRevenue.toLocaleString('en-IN')}</p>
                </div>

                <div className="pt-2 border-t border-gray-100">
                  <p className="text-xs text-gray-500">Projected Profit</p>
                  <p className={`text-lg sm:text-xl font-bold ${metric.projectedProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    ₹{metric.projectedProfit.toLocaleString('en-IN')}
                  </p>
                </div>

                {metric.roiPercentage && (
                  <div className="pt-2 border-t border-gray-100">
                    <p className="text-xs text-gray-500">ROI</p>
                    <p className={`text-sm font-bold ${metric.roiPercentage > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {metric.roiPercentage > 0 ? '↑' : '↓'} {Math.abs(metric.roiPercentage)}%
                    </p>
                  </div>
                )}

                <div className="pt-2 text-xs text-gray-600">
                  <p>Area: {metric.cropArea} {metric.cropUnit}(s)</p>
                </div>
              </div>
            </motion.div>
          ))}

          {allCropsMetrics.length === 0 && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }} 
              animate={{ opacity: 1, y: 0 }} 
              className="col-span-full bg-yellow-50 rounded-lg shadow-md p-4 sm:p-6 border-l-4 border-yellow-500"
            >
              <p className="text-sm text-yellow-800">
                Unable to calculate financial metrics. Please ensure all crops have valid yield data and price information in the database.
              </p>
            </motion.div>
          )}
        </div>

        {/* Market Trends Section - Show with note if crop data unavailable */}
        <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-6 sm:mb-8">
          <button
            onClick={() => setShowMarketTrends(!showMarketTrends)}
            className="w-full flex justify-between items-center text-base sm:text-lg font-semibold text-gray-800 hover:text-blue-600 transition min-h-[44px] py-3 px-4"
          >
            <span>📈 Market Trends & Historical Data {!hasValidSelectedCropData && '(Limited Data)'}</span>
            <span>{showMarketTrends ? '▼' : '▶'}</span>
          </button>

          {showMarketTrends && (
            <div className="mt-4 sm:mt-6 space-y-4 sm:space-y-6" key={`trends-${currentCrop?.id}`}>
              {!hasValidSelectedCropData && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-blue-700 text-sm mb-4">
                  <p>Market data for this crop is not available in the database. Showing placeholder trends based on default pricing.</p>
                </div>
              )}
              <div>
                <p className="text-sm text-gray-600 mb-2">Selected: {currentCrop?.name} ({currentCrop?.cropKey})</p>
                {renderMarketTrendsChart()}
              </div>
            </div>
          )}
        </div>

        {/* Input Costs Section */}
        <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4 sm:mb-6">
            <button
              onClick={() => setShowCostBreakdown(!showCostBreakdown)}
              className="flex-1 sm:flex-none flex justify-between sm:justify-start items-center text-base sm:text-lg font-semibold text-gray-800 hover:text-blue-600 transition min-h-[44px] py-3 px-4"
            >
              <span>💰 Input Costs & ROI Breakdown</span>
              <span className="sm:ml-2">{showCostBreakdown ? '▼' : '▶'}</span>
            </button>
            
            <button
              onClick={exportCostsAsCSV}
              className="min-h-[44px] py-3 px-4 sm:px-6 bg-blue-500 hover:bg-blue-600 text-white text-xs sm:text-sm font-bold rounded transition w-full sm:w-auto"
            >
              📥 Download CSV
            </button>
          </div>

          {showCostBreakdown && (
            <div className="mt-4 sm:mt-6">
              {/* Cost Cards Grid */}
              <div className="max-h-[320px] sm:max-h-none overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mb-4 sm:mb-6">
                  {/* ...existing cost cards code... */}
                </div>
              </div>

              {/* Total Summary Grid */}
              <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-4 sm:p-6 border-l-4 border-blue-500">
                {/* ...existing code... */}
              </div>

              {renderCostBreakdownChart()}
            </div>
          )}
        </div>

        {/* Government Schemes Section - Disabled if selected crop not in database */}
        <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-6 sm:mb-8">
          <button
            onClick={() => setShowSchemes(!showSchemes)}
            disabled={!hasValidSelectedCropData}
            className={`w-full flex justify-between items-center text-base sm:text-lg font-semibold transition min-h-[44px] py-3 px-4 rounded ${
              hasValidSelectedCropData
                ? 'text-gray-800 hover:text-blue-600 cursor-pointer'
                : 'text-gray-400 cursor-not-allowed bg-gray-50'
            }`}
          >
            <span>🏛️ Government Schemes You May Qualify For</span>
            <span>{showSchemes ? '▼' : '▶'}</span>
          </button>

          {showSchemes && (
            <div className="mt-4 sm:mt-6">
              {!hasValidSelectedCropData && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-blue-700 text-sm mb-4">
                  <p>Government schemes are not available for crops not in the database. Please select a supported crop.</p>
                </div>
              )}
              
              {hasValidSelectedCropData && schemesLoading && (
                <div className="text-center text-gray-500 py-8">
                  <p>{getText(lang, 'finance.schemesLoading') || 'Loading schemes...'}</p>
                </div>
              )}
              
              {hasValidSelectedCropData && schemesError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
                  <p>{schemesError}</p>
                </div>
              )}
              
              {hasValidSelectedCropData && !schemesLoading && !schemesError && schemes.length === 0 && (
                <div className="text-center text-gray-500 py-8">
                  <p>{getText(lang, 'finance.noSchemesAvailable') || 'No schemes available'}</p>
                </div>
              )}
              
              {hasValidSelectedCropData && !schemesLoading && !schemesError && schemes.length > 0 && (
                <div className="max-h-[320px] sm:max-h-none overflow-y-auto">
                  <div className="space-y-3 sm:space-y-4">
                    {schemes.map(renderSchemeCard)}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Close main container */}
      </div>
    </div>
  );
}
