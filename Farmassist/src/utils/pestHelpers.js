/**
 * Pest and Disease Helper Functions
 * Provides icon mapping and filtering utilities for pest/disease management
 */

/**
 * Maps pest IDs to emoji icons
 * @param {string} pestId - Pest identifier from cropDatabase
 * @returns {string} Emoji icon
 * @example
 * getPestIcon('aphids') // returns '🐛'
 */
export function getPestIcon(pestId) {
  const iconMap = {
    // Leaf-eating insects
    'leafminer': '🐛',
    'caterpillar': '🐛',
    'armyworm': '🐛',
    'tobacco-caterpillar': '🐛',
    'bihar-hairy-caterpillar': '🐛',
    'semilooper': '🐛',
    'leaf-eating-caterpillar': '🐛',
    
    // Boring insects
    'borer': '🐛',
    'shoot-fly': '🐛',
    'stem-borer': '🐛',
    'internode-borer': '🐛',
    'top-borer': '🐛',
    'pod-borer': '🐛',
    'early-shoot-borer': '🐛',
    'maruca-pod-borer': '🐛',
    'helicoverpa': '🐛',
    'fall-armyworm': '🐛',
    'grain-borer': '🐛',
    'earhead-caterpillar': '🐛',
    
    // Ground insects
    'grub': '🪲',
    'white-grub': '🪲',
    'white-grubs': '🪲',
    
    // Bugs and true insects
    'bug': '🐞',
    'earhead-bug': '🐞',
    'earhead-bugs': '🐞',
    'grain-sucking-bug': '🐞',
    'grain-sucking-bugs': '🐞',
    'shoot-bug': '🐞',
    'jassid': '🐞',
    'jassids': '🐞',
    'leafhopper': '🐞',
    'leafhoppers': '🐞',
    'aphid': '🐞',
    'aphids': '🐞',
    'thrip': '🐞',
    'thrips': '🐞',
    'whitefly': '🐞',
    'whiteflies': '🐞',
    'scale-insect': '🐞',
    'scale-insects': '🐞',
    'mealybug': '🦟',
    'mealybugs': '🦟',
    
    // Specialized insects
    'termite': '🐜',
    'termites': '🐜',
    
    // Bollworms
    'bollworm': '🐛',
    'pink-bollworm': '🐛',
    'american-bollworm': '🐛',
    'spotted-bollworm': '🐛',
    
    // Mites
    'mite': '🕷️',
    'eriophyid-mite': '🕷️',
    'spider-mite': '🕷️',
    
    // Fly larvae
    'pod-fly': '🪰',
  };

  // Return mapped icon or default bug icon if not found
  return iconMap[pestId?.toLowerCase()] || '🐜';
}

/**
 * Maps disease IDs to emoji icons
 * @param {string} diseaseId - Disease identifier from cropDatabase
 * @returns {string} Emoji icon
 * @example
 * getDiseaseIcon('rust') // returns '🍂'
 */
export function getDiseaseIcon(diseaseId) {
  const iconMap = {
    // Fungal leaf spots
    'leafspot': '🍂',
    'leaf-spot': '🍂',
    'early-leaf-spot': '🍂',
    'late-leaf-spot': '🍂',
    'cercospora-leaf-spot': '🍂',
    'alternaria-leaf-spot': '🍂',
    'leaf-blight': '🍂',
    'brown-spot': '🍂',
    'turcicum-leaf-blight': '🍂',
    'brown-lesion': '🍂',
    'septoria-leaf-spot': '🍂',
    
    // Mildews
    'downy-mildew': '🌫️',
    'powdery-mildew': '☁️',
    'blast': '🌫️',
    
    // Viral diseases
    'mosaic': '🦠',
    'leaf-roll-virus': '🦠',
    'viral-disease': '🦠',
    'peanut-bud-necrosis-disease': '🦠',
    'sterility-mosaic-disease': '🦠',
    
    // Necrosis and death
    'necrosis': '💀',
    'seedling-blight': '💀',
    'damping-off': '🌱',
    'blossom-end-rot': '💀',
    
    // Rot diseases
    'redrot': '🔴',
    'red-rot': '🔴',
    'collar-rot': '🦠',
    'root-rot': '🦠',
    'cob-rot': '🦠',
    'charcoal-rot': '🦠',
    'phytophthora-blight': '🦠',
    
    // Wilts
    'wilt': '🌱',
    'fusarium-wilt': '🌱',
    'verticillium-wilt': '🌱',
    'bacterial-wilt': '🌱',
    'dry-root-rot': '🌱',
    
    // Smuts and specialized
    'smut': '⚫',
    'loose-smut': '⚫',
    'grain-smut': '⚫',
    'kernel-smut': '⚫',
    'head-mold-complex': '⚫',
    'ergot': '⚫',
    
    // Rust
    'rust': '🔶',
    'stripe-rust': '🔶',
    
    // Specialized diseases
    'green-ear': '🌿',
    'downy-mildew-green-ear': '🌿',
    'ratoon-stunting-disease': '🌱',
    'grassy-shoot': '🌱',
    
    // Bacterial diseases
    'bacterial-blight': '🦠',
    'bacterial-speck': '🦠',
    'bacterial-leaf-streak': '🦠',
    'sheath-rot': '🦠',
    
    // Anthracnose
    'anthracnose': '🍂',
    
    // Ascochyta
    'ascochyta-blight': '🍂',
    
    // Botrytis
    'botrytis-gray-mold': '🦠',
  };

  // Return mapped icon or default mushroom icon if not found
  return iconMap[diseaseId?.toLowerCase()] || '🍄';
}

/**
 * Filters pests relevant to the current growth stage
 * @param {Array} pests - Array of pest objects
 * @param {string} growthStage - Current growth stage name
 * @returns {Array} Filtered pest objects relevant to this stage
 * @example
 * filterPestsByGrowthStage(pests, 'Tillering') // returns pests where 'Tillering' is in vulnerableStages
 */
export function filterPestsByGrowthStage(pests, growthStage) {
  if (!pests || !growthStage) return pests || [];
  
  return pests.filter(pest => {
    if (!pest.vulnerableStages || pest.vulnerableStages.length === 0) {
      return true; // Include pests without stage data
    }
    
    const normalizedStage = growthStage.toLowerCase().replace(/\s+/g, '-');
    return pest.vulnerableStages.some(stage => 
      stage.toLowerCase() === normalizedStage
    );
  });
}

/**
 * Filters diseases relevant to the current growth stage
 * @param {Array} diseases - Array of disease objects
 * @param {string} growthStage - Current growth stage name
 * @returns {Array} Filtered disease objects relevant to this stage
 * @example
 * filterDiseasesByGrowthStage(diseases, 'Heading') // returns diseases where 'Heading' is in vulnerableStages
 */
export function filterDiseasesByGrowthStage(diseases, growthStage) {
  if (!diseases || !growthStage) return diseases || [];
  
  return diseases.filter(disease => {
    if (!disease.vulnerableStages || disease.vulnerableStages.length === 0) {
      return true; // Include diseases without stage data
    }
    
    const normalizedStage = growthStage.toLowerCase().replace(/\s+/g, '-');
    return disease.vulnerableStages.some(stage => 
      stage.toLowerCase() === normalizedStage
    );
  });
}

/**
 * Gets color class based on pest/disease severity
 * TODO: Add severity field to pest/disease objects in cropDatabase
 * @param {string} severity - 'low', 'medium', 'high'
 * @returns {string} Tailwind color class
 * @example
 * getSeverityColor('high') // returns 'border-red-500 bg-red-50'
 */
export function getSeverityColor(severity) {
  const colorMap = {
    'high': 'border-red-500 bg-red-50',
    'medium': 'border-orange-500 bg-orange-50',
    'low': 'border-yellow-500 bg-yellow-50'
  };
  return colorMap[severity] || 'border-gray-500 bg-gray-50';
}

export default {
  getPestIcon,
  getDiseaseIcon,
  filterPestsByGrowthStage,
  filterDiseasesByGrowthStage,
  getSeverityColor
};
