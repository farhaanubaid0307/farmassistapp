/**
 * API helper utilities for timeout handling and request management
 */

export const withTimeout = (promise, ms = 5000) => {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`Request timeout after ${ms}ms`)), ms)
    )
  ]);
};

/**
 * NOTE: The following retry helpers are implemented for reference and potential future use.
 * Currently, the API client uses an inline Axios interceptor-based retry strategy instead.
 * These helpers are kept for documentation purposes and can be integrated if needed.
 */

export const retryRequest = async (fn, retries = 3, initialDelay = 500) => {
  let lastError;

  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      // Only retry on network errors, not on HTTP error responses
      if (!isNetworkError(error)) {
        throw error;
      }

      if (i < retries - 1) {
        // Exponential backoff with jitter: 1s, 2s, 4s
        const exponentialDelay = initialDelay * Math.pow(2, i);
        const jitter = exponentialDelay * (0.8 + Math.random() * 0.4);
        const currentDelay = Math.min(jitter, 5000); // Cap at 5s
        
        console.log(`[Retry] Attempt ${i + 1}/${retries} after ${Math.round(currentDelay)}ms`);
        await new Promise(resolve => setTimeout(resolve, currentDelay));
      }
    }
  }

  throw lastError;
};

export const retryRequestMobile = async (fn, retries = 3, initialDelay = 1000) => {
  return retryRequest(fn, retries, initialDelay);
};

const isNetworkError = (error) => {
  if (!error) return false;
  
  const errorMessage = error.message?.toLowerCase() || '';
  const errorCode = error.code?.toUpperCase() || '';
  
  // Network error codes
  const networkErrors = ['ECONNREFUSED', 'ENOTFOUND', 'ENETUNREACH', 'ETIMEDOUT', 'ECONNABORTED'];
  if (networkErrors.includes(errorCode)) {
    return true;
  }
  
  // Network error messages
  if (errorMessage.includes('timeout') || 
      errorMessage.includes('network') || 
      errorMessage.includes('econnrefused') ||
      errorMessage.includes('enotfound')) {
    return true;
  }
  
  return false;
};

export function handleApiError(err) {
  // Network errors
  if (!err.response) {
    if (err.code === 'ECONNABORTED') {
      return 'Request timeout. Please check your mobile network and try again.';
    }
    if (err.message === 'Network Error') {
      return 'Network connection failed. Check your internet connection.';
    }
    console.error('[API] Network error:', err.message);
    return 'Network connection failed. Check your internet connection.';
  }

  // CORS errors
  if (err.message && err.message.includes('CORS')) {
    console.error('[API] CORS error:', err.message);
    return 'Network configuration error. Contact support if problem persists.';
  }

  // Server errors
  const status = err.response?.status;
  if (status) {
    console.error(`[API] HTTP ${status}:`, err.response?.data);
    const rawMessage = err.response?.data?.message;
    if (typeof rawMessage === 'string') {
      return rawMessage;
    }
    return `Server error (${status})`;
  }

  // Unknown errors
  console.error('[API] Unknown error:', err);
  return 'An unexpected error occurred. Please try again.';
}

export const isNetworkAvailable = async () => {
  return navigator.onLine;
};