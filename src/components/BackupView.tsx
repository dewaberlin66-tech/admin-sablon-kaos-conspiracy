import React, { useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Cloud,
  CloudDownload,
  Database,
  Download,
  FileJson,
  LogOut,
  RefreshCw,
  Upload,
} from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';
import { formatDateTimeID } from '../lib/constants';
import type {
  Banner,
  CustomerProfile,
  NotificationItem,
  Order,
  Product,
  StoreSettings,
} from '../types';

interface BackupPayloadPreview {
  fileName: string;
  exportedAt?: string;
  productsCount: number;
  ordersCount: number;
  customersCount: number;
  bannersCount: number;
  notificationsCount: number;
  raw: Record<string, unknown>;
}

interface BackupViewProps {
  products: Product[];
  orders: Order[];
  customers: CustomerProfile[];
  banners: Banner[];
  notifications: NotificationItem[];
  settings: StoreSettings;
  firebaseUser: User | null;
  syncingCloud: boolean;
  onDownloadBackup: () => Promise<void>;
  onImportBackup: (mode: 'merge' | 'replace', rawData: Record<string, unknown>) => Promise<boolean>;
  onConnectFirebase: () => Promise<void>;
  onDisconnectFirebase: () => Promise<void>;
  onSyncAllToFirestore: () => Promise<void>;
  onPullFromFirestore: () => Promise<void>;
}

export const BackupView: React.FC<BackupViewProps> = ({
  products,
  orders,
  customers,
  banners,
  notifications,
  settings,
  firebaseUser,
  syncingCloud,
  onDownloadBackup,
  onImportBackup,
  onConnectFirebase,
  onDisconnectFirebase,
  onSyncAllToFirestore,
  onPullFromFirestore,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [preview, setPreview] = useState<BackupPayloadPreview | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleDownloadClick = async () => {
    setDownloading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await onDownloadBackup();
      setSuccessMsg('File backup JSON lengkap berhasil diunduh ke perangkat Anda.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunduh backup data.');
    } finally {
      setDownloading(false);
    }
  };

  const handleSelectBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      const dataObj =
        parsed?.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)
          ? (parsed.data as Record<string, unknown>)
          : parsed;

      if (!dataObj || typeof dataObj !== 'object' || Array.isArray(dataObj)) {
        setErrorMsg('Struktur file backup JSON tidak dikenali.');
        setPreview(null);
        return;
      }

      const productsCount = Array.isArray(dataObj.products) ? dataObj.products.length : 0;
      const ordersCount = Array.isArray(dataObj.orders) ? dataObj.orders.length : 0;
      const customersCount = Array.isArray(dataObj.customers) ? dataObj.customers.length : 0;
      const bannersCount = Array.isArray(dataObj.banners) ? dataObj.banners.length : 0;
      const notificationsCount = Array.isArray(dataObj.notifications)
        ? dataObj.notifications.length
        : 0;

      if (
        productsCount === 0 &&
        ordersCount === 0 &&
        customersCount === 0 &&
        bannersCount === 0 &&
        notificationsCount === 0 &&
        !dataObj.settings
      ) {
        setErrorMsg('File JSON tidak berisi data backup Sablon Kaos Conspiracy.');
        setPreview(null);
        return;
      }

      setPreview({
        fileName: file.name,
        exportedAt: typeof parsed?.exportedAt === 'string' ? parsed.exportedAt : undefined,
        productsCount,
        ordersCount,
        customersCount,
        bannersCount,
        notificationsCount,
        raw: dataObj,
      });
    } catch {
      setErrorMsg('Gagal membaca file JSON. Pastikan memilih file backup (.json) yang benar.');
      setPreview(null);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleConfirmImport = async () => {
    if (!preview) return;
    setImporting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const ok = await onImportBackup(importMode, preview.raw);
      if (ok) {
        setSuccessMsg(
          `Backup "${preview.fileName}" berhasil diimpor (${importMode === 'replace' ? 'Ganti Semua Data' : 'Gabungkan Data'}).`
        );
        setPreview(null);
      }
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
          Backup &amp; Pulihkan Data
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Unduh cadangan data ke file JSON gratis kapan saja, impor kembali saat berpindah
          perangkat, atau sinkronkan dengan Firebase Firestore Gratis.
        </p>
      </div>

      {/* Ringkasan Jumlah Data Aktif */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: 'Produk & Jasa', count: products.length },
          { label: 'Pesanan', count: orders.length },
          { label: 'Pelanggan', count: customers.length },
          { label: 'Banner Promo', count: banners.length },
          { label: 'Notifikasi', count: notifications.length },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-zinc-200 bg-white p-4">
            <p className="text-[11px] font-medium text-zinc-500">{item.label}</p>
            <p className="mt-1 font-mono text-2xl font-bold text-zinc-950 tabular-nums">
              {item.count}
            </p>
          </div>
        ))}
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          {successMsg}
        </div>
      )}

      {/* Dua Tombol Utama: Unduh Backup Data & Import Backup Data */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Unduh Backup Data */}
        <section className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 border-b border-zinc-100 pb-3">
              <FileJson className="h-5 w-5 text-zinc-900" />
              <h2 className="text-lg font-bold text-zinc-950">Unduh Backup Data</h2>
            </div>
            <p className="text-xs leading-relaxed text-zinc-600">
              Simpan seluruh data aplikasi ({products.length} produk &amp; jasa, {orders.length}{' '}
              pesanan, {customers.length} pelanggan, banner, notifikasi, serta pengaturan toko{' '}
              <strong>{settings.brandName}</strong>) ke dalam satu file <code>.json</code> di laptop
              atau HP Anda.
            </p>
          </div>

          <div className="mt-5 pt-2">
            <button
              type="button"
              disabled={downloading}
              onClick={() => void handleDownloadClick()}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-5 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60 sm:w-auto"
            >
              <Download className="h-4 w-4" />
              <span>{downloading ? 'Menyiapkan Backup...' : 'Unduh Backup Data'}</span>
            </button>
          </div>
        </section>

        {/* Import Backup Data */}
        <section className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 border-b border-zinc-100 pb-3">
              <Database className="h-5 w-5 text-zinc-900" />
              <h2 className="text-lg font-bold text-zinc-950">Import Backup Data</h2>
            </div>
            <p className="text-xs leading-relaxed text-zinc-600">
              Pilih file backup <code>.json</code> hasil unduhan sebelumnya untuk memulihkan atau
              menggabungkan data produk, pesanan, pelanggan, banner, dan pengaturan toko.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleSelectBackupFile(e)}
              className="hidden"
            />

            {preview && (
              <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-zinc-950 truncate">
                    {preview.fileName}
                  </span>
                  {preview.exportedAt && (
                    <span className="shrink-0 text-[10px] text-zinc-500">
                      {formatDateTimeID(preview.exportedAt)}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 font-mono text-[11px] text-zinc-700">
                  <span>Produk: {preview.productsCount}</span>
                  <span>Pesanan: {preview.ordersCount}</span>
                  <span>Pelanggan: {preview.customersCount}</span>
                  <span>Banner: {preview.bannersCount}</span>
                  <span>Notif: {preview.notificationsCount}</span>
                </div>

                <div className="space-y-1.5 border-t border-zinc-200 pt-2.5">
                  <p className="font-semibold text-zinc-800">Mode Impor:</p>
                  <div className="flex flex-wrap gap-3">
                    <label className="inline-flex items-center gap-1.5 font-medium text-zinc-700">
                      <input
                        type="radio"
                        name="import-mode"
                        checked={importMode === 'merge'}
                        onChange={() => setImportMode('merge')}
                        className="accent-zinc-950"
                      />
                      <span>Gabungkan &amp; Perbarui</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 font-medium text-zinc-700">
                      <input
                        type="radio"
                        name="import-mode"
                        checked={importMode === 'replace'}
                        onChange={() => setImportMode('replace')}
                        className="accent-zinc-950"
                      />
                      <span>Ganti Semua Data</span>
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={importing}
                    onClick={() => void handleConfirmImport()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-4 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{importing ? 'Mengimpor...' : 'Terapkan Backup Sekarang'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreview(null)}
                    className="h-9 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </div>

          {!preview && (
            <div className="mt-5 pt-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-zinc-950 bg-white px-5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-100 sm:w-auto"
              >
                <Upload className="h-4 w-4" />
                <span>Import Backup Data</span>
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Panel Cloud Backup: Firebase Firestore Gratis (Spark Plan) */}
      <section className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
          <div className="flex items-center gap-2.5">
            <Cloud className="h-5 w-5 text-zinc-900" />
            <div>
              <h2 className="text-lg font-bold text-zinc-950">
                Cloud Backup — Firebase Firestore Gratis
              </h2>
              <p className="text-[11px] text-zinc-500">
                Paket Spark Gratis (50.000 baca/hari &amp; 40.000 tulis/hari) tanpa biaya langganan.
              </p>
            </div>
          </div>
          <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-800">
            Spark Free Tier
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Project ID
            </p>
            <p className="mt-0.5 font-mono font-semibold text-zinc-900">
              {firebaseConfig.projectId}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Database ID
            </p>
            <p className="mt-0.5 font-mono font-semibold text-zinc-900 break-all">
              {firebaseConfig.firestoreDatabaseId}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Status Cloud
            </p>
            <p className="mt-0.5 font-semibold text-zinc-900">
              {firebaseUser ? `Terhubung (${firebaseUser.email})` : 'Belum dihubungkan'}
            </p>
          </div>
        </div>

        {firebaseUser ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 font-semibold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Firebase Gratis Aktif</span>
            </span>
            <button
              type="button"
              disabled={syncingCloud}
              onClick={() => void onSyncAllToFirestore()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-4 font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncingCloud ? 'animate-spin' : ''}`} />
              <span>{syncingCloud ? 'Menyinkronkan...' : 'Simpan Backup ke Firebase'}</span>
            </button>
            <button
              type="button"
              disabled={syncingCloud}
              onClick={() => void onPullFromFirestore()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 font-semibold text-zinc-800 hover:bg-zinc-100 disabled:opacity-60"
            >
              <CloudDownload className="h-3.5 w-3.5" />
              <span>Pulihkan dari Firebase</span>
            </button>
            <button
              type="button"
              onClick={() => void onDisconnectFirebase()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 px-3 font-semibold text-zinc-700 hover:bg-zinc-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Putuskan</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void onConnectFirebase()}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-zinc-950 px-4 font-semibold text-white hover:bg-zinc-800"
          >
            <Cloud className="h-4 w-4" />
            <span>Hubungkan Firebase Gratis</span>
          </button>
        )}
      </section>
    </div>
  );
};
