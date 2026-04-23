/**
 * Clear all locally saved data from the application
 * Removes user credentials, farm data, expenses, input costs, etc.
 */
export const clearAllLocalData = () => {
  try {
    // Clear all localStorage
    localStorage.clear();
    
    // Clear all sessionStorage
    sessionStorage.clear();

    console.log('[ClearStorage] All local data cleared successfully');
    return { success: true, message: 'All local data cleared' };
  } catch (error) {
    console.error('[ClearStorage] Error clearing data:', error);
    return { success: false, error: error.message };
  }
};