import React from 'react';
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

interface ErrorBoundaryState {
  error: Error | null;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = { error: null };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  public componentDidCatch(error: Error): void {
    console.error('Dierenwacht render error:', error);
  }

  private handleHardReload = (): void => {
    const done = () => window.location.reload();
    try {
      const tasks: Promise<unknown>[] = [];
      if ('serviceWorker' in navigator) {
        tasks.push(
          navigator.serviceWorker
            .getRegistrations()
            .then((regs) => Promise.all(regs.map((r) => r.unregister().catch(() => {}))))
            .catch(() => {})
        );
      }
      if ('caches' in window) {
        tasks.push(
          caches
            .keys()
            .then((keys) => Promise.all(keys.map((k) => caches.delete(k).catch(() => {}))))
            .catch(() => {})
        );
      }
      if (tasks.length > 0) {
        void Promise.all(tasks).finally(done);
        return;
      }
    } catch {
      // ignore
    }
    done();
  };

  public render(): React.ReactNode {
    if (this.state.error) {
      return (
        <div
          style={{
            minHeight: '100dvh',
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#2a180b',
            color: '#fff6e5',
            padding: '24px',
            fontFamily: 'system-ui, sans-serif',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              maxWidth: '460px',
              width: '100%',
              background: '#1e1209',
              border: '2px solid #f59e0b',
              borderRadius: '20px',
              padding: '24px',
            }}
          >
            <h1 style={{ fontSize: '20px', fontWeight: 900, margin: '0 0 8px' }}>
              Oeps, er ging iets mis bij het laden
            </h1>
            <p style={{ fontSize: '13px', opacity: 0.85, margin: '0 0 14px', wordBreak: 'break-word' }}>
              {this.state.error.message || String(this.state.error)}
            </p>
            <button
              type="button"
              onClick={this.handleHardReload}
              style={{
                background: '#f59e0b',
                color: '#231407',
                border: 'none',
                borderRadius: '12px',
                padding: '10px 18px',
                fontWeight: 800,
                fontSize: '14px',
                cursor: 'pointer',
              }}
            >
              Opnieuw laden
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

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

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
