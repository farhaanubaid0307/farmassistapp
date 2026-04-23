import storageService from './storageService';

/**
 * Mock schemes data for client-side fallback
 * Used when database schemes are unavailable or API fails
 */
const MOCK_SCHEMES = [
  {
    name: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
    coverage: 'Direct income support to all farmers',
    premium: 'Free - Government funded',
    eligibility: 'All farmers with land records',
    benefits: '₹6000 per year in 3 installments',
    link: 'https://pmkisan.gov.in',
    eligibilityCriteria: { maxAreaAcres: null, cropsCovered: ['all'] }
  },
  {
    name: 'PMFBY (Pradhan Mantri Fasal Bima Yojana)',
    coverage: 'Crop insurance against yield loss',
    premium: '2% of sum insured (Kharif), 1.5% (Rabi)',
    eligibility: 'All farmers growing notified crops',
    benefits: 'Up to 90% claim settlement on crop loss',
    link: 'https://pmfby.gov.in',
    eligibilityCriteria: { maxAreaAcres: null, cropsCovered: ['all'] }
  },
  {
    name: 'KCC (Kisan Credit Card)',
    coverage: 'Agricultural credit for farming activities',
    premium: 'Interest varies (4-7% p.a.) as per bank',
    eligibility: 'Farmers with valid land records',
    benefits: 'Hassle-free credit up to ₹3 lakhs',
    link: 'https://www.rbi.org.in',
    eligibilityCriteria: { maxAreaAcres: null, cropsCovered: ['all'] }
  },
  {
    name: 'Soil Health Card Scheme',
    coverage: 'Free soil testing and recommendations',
    premium: 'Completely free',
    eligibility: 'All farmers',
    benefits: 'Nutrient recommendations, improved yields by 5-10%',
    link: 'https://soilhealth.dac.gov.in',
    eligibilityCriteria: { maxAreaAcres: null, cropsCovered: ['all'] }
  }
];

/**
 * Fetch government schemes from mock API endpoint
 * In production, this would call a real government API
 * @param {string} cropKey - Crop identifier (e.g., 'rice', 'wheat')
 * @param {Object} farmData - Farm data for context
 * @returns {Promise} {success, data: schemes array, error: string}
 */
const fetchSchemesFromAPI = async () => {
  try {
    console.log('[schemesService] Fetching schemes from API...');
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 800));
    
    // Return mock schemes for now
    console.log('[schemesService] Returning mock schemes');
    return MOCK_SCHEMES;
  } catch (error) {
    console.error('[schemesService] Error fetching schemes from API:', error);
    throw new Error('Failed to fetch schemes from API');
  }
};

/**
 * Get cached schemes from localStorage
 * @returns {Array|null} Cached schemes or null if not found/expired
 */
const getCachedSchemes = () => {
  try {
    const cached = storageService.getJSON('fa_schemes_cache');
    if (cached && cached.timestamp) {
      const isExpired = Date.now() - cached.timestamp > 24 * 60 * 60 * 1000; // 24 hours
      return isExpired ? null : cached.data;
    }
  } catch (error) {
    console.error('[schemesService] Error reading cache:', error);
  }
  return null;
};

/**
 * Cache schemes to localStorage
 * @param {Array} schemes - Schemes to cache
 */
const cacheSchemes = (schemes) => {
  try {
    storageService.saveJSON('fa_schemes_cache', {
      data: schemes,
      timestamp: Date.now()
    });
  } catch (error) {
    console.error('[schemesService] Error caching schemes:', error);
  }
};

/**
 * Clear schemes cache from localStorage
 */
const clearSchemesCache = () => {
  try {
    localStorage.removeItem('fa_schemes_cache');
  } catch (error) {
    console.error('[schemesService] Error clearing cache:', error);
  }
};

/**
 * Filter schemes by farm eligibility criteria
 * @param {Array} schemes - Array of scheme objects
 * @param {Object} farmContext - Farm context { area, cropKey }
 * @returns {Array} Filtered schemes that match farm eligibility
 */
const filterSchemesByEligibility = (schemes, farmContext = {}) => {
  if (!Array.isArray(schemes) || schemes.length === 0) {
    return [];
  }

  const { area = 0, cropKey = null } = farmContext;

  return schemes.filter(scheme => {
    // Skip if no eligibility criteria defined
    if (!scheme.eligibilityCriteria) {
      return true;
    }

    const criteria = scheme.eligibilityCriteria;

    // Check max area constraint
    if (criteria.maxAreaAcres !== null && criteria.maxAreaAcres !== undefined) {
      if (area > criteria.maxAreaAcres) {
        console.log(`[schemesService] Scheme "${scheme.name}" excluded: farm area ${area} exceeds max ${criteria.maxAreaAcres}`);
        return false;
      }
    }

    // Check crop coverage
    if (criteria.cropsCovered && Array.isArray(criteria.cropsCovered)) {
      const isCropCovered = criteria.cropsCovered.includes('all') || criteria.cropsCovered.includes(cropKey);
      if (!isCropCovered) {
        console.log(`[schemesService] Scheme "${scheme.name}" excluded: crop "${cropKey}" not in covered list`);
        return false;
      }
    }

    return true;
  });
};

/**
 * Get schemes with caching and fallback strategy
 * Priority: cached data → API → mock data
 * @param {String} cropKey - Crop key for filtering schemes
 * @param {Object} farmContext - Farm context for eligibility filtering
 * @returns {Promise} { success, data, source, error }
 */
const getSchemesWithCache = async (cropKey, farmContext = {}) => {
  try {
    // Step 1: Check cache first
    const cachedSchemes = getCachedSchemes();
    if (cachedSchemes) {
      console.log('[schemesService] Using cached schemes');
      const filtered = filterSchemesByEligibility(cachedSchemes, farmContext);
      return {
        success: true,
        data: filtered,
        source: 'cache',
        error: null
      };
    }

    // Step 2: Fetch from API (or mock)
    console.log('[schemesService] Cache miss, fetching from API');
    const apiSchemes = await fetchSchemesFromAPI();
    
    if (apiSchemes && apiSchemes.length > 0) {
      // Cache the result
      cacheSchemes(apiSchemes);
      const filtered = filterSchemesByEligibility(apiSchemes, farmContext);
      return {
        success: true,
        data: filtered,
        source: 'api',
        error: null
      };
    }

    // Step 3: Fallback to mock
    console.log('[schemesService] API returned empty, using MOCK_SCHEMES');
    const filtered = filterSchemesByEligibility(MOCK_SCHEMES, farmContext);
    return {
      success: true,
      data: filtered,
      source: 'mock',
      error: null
    };
  } catch (error) {
    console.error('[schemesService] Error in getSchemesWithCache:', error);
    
    // Final fallback to mock schemes
    try {
      const filtered = filterSchemesByEligibility(MOCK_SCHEMES, farmContext);
      return {
        success: true,
        data: filtered,
        source: 'mock-fallback',
        error: null
      };
    } catch (fallbackError) {
      console.error('[schemesService] Fallback to mock failed:', fallbackError);
      return {
        success: false,
        data: [],
        source: null,
        error: 'Unable to load schemes. Please try again later.'
      };
    }
  }
};

export const schemesService = {
  fetchSchemesFromAPI,
  filterSchemesByEligibility,
  getSchemesWithCache,
  getCachedSchemes,
  cacheSchemes,
  clearSchemesCache
};

export default {
  fetchSchemesFromAPI,
  filterSchemesByEligibility,
  getSchemesWithCache,
  getCachedSchemes,
  cacheSchemes,
  clearSchemesCache
};
