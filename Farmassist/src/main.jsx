import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import ErrorBoundary from './ErrorBoundary.jsx'
import './index.css' // <-- THIS LINE IS ESSENTIAL

// PWA Service Worker registration (only if enabled)
if ('serviceWorker' in navigator && import.meta.env.VITE_PWA_ENABLED !== 'false') {
  import('virtual:pwa-register').then(({ registerSW }) => {
    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        console.log('New version available! Please refresh to update.');
        // Dispatch custom event to notify App component
        window.dispatchEvent(new CustomEvent('pwa-need-refresh'));
      },
      onOfflineReady() {
        console.log('App is ready for offline use!');
        // Dispatch custom event to notify App component
        window.dispatchEvent(new CustomEvent('pwa-offline-ready'));
      }
    });
    // Store updateSW in window for manual triggering if needed
    window.updateServiceWorker = updateSW;
  }).catch(err => {
    console.warn('PWA registration failed:', err);
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)