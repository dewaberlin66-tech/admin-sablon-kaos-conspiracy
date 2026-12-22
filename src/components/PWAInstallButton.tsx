import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { STORE_DEFAULTS } from '../lib/constants';

export const PWAInstallButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex h-8 items-center gap-1.5 rounded-lg bg-zinc-950 px-3 text-[11px] font-semibold text-white transition hover:bg-zinc-800 whitespace-nowrap ${className}`}
      >
        <Download className="h-3.5 w-3.5" />
        <span>Instal Aplikasi</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={`inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-[11px] font-semibold text-zinc-800 transition hover:bg-zinc-100 whitespace-nowrap ${className}`}
        >
          <Share className="h-3.5 w-3.5" />
          <span>Instal di HP</span>
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={STORE_DEFAULTS.logoSrc}
                    alt="Logo Conspiracy"
                    className="h-10 w-10 rounded-lg bg-black object-contain"
                  />
                  <div>
                    <h3 className="text-base font-bold text-zinc-950">Instal di iPhone / iPad</h3>
                    <p className="text-[11px] text-zinc-500">{STORE_DEFAULTS.appName}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-xs text-zinc-700">
                <li>1. Ketuk tombol <strong>Bagikan (Share)</strong> pada Safari.</li>
                <li>2. Pilih <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.</li>
                <li>3. Ketuk <strong>Tambah</strong> untuk menginstal aplikasi dengan logo resmi CONSPIRACY.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 h-9 w-full rounded-lg bg-zinc-950 text-xs font-semibold text-white hover:bg-zinc-800"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
