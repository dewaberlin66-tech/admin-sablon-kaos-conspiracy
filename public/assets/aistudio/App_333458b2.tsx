import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  CloudOff,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  ShoppingCart,
  Wifi,
  X,
} from 'lucide-react';
import {
  AboutView,
  AccountView,
  FavoritesView,
  NotificationsView,
  OrdersView,
} from './components/AccountViews';
import { AuthGate } from './components/AuthGate';
import { ConspiracyLogo, PWAInstallButton, SplashScreen } from './components/BrandMark';
import { CartView, CheckoutView } from './components/CartCheckoutViews';
import {
  FloatingWhatsAppButton,
  Icon3DBadge,
  MENU_3D_ITEMS,
} from './components/Icons3D';
import {
  CatalogView,
  HomeView,
  ProductDetailModal,
  type SleeveSelection,
} from './components/StorefrontViews';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { setAuthToken, storeAPI, type AuthUserResponse } from './lib/api';
import {
  ADMIN_FIREBASE_INFO,
  createIdempotencyKey,
  formatDateTimeID,
  generateOrderNumber,
  getDisplaySizes,
  resolveProductPrice,
  STORE_INFO,
} from './lib/constants';
import { localDB } from './lib/db';
import type {
  ActivityEntry,
  AppRoute,
  Banner,
  CartItem,
  CustomerProfile,
  IntegrationStatus,
  NotificationItem,
  Order,
  Product,
  SleeveType,
  SyncQueueItem,
} from './types';

export default function App() {
  const isOnline = useOnlineStatus();
  const [showSplash, setShowSplash] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);
  const [route, setRoute] = useState<AppRoute>('beranda');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Domain state (hydrated from IndexedDB, synced from Admin API)
  const [products, setProducts] = useState<Product[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [syncQueue, setSyncQueue] = useState<SyncQueueItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [integrationStatus, setIntegrationStatus] = useState<IntegrationStatus | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  // UI state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const bannersFetchedRef = useRef(false);
  const productsSigRef = useRef('');

  const buildClientProductsSig = useCallback(
    (list: Product[]) =>
      list
        .map(
          (p) =>
            `${p.id}:${p.name}:${p.price}:${p.discountPrice ?? ''}:${p.stock}:${p.sleeveType || ''}:${p.sizes.join(',')}:${p.colors.join(',')}:${p.images.length}:${p.description.length}:${p.updatedAt}:${JSON.stringify(p.sizePrices || {})}:${JSON.stringify(p.sleevePrices || {})}`
        )
        .sort()
        .join('|'),
    []
  );

  const notifyToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Splash screen exit
  useEffect(() => {
    const t = setTimeout(() => setShowSplash(false), 750);
    return () => clearTimeout(t);
  }, []);

  const recordActivity = useCallback(async (action: string, detail: string) => {
    const entry: ActivityEntry = {
      id: createIdempotencyKey('act'),
      action,
      detail,
      createdAt: new Date().toISOString(),
    };
    await localDB.addActivity(entry);
    setActivity((prev) => [entry, ...prev].slice(0, 60));
  }, []);

  const triggerDeviceNotification = useCallback(
    async (title: string, body: string, tag?: string) => {
      if (typeof window === 'undefined' || typeof Notification === 'undefined') return;
      if (Notification.permission !== 'granted') return;
      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg && typeof reg.showNotification === 'function') {
            await reg.showNotification(title, {
              body,
              icon: '/pwa-192x192.png',
              badge: '/favicon-32x32.png',
              tag: tag || title,
            });
            return;
          }
        }
        new Notification(title, {
          body,
          icon: '/pwa-192x192.png',
          tag: tag || title,
        });
      } catch {
        // Ignore browser notification restrictions inside embedded iframes
      }
    },
    []
  );

  const pushLocalNotification = useCallback(
    async (
      title: string,
      message: string,
      type: NotificationItem['type'],
      orderNumber?: string,
      alsoDeviceNotify = false
    ) => {
      const item: NotificationItem = {
        id: createIdempotencyKey('notif'),
        title,
        message,
        type,
        orderNumber,
        read: false,
        createdAt: new Date().toISOString(),
        source: 'local',
      };
      await localDB.saveNotification(item);
      setNotifications((prev) => [item, ...prev]);
      if (alsoDeviceNotify) {
        void triggerDeviceNotification(title, message, orderNumber || item.id);
      }
    },
    [triggerDeviceNotification]
  );

  // 1. Hydrate all permanent offline data from IndexedDB on boot
  useEffect(() => {
    let active = true;
    (async () => {
      const [
        cachedProducts,
        cachedBanners,
        cachedCart,
        cachedFavs,
        cachedProfile,
        cachedOrders,
        cachedQueue,
        cachedNotifs,
        cachedAct,
        cachedSyncTime,
      ] = await Promise.all([
        localDB.getProducts(),
        localDB.getBanners(),
        localDB.getCart(),
        localDB.getFavorites(),
        localDB.getProfile(),
        localDB.getOrders(),
        localDB.getSyncQueue(),
        localDB.getNotifications(),
        localDB.getActivity(),
        localDB.getLastSyncedAt(),
      ]);

      if (!active) return;
      setProducts(cachedProducts);
      setBanners(cachedBanners);
      setCart(cachedCart);
      setFavorites(cachedFavs);
      setOrders(cachedOrders);
      setSyncQueue(cachedQueue);
      setNotifications(cachedNotifs);
      setActivity(cachedAct);
      setLastSyncedAt(cachedSyncTime);

      // Verify live server session cookie before entering main menu
      let verifiedProfile: CustomerProfile | null = cachedProfile;
      try {
        const sessionRes = await storeAPI.getSession();
        if (sessionRes.ok && sessionRes.data.authenticated && sessionRes.data.user) {
          const u = sessionRes.data.user;
          verifiedProfile = {
            customerId: u.customerId,
            fullName: u.fullName || cachedProfile?.fullName || 'Pelanggan',
            phone: u.phone || cachedProfile?.phone || '',
            telephone: u.phone || cachedProfile?.telephone || '',
            email: u.email || cachedProfile?.email || '',
            address: u.address || cachedProfile?.address || '',
            province: u.province || cachedProfile?.province || 'Gorontalo',
            regency: u.regency || cachedProfile?.regency || 'Kabupaten Boalemo',
            district: u.district || cachedProfile?.district || '',
            village: u.village || cachedProfile?.village || '',
            postalCode: u.postalCode || cachedProfile?.postalCode || '',
            registeredAt: u.registeredAt || cachedProfile?.registeredAt || new Date().toISOString(),
            updatedAt: u.updatedAt || new Date().toISOString(),
            isAuthenticated: true,
            isGuest: false,
            authProvider: u.authProvider,
            syncedToAdmin: true,
          };
          await localDB.saveProfile(verifiedProfile);
        } else if (sessionRes.ok && !sessionRes.data.authenticated && cachedProfile?.isAuthenticated) {
          // Server session expired or restarted — require fresh login unless offline
          verifiedProfile = { ...cachedProfile, isAuthenticated: false, isGuest: true };
          await localDB.saveProfile(verifiedProfile);
        }
      } catch {
        // Offline fallback: keep cached auth status so PWA remains usable offline
      }

      if (!active) return;
      setProfile(verifiedProfile);
      setAuthChecked(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  // 2. Refresh Admin products (single cached request — avoids double Firestore read per cycle)
  const refreshCatalogAndStatus = useCallback(
    async (force = false) => {
      if (!isOnline) {
        return;
      }
      setLoadingCatalog(true);
      try {
        const prodRes = await storeAPI.getProducts({ force });
        if (prodRes.ok) {
          setIntegrationStatus((prev) => ({
            ...(prev || {
              configured: true,
              mode: 'firestore',
              firestoreProjectId: ADMIN_FIREBASE_INFO.projectId,
              firestoreDatabaseId: ADMIN_FIREBASE_INFO.databaseId,
              adminPortalUrl: STORE_INFO.adminPortalUrl,
              adminBaseUrlHost: `firestore.googleapis.com (${ADMIN_FIREBASE_INFO.projectId})`,
              hasApiKey: false,
              requiredEnvVars: [
                'ADMIN_FIREBASE_PROJECT_ID',
                'ADMIN_FIREBASE_DATABASE_ID',
                'ADMIN_FIREBASE_TOKEN',
              ],
              endpoints: {},
              orderStatuses: [],
            }),
            configured: true,
            connected: Boolean(prodRes.data.connected),
            needsRulesOrAuth: Boolean(prodRes.data.needsRulesOrAuth),
            message:
              prodRes.data.message ||
              (prodRes.data.connected
                ? `Terhubung ke katalog Admin (${prodRes.data.products.length} produk aktif).`
                : 'Database Admin belum merespons.'),
            checkedAt: new Date().toISOString(),
          }));

          if (prodRes.data.connected) {
            const nextList = prodRes.data.products;
            setProducts(nextList);
            productsSigRef.current = buildClientProductsSig(nextList);
            setActiveProduct((curr) =>
              curr ? nextList.find((p) => p.id === curr.id) || curr : null
            );
            await localDB.saveProducts(nextList);
            const now = prodRes.data.syncedAt || new Date().toISOString();
            setLastSyncedAt(now);
            await localDB.setLastSyncedAt(now);
          }
          if (force) {
            notifyToast(
              prodRes.data.rateLimited
                ? 'Menampilkan katalog tersimpan (kuota database sedang penuh).'
                : `Katalog disinkronkan (${prodRes.data.products.length} produk aktif).`
            );
          }
        }

        if (force || !bannersFetchedRef.current) {
          bannersFetchedRef.current = true;
          const bannerRes = await storeAPI.getBanners();
          if (bannerRes.ok && bannerRes.data.connected) {
            setBanners(bannerRes.data.banners);
            await localDB.saveBanners(bannerRes.data.banners);
          }
        }
      } catch {
        // Keep cached IndexedDB data intact when offline or unreachable
      } finally {
        setLoadingCatalog(false);
      }
    },
    [isOnline, notifyToast, buildClientProductsSig]
  );

  const handleImportProducts = useCallback(
    async (imported: Product[]) => {
      setProducts(imported);
      await localDB.saveProducts(imported);
      const now = new Date().toISOString();
      setLastSyncedAt(now);
      await localDB.setLastSyncedAt(now);
      await recordActivity(
        'Impor Katalog Admin',
        `${imported.length} produk aktif berhasil dimuat dan disimpan lokal.`
      );
      notifyToast(`${imported.length} produk berhasil dimuat dari file katalog Admin.`);
    },
    [recordActivity, notifyToast]
  );

  const applyServerOrders = useCallback(
    async (serverOrders: Partial<Order>[]) => {
      const localOrders = await localDB.getOrders();
      const byNumber = new Map<string, Order>();
      for (const lo of localOrders) {
        byNumber.set(lo.orderNumber, lo);
      }

      const changedStatuses: Array<{ orderNumber: string; newStatus: string; note?: string }> = [];
      const paidUpdates: Array<{ orderNumber: string }> = [];
      const newlyDiscovered: Array<{ orderNumber: string; status: string }> = [];

      for (const rawServer of serverOrders) {
        const num = String(rawServer.orderNumber || '').trim();
        if (!num) continue;
        const existing = byNumber.get(num);
        // Never overwrite an unsynced offline draft until it finishes flushing
        if (existing && existing.syncState !== 'synced') continue;

        const mergedStatus = (rawServer.status || existing?.status || 'Pesanan Baru') as Order['status'];
        if (existing && existing.status !== mergedStatus) {
          const hist = Array.isArray(rawServer.statusHistory) ? rawServer.statusHistory : [];
          const latestNote = hist.length > 0 ? hist[hist.length - 1]?.note : undefined;
          changedStatuses.push({ orderNumber: num, newStatus: mergedStatus, note: latestNote });
        } else if (
          existing &&
          existing.paymentStatus !== rawServer.paymentStatus &&
          rawServer.paymentStatus === 'lunas'
        ) {
          paidUpdates.push({ orderNumber: num });
        } else if (!existing) {
          newlyDiscovered.push({ orderNumber: num, status: mergedStatus });
        }

        byNumber.set(num, {
          ...(existing || ({} as Order)),
          ...(rawServer as Order),
          orderNumber: num,
          status: mergedStatus,
          syncState: 'synced',
          syncError: undefined,
          updatedAt: rawServer.updatedAt || new Date().toISOString(),
        });
      }

      const mergedList = Array.from(byNumber.values()).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
      setOrders(mergedList);
      await localDB.saveOrders(mergedList);

      for (const ch of changedStatuses) {
        const detailMsg = ch.note
          ? `Status pesanan Anda kini: ${ch.newStatus} (${ch.note}).`
          : `Admin memperbarui status pesanan Anda menjadi: ${ch.newStatus}.`;
        await pushLocalNotification(
          `Status Pesanan ${ch.orderNumber}: ${ch.newStatus}`,
          detailMsg,
          'order',
          ch.orderNumber,
          true
        );
        notifyToast(`Update ${ch.orderNumber}: ${ch.newStatus}`);
      }

      for (const p of paidUpdates) {
        await pushLocalNotification(
          `Pembayaran ${p.orderNumber} Lunas`,
          'Admin telah mencatat pelunasan pembayaran pesanan Anda.',
          'order',
          p.orderNumber,
          true
        );
        notifyToast(`Pembayaran ${p.orderNumber} dikonfirmasi Lunas.`);
      }

      if (newlyDiscovered.length > 0) {
        notifyToast(`${newlyDiscovered.length} pesanan tersinkron dari Admin.`);
      }
    },
    [pushLocalNotification, notifyToast]
  );

  const applyServerNotifications = useCallback(
    async (serverNotifs: NotificationItem[]) => {
      const existingAll = await localDB.getNotifications();
      const existingById = new Map(existingAll.map((n) => [n.id, n]));
      const existingLocal = existingAll.filter((n) => n.source === 'local');

      const newlyArrived: NotificationItem[] = [];
      const serverItems: NotificationItem[] = serverNotifs.map((n) => {
        const prev = existingById.get(n.id);
        const item: NotificationItem = {
          ...n,
          source: 'server',
          read: prev ? prev.read : Boolean(n.read),
        };
        if (!prev) {
          newlyArrived.push(item);
        }
        return item;
      });

      const combined = [...serverItems, ...existingLocal].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
      setNotifications(combined);
      await localDB.saveNotifications(combined);

      if (newlyArrived.length > 0) {
        const newest = newlyArrived[0];
        notifyToast(newest.title);
        void triggerDeviceNotification(newest.title, newest.message, newest.id);
      }
    },
    [notifyToast, triggerDeviceNotification]
  );

  const orderNumbersKey = useMemo(
    () =>
      Array.from(new Set(orders.map((o) => o.orderNumber).filter(Boolean)))
        .sort()
        .join(','),
    [orders]
  );

  // 3. Refresh orders & notifications from Admin server (reflects real Admin status updates)
  const refreshOrdersAndNotifications = useCallback(async () => {
    if (!isOnline) return;
    try {
      const orderNumbersList = orderNumbersKey ? orderNumbersKey.split(',') : [];
      const [orderRes, notifRes] = await Promise.all([
        storeAPI.getOrders({
          phone: profile?.phone,
          customerId: profile?.customerId,
          email: profile?.email,
          orderNumbers: orderNumbersList,
        }),
        storeAPI.getNotifications({
          phone: profile?.phone,
          customerId: profile?.customerId,
          email: profile?.email,
          orderNumbers: orderNumbersList,
        }),
      ]);

      if (orderRes.ok && orderRes.data.connected && Array.isArray(orderRes.data.orders)) {
        await applyServerOrders(orderRes.data.orders);
      }

      if (notifRes.ok && notifRes.data.connected && Array.isArray(notifRes.data.notifications)) {
        await applyServerNotifications(notifRes.data.notifications);
      }
    } catch {
      // Keep local IndexedDB records
    }
  }, [
    isOnline,
    profile?.phone,
    profile?.customerId,
    profile?.email,
    orderNumbersKey,
    applyServerOrders,
    applyServerNotifications,
  ]);

  // 4. Flush offline sync queue (idempotent, prevents duplicates)
  const flushSyncQueue = useCallback(async () => {
    if (!isOnline || syncing) return;
    const queue = await localDB.getSyncQueue();
    if (queue.length === 0) return;

    setSyncing(true);
    let syncedCount = 0;

    try {
      for (const item of queue) {
        if (item.type === 'customer') {
          const cust = item.payload as CustomerProfile;
          const res = await storeAPI.syncCustomer(cust);
          if (res.ok && res.data.ok) {
            await localDB.removeSync(item.id);
            const updated: CustomerProfile = { ...cust, syncedToAdmin: true };
            setProfile(updated);
            await localDB.saveProfile(updated);
            syncedCount += 1;
          } else {
            await localDB.enqueueSync({
              ...item,
              attempts: item.attempts + 1,
              lastAttemptAt: new Date().toISOString(),
              lastError: res.data.message || 'Server Admin belum merespons.',
            });
          }
        } else if (item.type === 'order') {
          const order = item.payload as Order;
          const res = await storeAPI.submitOrder(order);
          if (res.ok && res.data.ok) {
            await localDB.removeSync(item.id);
            const syncedOrder: Order = {
              ...(res.data.order || order),
              status: (res.data.order?.status || 'Pesanan Baru') as Order['status'],
              syncState: 'synced',
              syncError: undefined,
              updatedAt: new Date().toISOString(),
            };
            await localDB.saveOrder(syncedOrder);
            setOrders((prev) =>
              prev.map((o) => (o.orderNumber === syncedOrder.orderNumber ? syncedOrder : o))
            );
            await pushLocalNotification(
              `Pesanan ${syncedOrder.orderNumber} Diterima Admin`,
              'Pesanan dari antrean offline berhasil dikirim dan dikonfirmasi server Admin.',
              'sync',
              syncedOrder.orderNumber,
              true
            );
            syncedCount += 1;
          } else {
            const errText = res.data.message || 'Gagal menyinkronkan ke server Admin.';
            await localDB.enqueueSync({
              ...item,
              attempts: item.attempts + 1,
              lastAttemptAt: new Date().toISOString(),
              lastError: errText,
            });
            const failedOrder: Order = {
              ...order,
              status: 'MENUNGGU SINKRONISASI',
              syncState: 'failed',
              syncError: errText,
            };
            await localDB.saveOrder(failedOrder);
            setOrders((prev) =>
              prev.map((o) => (o.orderNumber === failedOrder.orderNumber ? failedOrder : o))
            );
          }
        }
      }

      const remaining = await localDB.getSyncQueue();
      setSyncQueue(remaining);

      if (syncedCount > 0) {
        notifyToast(`${syncedCount} data antrean berhasil disinkronkan ke Admin.`);
        await recordActivity('Sinkronisasi Otomatis', `${syncedCount} antrean terkirim ke Admin.`);
      }
    } finally {
      setSyncing(false);
    }
  }, [isOnline, syncing, pushLocalNotification, notifyToast, recordActivity]);

  // Initial sync & auto-sync when connection restores
  useEffect(() => {
    void refreshCatalogAndStatus();
  }, [refreshCatalogAndStatus]);

  useEffect(() => {
    if (isOnline) {
      void flushSyncQueue();
      void refreshOrdersAndNotifications();
    }
  }, [isOnline, flushSyncQueue, refreshOrdersAndNotifications]);

  // Real-time Server-Sent Events (SSE) stream for instant Admin notifications, orders & status updates
  useEffect(() => {
    if (!authChecked || !profile?.isAuthenticated || !isOnline || typeof EventSource === 'undefined') {
      return;
    }

    const orderNumbersList = orderNumbersKey ? orderNumbersKey.split(',') : [];
    const streamUrl = storeAPI.buildSyncStreamUrl({
      phone: profile.phone,
      customerId: profile.customerId,
      email: profile.email,
      orderNumbers: orderNumbersList,
    });

    const source = new EventSource(streamUrl);

    source.addEventListener('orders', (evt) => {
      try {
        const parsed = JSON.parse((evt as MessageEvent).data) as {
          connected?: boolean;
          orders?: Partial<Order>[];
          syncedAt?: string;
        };
        if (parsed.connected && Array.isArray(parsed.orders)) {
          void applyServerOrders(parsed.orders);
          if (parsed.syncedAt) setLastSyncedAt(parsed.syncedAt);
        }
      } catch {
        // ignore malformed chunk
      }
    });

    source.addEventListener('notifications', (evt) => {
      try {
        const parsed = JSON.parse((evt as MessageEvent).data) as {
          connected?: boolean;
          notifications?: NotificationItem[];
          syncedAt?: string;
        };
        if (parsed.connected && Array.isArray(parsed.notifications)) {
          void applyServerNotifications(parsed.notifications);
        }
      } catch {
        // ignore malformed chunk
      }
    });

    source.addEventListener('products', (evt) => {
      try {
        const parsed = JSON.parse((evt as MessageEvent).data) as {
          connected?: boolean;
          products?: Product[];
          syncedAt?: string;
        };
        if (parsed.connected && Array.isArray(parsed.products)) {
          const nextList = parsed.products;
          const nextSig = buildClientProductsSig(nextList);
          const prevSig = productsSigRef.current;
          productsSigRef.current = nextSig;
          setProducts(nextList);
          setActiveProduct((curr) =>
            curr ? nextList.find((p) => p.id === curr.id) || curr : null
          );
          if (prevSig && prevSig !== nextSig) {
            notifyToast('Katalog diperbarui dari Aplikasi Admin.');
          }
          void localDB.saveProducts(nextList);
          if (parsed.syncedAt) {
            setLastSyncedAt(parsed.syncedAt);
            void localDB.setLastSyncedAt(parsed.syncedAt);
          }
        }
      } catch {
        // ignore malformed chunk
      }
    });

    return () => {
      source.close();
    };
  }, [
    authChecked,
    profile?.isAuthenticated,
    profile?.phone,
    profile?.customerId,
    profile?.email,
    orderNumbersKey,
    isOnline,
    applyServerOrders,
    applyServerNotifications,
    buildClientProductsSig,
    notifyToast,
  ]);

  // Periodic background cloud sync fallback (60s) + sync on tab focus/visibility — quota-friendly & works even when Admin app is closed
  useEffect(() => {
    const syncWhenVisible = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void refreshCatalogAndStatus(false);
        void flushSyncQueue();
        void refreshOrdersAndNotifications();
      }
    };

    window.addEventListener('focus', syncWhenVisible);
    document.addEventListener('visibilitychange', syncWhenVisible);

    const interval = setInterval(() => {
      if (navigator.onLine) {
        void refreshCatalogAndStatus(false);
        void flushSyncQueue();
        void refreshOrdersAndNotifications();
      }
    }, 60000);

    return () => {
      window.removeEventListener('focus', syncWhenVisible);
      document.removeEventListener('visibilitychange', syncWhenVisible);
      clearInterval(interval);
    };
  }, [refreshCatalogAndStatus, flushSyncQueue, refreshOrdersAndNotifications]);

  // Cart mutations (persisted immediately to IndexedDB)
  const persistCart = useCallback(async (next: CartItem[]) => {
    setCart(next);
    await localDB.saveCart(next);
  }, []);

  const handleAddMultiToCart = useCallback(
    async (
      product: Product,
      size: string,
      color: string,
      selections: SleeveSelection[]
    ) => {
      if (product.stock <= 0) {
        notifyToast('Maaf, stok produk ini sedang habis.');
        return;
      }
      const valid = selections.filter((s) => s.quantity > 0);
      if (valid.length === 0) {
        notifyToast('Pilih minimal Lengan Pendek atau Lengan Panjang.');
        return;
      }

      let next = [...cart];
      const summaryParts: string[] = [];

      for (const sel of valid) {
        const resolved = resolveProductPrice(product, size, sel.sleeve, products);
        const key = `${product.id}::${size}::${color}::${sel.sleeve}`;
        const existing = next.find((c) => c.key === key);
        const currentProductQty = next
          .filter((c) => c.productId === product.id)
          .reduce((sum, c) => sum + c.quantity, 0);
        const remaining = Math.max(0, product.stock - currentProductQty);
        const addQty = Math.min(sel.quantity, remaining > 0 ? remaining : 0);

        if (addQty <= 0 && !existing) {
          continue;
        }

        if (existing) {
          const capped = Math.min(product.stock, existing.quantity + addQty);
          next = next.map((c) =>
            c.key === key
              ? {
                  ...c,
                  quantity: capped,
                  maxStock: product.stock,
                  price: resolved.basePrice,
                  discountPrice: resolved.discountPrice,
                  sleeve: sel.sleeve,
                }
              : c
          );
          if (addQty > 0) summaryParts.push(`${addQty} ${sel.sleeve}`);
        } else {
          next.push({
            key,
            productId: product.id,
            name: product.name,
            category: product.category,
            imageUrl: product.images[0] || '',
            price: resolved.basePrice,
            discountPrice: resolved.discountPrice,
            size,
            color,
            sleeve: sel.sleeve,
            quantity: addQty,
            maxStock: product.stock,
          });
          summaryParts.push(`${addQty} ${sel.sleeve}`);
        }
      }

      if (summaryParts.length === 0) {
        notifyToast(`Jumlah di keranjang sudah mencapai batas stok (${product.stock}).`);
        return;
      }

      await persistCart(next);
      const summaryText = summaryParts.join(', ');
      await recordActivity('Tambah Keranjang', `${product.name} (${size}: ${summaryText}, ${color})`);
      notifyToast(`${product.name} (${size}: ${summaryText}) ditambahkan ke keranjang.`);
    },
    [cart, products, persistCart, recordActivity, notifyToast]
  );

  const handleAddToCart = useCallback(
    async (
      product: Product,
      size: string,
      color: string,
      quantity: number,
      selections?: SleeveSelection[]
    ) => {
      if (selections && selections.length > 0) {
        await handleAddMultiToCart(product, size, color, selections);
        return;
      }
      if (product.stock <= 0) {
        notifyToast('Maaf, stok produk ini sedang habis.');
        return;
      }
      const resolved = resolveProductPrice(product, size, undefined, products);
      const key = `${product.id}::${size}::${color}::`;
      const existing = cart.find((c) => c.key === key);
      let next: CartItem[];
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + quantity);
        next = cart.map((c) =>
          c.key === key
            ? {
                ...c,
                quantity: nextQty,
                maxStock: product.stock,
                price: resolved.basePrice,
                discountPrice: resolved.discountPrice,
              }
            : c
        );
      } else {
        next = [
          ...cart,
          {
            key,
            productId: product.id,
            name: product.name,
            category: product.category,
            imageUrl: product.images[0] || '',
            price: resolved.basePrice,
            discountPrice: resolved.discountPrice,
            size,
            color,
            quantity: Math.min(product.stock, quantity),
            maxStock: product.stock,
          },
        ];
      }
      await persistCart(next);
      await recordActivity('Tambah Keranjang', `${product.name} (${size}, ${color}) × ${quantity}`);
      notifyToast(`${product.name} (${size}) ditambahkan ke keranjang.`);
    },
    [cart, products, handleAddMultiToCart, persistCart, recordActivity, notifyToast]
  );

  const handleQuickAdd = useCallback(
    (product: Product, preferredSize?: string, selections?: SleeveSelection[]) => {
      const size = preferredSize || getDisplaySizes(product)[0] || 'Standar';
      const color = product.colors[0] || 'Sesuai Gambar';
      void handleAddToCart(product, size, color, 1, selections);
    },
    [handleAddToCart]
  );

  const handleBuyNow = useCallback(
    async (
      product: Product,
      size: string,
      color: string,
      quantity: number,
      selections?: SleeveSelection[]
    ) => {
      await handleAddToCart(product, size, color, quantity, selections);
      setRoute('checkout');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [handleAddToCart]
  );

  const handleQuickCheckout = useCallback(
    (product: Product, preferredSize?: string, selections?: SleeveSelection[]) => {
      const size = preferredSize || getDisplaySizes(product)[0] || 'Standar';
      const color = product.colors[0] || 'Sesuai Gambar';
      void handleBuyNow(product, size, color, 1, selections);
    },
    [handleBuyNow]
  );

  const handleUpdateQty = useCallback(
    (key: string, quantity: number) => {
      const next = cart.map((c) => (c.key === key ? { ...c, quantity } : c));
      void persistCart(next);
    },
    [cart, persistCart]
  );

  const handleUpdateVariant = useCallback(
    (key: string, newSize: string, newColor: string, newSleeve?: SleeveType) => {
      const item = cart.find((c) => c.key === key);
      if (!item) return;
      const effectiveSleeve = newSleeve !== undefined ? newSleeve : item.sleeve;
      const productRef = products.find((p) => p.id === item.productId);
      const resolved = productRef
        ? resolveProductPrice(productRef, newSize, effectiveSleeve, products)
        : null;
      const newKey = `${item.productId}::${newSize}::${newColor}::${effectiveSleeve || ''}`;
      if (newKey === key) return;
      const dup = cart.find((c) => c.key === newKey);
      let next: CartItem[];
      if (dup) {
        next = cart
          .filter((c) => c.key !== key)
          .map((c) =>
            c.key === newKey
              ? {
                  ...c,
                  quantity: Math.min(c.maxStock, c.quantity + item.quantity),
                  sleeve: effectiveSleeve,
                  ...(resolved
                    ? { price: resolved.basePrice, discountPrice: resolved.discountPrice }
                    : {}),
                }
              : c
          );
      } else {
        next = cart.map((c) =>
          c.key === key
            ? {
                ...c,
                key: newKey,
                size: newSize,
                color: newColor,
                sleeve: effectiveSleeve,
                ...(resolved
                  ? { price: resolved.basePrice, discountPrice: resolved.discountPrice }
                  : {}),
              }
            : c
        );
      }
      void persistCart(next);
    },
    [cart, products, persistCart]
  );

  const handleRemoveCartItem = useCallback(
    (key: string) => {
      const next = cart.filter((c) => c.key !== key);
      void persistCart(next);
    },
    [cart, persistCart]
  );

  // Favorites
  const handleToggleFavorite = useCallback(
    async (productId: string) => {
      const exists = favorites.includes(productId);
      const next = exists ? favorites.filter((id) => id !== productId) : [...favorites, productId];
      setFavorites(next);
      await localDB.saveFavorites(next);
      notifyToast(exists ? 'Dihapus dari favorit.' : 'Disimpan ke favorit.');
    },
    [favorites, notifyToast]
  );

  // Place Order (validates online on server; otherwise queues offline with MENUNGGU SINKRONISASI)
  const handlePlaceOrder = useCallback(
    async (formData: {
      fullName: string;
      phone: string;
      telephone: string;
      email: string;
      address: string;
      province: string;
      regency: string;
      district: string;
      village: string;
      postalCode: string;
      paymentMethod: string;
      notes: string;
      includeShipping: boolean;
      shippingFee: number;
      shippingNote: string;
    }): Promise<Order> => {
      const orderNumber = generateOrderNumber();
      const clientRequestId = createIdempotencyKey('ord');
      const now = new Date().toISOString();

      const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
      const discount = cart.reduce(
        (s, i) => s + (i.discountPrice !== null ? (i.price - i.discountPrice) * i.quantity : 0),
        0
      );
      const shippingFee = formData.includeShipping ? Math.max(0, formData.shippingFee) : 0;
      const total = Math.max(0, subtotal - discount + shippingFee);

      const customerId =
        profile?.customerId || `CUST-${formData.phone.replace(/[^\d]/g, '') || Date.now()}`;

      const draftOrder: Order = {
        orderNumber,
        clientRequestId,
        customer: {
          customerId,
          fullName: formData.fullName,
          phone: formData.phone,
          telephone: formData.telephone,
          email: formData.email,
          address: formData.address,
          province: formData.province,
          regency: formData.regency,
          district: formData.district,
          village: formData.village,
          postalCode: formData.postalCode,
          isGuest: !profile?.isAuthenticated,
        },
        items: cart.map((i) => ({
          productId: i.productId,
          name: i.name,
          size: i.size,
          color: i.color,
          ...(i.sleeve ? { sleeve: i.sleeve } : {}),
          quantity: i.quantity,
          unitPrice: i.discountPrice ?? i.price,
          originalPrice: i.price,
          lineTotal: (i.discountPrice ?? i.price) * i.quantity,
          imageUrl: i.imageUrl,
        })),
        subtotal,
        discount,
        shippingFee,
        includeShipping: formData.includeShipping,
        shippingNote: formData.shippingNote,
        total,
        paymentMethod: formData.paymentMethod,
        notes: formData.notes,
        status: 'MENUNGGU SINKRONISASI',
        createdAt: now,
        updatedAt: now,
        syncState: 'pending',
      };

      // Update saved local profile for convenience & future consistency
      const savedProfile: CustomerProfile = {
        customerId,
        fullName: formData.fullName,
        phone: formData.phone,
        telephone: formData.telephone,
        email: formData.email,
        address: formData.address,
        province: formData.province,
        regency: formData.regency,
        district: formData.district,
        village: formData.village,
        postalCode: formData.postalCode,
        registeredAt: profile?.registeredAt || now,
        updatedAt: now,
        isAuthenticated: profile?.isAuthenticated ?? false,
        isGuest: !profile?.isAuthenticated,
        syncedToAdmin: false,
      };
      setProfile(savedProfile);
      await localDB.saveProfile(savedProfile);

      // Clear cart only after order record is safely persisted locally
      let finalOrder: Order = draftOrder;

      if (isOnline) {
        try {
          const res = await storeAPI.submitOrder(draftOrder);
          if (res.ok && res.data.ok) {
            finalOrder = {
              ...(res.data.order || draftOrder),
              status: (res.data.order?.status || 'Pesanan Baru') as Order['status'],
              syncState: 'synced',
              syncError: undefined,
            };
            await pushLocalNotification(
              `Pesanan ${finalOrder.orderNumber} Berhasil Dibuat`,
              'Server Admin CONSPIRACY telah memvalidasi dan menerima pesanan Anda.',
              'order',
              finalOrder.orderNumber
            );
          } else if (res.status === 400 || res.status === 409) {
            // Hard validation error from Admin (e.g., out of stock) — do NOT queue silently
            throw new Error(res.data.message || 'Stok atau data pesanan tidak valid.');
          } else {
            finalOrder = {
              ...draftOrder,
              status: 'MENUNGGU SINKRONISASI',
              syncState: 'pending',
              syncError: res.data.message,
            };
            const qItem: SyncQueueItem = {
              id: clientRequestId,
              type: 'order',
              payload: finalOrder,
              attempts: 1,
              lastAttemptAt: now,
              lastError: res.data.message,
              createdAt: now,
            };
            await localDB.enqueueSync(qItem);
            setSyncQueue((prev) => [...prev, qItem]);
            await pushLocalNotification(
              `Pesanan ${finalOrder.orderNumber} Menunggu Sinkronisasi`,
              'Pesanan disimpan sementara di perangkat dan akan dikirim otomatis ke Admin.',
              'sync',
              finalOrder.orderNumber
            );
          }
        } catch (err) {
          if (err instanceof Error && !err.message.includes('fetch')) {
            throw err;
          }
          const qItem: SyncQueueItem = {
            id: clientRequestId,
            type: 'order',
            payload: finalOrder,
            attempts: 1,
            lastAttemptAt: now,
            lastError: 'Koneksi ke server terputus saat checkout.',
            createdAt: now,
          };
          await localDB.enqueueSync(qItem);
          setSyncQueue((prev) => [...prev, qItem]);
        }
      } else {
        finalOrder = {
          ...draftOrder,
          status: 'MENUNGGU SINKRONISASI',
          syncState: 'pending',
          syncError: 'Perangkat sedang offline. Menunggu koneksi internet kembali.',
        };
        const qItem: SyncQueueItem = {
          id: clientRequestId,
          type: 'order',
          payload: finalOrder,
          attempts: 0,
          createdAt: now,
        };
        await localDB.enqueueSync(qItem);
        setSyncQueue((prev) => [...prev, qItem]);
        await pushLocalNotification(
          `Pesanan ${finalOrder.orderNumber} Menunggu Sinkronisasi`,
          'Checkout dilakukan saat offline. Pesanan akan otomatis dikirim saat internet kembali.',
          'sync',
          finalOrder.orderNumber
        );
      }

      await localDB.saveOrder(finalOrder);
      setOrders((prev) => [finalOrder, ...prev]);
      await persistCart([]);
      await recordActivity(
        'Buat Pesanan',
        `${finalOrder.orderNumber} — ${finalOrder.status}`
      );

      return finalOrder;
    },
    [cart, profile, isOnline, persistCart, pushLocalNotification, recordActivity]
  );

  // Account actions
  const handleSaveProfile = useCallback(
    async (updated: CustomerProfile) => {
      setProfile(updated);
      await localDB.saveProfile(updated);

      if (isOnline) {
        const res = await storeAPI.syncCustomer(updated);
        if (res.ok && res.data.ok) {
          const synced = { ...updated, syncedToAdmin: true };
          setProfile(synced);
          await localDB.saveProfile(synced);
        } else {
          const qItem: SyncQueueItem = {
            id: `cust-${updated.customerId}`,
            type: 'customer',
            payload: updated,
            attempts: 1,
            lastAttemptAt: new Date().toISOString(),
            lastError: res.data.message,
            createdAt: new Date().toISOString(),
          };
          await localDB.enqueueSync(qItem);
          setSyncQueue((prev) => [...prev.filter((q) => q.id !== qItem.id), qItem]);
        }
      } else {
        const qItem: SyncQueueItem = {
          id: `cust-${updated.customerId}`,
          type: 'customer',
          payload: updated,
          attempts: 0,
          createdAt: new Date().toISOString(),
        };
        await localDB.enqueueSync(qItem);
        setSyncQueue((prev) => [...prev.filter((q) => q.id !== qItem.id), qItem]);
      }

      await recordActivity('Perbarui Profil', `${updated.fullName} (${updated.phone})`);
    },
    [isOnline, recordActivity]
  );

  const applyAuthenticatedUser = useCallback(
    async (user: AuthUserResponse, token?: string) => {
      if (token) setAuthToken(token);
      const now = new Date().toISOString();
      const nextProfile: CustomerProfile = {
        customerId: user.customerId,
        fullName: user.fullName || profile?.fullName || 'Pelanggan',
        phone: user.phone || profile?.phone || '',
        telephone: user.phone || profile?.telephone || '',
        email: user.email || profile?.email || '',
        address: user.address || profile?.address || '',
        province: user.province || profile?.province || 'Gorontalo',
        regency: user.regency || profile?.regency || 'Kabupaten Boalemo',
        district: user.district || profile?.district || '',
        village: user.village || profile?.village || '',
        postalCode: user.postalCode || profile?.postalCode || '',
        registeredAt: user.registeredAt || now,
        updatedAt: now,
        isAuthenticated: true,
        isGuest: false,
        authProvider: user.authProvider,
        syncedToAdmin: true,
      };
      setProfile(nextProfile);
      setRoute('beranda');
      await localDB.saveProfile(nextProfile);
      return nextProfile;
    },
    [profile]
  );

  const handleRegister = useCallback(
    async (payload: {
      fullName: string;
      phone: string;
      email?: string;
      password: string;
      address?: string;
    }) => {
      const res = await storeAPI.register(payload);
      if (res.ok && res.data.ok) {
        const token =
          typeof res.data.token === 'string'
            ? res.data.token
            : typeof res.data.data?.token === 'string'
              ? res.data.data.token
              : undefined;
        const userObj: AuthUserResponse = res.data.user || {
          customerId: String(
            res.data.data?.customerId ||
              res.data.data?.id ||
              `CUST-${payload.phone.replace(/[^\d]/g, '')}`
          ),
          fullName: payload.fullName,
          phone: payload.phone,
          email: payload.email || '',
          address: payload.address || '',
          authProvider: 'password',
          registeredAt: new Date().toISOString(),
        };
        const nextProfile = await applyAuthenticatedUser(userObj, token);
        await recordActivity('Registrasi Akun', `${nextProfile.fullName} berhasil mendaftar.`);
        notifyToast(`Selamat datang, ${nextProfile.fullName}!`);
        return { ok: true, message: res.data.message || 'Pendaftaran berhasil.' };
      }
      return {
        ok: false,
        message: res.data.message || 'Registrasi gagal. Silakan periksa data Anda.',
      };
    },
    [applyAuthenticatedUser, recordActivity, notifyToast]
  );

  const handleLogin = useCallback(
    async (payload: { identifier: string; password: string }) => {
      const res = await storeAPI.login(payload);
      if (res.ok && res.data.ok) {
        const token =
          typeof res.data.token === 'string'
            ? res.data.token
            : typeof res.data.data?.token === 'string'
              ? res.data.data.token
              : undefined;
        const rawCustomer = (res.data.user ||
          res.data.data?.customer ||
          res.data.data?.user ||
          res.data.data ||
          {}) as Partial<AuthUserResponse>;
        const userObj: AuthUserResponse = {
          customerId: String(rawCustomer.customerId || `CUST-${payload.identifier}`),
          fullName: String(rawCustomer.fullName || profile?.fullName || 'Pelanggan'),
          phone: String(rawCustomer.phone || profile?.phone || ''),
          email: String(rawCustomer.email || profile?.email || ''),
          address: String(rawCustomer.address || profile?.address || ''),
          province: String(rawCustomer.province || profile?.province || 'Gorontalo'),
          regency: String(rawCustomer.regency || profile?.regency || 'Kabupaten Boalemo'),
          district: String(rawCustomer.district || profile?.district || ''),
          village: String(rawCustomer.village || profile?.village || ''),
          postalCode: String(rawCustomer.postalCode || profile?.postalCode || ''),
          authProvider: rawCustomer.authProvider || 'password',
          registeredAt: String(rawCustomer.registeredAt || new Date().toISOString()),
        };
        const nextProfile = await applyAuthenticatedUser(userObj, token);
        await recordActivity('Login Akun', `Masuk sebagai ${nextProfile.fullName}`);
        notifyToast(`Selamat datang kembali, ${nextProfile.fullName}.`);
        return { ok: true, message: `Selamat datang kembali, ${nextProfile.fullName}.` };
      }
      return {
        ok: false,
        message: res.data.message || 'Gagal masuk. Periksa kembali akun Anda.',
      };
    },
    [applyAuthenticatedUser, profile, recordActivity, notifyToast]
  );

  const handleEmailLogin = useCallback(
    async (payload: { email: string; fullName?: string; phone?: string }) => {
      const res = await storeAPI.emailLogin(payload);
      if (res.ok && res.data.ok && res.data.user) {
        const nextProfile = await applyAuthenticatedUser(res.data.user, res.data.token);
        await recordActivity('Login Email Aktif', `Masuk dengan ${nextProfile.email}`);
        notifyToast(`Berhasil masuk sebagai ${nextProfile.fullName}.`);
        return {
          ok: true,
          message: res.data.message || `Selamat datang, ${nextProfile.fullName}.`,
        };
      }
      return {
        ok: false,
        requiresPassword: Boolean(res.data.requiresPassword),
        message: res.data.message || 'Gagal masuk dengan email aktif.',
      };
    },
    [applyAuthenticatedUser, recordActivity, notifyToast]
  );

  const handleForgotPassword = useCallback(async (identifier: string) => {
    const res = await storeAPI.forgotPassword(identifier);
    return {
      ok: Boolean(res.ok && res.data.ok),
      message: res.data.message || 'Permintaan reset password telah dikirim.',
    };
  }, []);

  const handleRequestPasswordReset = useCallback(
    async (payload: {
      identifier: string;
      verifyPhone?: string;
      verifyEmail?: string;
      verifyName?: string;
    }) => {
      const res = await storeAPI.forgotPassword(payload);
      return {
        ok: Boolean(res.ok && res.data.ok),
        mode: res.data.mode,
        resetToken: res.data.resetToken,
        maskedEmail: res.data.maskedEmail,
        needsVerification: Boolean(res.data.needsVerification),
        identifierType: res.data.identifierType,
        hasEmail: Boolean(res.data.hasEmail),
        hasPhone: Boolean(res.data.hasPhone),
        message:
          res.data.message || 'Tidak dapat memproses permintaan reset password saat ini.',
      };
    },
    []
  );

  const handleResetPassword = useCallback(
    async (payload: {
      identifier: string;
      resetToken?: string;
      code?: string;
      newPassword: string;
    }) => {
      const res = await storeAPI.resetPassword(payload);
      if (res.ok && res.data.ok && res.data.user) {
        const nextProfile = await applyAuthenticatedUser(res.data.user, res.data.token);
        await recordActivity(
          'Reset Password',
          `Password baru berhasil dibuat untuk ${nextProfile.fullName}.`
        );
        notifyToast('Password baru berhasil disimpan! Anda langsung masuk.');
        return {
          ok: true,
          message: res.data.message || 'Password baru berhasil disimpan.',
        };
      }
      return {
        ok: false,
        message: res.data.message || 'Gagal menyimpan password baru.',
      };
    },
    [applyAuthenticatedUser, recordActivity, notifyToast]
  );

  const handleSetPassword = useCallback(
    async (newPassword: string) => {
      const res = await storeAPI.setPassword(newPassword);
      if (res.ok && res.data.ok) {
        if (res.data.token) setAuthToken(res.data.token);
        if (res.data.user && profile) {
          const updated: CustomerProfile = {
            ...profile,
            authProvider: 'password',
            updatedAt: new Date().toISOString(),
          };
          setProfile(updated);
          await localDB.saveProfile(updated);
        }
        await recordActivity('Ubah Password', 'Password baru diperbarui dari menu Akun Saya.');
        return {
          ok: true,
          message: res.data.message || 'Password baru berhasil disimpan.',
        };
      }
      return {
        ok: false,
        message: res.data.message || 'Gagal memperbarui password baru.',
      };
    },
    [profile, recordActivity]
  );

  const handleLogout = useCallback(async () => {
    setAuthToken(null);
    try {
      await storeAPI.logout();
    } catch {
      // Ignore network errors while clearing local session
    }
    if (profile) {
      const next = { ...profile, isAuthenticated: false, isGuest: true };
      setProfile(next);
      await localDB.saveProfile(next);
    }
    setMobileMenuOpen(false);
    setRoute('beranda');
    notifyToast('Anda telah keluar dari akun.');
  }, [profile, notifyToast]);

  const handleMarkAllRead = useCallback(async () => {
    const next = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(next);
    await localDB.saveNotifications(next);
  }, [notifications]);

  // Derived counters
  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category))).sort((a, b) => a.localeCompare(b, 'id')),
    [products]
  );
  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.quantity, 0), [cart]);
  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );
  const pendingSyncCount = syncQueue.length;

  const navigate = useCallback((nextRoute: AppRoute, category?: string) => {
    setRoute(nextRoute);
    if (category !== undefined) {
      setSelectedCategory(category);
    }
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const bottomNavPrimary = MENU_3D_ITEMS.filter((i) =>
    ['beranda', 'produk', 'keranjang', 'pesanan'].includes(i.key)
  );

  if (!authChecked) {
    return <SplashScreen visible />;
  }

  if (!profile?.isAuthenticated) {
    return (
      <>
        <SplashScreen visible={showSplash} />
        <AuthGate
          onLogin={handleLogin}
          onRegister={handleRegister}
          onEmailLogin={handleEmailLogin}
          onRequestPasswordReset={handleRequestPasswordReset}
          onResetPassword={handleResetPassword}
        />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 z-[80] -translate-x-1/2 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white shadow-xl whitespace-nowrap"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      <SplashScreen visible={showSplash} />

      {/* Top Sticky Bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Zone 1: Brand Logo & Single-Line Wordmark */}
          <button
            type="button"
            onClick={() => navigate('beranda')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 rounded-xl"
          >
            <ConspiracyLogo size="sm" />
            <span className="font-display-heading text-lg font-bold tracking-[0.08em] text-zinc-950 sm:text-xl">
              CONSPIRACY
            </span>
          </button>

          {/* Zone 2: Global Search (Desktop/Tablet) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigate('produk');
            }}
            className="hidden flex-1 max-w-md md:flex items-center relative"
          >
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-zinc-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari produk kaos, hoodie, atau kategori..."
              className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-100/80 pl-10 pr-4 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-zinc-950 focus:bg-white focus:outline-none transition"
            />
          </form>

          {/* Zone 3: Real Connectivity Status + Notifications + Cart + Install */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (pendingSyncCount > 0) void flushSyncQueue();
                else void refreshCatalogAndStatus(true);
              }}
              title={
                !isOnline
                  ? 'Mode Offline — data tersimpan lokal'
                  : pendingSyncCount > 0
                    ? `${pendingSyncCount} data menunggu sinkronisasi`
                    : lastSyncedAt
                      ? `Terakhir sinkron: ${formatDateTimeID(lastSyncedAt)}`
                      : 'Cek status koneksi'
              }
              className={`hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap transition ${
                !isOnline
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : pendingSyncCount > 0
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : integrationStatus?.connected
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-zinc-200 bg-zinc-100 text-zinc-700'
              }`}
            >
              {syncing ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : !isOnline ? (
                <CloudOff className="h-3.5 w-3.5" />
              ) : (
                <Wifi className="h-3.5 w-3.5" />
              )}
              <span>
                {!isOnline
                  ? 'Offline'
                  : pendingSyncCount > 0
                    ? `Antrean ${pendingSyncCount}`
                    : integrationStatus?.connected
                      ? 'Online'
                      : 'Siap Sinkron'}
              </span>
            </button>

            <div className="hidden lg:block">
              <PWAInstallButton variant="header" />
            </div>

            <button
              type="button"
              onClick={() => navigate('notifikasi')}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl text-zinc-700 hover:bg-zinc-100 transition"
              aria-label="Notifikasi"
            >
              <Bell className="h-5 w-5" />
              {unreadNotifCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white tabular-nums">
                  {unreadNotifCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('keranjang')}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl text-zinc-900 hover:bg-zinc-100 transition"
              aria-label="Keranjang Belanja"
            >
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-zinc-950 px-1 text-[10px] font-bold text-white tabular-nums">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive Shell */}
      <div className="mx-auto flex max-w-7xl gap-8 px-4 pt-6 pb-24 sm:px-6 lg:pb-12">
        {/* Desktop Sidebar Navigation with 8 Color-Coded 3D Icons */}
        <aside className="hidden w-60 shrink-0 lg:block">
          <div className="sticky top-24 space-y-1.5 rounded-3xl border border-zinc-200/80 bg-white p-3.5 shadow-sm">
            <p className="px-2 pb-1.5 text-[11px] font-semibold tracking-wider text-zinc-400">
              MENU PELANGGAN
            </p>
            {MENU_3D_ITEMS.map((item) => {
              const active =
                route === item.route || (route === 'checkout' && item.route === 'keranjang');
              const count =
                item.key === 'keranjang'
                  ? cartCount
                  : item.key === 'pesanan'
                    ? pendingSyncCount
                    : item.key === 'favorit'
                      ? favorites.length
                      : 0;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate(item.route)}
                  className={`group flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left transition ${
                    active
                      ? 'bg-zinc-100 font-semibold text-zinc-950'
                      : 'text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950'
                  }`}
                >
                  <Icon3DBadge item={item} size="sm" active={active} badgeCount={count} />
                  <span className="truncate text-sm">{item.label}</span>
                </button>
              );
            })}

            <div className="mt-4 border-t border-zinc-100 pt-3 px-2 space-y-2.5">
              <div className="text-[11px] text-zinc-600">
                <p className="font-semibold text-zinc-900 truncate">{profile.fullName}</p>
                <p className="truncate text-zinc-500">
                  {profile.email || profile.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs font-semibold text-zinc-800 transition hover:border-zinc-950 hover:bg-zinc-950 hover:text-white whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Keluar Akun</span>
              </button>
              <div className="pt-1 text-[11px] text-zinc-500 space-y-0.5">
                <p className="font-semibold text-zinc-800">{STORE_INFO.brandName}</p>
                <p>Pemilik: {STORE_INFO.ownerName}</p>
                <p className="font-mono tabular-nums">WA: {STORE_INFO.whatsappDisplay}</p>
              </div>
            </div>
          </div>
        </aside>

        {/* Active View Content */}
        <main className="min-w-0 flex-1">
          {/* Mobile Compact Connectivity Strip when Offline or Pending Sync */}
          {(!isOnline || pendingSyncCount > 0) && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-950 lg:hidden">
              <div className="flex items-center gap-2 font-medium">
                {!isOnline ? <CloudOff className="h-4 w-4" /> : <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />}
                <span>
                  {!isOnline
                    ? 'Mode Offline — menampilkan data tersimpan'
                    : `${pendingSyncCount} data menunggu sinkronisasi`}
                </span>
              </div>
              {isOnline && pendingSyncCount > 0 && (
                <button
                  type="button"
                  onClick={() => void flushSyncQueue()}
                  className="rounded-lg bg-amber-900 px-2.5 py-1 text-[11px] font-semibold text-white whitespace-nowrap"
                >
                  Sinkronkan
                </button>
              )}
            </div>
          )}

          {route === 'beranda' && (
            <HomeView
              products={products}
              banners={banners}
              categories={categories}
              favorites={favorites}
              notifications={notifications}
              integrationStatus={integrationStatus}
              lastSyncedAt={lastSyncedAt}
              loadingCatalog={loadingCatalog}
              onNavigate={navigate}
              onSelectProduct={setActiveProduct}
              onToggleFavorite={(id) => void handleToggleFavorite(id)}
              onQuickAdd={handleQuickAdd}
              onQuickCheckout={handleQuickCheckout}
              onRefreshCatalog={() => void refreshCatalogAndStatus(true)}
              onImportProducts={(items) => void handleImportProducts(items)}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              cartCount={cartCount}
              pendingSyncCount={pendingSyncCount}
            />
          )}

          {(route === 'produk' || route === 'kategori') && (
            <CatalogView
              mode={route}
              products={products}
              categories={categories}
              favorites={favorites}
              integrationStatus={integrationStatus}
              lastSyncedAt={lastSyncedAt}
              loadingCatalog={loadingCatalog}
              searchQuery={searchQuery}
              selectedCategory={selectedCategory}
              onSearchChange={setSearchQuery}
              onCategoryChange={setSelectedCategory}
              onSelectProduct={setActiveProduct}
              onToggleFavorite={(id) => void handleToggleFavorite(id)}
              onQuickAdd={handleQuickAdd}
              onQuickCheckout={handleQuickCheckout}
              onRefreshCatalog={() => void refreshCatalogAndStatus(true)}
              onImportProducts={(items) => void handleImportProducts(items)}
            />
          )}

          {route === 'keranjang' && (
            <CartView
              items={cart}
              products={products}
              defaultProvince={profile?.province || 'Gorontalo'}
              onUpdateQty={handleUpdateQty}
              onUpdateVariant={handleUpdateVariant}
              onRemoveItem={handleRemoveCartItem}
              onNavigate={(r) => navigate(r)}
            />
          )}

          {route === 'checkout' && (
            <CheckoutView
              items={cart}
              profile={profile}
              isOnline={isOnline}
              onBack={() => navigate('keranjang')}
              onPlaceOrder={handlePlaceOrder}
              onGoToOrders={() => navigate('pesanan')}
            />
          )}

          {route === 'pesanan' && (
            <OrdersView
              orders={orders}
              pendingSyncCount={pendingSyncCount}
              syncing={syncing}
              onSyncNow={() => void flushSyncQueue()}
              onRefreshOrders={() => void refreshOrdersAndNotifications()}
              onNavigate={(r) => navigate(r)}
            />
          )}

          {route === 'favorit' && (
            <FavoritesView
              products={products}
              favorites={favorites}
              onToggleFavorite={(id) => void handleToggleFavorite(id)}
              onSelectProduct={setActiveProduct}
              onQuickAdd={handleQuickAdd}
              onQuickCheckout={handleQuickCheckout}
              onNavigate={(r) => navigate(r)}
            />
          )}

          {route === 'akun' && (
            <AccountView
              profile={profile}
              orders={orders}
              activity={activity}
              onSaveProfile={handleSaveProfile}
              onRegister={handleRegister}
              onLogin={handleLogin}
              onForgotPassword={handleForgotPassword}
              onSetPassword={handleSetPassword}
              onLogout={() => void handleLogout()}
              onNavigate={(r) => navigate(r)}
            />
          )}

          {route === 'notifikasi' && (
            <NotificationsView
              notifications={notifications}
              onMarkAllRead={() => void handleMarkAllRead()}
              onRefresh={() => void refreshOrdersAndNotifications()}
              onOpenOrders={() => navigate('pesanan')}
            />
          )}

          {route === 'tentang' && (
            <AboutView
              integrationStatus={integrationStatus}
              onCheckIntegration={() => void refreshCatalogAndStatus(true)}
              checking={loadingCatalog}
            />
          )}

          {/* Footer */}
          <footer className="mt-8 border-t border-zinc-200 pt-6 text-xs text-zinc-500">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <p>
                © {new Date().getFullYear()} {STORE_INFO.appName} — {STORE_INFO.brandName}
              </p>
              <p>
                {STORE_INFO.address} {STORE_INFO.postalCode}
              </p>
            </div>
          </footer>
        </main>
      </div>

      {/* Mobile Bottom Navigation (Compact 5-slot thumb bar) */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-zinc-200 bg-white/95 backdrop-blur-md lg:hidden pb-safe"
      >
        <div className="grid h-16 grid-cols-5 items-center px-1">
          {bottomNavPrimary.map((item) => {
            const active =
              route === item.route || (route === 'checkout' && item.route === 'keranjang');
            const badge =
              item.key === 'keranjang'
                ? cartCount
                : item.key === 'pesanan'
                  ? pendingSyncCount
                  : 0;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => navigate(item.route)}
                className="group flex flex-col items-center justify-center gap-1 py-1 focus-visible:outline-none"
              >
                <Icon3DBadge item={item} size="sm" active={active} badgeCount={badge} />
                <span
                  className={`text-[10px] font-medium leading-none truncate max-w-full ${
                    active ? 'text-zinc-950 font-semibold' : 'text-zinc-500'
                  }`}
                >
                  {item.shortLabel}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center gap-1 py-1 focus-visible:outline-none"
            aria-label="Semua Menu"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-zinc-900 text-white shadow-sm">
              <Menu className="h-4 w-4" />
            </span>
            <span className="text-[10px] font-medium leading-none text-zinc-600">Menu</span>
          </button>
        </div>
      </nav>

      {/* Mobile All-8-Menus Bottom Sheet */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end bg-black/55 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-white p-5 pb-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-zinc-300" />
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
              <div>
                <h2 className="text-lg font-bold text-zinc-950">Menu Pelanggan</h2>
                <p className="text-xs text-zinc-500">{STORE_INFO.appName}</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700"
                aria-label="Tutup menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-4 gap-3">
              {MENU_3D_ITEMS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate(item.route)}
                  className="group flex flex-col items-center gap-2 rounded-2xl p-2 text-center hover:bg-zinc-50"
                >
                  <Icon3DBadge
                    item={item}
                    size="md"
                    active={route === item.route}
                    badgeCount={
                      item.key === 'keranjang'
                        ? cartCount
                        : item.key === 'favorit'
                          ? favorites.length
                          : item.key === 'pesanan'
                            ? pendingSyncCount
                            : 0
                    }
                  />
                  <span className="text-[11px] font-semibold text-zinc-800 leading-tight">
                    {item.shortLabel}
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <PWAInstallButton variant="card" />
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-100 whitespace-nowrap"
              >
                <LogOut className="h-4 w-4" />
                <span>Keluar Akun</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={activeProduct}
        allProducts={products}
        isFavorite={activeProduct ? favorites.includes(activeProduct.id) : false}
        onClose={() => setActiveProduct(null)}
        onToggleFavorite={(id) => void handleToggleFavorite(id)}
        onAddToCart={(p, s, c, q, sel) => void handleAddToCart(p, s, c, q, sel)}
        onBuyNow={(p, s, c, q, sel) => void handleBuyNow(p, s, c, q, sel)}
      />

      {/* Floating 3D WhatsApp Button */}
      <FloatingWhatsAppButton />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 z-[80] -translate-x-1/2 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white shadow-xl lg:bottom-8 whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
