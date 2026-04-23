import { useState, useEffect, useCallback } from 'react';
import apiClient from '../services/apiClient';
import storage from '../services/storageService';
import syncService from '../services/syncService';

/**
 * Migrate legacy single-crop format to multi-crop array format
 */
function migrateLegacyFarm(farmData) {
  if (!farmData || Object.keys(farmData).length === 0) return farmData;
  
  // Already in new format
  if (Array.isArray(farmData.crops)) return farmData;
  
  // Migrate old single-crop format
  if (farmData.crop) {
    return {
      ...farmData,
      crops: [{
        id: `crop_${Date.now()}`,
        cropKey: farmData.crop,
        area: farmData.area,
        unit: farmData.unit,
        plantedDate: farmData.plantedDate,
        treatmentCompleted: false
      }],
      crop: undefined,
      area: undefined,
      unit: undefined,
      plantedDate: undefined
    };
  }
  
  return farmData;
}

// Helper function for timeout handling
const withTimeout = (promise, ms) => {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Request timeout')), ms)
    )
  ]);
};

export default function useFarmData() {
  const [farm, setFarm] = useState(() => {
    const local = storage.getFarmDataLocal() || {};
    return migrateLegacyFarm(local);
  });
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState(null);
  const [connectionError, setConnectionError] = useState(false);

  const refreshFarm = useCallback(async () => {
    setLoading(true);
    setError(null);
    setConnectionError(false);

    try {
      const r = await withTimeout(
        syncService.attemptOperation(
          () => apiClient.getFarmData(),
          () => ({ success: true, data: storage.getFarmDataLocal() }),
          null
        ),
        8000
      );

      if (r && r.success) {
        const farmData = r.data || {};
        // Migrate legacy format if needed
        const migratedData = migrateLegacyFarm(farmData);
        setFarm(migratedData);
        storage.saveFarmDataLocal(migratedData);
        setConnectionError(false);
        
        // Handle migration persistence - sync migrated format back to backend if needed
        if (farmData.crop && !farmData.crops && migratedData.crops) {
          try {
            await apiClient.updateFarmData(migratedData);
          } catch (err) {
            console.error('Failed to persist migration to backend:', err.message);
            // Keep state consistent even if backend update fails
          }
        }
      } else {
        setError(r?.error || 'Failed to fetch farm');
      }
    } catch (err) {
      // Catch timeout or network errors
      if (err.message.includes('timeout') || !err.response || err.code === 'ECONNABORTED') {
        console.warn('API timeout occurred:', { operation: 'refreshFarm' });
        setConnectionError(true);
        // Fallback to local data
        const localFarm = storage.getFarmDataLocal() || {};
        const migratedLocal = migrateLegacyFarm(localFarm);
        setFarm(migratedLocal);
      } else {
        setError(err.message || 'Failed to refresh farm');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await refreshFarm();
      } catch (err) {
        setError(err.message || 'Farm initialization failed');
      } finally {
        setInitializing(false);
      }
    })();
  }, [refreshFarm]);

  const updateFarm = async (patch) => {
    setLoading(true);
    setError(null);
    setConnectionError(false);

    try {
      const op = { type: 'farm_update', payload: patch };
      const r = await withTimeout(
        syncService.attemptOperation(
          () => apiClient.updateFarmData(patch),
          () => {
            const cur = { ...farm, ...patch };
            storage.saveFarmDataLocal(cur);
            setFarm(cur);
            return { success: true, data: cur };
          },
          op
        ),
        8000
      );

      if (r.success) {
        setFarm(r.data || { ...farm, ...patch });
        storage.saveFarmDataLocal(r.data || { ...farm, ...patch });
        setConnectionError(false);
      } else {
        setError(r.error || 'Update failed');
      }
      return r;
    } catch (err) {
      // Catch timeout or network errors
      if (err.message.includes('timeout') || !err.response || err.code === 'ECONNABORTED') {
        console.warn('API timeout occurred:', { operation: 'updateFarm' });
        setConnectionError(true);
        // Apply patch locally and queue for sync
        const updated = { ...farm, ...patch };
        setFarm(updated);
        storage.saveFarmDataLocal(updated);
        storage.addPendingOperation({ type: 'farm_update', payload: patch });
        return { success: false, error: 'Connection timeout - queued for sync' };
      } else {
        setError(err.message || 'Update error');
        return { success: false, error: err.message };
      }
    } finally {
      setLoading(false);
    }
  };

  const deleteFarm = async () => {
    setLoading(true);
    setError(null);
    setConnectionError(false);

    try {
      const r = await withTimeout(
        syncService.attemptOperation(
          () => apiClient.deleteFarmData(),
          () => {
            storage.deleteFarmDataLocal();
            setFarm({});
            return { success: true };
          },
          { type: 'farm_delete' }
        ),
        8000
      );

      if (r.success) {
        setConnectionError(false);
      } else {
        setError(r.error || 'Delete failed');
      }
      return r;
    } catch (err) {
      // Catch timeout or network errors
      if (err.message.includes('timeout') || !err.response || err.code === 'ECONNABORTED') {
        console.warn('API timeout occurred:', { operation: 'deleteFarm' });
        setConnectionError(true);
        storage.deleteFarmDataLocal();
        setFarm({});
        storage.addPendingOperation({ type: 'farm_delete' });
        return { success: false, error: 'Connection timeout - queued for sync' };
      } else {
        setError(err.message || 'Delete error');
        return { success: false, error: err.message };
      }
    } finally {
      setLoading(false);
    }
  };

  return {
    farm,
    loading,
    initializing,
    error,
    connectionError,
    updateFarm,
    deleteFarm,
    refreshFarm
  };
}
