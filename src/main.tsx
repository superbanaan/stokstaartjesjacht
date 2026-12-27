import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Suppress benign Chromium ResizeObserver loop notifications from host/iframe layout ticks
// without affecting any genuine runtime errors.
window.addEventListener(
  'error',
  (event) => {
    const msg = event.message || '';
    if (
      msg === 'ResizeObserver loop completed with undelivered notifications.' ||
      msg === 'ResizeObserver loop limit exceeded'
    ) {
      event.stopImmediatePropagation();
      event.preventDefault();
    }
  },
  true
);

if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener('load', () => {
      const swUrl = `${import.meta.env.BASE_URL}sw.js`;
      navigator.serviceWorker
        .register(swUrl)
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {
          // ignore service worker registration errors in restricted iframes
        });
    });
  } else {
    // Clear any previously cached dev service worker so fresh modules always load
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => regs.forEach((reg) => reg.unregister().catch(() => {})))
      .catch(() => {});
    if ('caches' in window) {
      caches
        .keys()
        .then((keys) => keys.forEach((k) => caches.delete(k).catch(() => {})))
        .catch(() => {});
    }
  }
}

createRoot(document.getElementById('root')!).render(<App />);
