import apiClient from './apiClient';
import storage from './storageService';

let _interval = null;

export async function isOnline() {
  // First check navigator.onLine to avoid unnecessary API calls
  if (!navigator.onLine) {
    return false;
  }
  const r = await apiClient.checkHealth();
  return r.success;
}

export async function notifyServiceWorker(message, data) {
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: message,
      payload: data
    });
  }
}

export async function syncPendingData() {
  const pending = storage.getPendingSyncData();
  if (!pending || !pending.length) return { success: true };
  const results = [];
  const failedOps = [];
  for (const op of pending) {
    try {
      if (op.type === 'farm_update') {
        await apiClient.updateFarmData(op.payload);
      } else if (op.type === 'farm_delete') {
        await apiClient.deleteFarmData();
      } else if (op.type === 'expense_add') {
        await apiClient.addExpense(op.payload);
      }
      results.push({ op, success: true });
    } catch (e) {
      failedOps.push(op);
      results.push({ op, success: false, error: e.message });
    }
  }
  // Only keep failed ops in pending queue (Comment 7)
  storage.setPendingSyncData(failedOps);
  return { success: true, results };
}

export async function attemptOperation(operationFn, fallbackFn, pendingOp) {
  try {
    const online = await isOnline();
    if (online) {
      const r = await operationFn();
      return r;
    }
    // offline - call fallback and queue pending
    if (fallbackFn) {
      const fb = await fallbackFn();
      if (pendingOp) storage.addPendingOperation(pendingOp);
      return fb;
    }
    return { success: false, error: 'Offline' };
  } catch (e) {
    // if API fails, fallback
    if (fallbackFn) {
      const fb = await fallbackFn();
      if (pendingOp) storage.addPendingOperation(pendingOp);
      return fb;
    }
    return { success: false, error: e.message };
  }
}

export function initSyncService({ intervalMs = 5 * 60 * 1000 } = {}) {
  if (_interval) clearInterval(_interval);
  _interval = setInterval(() => {
    isOnline().then(ok => { if (ok) syncPendingData(); });
  }, intervalMs);
  window.addEventListener('online', () => { isOnline().then(ok => { if (ok) syncPendingData(); }); });
  
  // Listen for service worker messages
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', event => {
      if (event.data.type === 'SYNC_PENDING_DATA') {
        syncPendingData();
      }
    });
  }
}

export default { isOnline, syncPendingData, attemptOperation, initSyncService, notifyServiceWorker };
