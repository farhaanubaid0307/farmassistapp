import axios from 'axios';
import { handleApiError } from '../utils/apiHelpers';

// Compute BASE URL for consistency
const BASE = import.meta.env.DEV ? '/api' : import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

console.log('[apiClient] Initialized with baseURL:', BASE);

const apiInstance = axios.create({
  baseURL: BASE,
  timeout: 30000,
  withCredentials: true,
});

// Response interceptor with inline retry logic
apiInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;

    // Only retry GET requests and network errors (not 4xx/5xx client errors on first attempt)
    if (config && !config._retry && (error.code === 'ECONNABORTED' || error.code === 'ENOTFOUND' || !error.response)) {
      config._retry = true;
      const backoff = Math.min(1000 * Math.pow(2, config._retryCount || 0), 5000);
      
      console.warn(`[apiClient] Retrying request in ${backoff}ms:`, config.url);
      await new Promise(resolve => setTimeout(resolve, backoff));
      
      config._retryCount = (config._retryCount || 0) + 1;
      return apiInstance(config);
    }

    return Promise.reject(error);
  }
);

/**
 * AUTH METHODS - Currently disabled in favor of local storage auth
 * These methods are preserved for future online sync features
 * See useAuth.js for active local authentication implementation
 */
// Auth methods
const login = async (email, password) => {
  try {
    const response = await apiInstance.post('/auth/login', { email, password });
    // Backend returns {token, user} without success field
    if (response.data?.token && response.data?.user) {
      return { success: true, data: response.data, error: null };
    } else {
      return { success: false, data: null, error: 'Invalid response from server' };
    }
  } catch (err) {
    const errorMsg = handleApiError(err);
    return { success: false, data: null, error: errorMsg };
  }
};

const register = async (email, password, displayName) => {
  try {
    const response = await apiInstance.post('/auth/register', {
      email,
      password,
      displayName,
    });
    // Backend returns {token, user} without success field
    if (response.data?.token && response.data?.user) {
      return { success: true, data: response.data, error: null };
    } else {
      return { success: false, data: null, error: 'Invalid response from server' };
    }
  } catch (err) {
    const errorMsg = handleApiError(err);
    return { success: false, data: null, error: errorMsg };
  }
};

const verify = async () => {
  try {
    const response = await apiInstance.get('/auth/verify');
    // Backend returns {user} without success field
    if (response.data?.user) {
      return { success: true, data: response.data, error: null };
    } else {
      return { success: false, data: null, error: 'Not authenticated' };
    }
  } catch (err) {
    const errorMsg = handleApiError(err);
    return { success: false, data: null, error: errorMsg };
  }
};

// Farm APIs
const getFarmData = async () => {
  try {
    const response = await apiInstance.get('/farm');
    return { success: response.data.success, data: response.data.farm, error: null };
  } catch (err) {
    const errorMsg = handleApiError(err);
    return { success: false, data: null, error: errorMsg };
  }
};
const createFarmData = async (farmData) => {
  try {
    const response = await apiInstance.post('/farm', farmData);
    return { success: response.data.success, data: response.data.farm, error: null };
  } catch (err) {
    const errorMsg = handleApiError(err);
    return { success: false, data: null, error: errorMsg };
  }
};
const updateFarmData = async (farmData) => {
  try {
    const response = await apiInstance.put('/farm', farmData);
    return { success: response.data.success, data: response.data.farm, error: null };
  } catch (err) {
    const errorMsg = handleApiError(err);
    return { success: false, data: null, error: errorMsg };
  }
};
const deleteFarmData = async () => {
  try {
    const response = await apiInstance.delete('/farm');
    return { success: response.data.success, error: null };
  } catch (err) {
    const errorMsg = handleApiError(err);
    return { success: false, data: null, error: errorMsg };
  }
};
const getFarmHistory = async () => {
  try {
    const response = await apiInstance.get('/farm/history');
    return { success: response.data.success, data: response.data.history, error: null };
  } catch (err) {
    const errorMsg = handleApiError(err);
    return { success: false, data: null, error: errorMsg };
  }
};

// User
const getUserProfile = async () => {
  try {
    const response = await apiInstance.get('/user/profile');
    return { success: response.data.success, data: response.data.user, error: null };
  } catch (err) {
    const errorMsg = handleApiError(err);
    return { success: false, data: null, error: errorMsg };
  }
};
const updateUserProfile = async (userData) => {
  try {
    const response = await apiInstance.put('/user/profile', userData);
    return { success: response.data.success, data: response.data.user, error: null };
  } catch (err) {
    const errorMsg = handleApiError(err);
    return { success: false, data: null, error: errorMsg };
  }
};
const changePassword = async (currentPassword, newPassword) => {
  try {
    const response = await apiInstance.put('/user/password', { currentPassword, newPassword });
    return { success: response.data.success, error: null };
  } catch (err) {
    const errorMsg = handleApiError(err);
    return { success: false, data: null, error: errorMsg };
  }
};

// Expenses
const getExpenses = async () => {
  try {
    const response = await apiInstance.get('/user/expenses');
    return { success: response.data.success, data: response.data.expenses, error: null };
  } catch (err) {
    const errorMsg = handleApiError(err);
    return { success: false, data: null, error: errorMsg };
  }
};
const addExpense = async (expense) => {
  try {
    const response = await apiInstance.post('/user/expenses', expense);
    return { success: response.data.success, data: response.data.expense, error: null };
  } catch (err) {
    const errorMsg = handleApiError(err);
    return { success: false, data: null, error: errorMsg };
  }
};
const deleteExpense = async (expenseId) => {
  try {
    const response = await apiInstance.delete(`/user/expenses/${expenseId}`);
    return { success: response.data.success, error: null };
  } catch (err) {
    const errorMsg = handleApiError(err);
    return { success: false, data: null, error: errorMsg };
  }
};

/**
 * Get government schemes for a crop
 * @param {string} cropKey - Crop identifier
 * @param {number} farmArea - Farm area in acres
 * @returns {Promise} {success, data: schemes array, error: string}
 */
const getGovernmentSchemes = async (cropKey, farmArea) => {
  try {
    const response = await apiInstance.get('/schemes', {
      params: { crop: cropKey, area: farmArea }
    });
    return { success: true, data: response.data.schemes };
  } catch (error) {
    return { 
      success: false, 
      error: error.response?.data?.error || error.message 
    };
  }
};

const apiClient = {
  login,
  register,
  verify,
  getFarmData,
  createFarmData,
  updateFarmData,
  deleteFarmData,
  getFarmHistory,
  getUserProfile,
  updateUserProfile,
  changePassword,
  getExpenses,
  addExpense,
  deleteExpense,
  getGovernmentSchemes,
};

export default apiClient;
