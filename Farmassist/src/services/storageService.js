// LocalStorage-based fallback storage service
const FARM_KEY = 'farmData';
const USER_KEY = 'fa_user';
const EXP_KEY = 'fa_expenses';
const PENDING_KEY = 'fa_pending_sync';
const NOTIFICATION_PREF_KEY = 'fa_notification_permission';
const DAILY_ALERTS_KEY = 'fa_daily_weather_alerts';
const USERS_KEY = 'fa_users';
const AUTH_TOKEN_KEY = 'fa_auth_token';

function saveJSON(key, val) { 
  try {
    // Ensure labour data is properly serialized if present
    if (val && val.labour && typeof val.labour === 'object') {
      const serializable = {
        ...val,
        labour: {
          type: val.labour.type || null,
          hoursPerDay: val.labour.hoursPerDay || null,
          daysPerWeek: val.labour.daysPerWeek || null,
          timestamp: val.labour.timestamp || Date.now()
        }
      };
      localStorage.setItem(key, JSON.stringify(serializable));
      return;
    }
    localStorage.setItem(key, JSON.stringify(val)); 
  } catch (err) {
    console.error(`Error saving JSON for key ${key}:`, err);
  }
}

function getJSON(key) { 
  try {
    const data = JSON.parse(localStorage.getItem(key) || '{}');
    
    // Sanitize labour data on retrieval
    if (data && data.labour) {
      if (typeof data.labour === 'string') {
        // Legacy format - keep as-is
        return data;
      }
      if (typeof data.labour === 'object') {
        // Ensure all expected properties exist
        data.labour = {
          type: data.labour.type || 'familyOnly',
          hoursPerDay: data.labour.hoursPerDay || null,
          daysPerWeek: data.labour.daysPerWeek || null,
          timestamp: data.labour.timestamp || Date.now()
        };
      }
    }
    
    return data;
  } catch (err) {
    console.error(`Error retrieving JSON for key ${key}:`, err);
    return {};
  }
}

function isDataStale(timestamp, maxAgeHours = 24) { 
  return (Date.now() - timestamp) > (maxAgeHours * 60 * 60 * 1000); 
}

export function saveFarmDataLocal(farmData) { 
  try {
    // Add setup completion flag
    const dataToSave = {
      ...farmData,
      isSetupComplete: farmData.crops && farmData.crops.length > 0 && farmData.setupCompletedAt ? true : false,
      lastUpdated: new Date().toISOString()
    };
    
    localStorage.setItem(FARM_KEY, JSON.stringify(dataToSave));
    console.log('[StorageService] Farm data saved successfully');
    return dataToSave;
  } catch (error) {
    console.error('[StorageService] Error saving farm data:', error);
    throw new Error('Failed to save farm data');
  }
}

export function getFarmDataLocal() { 
  try {
    const data = localStorage.getItem(FARM_KEY);
    if (!data) {
      console.log('[StorageService] No farm data found');
      return null;
    }
    const parsed = JSON.parse(data);
    console.log('[StorageService] Farm data retrieved:', { isSetupComplete: parsed.isSetupComplete });
    return parsed;
  } catch (error) {
    console.error('[StorageService] Error retrieving farm data:', error);
    return null;
  }
}

export function deleteFarmDataLocal() { localStorage.removeItem(FARM_KEY); }

export function saveUserLocal(user) { saveJSON(USER_KEY, user); }
export function getUserLocal() { return getJSON(USER_KEY); }
export function removeUserLocal() { localStorage.removeItem(USER_KEY); }

export function saveExpensesLocal(expenses) { saveJSON(EXP_KEY, expenses); }
export function getExpensesLocal() { return getJSON(EXP_KEY) || []; }

export function getPendingSyncData() { return getJSON(PENDING_KEY) || []; }
export function markAsSynced() { localStorage.removeItem(PENDING_KEY); }
export function addPendingOperation(op) { const arr = getPendingSyncData(); arr.push({ ...op, ts: Date.now() }); saveJSON(PENDING_KEY, arr); }
export function setPendingSyncData(arr) { if (arr && arr.length) saveJSON(PENDING_KEY, arr); else localStorage.removeItem(PENDING_KEY); }

/**
 * Save notification permission preference
 * @param {Object} preference - {granted: boolean, timestamp: number}
 */
export function saveNotificationPreference(preference) {
  saveJSON(NOTIFICATION_PREF_KEY, preference);
}

/**
 * Get notification permission preference
 * @returns {Object|null} Preference object or null if not set
 */
export function getNotificationPreference() {
  return getJSON(NOTIFICATION_PREF_KEY);
}

/**
 * Check if notification permission has been requested before
 * @returns {boolean} True if permission was previously requested
 */
export function hasAskedForNotificationPermission() {
  return !!getNotificationPreference();
}

/**
 * Save daily weather alerts
 * @param {Object} alerts - {timestamp: number, recommendations: Array, farmSnapshot: Object}
 */
export function saveDailyAlerts(alerts) {
  saveJSON(DAILY_ALERTS_KEY, alerts);
}

/**
 * Get daily weather alerts from storage
 * @returns {Object|null} Alerts object or null if not set or stale
 */
export function getDailyAlerts() {
  const data = getJSON(DAILY_ALERTS_KEY);
  
  if (!data) return null;
  
  // Check if data is older than 24 hours
  if (isDataStale(data.timestamp, 24)) {
    return null;
  }
  
  return data;
}

/**
 * Clear daily weather alerts from storage
 */
export function clearDailyAlerts() {
  localStorage.removeItem(DAILY_ALERTS_KEY);
}

/**
 * Save soil moisture data to localStorage
 * @param {number} moistureValue - Soil moisture percentage (0-100)
 */
export const saveMoistureData = (moistureValue) => {
  try {
    const value = Math.max(0, Math.min(100, moistureValue));
    localStorage.setItem('fa_soil_moisture', JSON.stringify(value));
    console.log('[StorageService] Moisture data saved:', value);
  } catch (error) {
    console.error('[StorageService] Error saving moisture data:', error);
  }
};

/**
 * Retrieve soil moisture data from localStorage
 * @returns {number|null} Last saved moisture percentage value (0-100) or null if not found
 */
export const getMoistureData = () => {
  try {
    const storedValue = localStorage.getItem('fa_soil_moisture');
    if (storedValue === null) {
      return null;
    }
    
    const value = JSON.parse(storedValue);
    
    // Validate the stored value
    if (typeof value === 'number' && 
        Number.isFinite(value) && 
        value >= 0 && 
        value <= 100) {
      console.log('[StorageService] Moisture data retrieved:', value);
      return value;
    }
    
    return null;
  } catch (error) {
    console.error('[StorageService] Error retrieving moisture data:', error);
    return null;
  }
};

/**
 * Initialize demo user for local development
 */
export function initializeDemoUser() {
  const users = getJSON(USERS_KEY);
  if (!Array.isArray(users) || users.length === 0) {
    const demoUser = {
      id: 'demo_user_1',
      email: 'demo@farm.com',
      password: 'demo123',
      displayName: 'Demo Farmer',
      createdAt: Date.now()
    };
    saveJSON(USERS_KEY, [demoUser]);
    console.log('[StorageService] Demo user initialized');
  }
}

/**
 * Save user data locally
 * @param {Array} users - Array of user objects
 */
export function saveUsersLocal(users) {
  if (!Array.isArray(users)) {
    throw new Error('Users must be an array');
  }
  saveJSON(USERS_KEY, users);
}

/**
 * Get all users
 * @returns {Array} Array of user objects
 */
export function getUsersLocal() {
  const users = getJSON(USERS_KEY);
  return Array.isArray(users) ? users : [];
}

/**
 * Find a user by email
 * @param {string} email - User email
 * @returns {Object|null} User object or null if not found
 */
export function findUserByEmail(email) {
  const users = getUsersLocal();
  return users.find(u => u.email === email) || null;
}

/**
 * Add a new user
 * @param {Object} user - User object
 * @returns {Object} Newly created user object
 */
export function addUserLocal(user) {
  const users = getUsersLocal();
  if (users.find(u => u.email === user.email)) {
    throw new Error('Email already registered');
  }
  const newUser = {
    id: 'user_' + Date.now(),
    ...user,
    createdAt: Date.now()
  };
  users.push(newUser);
  saveUsersLocal(users);
  return newUser;
}

/**
 * Save authentication token
 * @param {string} token - Auth token
 */
export function saveAuthToken(token) {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
}

/**
 * Get authentication token
 * @returns {string|null} Auth token or null if not set
 */
export function getAuthToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

/**
 * Remove authentication token
 */
export function removeAuthToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
}

const storageService = {
  saveFarmDataLocal, getFarmDataLocal, deleteFarmDataLocal,
  saveUserLocal, getUserLocal, removeUserLocal,
  saveExpensesLocal, getExpensesLocal,
  getPendingSyncData, addPendingOperation, markAsSynced, setPendingSyncData,
  saveNotificationPreference, getNotificationPreference, hasAskedForNotificationPermission,
  saveDailyAlerts, getDailyAlerts, clearDailyAlerts,
  saveJSON, getJSON,
  saveMoistureData, getMoistureData,
  initializeDemoUser,
  saveUsersLocal,
  getUsersLocal,
  findUserByEmail,
  addUserLocal,
  saveAuthToken,
  getAuthToken,
  removeAuthToken,
};

export default storageService;
