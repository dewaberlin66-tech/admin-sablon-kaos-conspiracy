import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Bell,
  ClipboardList,
  Cloud,
  Database,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { AdminLogin } from './components/AdminLogin';
import { BackupView } from './components/BackupView';
import { CustomersView } from './components/CustomersView';
import { AdminNotificationsView, BannersView } from './components/MarketingViews';
import { OrdersView } from './components/OrdersView';
import { OverviewView } from './components/OverviewView';
import { ProductsView } from './components/ProductsView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SettingsView } from './components/SettingsView';
import {
  auth,
  deleteDocInFirestore,
  pullAllFromFirestore,
  pushBannerToFirestore,
  pushCustomerToFirestore,
  pushNotificationToFirestore,
  pushOrderToFirestore,
  pushProductToFirestore,
  pushSettingsToFirestore,
  signInFirebaseAdmin,
  signOutFirebaseAdmin,
} from './firebase';
import { STORE_DEFAULTS } from './lib/constants';
import type {
  AdminSession,
  AdminTab,
  Banner,
  CustomerProfile,
  NotificationItem,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  StoreSettings,
} from './types';

const NAV_ITEMS: Array<{
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'ringkasan', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'pesanan', label: 'Pesanan', icon: ClipboardList },
  { id: 'produk', label: 'Produk & Jasa', icon: Package },
  { id: 'pelanggan', label: 'Pelanggan', icon: Users },
  { id: 'banner', label: 'Banner Promo', icon: ImageIcon },
  { id: 'notifikasi', label: 'Notifikasi', icon: Bell },
  { id: 'backup', label: 'Backup Data', icon: Database },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
];

export default function App() {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [tab, setTab] = useState<AdminTab>('ringkasan');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [settings, setSettings] = useState<StoreSettings>({
    id: 'default',
    appName: STORE_DEFAULTS.appName,
    brandName: STORE_DEFAULTS.brandName,
    ownerName: STORE_DEFAULTS.ownerName,
    whatsapp: STORE_DEFAULTS.whatsapp,
    address: STORE_DEFAULTS.address,
    postalCode: STORE_DEFAULTS.postalCode,
    updatedAt: '',
  });

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [syncingCloud, setSyncingCloud] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
    });
    return () => unsub();
  }, []);

  const authFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      if (!session?.token) throw new Error('Sesi admin belum aktif.');
      const res = await fetch(url, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
          ...(init.headers || {}),
        },
      });
      if (res.status === 401) {
        setSession(null);
        throw new Error('Sesi login telah berakhir. Silakan login kembali.');
      }
      return res;
    },
    [session?.token]
  );

  const loadBootstrap = useCallback(async () => {
    if (!session?.token) return;
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/bootstrap');
      const json = (await res.json()) as {
        ok?: boolean;
        data?: {
          products: Product[];
          orders: Order[];
          customers: CustomerProfile[];
          banners: Banner[];
          notifications: NotificationItem[];
          settings: StoreSettings;
        };
      };
      if (json.ok && json.data) {
        setProducts(json.data.products || []);
        setOrders(json.data.orders || []);
        setCustomers(json.data.customers || []);
        setBanners(json.data.banners || []);
        setNotifications(json.data.notifications || []);
        if (json.data.settings) setSettings(json.data.settings);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat data admin.');
    } finally {
      setLoading(false);
    }
  }, [session?.token, authFetch, showToast]);

  useEffect(() => {
    if (session?.token) {
      void loadBootstrap();
    }
  }, [session?.token, loadBootstrap]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    }
    setSession(null);
    setSelectedOrder(null);
    setTab('ringkasan');
  };

  // --- CRUD Handlers ---
  const handleSaveProduct = async (payload: Partial<Product>, existingId?: string) => {
    const url = existingId ? `/api/admin/products/${existingId}` : '/api/admin/products';
    const method = existingId ? 'PUT' : 'POST';
    const res = await authFetch(url, { method, body: JSON.stringify(payload) });
    const json = (await res.json()) as { ok?: boolean; product?: Product; message?: string };
    if (!res.ok || !json.ok || !json.product) {
      showToast(json.message || 'Gagal menyimpan produk.');
      return;
    }
    const saved = json.product;
    setProducts((prev) =>
      existingId ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev]
    );
    await pushProductToFirestore(saved);
    showToast(`Produk "${saved.name}" tersimpan.`);
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await authFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      await deleteDocInFirestore('products', id);
      showToast('Produk dihapus.');
    }
  };

  const handleUploadImages = async (files: File[]): Promise<string[]> => {
    if (files.length === 0) return [];
    const encoded = await Promise.all(
      files.slice(0, 10).map(
        (file) =>
          new Promise<{ name: string; dataUrl: string }>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({ name: file.name, dataUrl: String(reader.result || '') });
            reader.onerror = () => reject(new Error(`Gagal membaca file ${file.name}`));
            reader.readAsDataURL(file);
          })
      )
    );
    const res = await authFetch('/api/admin/upload', {
      method: 'POST',
      body: JSON.stringify({ files: encoded }),
    });
    const json = (await res.json()) as { ok?: boolean; urls?: string[]; message?: string };
    if (!res.ok || !json.ok || !Array.isArray(json.urls)) {
      showToast(json.message || 'Gagal mengunggah foto produk.');
      return [];
    }
    showToast(`${json.urls.length} foto produk berhasil diunggah.`);
    return json.urls;
  };

  const handleCreateOrder = async (payload: Record<string, unknown>) => {
    const res = await authFetch('/api/admin/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { ok?: boolean; order?: Order; message?: string };
    if (!res.ok || !json.ok || !json.order) {
      showToast(json.message || 'Gagal mencatat pesanan.');
      return;
    }
    setOrders((prev) => [json.order!, ...prev]);
    await pushOrderToFirestore(json.order);
    await loadBootstrap();
    showToast(`Pesanan ${json.order.orderNumber} berhasil dicatat.`);
  };

  const handleUpdateOrder = async (
    orderNumber: string,
    patch: Partial<{
      status: OrderStatus;
      statusNote: string;
      paymentStatus: PaymentStatus;
      paidAmount: number;
      dueDate: string;
      notes: string;
    }>
  ) => {
    const res = await authFetch(`/api/admin/orders/${orderNumber}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    const json = (await res.json()) as { ok?: boolean; order?: Order; message?: string };
    if (!res.ok || !json.ok || !json.order) {
      showToast(json.message || 'Gagal memperbarui pesanan.');
      return;
    }
    const updated = json.order;
    setOrders((prev) => prev.map((o) => (o.orderNumber === updated.orderNumber ? updated : o)));
    await pushOrderToFirestore(updated);
    showToast(`Status pesanan ${updated.orderNumber} diperbarui: ${updated.status}.`);
  };

  const handleDeleteOrder = async (orderNumber: string) => {
    const res = await authFetch(`/api/admin/orders/${orderNumber}`, { method: 'DELETE' });
    if (res.ok) {
      setOrders((prev) => prev.filter((o) => o.orderNumber !== orderNumber));
      await deleteDocInFirestore('orders', orderNumber);
      showToast(`Pesanan ${orderNumber} dihapus.`);
    }
  };

  const handleSaveCustomer = async (
    payload: Partial<CustomerProfile>,
    existingId?: string
  ) => {
    const url = existingId ? `/api/admin/customers/${existingId}` : '/api/admin/customers';
    const method = existingId ? 'PUT' : 'POST';
    const res = await authFetch(url, { method, body: JSON.stringify(payload) });
    const json = (await res.json()) as {
      ok?: boolean;
      customer?: CustomerProfile;
      message?: string;
    };
    if (!res.ok || !json.ok || !json.customer) {
      showToast(json.message || 'Gagal menyimpan data pelanggan.');
      return;
    }
    const saved = json.customer;
    setCustomers((prev) =>
      existingId
        ? prev.map((c) => (c.customerId === saved.customerId ? saved : c))
        : [saved, ...prev]
    );
    await pushCustomerToFirestore(saved);
    showToast(`Pelanggan "${saved.fullName}" tersimpan.`);
  };

  const handleDeleteCustomer = async (customerId: string) => {
    const res = await authFetch(`/api/admin/customers/${customerId}`, { method: 'DELETE' });
    if (res.ok) {
      setCustomers((prev) => prev.filter((c) => c.customerId !== customerId));
      await deleteDocInFirestore('customers', customerId);
      showToast('Data pelanggan dihapus.');
    }
  };

  const handleSaveBanner = async (payload: Partial<Banner>, existingId?: string) => {
    const url = existingId ? `/api/admin/banners/${existingId}` : '/api/admin/banners';
    const method = existingId ? 'PUT' : 'POST';
    const res = await authFetch(url, { method, body: JSON.stringify(payload) });
    const json = (await res.json()) as { ok?: boolean; banner?: Banner; message?: string };
    if (!res.ok || !json.ok || !json.banner) {
      showToast(json.message || 'Gagal menyimpan banner.');
      return;
    }
    const saved = json.banner;
    setBanners((prev) =>
      existingId ? prev.map((b) => (b.id === saved.id ? saved : b)) : [saved, ...prev]
    );
    await pushBannerToFirestore(saved);
    showToast(`Banner "${saved.title}" tersimpan.`);
  };

  const handleDeleteBanner = async (id: string) => {
    const res = await authFetch(`/api/admin/banners/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setBanners((prev) => prev.filter((b) => b.id !== id));
      await deleteDocInFirestore('banners', id);
      showToast('Banner dihapus.');
    }
  };

  const handleCreateNotification = async (payload: {
    title: string;
    message: string;
    type: NotificationItem['type'];
    orderNumber?: string;
    broadcast: boolean;
  }) => {
    const res = await authFetch('/api/admin/notifications', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      notification?: NotificationItem;
      message?: string;
    };
    if (!res.ok || !json.ok || !json.notification) {
      showToast(json.message || 'Gagal mengirim notifikasi.');
      return;
    }
    setNotifications((prev) => [json.notification!, ...prev]);
    await pushNotificationToFirestore(json.notification);
    showToast('Notifikasi berhasil dikirim.');
  };

  const handleDeleteNotification = async (id: string) => {
    const res = await authFetch(`/api/admin/notifications/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      await deleteDocInFirestore('notifications', id);
      showToast('Notifikasi dihapus.');
    }
  };

  const handleSaveSettings = async (payload: Partial<StoreSettings>) => {
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      settings?: StoreSettings;
      message?: string;
    };
    if (!res.ok || !json.ok || !json.settings) {
      showToast(json.message || 'Gagal menyimpan pengaturan.');
      return;
    }
    setSettings(json.settings);
    await pushSettingsToFirestore(json.settings);
    showToast('Pengaturan toko diperbarui.');
  };

  const handleConnectFirebase = async () => {
    try {
      await signInFirebaseAdmin();
      showToast('Berhasil terhubung ke Cloud Firestore.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghubungkan akun Google.');
    }
  };

  const handleDisconnectFirebase = async () => {
    await signOutFirebaseAdmin();
    showToast('Sesi Google Firestore diputuskan.');
  };

  const handleSyncAllToFirestore = async () => {
    setSyncingCloud(true);
    try {
      for (const p of products) await pushProductToFirestore(p);
      for (const o of orders) await pushOrderToFirestore(o);
      for (const c of customers) await pushCustomerToFirestore(c);
      for (const b of banners) await pushBannerToFirestore(b);
      for (const n of notifications) await pushNotificationToFirestore(n);
      await pushSettingsToFirestore(settings);
      showToast('Seluruh data berhasil disinkronkan ke Cloud Firestore.');
    } finally {
      setSyncingCloud(false);
    }
  };

  const handleDownloadBackup = async () => {
    const res = await authFetch('/api/admin/backup/export');
    const json = (await res.json()) as {
      ok?: boolean;
      backup?: Record<string, unknown>;
      message?: string;
    };
    if (!res.ok || !json.ok || !json.backup) {
      throw new Error(json.message || 'Gagal mengekspor backup data.');
    }
    const blob = new Blob([JSON.stringify(json.backup, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-conspiracy-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('File backup JSON berhasil diunduh.');
  };

  const handleImportBackup = async (
    mode: 'merge' | 'replace',
    rawData: Record<string, unknown>
  ): Promise<boolean> => {
    const res = await authFetch('/api/admin/backup/import', {
      method: 'POST',
      body: JSON.stringify({ mode, data: rawData }),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      message?: string;
      data?: {
        products: Product[];
        orders: Order[];
        customers: CustomerProfile[];
        banners: Banner[];
        notifications: NotificationItem[];
        settings: StoreSettings;
      };
    };
    if (!res.ok || !json.ok || !json.data) {
      showToast(json.message || 'Gagal mengimpor file backup.');
      return false;
    }
    setProducts(json.data.products || []);
    setOrders(json.data.orders || []);
    setCustomers(json.data.customers || []);
    setBanners(json.data.banners || []);
    setNotifications(json.data.notifications || []);
    if (json.data.settings) setSettings(json.data.settings);
    showToast('Data backup berhasil diimpor.');
    return true;
  };

  const handlePullFromFirestore = async () => {
    setSyncingCloud(true);
    try {
      const cloudData = await pullAllFromFirestore();
      if (!cloudData) {
        showToast('Hubungkan akun Firebase terlebih dahulu.');
        return;
      }
      const ok = await handleImportBackup('merge', cloudData as unknown as Record<string, unknown>);
      if (ok) {
        showToast('Data berhasil dipulihkan dari Cloud Firestore Gratis.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memulihkan data dari Cloud Firestore.');
    } finally {
      setSyncingCloud(false);
    }
  };

  if (!session) {
    return <AdminLogin onSuccess={(s) => setSession(s)} />;
  }

  return (
    <div className="admin-app-shell flex min-h-screen bg-[#F8F9FA] text-zinc-950">
      {/* Desktop Sidebar (240px) */}
      <aside className="no-print hidden w-60 shrink-0 flex-col border-r border-zinc-200 bg-white lg:flex">
        <div className="flex items-center gap-3 border-b border-zinc-200 px-5 py-4">
          <img
            src={STORE_DEFAULTS.logoSrc}
            alt="Logo Conspiracy"
            className="h-10 w-10 shrink-0 rounded-lg bg-black object-contain"
          />
          <div className="min-w-0">
            <p className="truncate font-display-heading text-base font-bold tracking-wide text-zinc-950">
              CONSPIRACY
            </p>
            <p className="truncate text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
              Panel Admin
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-zinc-950 text-white'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-zinc-200 p-4 text-xs">
          <p className="truncate font-semibold text-zinc-900">{session.name}</p>
          <p className="truncate font-mono text-[11px] text-zinc-500">{session.accountName}</p>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-300 bg-white font-semibold text-zinc-800 hover:bg-zinc-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/50 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="flex h-full w-64 flex-col bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3.5">
              <span className="font-display-heading text-lg font-bold">CONSPIRACY ADMIN</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold ${
                      active
                        ? 'bg-zinc-950 text-white'
                        : 'text-zinc-600 hover:bg-zinc-100'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-zinc-200 p-4 text-xs">
              <p className="truncate font-semibold">{session.name}</p>
              <p className="truncate font-mono text-[11px] text-zinc-500">{session.accountName}</p>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-300 font-semibold"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 lg:hidden"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-xs font-semibold text-zinc-500">
              {settings.brandName}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <PWAInstallButton />
            {firebaseUser ? (
              <button
                type="button"
                onClick={() => setTab('pengaturan')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-800"
              >
                <Cloud className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Firestore Terhubung</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleConnectFirebase()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-2.5 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100"
              >
                <Cloud className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Hubungkan Firestore</span>
              </button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {loading ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-12 text-center text-xs text-zinc-500">
              Memuat data panel admin...
            </div>
          ) : (
            <>
              {tab === 'ringkasan' && (
                <OverviewView
                  products={products}
                  orders={orders}
                  customers={customers}
                  onNavigate={(nextTab) => setTab(nextTab)}
                  onOpenOrder={(ord) => {
                    setSelectedOrder(ord);
                    setTab('pesanan');
                  }}
                />
              )}

              {tab === 'produk' && (
                <ProductsView
                  products={products}
                  onSaveProduct={handleSaveProduct}
                  onDeleteProduct={handleDeleteProduct}
                  onUploadImages={handleUploadImages}
                />
              )}

              {tab === 'pesanan' && (
                <OrdersView
                  orders={orders}
                  products={products}
                  settings={settings}
                  selectedOrder={selectedOrder}
                  onSelectOrder={setSelectedOrder}
                  onCreateOrder={handleCreateOrder}
                  onUpdateOrder={handleUpdateOrder}
                  onDeleteOrder={handleDeleteOrder}
                />
              )}

              {tab === 'pelanggan' && (
                <CustomersView
                  customers={customers}
                  onSaveCustomer={handleSaveCustomer}
                  onDeleteCustomer={handleDeleteCustomer}
                />
              )}

              {tab === 'banner' && (
                <BannersView
                  banners={banners}
                  onSaveBanner={handleSaveBanner}
                  onDeleteBanner={handleDeleteBanner}
                />
              )}

              {tab === 'notifikasi' && (
                <AdminNotificationsView
                  notifications={notifications}
                  onCreateNotification={handleCreateNotification}
                  onDeleteNotification={handleDeleteNotification}
                />
              )}

              {tab === 'backup' && (
                <BackupView
                  products={products}
                  orders={orders}
                  customers={customers}
                  banners={banners}
                  notifications={notifications}
                  settings={settings}
                  firebaseUser={firebaseUser}
                  syncingCloud={syncingCloud}
                  onDownloadBackup={handleDownloadBackup}
                  onImportBackup={handleImportBackup}
                  onConnectFirebase={handleConnectFirebase}
                  onDisconnectFirebase={handleDisconnectFirebase}
                  onSyncAllToFirestore={handleSyncAllToFirestore}
                  onPullFromFirestore={handlePullFromFirestore}
                />
              )}

              {tab === 'pengaturan' && (
                <SettingsView
                  settings={settings}
                  firebaseUser={firebaseUser}
                  onSaveSettings={handleSaveSettings}
                  onConnectFirebase={handleConnectFirebase}
                  onDisconnectFirebase={handleDisconnectFirebase}
                  onSyncAllToFirestore={handleSyncAllToFirestore}
                  syncingCloud={syncingCloud}
                />
              )}
            </>
          )}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-50 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
