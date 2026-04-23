/**
 * Soil Types Database for FarmAssist
 * 
 * This database contains 10 soil types with comprehensive information for the Indian agricultural context,
 * specifically focusing on Karnataka. All pH ranges are verified against crop pH requirements from cropDatabase.js
 * to ensure accurate soil-crop matching in the recommendation engine.
 * 
 * Each soil type includes:
 * - phRange: [min, max] - Verified to overlap with suitable crops' pH requirements
 * - textureType: Primary soil texture classification
 * - suitableCrops: Cross-referenced from cropDatabase.js preferredSoilTypes
 * - characteristics: Physical and chemical properties
 * - regions: Karnataka and other regions where soil is found
 * - description: Comprehensive agricultural characteristics
 */

const soilTypes = {
  unknown: {
    name: 'Unknown Soil Type',
    textureType: 'Unknown',
    phRange: [0, 14],
    characteristics: ['Soil type not identified', 'Recommend soil testing'],
    regions: ['All regions'],
    suitableCrops: ['Contact local agricultural office for guidance'],
    description: 'Soil type has not been identified. Please perform a soil test or consult your local agricultural extension officer for accurate soil classification and crop recommendations.'
  },

  alluvial: {
    name: 'Alluvial Soil',
    textureType: 'Loamy',
    phRange: [6.0, 7.5],
    characteristics: ['highly fertile', 'well-drained', 'good water-holding capacity', 'rich in silt', 'good nutrient content', 'excellent for most crops'],
    regions: ['River valleys', 'Flood plains', 'Karnataka (river basins)', 'Northern India'],
    suitableCrops: ['Rice', 'Wheat', 'Maize', 'Sugarcane', 'Cotton', 'Potato', 'Barley', 'Foxtail Millet', 'Chickpea', 'Pigeon Pea', 'Groundnut', 'Tomato'],
    description: 'Highly fertile soil formed by river deposition. Rich in silt and nutrients with good water retention and drainage. Ideal for a wide variety of crops including cereals, pulses, and vegetables. Commonly found in river valleys and flood plains across Karnataka.'
  },

  black: {
    name: 'Black Soil (Regur)',
    textureType: 'Clay',
    phRange: [7.0, 8.5],
    characteristics: ['high clay content (>40%)', 'excellent water retention', 'rich in iron and magnesium', 'self-arating', 'cracks when dry', 'high CEC', 'nutrient-rich'],
    regions: ['Deccan Plateau', 'Maharashtra', 'Madhya Pradesh', 'Gujarat', 'Karnataka (Vijayapura, Ballari, Kalaburagi, Raichur, Bidar, Belagavi, Dharwad)'],
    suitableCrops: ['Cotton', 'Sugarcane', 'Pulses', 'Tobacco', 'Gram', 'Jowar', 'Bajra', 'Chickpea', 'Sunflower', 'Pigeon Pea', 'Ragi', 'Maize', 'Wheat', 'Foxtail Millet'],
    description: 'Deep, dark colored soil rich in clay minerals. Excellent water retention and nutrient content. Forms deep cracks during dry season. Ideal for cotton, sugarcane, and pulses in the Deccan region. Requires good drainage management to prevent waterlogging.'
  },

  red: {
    name: 'Red Soil',
    textureType: 'Loamy to Sandy Loam',
    phRange: [5.5, 7.0],
    characteristics: ['iron oxide rich (gives red color)', 'well-drained', 'low organic matter', 'low water retention', 'susceptible to erosion', 'acidic to neutral pH', 'needs organic manuring'],
    regions: ['Tamil Nadu', 'Karnataka (Bengaluru, Kolar, Tumakuru, Mysuru, Mandya, Ramanagara)', 'Andhra Pradesh', 'Telangana', 'Odisha'],
    suitableCrops: ['Groundnut', 'Maize', 'Millet', 'Pulses', 'Sugarcane', 'Ragi', 'Jowar', 'Bajra', 'Cotton', 'Sunflower', 'Pigeon Pea', 'Chickpea', 'Tomato', 'Potato', 'Barley', 'Foxtail Millet'],
    description: 'Reddish soil rich in iron oxides. Well-drained with low organic matter and water retention. Common in southern and eastern India. Requires regular organic manuring and mulching to maintain fertility. Good for millets, pulses, and groundnut cultivation.'
  },

  laterite: {
    name: 'Laterite Soil',
    textureType: 'Clay Loam',
    phRange: [5.0, 6.5],
    characteristics: ['iron and aluminum oxide rich', 'acidic', 'poor drainage in some cases', 'vulnerable to erosion', 'low in plant nutrients', 'rich in organic matter on slopes', 'laterite rock formations'],
    regions: ['Western Ghats', 'Kerala', 'Karnataka (Uttara Kannada, Dakshina Kannada, Udupi, Kodagu, Chikkamagaluru)', 'Konkan Coast', 'North-East India'],
    suitableCrops: ['Coconut', 'Cashew', 'Arecanut', 'Rubber', 'Spices', 'Jowar', 'Ragi'],
    description: 'Acidic soil formed under high rainfall conditions in tropical regions. Rich in iron and aluminum oxides. Found extensively in Western Ghats and coastal areas of Karnataka. Ideal for plantation crops like coconut and spices. Requires lime application to reduce acidity.'
  },

  desert: {
    name: 'Desert Soil',
    textureType: 'Sandy',
    phRange: [6.5, 8.5],
    characteristics: ['very low organic matter', 'high sand content', 'poor water retention', 'very low nitrogen', 'alkaline to neutral', 'salt accumulation possible', 'high permeability'],
    regions: ['Rajasthan', 'Western India', 'Arid zones'],
    suitableCrops: ['Bajra', 'Mustard', 'Gram', 'Barley', 'Watermelon', 'Groundnut'],
    description: 'Sandy soil found in arid and semi-arid regions. Very low in organic matter and water retention. Requires heavy mulching and irrigation. Suitable for drought-tolerant crops like bajra, groundnut, and mustard. Organic manure application is essential for sustained productivity.'
  },

  mountain: {
    name: 'Mountain Soil',
    textureType: 'Loamy',
    phRange: [5.5, 7.0],
    characteristics: ['young soil with limited weathering', 'mixed texture', 'coarse fragments common', 'variable organic matter', 'good drainage', 'prone to erosion on steep slopes', 'shallow depth on steeper slopes'],
    regions: ['Himalayan region', 'Western Ghats', 'Plateau areas'],
    suitableCrops: ['Wheat', 'Barley', 'Pulses', 'Vegetables', 'Apples', 'Walnuts'],
    description: 'Young soil developed on hilly and mountainous terrain with relatively recent weathering. Mixed texture with coarse fragments. Good drainage but prone to erosion. Suitable for terraced cultivation with soil conservation measures. Common in Western Ghats and plateau regions.'
  },

  saline: {
    name: 'Saline/Alkaline Soil',
    textureType: 'Variable',
    phRange: [8.0, 10.0],
    characteristics: ['high salt content', 'high sodium', 'highly alkaline', 'poor structure', 'low permeability', 'white salt crusts on surface', 'unsuitable for most crops without reclamation'],
    regions: ['Arid and semi-arid regions', 'Coastal areas with salt water intrusion', 'Poorly drained areas'],
    suitableCrops: ['Date Palm', 'Saltbush', 'Barley (with reclamation)', 'Specialized salt-tolerant varieties'],
    description: 'Highly saline and alkaline soil with excessive sodium content. Requires reclamation through leaching and gypsum application. Poor for conventional crop production without substantial soil amendment. Found in coastal areas and poorly drained depressions.'
  },

  peaty: {
    name: 'Peaty/Marshy Soil',
    textureType: 'Organic',
    phRange: [4.5, 6.5],
    characteristics: ['very high organic matter (>30%)', 'highly acidic', 'waterlogged', 'poor aeration', 'low bearing capacity', 'dark brown to black color', 'rich in partially decomposed material'],
    regions: ['Wetlands', 'Marshes', 'Low-lying areas', 'Coastal wetlands'],
    suitableCrops: ['Rice', 'Vegetables', 'Specialized wetland crops'],
    description: 'Organic-rich soil found in waterlogged conditions. Extremely acidic with poor aeration. Requires drainage improvement and lime application for crop production. Suitable for rice cultivation or organic vegetable farming with appropriate water management.'
  },

  coastalSandy: {
    name: 'Coastal Sandy Soil',
    textureType: 'Sandy',
    phRange: [5.5, 6.8],
    characteristics: ['very high sand content (>80%)', 'very low water retention', 'low organic matter', 'low nutrient content', 'high permeability', 'well-drained', 'low CEC', 'salt spray influence near shore'],
    regions: ['Uttara Kannada Coast', 'Udupi Coast', 'Dakshina Kannada Coast', 'Mangaluru', 'Coastal Karnataka', 'Arabian Sea coastline'],
    suitableCrops: ['Coconut', 'Arecanut', 'Cashew', 'Banana', 'Vegetables'],
    description: 'Sandy soil found along Karnataka\'s Arabian Sea coastline. Very low water-holding capacity but suitable for coconut, arecanut, and cashew with proper irrigation and manuring. Rich in salt spray near shore. Requires heavy mulching and organic matter incorporation for improved water retention and nutrient availability.'
  },

  forestHill: {
    name: 'Forest and Hill Soil',
    textureType: 'Loamy',
    phRange: [4.5, 6.5],
    characteristics: ['high organic matter', 'acidic', 'good structure', 'loamy to clay loam texture', 'rich humus layer', 'prone to erosion on slopes', 'good infiltration', 'well-developed profile'],
    regions: ['Western Ghats', 'Uttara Kannada Hills', 'Shivamogga', 'Chikkamagaluru', 'Kodagu', 'Hassan Hills', 'High rainfall areas'],
    suitableCrops: ['Coffee', 'Tea', 'Cardamom', 'Pepper', 'Rubber', 'Arecanut', 'Spices'],
    description: 'Developed under dense forest cover in Western Ghats with high rainfall. Rich in organic matter but acidic due to high rainfall leaching. Ideal for plantation crops like coffee, tea, and spices. Requires slope management and terracing to prevent erosion. Well-suited for shade-loving crops and organic farming practices.'
  }
};

/**
 * Validate soil database integrity (development mode only)
 */
if (process.env.NODE_ENV !== 'production') {
  Object.entries(soilTypes).forEach(([key, soil]) => {
    const issues = [];
    if (!soil.name || typeof soil.name !== 'string') issues.push('missing/invalid name');
    if (!soil.textureType || typeof soil.textureType !== 'string') issues.push('missing/invalid textureType');
    if (!Array.isArray(soil.phRange) || soil.phRange.length !== 2) issues.push('invalid phRange');
    if (!Array.isArray(soil.characteristics)) issues.push('invalid characteristics');
    if (!Array.isArray(soil.regions)) issues.push('invalid regions');
    if (!Array.isArray(soil.suitableCrops)) issues.push('invalid suitableCrops');
    if (issues.length > 0) {
      console.warn('[SoilTypes] Malformed soil type:', key, '-', issues.join(', '));
    }
  });
}

/**
 * Texture normalization mapping - longer phrases first to avoid overlap
 */
const TEXTURE_VARIANTS = {
  'sandy': ['sandy loam', 'light sandy', 'sand', 'sandy'],
  'loamy': ['silt loam', 'silty', 'loam', 'loamy', 'medium'],
  'clay': ['heavy clay', 'clay loam', 'clayey', 'clay', 'fine'],
  'rocky': ['coarse fragments', 'gravelly', 'stony', 'rocky'],
  'organic': ['peaty', 'marshy', 'humus', 'organic']
};

/**
 * Normalize texture to canonical form
 * @param {string} inputTexture - Input texture description
 * @returns {string} Normalized texture
 */
export const normalizeTexture = (inputTexture) => {
  if (!inputTexture || typeof inputTexture !== 'string') {
    return '';
  }

  const normalized = inputTexture.toLowerCase().trim();

  for (const [canonical, variants] of Object.entries(TEXTURE_VARIANTS)) {
    // Sort variants by length (longest first) to match longer phrases before shorter ones
    const sortedVariants = [...variants].sort((a, b) => b.length - a.length);
    
    for (const variant of sortedVariants) {
      if (normalized.includes(variant)) {
        console.log('[SoilTypes] Texture normalized:', { original: inputTexture, normalized: canonical });
        return canonical;
      }
    }
  }

  console.log('[SoilTypes] Texture not normalized (using as-is):', inputTexture);
  return normalized;
};

/**
 * Calculate Levenshtein distance for fuzzy matching
 * @param {string} str1 - First string
 * @param {string} str2 - Second string
 * @returns {number} Levenshtein distance
 */
const calculateLevenshteinDistance = (str1, str2) => {
  const m = str1.length;
  const n = str2.length;
  const dp = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }

  return dp[m][n];
};

/**
 * Fuzzy match texture with threshold
 * @param {string} inputTexture - Input texture
 * @param {string} targetTexture - Target texture
 * @param {number} [threshold=3] - Matching threshold
 * @returns {object} Match result with quality and distance
 */
export const fuzzyMatchTexture = (inputTexture, targetTexture, threshold = 3) => {
  const norm1 = normalizeTexture(inputTexture);
  const norm2 = normalizeTexture(targetTexture);

  // Guard: return non-match if input is empty
  if (!norm1 || norm1 === '') {
    console.log('[SoilTypes] [Fuzzy Match] Empty input texture, returning non-match');
    return { match: false, quality: 'none', distance: Infinity };
  }

  // Exact match
  if (norm1 === norm2) {
    return { match: true, quality: 'exact', distance: 0 };
  }

  // Substring match
  if (norm2.includes(norm1) || norm1.includes(norm2)) {
    console.log('[SoilTypes] [Fuzzy Match] Substring match:', { input: inputTexture, target: targetTexture });
    return { match: true, quality: 'substring', distance: 0 };
  }

  // Levenshtein distance match
  const distance = calculateLevenshteinDistance(norm1, norm2);
  if (distance <= threshold) {
    console.log('[SoilTypes] [Fuzzy Match] Levenshtein distance:', { input: inputTexture, target: targetTexture, distance });
    return { match: true, quality: 'fuzzy', distance };
  }

  return { match: false, quality: 'none', distance };
};

/**
 * Get soil types that match a given texture type
 * @param {string} textureType - Texture type (Sandy, Loamy, Clay, etc.)
 * @returns {object} Object with keys of matching soil types
 */
export const getSoilTypesByTexture = (textureType) => {
  // Validate parameter
  if (!textureType || typeof textureType !== 'string') {
    console.log('[SoilTypes] Invalid textureType parameter, expected non-empty string');
    return {};
  }

  textureType = textureType.trim();
  if (textureType === '') {
    console.log('[SoilTypes] Empty textureType provided');
    return {};
  }

  // Normalize input texture
  const normalizedInput = normalizeTexture(textureType);
  console.log('[SoilTypes] Searching for texture:', { original: textureType, normalized: normalizedInput });

  try {
    const exactMatches = {};
    const fuzzyMatches = {};

    for (const [key, soil] of Object.entries(soilTypes)) {
      try {
        // Defensive checks
        if (!soil || typeof soil !== 'object') continue;
        if (!soil.textureType || typeof soil.textureType !== 'string') continue;

        // Handle compound textures (split by ' to ', 'and', '/')
        const textureComponents = soil.textureType
          .split(/\s+(?:to|and|\/)\s+/i)
          .map(t => t.trim());

        let matchResult = null;
        let matchedComponent = null;

        // Try exact case-insensitive match first
        for (const component of textureComponents) {
          if (component.toLowerCase().includes(normalizedInput.toLowerCase())) {
            matchResult = { match: true, quality: 'exact', distance: 0 };
            matchedComponent = component;
            break;
          }
        }

        // Try fuzzy match if no exact match
        if (!matchResult) {
          for (const component of textureComponents) {
            const fuzzyResult = fuzzyMatchTexture(normalizedInput, component);
            if (fuzzyResult.match) {
              matchResult = fuzzyResult;
              matchedComponent = component;
              break;
            }
          }
        }

        // Store match with quality score
        if (matchResult) {
          const qualityScore = matchResult.quality === 'exact' ? 100 : 80;
          const matchData = { ...soil, matchQuality: qualityScore, matchedComponent };

          if (matchResult.quality === 'exact') {
            exactMatches[key] = matchData;
            console.log('[SoilTypes] Match found (exact):', key, '- DB texture:', soil.textureType, 'Component:', matchedComponent);
          } else {
            fuzzyMatches[key] = matchData;
            console.log('[SoilTypes] Match found (fuzzy):', key, '- DB texture:', soil.textureType, 'Quality:', matchResult.quality);
          }
        }
      } catch (err) {
        console.error('[SoilTypes] Error processing soil type', key, err);
        continue;
      }
    }

    // Combine matches: exact first, then fuzzy
    const matches = { ...exactMatches, ...fuzzyMatches };
    const matchCount = Object.keys(matches).length;

    if (matchCount === 0) {
      console.log('[SoilTypes] No soil types match texture:', textureType);
    } else {
      console.log('[SoilTypes] Found', matchCount, 'soil types for texture:', textureType, '- Matched keys:', Object.keys(matches), '(exact:', Object.keys(exactMatches).length, ', fuzzy:', Object.keys(fuzzyMatches).length + ')');
    }

    return matches;
  } catch (err) {
    console.error('[SoilTypes] Error in getSoilTypesByTexture:', err);
    return {};
  }
};

/**
 * Get soil types that match a given pH range
 * @param {number} pH - Soil pH value
 * @returns {array} Array of soil type keys suitable for given pH
 */
export const getSoilTypeByPH = (pH) => {
  // Validate parameter
  if (pH === null || pH === undefined) {
    console.log('[SoilTypes] pH is null or undefined');
    return [];
  }

  const phNum = Number(pH);
  if (!Number.isFinite(phNum)) {
    console.log('[SoilTypes] Invalid pH value (not a finite number)');
    return [];
  }

  if (phNum < 0 || phNum > 14) {
    console.log('[SoilTypes] Invalid pH value (out of range 0-14)');
    return [];
  }

  try {
    const result = [];

    for (const [key, soil] of Object.entries(soilTypes)) {
      try {
        // Defensive checks
        if (!soil || typeof soil !== 'object') continue;
        if (!Array.isArray(soil.phRange) || soil.phRange.length !== 2) continue;

        const [minPH, maxPH] = soil.phRange;
        if (!Number.isFinite(minPH) || !Number.isFinite(maxPH)) continue;

        if (phNum >= minPH && phNum <= maxPH) {
          result.push(key);
        }
      } catch (err) {
        console.error('[SoilTypes] Error processing soil type', key, err);
        continue;
      }
    }

    if (result.length === 0) {
      console.log('[SoilTypes] No soil types match pH:', pH);
    } else {
      console.log('[SoilTypes] Found', result.length, 'soil types for pH:', pH);
    }

    return result;
  } catch (err) {
    console.error('[SoilTypes] Error in getSoilTypeByPH:', err);
    return [];
  }
};

/**
 * Get characteristics of a specific soil type
 * @param {string} soilTypeKey - Soil type key
 * @returns {array} Array of characteristics
 */
export const getSoilCharacteristics = (soilTypeKey) => {
  // Validate parameter
  if (!soilTypeKey || typeof soilTypeKey !== 'string') {
    return [];
  }

  // Validate soil exists
  if (!soilTypes[soilTypeKey]) {
    return [];
  }

  const chars = soilTypes[soilTypeKey]?.characteristics;
  return Array.isArray(chars) ? chars : [];
};

/**
 * Get suitable crops for a soil type
 * @param {string} soilTypeKey - Soil type key
 * @returns {array} Array of suitable crop names
 */
export const getSuitableCrops = (soilTypeKey) => {
  // Validate parameter
  if (!soilTypeKey || typeof soilTypeKey !== 'string') {
    return [];
  }

  // Validate soil exists
  if (!soilTypes[soilTypeKey]) {
    return [];
  }

  const crops = soilTypes[soilTypeKey]?.suitableCrops;
  return Array.isArray(crops) ? crops : [];
};

export { soilTypes };
export default soilTypes;
