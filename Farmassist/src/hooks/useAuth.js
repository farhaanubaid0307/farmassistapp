import { useState, useEffect, useCallback } from 'react';
import { getUserLocal, saveUserLocal, removeUserLocal, initializeDemoUser, findUserByEmail, addUserLocal, saveAuthToken, getAuthToken, removeAuthToken } from '../services/storageService';

export const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    initializeDemoUser();
  }, []);

  // Token generation helper
  const generateToken = (userId) => {
    return btoa(userId + ':' + Date.now());
  };

  // Local authentication helpers
  const loginLocal = useCallback((email, password) => {
    try {
      const user = findUserByEmail(email);
      if (!user) {
        return { success: false, error: 'User not found' };
      }
      if (user.password !== password) {
        return { success: false, error: 'Invalid password' };
      }
      const token = generateToken(user.id);
      saveAuthToken(token);
      saveUserLocal({ id: user.id, email: user.email, displayName: user.displayName });
      console.log('[useAuth] Local login successful for:', email);
      return { success: true, user: { id: user.id, email: user.email, displayName: user.displayName } };
    } catch (err) {
      console.error('[useAuth] Local login error:', err);
      return { success: false, error: err.message };
    }
  }, []);

  const registerLocal = useCallback((email, password, displayName) => {
    try {
      const newUser = addUserLocal({ email, password, displayName: displayName || 'User', createdAt: Date.now() });
      const token = generateToken(newUser.id);
      saveAuthToken(token);
      saveUserLocal({ id: newUser.id, email: newUser.email, displayName: newUser.displayName });
      console.log('[useAuth] Local registration successful for:', email);
      return { success: true, user: { id: newUser.id, email: newUser.email, displayName: newUser.displayName } };
    } catch (err) {
      console.error('[useAuth] Local registration error:', err);
      return { success: false, error: err.message };
    }
  }, []);

  const verifyLocal = useCallback(() => {
    try {
      const token = getAuthToken();
      if (!token) {
        return { success: false, error: 'No token found' };
      }
      const user = getUserLocal();
      if (user && user.id && user.email) {
        return { success: true, user };
      }
      return { success: false, error: 'User not found' };
    } catch (err) {
      console.error('[useAuth] Local verification error:', err);
      return { success: false, error: err.message };
    }
  }, []);

  const login = useCallback(async (email, password) => {
    try {
      setError(null);
      setLoading(true);

      // API auth disabled - using local storage only for demo mode
      // Uncomment below to re-enable backend authentication
      // import apiClient from '../services/apiClient';
      // import { withTimeout } from '../utils/apiHelpers';
      // const getAuthTimeout = () => {
      //   const isMobile = /Mobile|Android|iPhone|iPad|iPod/.test(navigator.userAgent);
      //   return isMobile ? 15000 : 8000;
      // };
      // const result = await withTimeout(
      //   apiClient.login(email, password),
      //   getAuthTimeout()
      // );
      //
      // if (result.success && result.data?.user) {
      //   setUser(result.data.user);
      //   return { success: true, user: result.data.user };
      // } else {
      //   const errorMsg = result.error || 'Login failed';
      //   const normalizedError = typeof errorMsg === 'object' ? (errorMsg.message || 'Login failed') : errorMsg;
      //   setError(normalizedError);
      //   return { success: false, error: normalizedError };
      // }

      const localResult = loginLocal(email, password);
      if (localResult.success) {
        setUser(localResult.user);
        return localResult;
      }

      const errorMsg = typeof localResult.error === 'object' ? (localResult.error.message || 'Login failed') : localResult.error;
      setError(errorMsg);
      return { success: false, error: errorMsg };
    } catch (err) {
      const errorMsg = err.message || 'Login failed';
      const normalizedError = typeof errorMsg === 'object' ? (errorMsg.message || 'Login failed') : errorMsg;
      console.log('[useAuth] Using local authentication:', normalizedError);
      setError(normalizedError);
      return { success: false, error: normalizedError };
    } finally {
      setLoading(false);
    }
  }, [loginLocal]);

  const register = useCallback(async (email, password, displayName) => {
    try {
      setError(null);
      setLoading(true);

      // API auth disabled - using local storage only for demo mode
      // Uncomment below to re-enable backend authentication
      // import apiClient from '../services/apiClient';
      // import { withTimeout } from '../utils/apiHelpers';
      // const getAuthTimeout = () => {
      //   const isMobile = /Mobile|Android|iPhone|iPad|iPod/.test(navigator.userAgent);
      //   return isMobile ? 15000 : 8000;
      // };
      // const result = await withTimeout(
      //   apiClient.register(email, password, displayName),
      //   getAuthTimeout()
      // );
      //
      // if (result.success && result.data?.user) {
      //   setUser(result.data.user);
      //   return { success: true, user: result.data.user };
      // } else {
      //   const errorMsg = result.error || 'Registration failed';
      //   const normalizedError = typeof errorMsg === 'object' ? (errorMsg.message || 'Registration failed') : errorMsg;
      //   setError(normalizedError);
      //   return { success: false, error: normalizedError };
      // }

      const localResult = registerLocal(email, password, displayName);
      if (localResult.success) {
        setUser(localResult.user);
        return localResult;
      }

      const errorMsg = typeof localResult.error === 'object' ? (localResult.error.message || 'Registration failed') : localResult.error;
      setError(errorMsg);
      return { success: false, error: errorMsg };
    } catch (err) {
      const errorMsg = err.message || 'Registration failed';
      const normalizedError = typeof errorMsg === 'object' ? (errorMsg.message || 'Registration failed') : errorMsg;
      console.log('[useAuth] Using local authentication:', normalizedError);
      setError(normalizedError);
      return { success: false, error: normalizedError };
    } finally {
      setLoading(false);
    }
  }, [registerLocal]);

  const loginAsGuest = useCallback(async () => {
    try {
      setError(null);
      const guestUser = {
        id: 'guest_' + Date.now(),
        email: 'guest@' + window.location.host,
        displayName: 'Guest',
        guest: true,
      };
      
      const token = generateToken(guestUser.id);
      saveAuthToken(token);
      saveUserLocal(guestUser);
      setUser(guestUser);
      
      console.log('[useAuth] Guest login successful');
      return { success: true, user: guestUser };
    } catch (err) {
      console.error('Guest login error:', err);
      return { success: false, error: err.message };
    }
  }, []);

  const verify = useCallback(async () => {
    try {
      // API auth disabled - using local storage only for demo mode
      // Uncomment below to re-enable backend authentication
      // import apiClient from '../services/apiClient';
      // import { withTimeout } from '../utils/apiHelpers';
      // const getAuthTimeout = () => {
      //   const isMobile = /Mobile|Android|iPhone|iPad|iPod/.test(navigator.userAgent);
      //   return isMobile ? 15000 : 8000;
      // };
      // const result = await withTimeout(
      //   apiClient.verify(),
      //   getAuthTimeout()
      // );
      //
      // if (result.success && result.data?.user) {
      //   setUser(result.data.user);
      //   setError(null);
      // } else {
      //   setUser(null);
      // }

      const localResult = verifyLocal();
      if (localResult.success) {
        setUser(localResult.user);
        setError(null);
      } else {
        console.log('[useAuth] Using local authentication - no valid session found');
        setUser(null);
        setError(null);
      }
    } catch (err) {
      console.error('[useAuth] Verification error:', err);
      setUser(null);
      setError(null);
    } finally {
      setLoading(false);
    }
  }, [verifyLocal]);

  useEffect(() => {
    verify();
  }, [verify]);

  return {
    user,
    loading,
    error,
    isAuthenticated: !!user,
    login,
    register,
    loginAsGuest,
    verify,
    logout: useCallback(() => {
      removeAuthToken();
      removeUserLocal();
      setUser(null);
      setError(null);
      console.log('[useAuth] User logged out, local data cleared');
    }, []),
  };
};
