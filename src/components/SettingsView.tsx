import React, { useState } from 'react';
import { CheckCircle2, Cloud, LogOut, RefreshCw, Store } from 'lucide-react';
import type { User } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import type { StoreSettings } from '../types';

interface SettingsViewProps {
  settings: StoreSettings;
  firebaseUser: User | null;
  onSaveSettings: (payload: Partial<StoreSettings>) => Promise<void>;
  onConnectFirebase: () => Promise<void>;
  onDisconnectFirebase: () => Promise<void>;
  onSyncAllToFirestore: () => Promise<void>;
  syncingCloud: boolean;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  firebaseUser,
  onSaveSettings,
  onConnectFirebase,
  onDisconnectFirebase,
  onSyncAllToFirestore,
  syncingCloud,
}) => {
  const [appName, setAppName] = useState(settings.appName);
  const [brandName, setBrandName] = useState(settings.brandName);
  const [ownerName, setOwnerName] = useState(settings.ownerName);
  const [whatsapp, setWhatsapp] = useState(settings.whatsapp);
  const [address, setAddress] = useState(settings.address);
  const [postalCode, setPostalCode] = useState(settings.postalCode);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings({
        appName: appName.trim(),
        brandName: brandName.trim(),
        ownerName: ownerName.trim(),
        whatsapp: whatsapp.trim(),
        address: address.trim(),
        postalCode: postalCode.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
          Pengaturan Toko &amp; Cloud Database
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Kelola identitas workshop CONSPIRACY SCREEN PRINTING serta sinkronisasi Cloud Firestore.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 text-xs"
        >
          <div className="flex items-center gap-2.5 border-b border-zinc-100 pb-3">
            <Store className="h-4 w-4 text-zinc-800" />
            <h2 className="text-lg font-bold text-zinc-950">Identitas Toko</h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-zinc-700">Nama Aplikasi</label>
              <input
                required
                type="text"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="h-10 w-full rounded-lg border border-zinc-300 px-3"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-zinc-700">Brand Workshop</label>
              <input
                required
                type="text"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="h-10 w-full rounded-lg border border-zinc-300 px-3"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-zinc-700">Pemilik / Penanggung Jawab</label>
              <input
                required
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="h-10 w-full rounded-lg border border-zinc-300 px-3"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-zinc-700">Nomor WhatsApp Resmi</label>
              <input
                required
                type="text"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold text-zinc-700">Alamat Workshop</label>
              <input
                required
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="h-10 w-full rounded-lg border border-zinc-300 px-3"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-zinc-700">Kode Pos</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="h-10 rounded-lg bg-zinc-950 px-5 font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
          >
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </form>

        <section className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 text-xs">
          <div className="flex items-center gap-2.5 border-b border-zinc-100 pb-3">
            <Cloud className="h-4 w-4 text-zinc-800" />
            <h2 className="text-lg font-bold text-zinc-950">Sinkronisasi Cloud Firestore</h2>
          </div>

          <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
            <div className="flex justify-between gap-2">
              <span className="text-zinc-500">Project ID</span>
              <span className="font-mono font-semibold text-zinc-900">
                {firebaseConfig.projectId}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-500">Database ID</span>
              <span className="font-mono font-semibold text-zinc-900 break-all">
                {firebaseConfig.firestoreDatabaseId}
              </span>
            </div>
            <div className="flex justify-between gap-2 pt-1">
              <span className="text-zinc-500">Sesi Google Auth</span>
              <span className="font-semibold text-zinc-900">
                {firebaseUser ? firebaseUser.email : 'Belum dihubungkan'}
              </span>
            </div>
          </div>

          <p className="leading-relaxed text-zinc-600">
            Hubungkan akun Google Admin untuk mengaktifkan sinkronisasi langsung ke Cloud Firestore
            Gratis (Spark Plan) sesuai aturan keamanan database.
          </p>

          {firebaseUser ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 font-semibold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Terhubung ke Firestore</span>
              </span>
              <button
                type="button"
                disabled={syncingCloud}
                onClick={() => void onSyncAllToFirestore()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncingCloud ? 'animate-spin' : ''}`} />
                <span>{syncingCloud ? 'Menyinkronkan...' : 'Sinkronkan Semua Data'}</span>
              </button>
              <button
                type="button"
                onClick={() => void onDisconnectFirebase()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 px-3 font-semibold text-zinc-700 hover:bg-zinc-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Putuskan Google</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void onConnectFirebase()}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-zinc-950 px-4 font-semibold text-white hover:bg-zinc-800"
            >
              <Cloud className="h-4 w-4" />
              <span>Hubungkan Google Firestore</span>
            </button>
          )}
        </section>
      </div>
    </div>
  );
};
