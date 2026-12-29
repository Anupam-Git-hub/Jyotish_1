import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected error',
    };
  }

  handleReload = () => {
    try {
      window.location.reload();
    } catch {
      this.setState({ hasError: false, message: '' });
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F6F7F9] p-6 text-[#0F172A]">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-lg p-6 space-y-4 text-center shadow-sm">
            <h1 className="text-lg font-bold text-[#9A3412] font-display-odia">
              ଆପ୍ ଲୋଡ୍ ହେବାରେ ତ୍ରୁଟି ହେଲା
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Something went wrong while loading the app. Please reload the page to try again.
            </p>
            {this.state.message && (
              <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded px-3 py-2 break-words">
                {this.state.message}
              </p>
            )}
            <button
              type="button"
              onClick={this.handleReload}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#C2410C] hover:bg-[#9A3412] rounded-md cursor-pointer"
            >
              Reload / ପୁନଃ ଲୋଡ୍ କରନ୍ତୁ
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Service worker: active in production builds for full offline Swiss Ephemeris, Patrika & Dasha support.
// In dev preview (where HMR is disabled), unregister any stale dev service worker so fresh modules always load.
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    registerSW({ immediate: true });
  } else {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        for (const registration of registrations) {
          registration.unregister().catch(() => {});
        }
      })
      .catch(() => {});
    if ('caches' in window) {
      caches
        .keys()
        .then((keys) => {
          for (const key of keys) {
            if (key.includes('workbox-precache') || key.includes('dev')) {
              caches.delete(key).catch(() => {});
            }
          }
        })
        .catch(() => {});
    }
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
