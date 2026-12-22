import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register Service Worker safely in production builds to avoid dev MIME/HMR conflicts
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onRegisterError() {
      // Silently ignore SW registration errors in restricted preview iframes
    },
  });
}

interface BoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-6 text-center text-zinc-950">
          <img
            src="/assets/aistudio/square-image_Costumer_cc86776f.png"
            alt="CONSPIRACY COSTUMER"
            className="h-20 w-20 rounded-2xl bg-black object-contain shadow-md"
          />
          <h1 className="mt-5 text-2xl font-bold">Memuat Ulang Aplikasi</h1>
          <p className="mt-2 max-w-sm text-sm text-zinc-600">
            Data keranjang dan profil Anda tetap tersimpan aman di perangkat ini.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-zinc-950 px-6 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            Muat Ulang
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
