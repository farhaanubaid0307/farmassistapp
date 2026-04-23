/**
 * Generate a unique crop ID
 * @returns {string} Unique ID for crop
 */
export function generateCropId() {
  return `crop_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Generate a unique farm ID
 * @returns {string} Unique ID for farm
 */
export function generateFarmId() {
  return `farm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
