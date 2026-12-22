import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  ExternalLink,
  Heart,
  KeyRound,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  formatDateTimeID,
  formatRupiah,
  getOrderStatusStyle,
  getWhatsAppUrl,
  INDONESIAN_PROVINCES,
  ORDER_STATUS_SEQUENCE,
  STORE_INFO,
} from '../lib/constants';
import type {
  ActivityEntry,
  AppRoute,
  CustomerProfile,
  IntegrationStatus,
  NotificationItem,
  Order,
  Product,
} from '../types';
import { ConspiracyLogo, PWAInstallButton } from './BrandMark';
import { ProductCard, type SleeveSelection } from './StorefrontViews';

interface OrdersViewProps {
  orders: Order[];
  pendingSyncCount: number;
  syncing: boolean;
  onSyncNow: () => void;
  onRefreshOrders: () => void;
  onNavigate: (route: AppRoute) => void;
}

export const OrdersView: React.FC<OrdersViewProps> = ({
  orders,
  pendingSyncCount,
  syncing,
  onSyncNow,
  onRefreshOrders,
  onNavigate,
}) => {
  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-950">Pesanan Saya</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-zinc-600">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Status pesanan & notifikasi tersinkron otomatis dengan sistem Admin CONSPIRACY.</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {pendingSyncCount > 0 && (
            <button
              type="button"
              onClick={onSyncNow}
              disabled={syncing}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-600 px-4 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>Kirim Antrean ({pendingSyncCount})</span>
            </button>
          )}
          <button
            type="button"
            onClick={onRefreshOrders}
            disabled={syncing}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>Perbarui Status</span>
          </button>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
          <Package className="mx-auto h-10 w-10 text-zinc-400" />
          <h2 className="mt-3 text-xl font-bold text-zinc-950">Belum Ada Pesanan</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Pesanan yang Anda buat akan tampil di sini lengkap dengan nomor pesanan dan pelacakan 9
            tahap status otomatis dari Admin.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('produk')}
            className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-zinc-950 px-6 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            Mulai Belanja
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const style = getOrderStatusStyle(order.status);
            const activeStageIdx = ORDER_STATUS_SEQUENCE.indexOf(order.status);
            const isCancelled = order.status === 'Dibatalkan';
            const isPendingSync = order.syncState !== 'synced';
            const latestHistory =
              Array.isArray(order.statusHistory) && order.statusHistory.length > 0
                ? order.statusHistory[order.statusHistory.length - 1]
                : null;
            const paymentLabel =
              order.paymentStatus === 'lunas'
                ? 'Lunas'
                : order.paymentStatus === 'dp' || order.paymentStatus === 'sebagian'
                  ? `DP / Sebagian (${formatRupiah(order.paidAmount || 0)})`
                  : 'Belum Bayar';

            return (
              <article
                key={order.orderNumber}
                className="overflow-hidden rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-4">
                  <div>
                    <p className="font-mono text-sm font-bold text-zinc-950 tabular-nums">
                      {order.orderNumber}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {formatDateTimeID(order.createdAt)} · {order.paymentMethod}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {!isPendingSync && order.paymentStatus && (
                      <span
                        className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                          order.paymentStatus === 'lunas'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : order.paymentStatus === 'dp' || order.paymentStatus === 'sebagian'
                              ? 'border-sky-200 bg-sky-50 text-sky-800'
                              : 'border-zinc-200 bg-zinc-50 text-zinc-700'
                        }`}
                      >
                        {paymentLabel}
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold ${style.bg} ${style.text} ${style.border}`}
                    >
                      {isPendingSync ? (
                        <Clock className="h-3.5 w-3.5" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      <span>{order.status}</span>
                    </span>
                  </div>
                </div>

                {isPendingSync && (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    <strong>Belum diterima server Admin:</strong>{' '}
                    {order.syncError ||
                      'Menunggu koneksi internet atau konfigurasi backend Admin agar otomatis tersinkronisasi tanpa duplikasi.'}
                  </div>
                )}

                {!isPendingSync && (latestHistory?.note || order.dueDate) && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-700">
                    {latestHistory?.note && (
                      <span>
                        <strong className="text-zinc-950">Update Admin:</strong> {latestHistory.note}
                      </span>
                    )}
                    {order.dueDate && (
                      <span className="font-mono text-[11px] font-semibold text-zinc-800">
                        Estimasi Selesai: {order.dueDate}
                      </span>
                    )}
                  </div>
                )}

                {/* 9-stage status tracker (read-only for customer) */}
                {!isCancelled && !isPendingSync && (
                  <div className="mt-4 overflow-x-auto pb-2 no-scrollbar">
                    <div className="flex min-w-[640px] items-center justify-between gap-1">
                      {ORDER_STATUS_SEQUENCE.map((stage, idx) => {
                        const completed = activeStageIdx >= idx;
                        return (
                          <div key={stage} className="flex flex-1 flex-col items-center text-center">
                            <div
                              className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
                                completed
                                  ? 'bg-zinc-950 text-white'
                                  : 'bg-zinc-200 text-zinc-500'
                              }`}
                            >
                              {idx + 1}
                            </div>
                            <span
                              className={`mt-1.5 text-[10px] leading-tight ${
                                completed ? 'font-semibold text-zinc-950' : 'text-zinc-400'
                              }`}
                            >
                              {stage}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <ul className="mt-4 space-y-2 text-sm">
                  {order.items.map((item, idx) => (
                    <li
                      key={`${order.orderNumber}-item-${idx}`}
                      className="flex items-center justify-between gap-3 text-zinc-700"
                    >
                      <span className="truncate">
                        {item.name} ({item.size}
                        {item.sleeve ? ` · ${item.sleeve}` : ''} · {item.color}) × {item.quantity}
                      </span>
                      <span className="font-mono text-xs font-semibold text-zinc-900 tabular-nums shrink-0">
                        {formatRupiah(item.lineTotal)}
                      </span>
                    </li>
                  ))}
                  {order.shippingFee > 0 && (
                    <li className="flex items-center justify-between gap-3 text-xs text-zinc-500">
                      <span>Ongkos Kirim ({order.shippingNote || 'Area Pengiriman'})</span>
                      <span className="font-mono font-semibold text-zinc-700 tabular-nums">
                        {formatRupiah(order.shippingFee)}
                      </span>
                    </li>
                  )}
                </ul>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4">
                  <div className="text-xs text-zinc-500">
                    Kirim ke: <strong className="text-zinc-800">{order.customer.fullName}</strong> (
                    {order.customer.phone})
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-zinc-500">Total Pembayaran </span>
                    <span className="font-mono text-base font-bold text-zinc-950 tabular-nums">
                      {formatRupiah(order.total)}
                    </span>
                    {typeof order.remainingAmount === 'number' &&
                      order.remainingAmount > 0 &&
                      order.paidAmount &&
                      order.paidAmount > 0 && (
                        <p className="font-mono text-[11px] font-semibold text-amber-700 tabular-nums">
                          Sisa Tagihan: {formatRupiah(order.remainingAmount)}
                        </p>
                      )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface FavoritesViewProps {
  products: Product[];
  favorites: string[];
  onToggleFavorite: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product, size?: string, selections?: SleeveSelection[]) => void;
  onQuickCheckout: (product: Product, size?: string, selections?: SleeveSelection[]) => void;
  onNavigate: (route: AppRoute) => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  products,
  favorites,
  onToggleFavorite,
  onSelectProduct,
  onQuickAdd,
  onQuickCheckout,
  onNavigate,
}) => {
  const favProducts = products.filter((p) => favorites.includes(p.id));

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-950">Daftar Favorit</h1>
        <p className="mt-1 text-sm text-zinc-600 tabular-nums">
          {favProducts.length} produk tersimpan di daftar favorit Anda.
        </p>
      </div>

      {favProducts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
          <Heart className="mx-auto h-10 w-10 text-zinc-400" />
          <h2 className="mt-3 text-xl font-bold text-zinc-950">Belum Ada Produk Favorit</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Ketuk ikon hati pada produk untuk menyimpannya di sini.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('produk')}
            className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-zinc-950 px-6 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            Jelajahi Produk
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {favProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              allProducts={products}
              isFavorite
              onToggleFavorite={onToggleFavorite}
              onSelect={onSelectProduct}
              onQuickAdd={onQuickAdd}
              onQuickCheckout={onQuickCheckout}
            />
          ))}
        </div>
      )}
    </div>
  );
};

interface AccountViewProps {
  profile: CustomerProfile | null;
  orders: Order[];
  activity: ActivityEntry[];
  onSaveProfile: (profile: CustomerProfile) => Promise<void>;
  onRegister: (payload: {
    fullName: string;
    phone: string;
    email: string;
    password: string;
    address: string;
  }) => Promise<{ ok: boolean; message: string }>;
  onLogin: (payload: { identifier: string; password: string }) => Promise<{
    ok: boolean;
    message: string;
  }>;
  onForgotPassword: (identifier: string) => Promise<{ ok: boolean; message: string }>;
  onSetPassword?: (newPassword: string) => Promise<{ ok: boolean; message: string }>;
  onLogout: () => void;
  onNavigate: (route: AppRoute) => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  profile,
  orders,
  activity,
  onSaveProfile,
  onRegister,
  onLogin,
  onForgotPassword,
  onSetPassword,
  onLogout,
  onNavigate,
}) => {
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'forgot'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [newPwd, setNewPwd] = useState('');
  const [confirmNewPwd, setConfirmNewPwd] = useState('');
  const [pwdBusy, setPwdBusy] = useState(false);

  // Edit profile form
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [telephone, setTelephone] = useState(profile?.telephone || '');
  const [email, setEmail] = useState(profile?.email || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [province, setProvince] = useState(profile?.province || 'Gorontalo');
  const [regency, setRegency] = useState(profile?.regency || 'Kabupaten Boalemo');
  const [district, setDistrict] = useState(profile?.district || '');
  const [village, setVillage] = useState(profile?.village || '');
  const [postalCode, setPostalCode] = useState(profile?.postalCode || '');

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setBusy(true);
    try {
      if (authTab === 'login') {
        const res = await onLogin({ identifier, password });
        setFeedback({ type: res.ok ? 'ok' : 'err', text: res.message });
      } else if (authTab === 'register') {
        const res = await onRegister({
          fullName: regName,
          phone: regPhone,
          email: regEmail,
          password,
          address: regAddress,
        });
        setFeedback({ type: res.ok ? 'ok' : 'err', text: res.message });
      } else {
        const res = await onForgotPassword(identifier);
        setFeedback({ type: res.ok ? 'ok' : 'err', text: res.message });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const updated: CustomerProfile = {
        customerId: profile?.customerId || `CUST-${phone.replace(/[^\d]/g, '') || Date.now()}`,
        fullName: fullName.trim(),
        phone: phone.trim(),
        telephone: telephone.trim() || phone.trim(),
        email: email.trim(),
        address: address.trim(),
        province,
        regency: regency.trim(),
        district: district.trim(),
        village: village.trim(),
        postalCode: postalCode.trim(),
        registeredAt: profile?.registeredAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isAuthenticated: profile?.isAuthenticated ?? false,
        isGuest: profile?.isGuest ?? true,
        syncedToAdmin: false,
      };
      await onSaveProfile(updated);
      setFeedback({
        type: 'ok',
        text: 'Profil dan alamat berhasil disimpan permanen di perangkat (serta dikirim ke server Admin bila terhubung).',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-950">Akun Saya</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Kelola profil pelanggan, alamat pengiriman, dan riwayat transaksi Anda.
          </p>
        </div>
        {profile?.isAuthenticated && (
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 text-xs font-semibold text-zinc-900 hover:bg-zinc-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Keluar</span>
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`rounded-xl border p-3.5 text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Login / Register / Forgot Password */}
        {!profile?.isAuthenticated && (
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
            <div className="flex gap-1 rounded-xl bg-zinc-100 p-1">
              {(
                [
                  { id: 'login', label: 'Masuk' },
                  { id: 'register', label: 'Daftar' },
                  { id: 'forgot', label: 'Lupa Sandi' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setAuthTab(t.id);
                    setFeedback(null);
                  }}
                  className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                    authTab === t.id
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleAuthSubmit} className="mt-5 space-y-3.5">
              {authTab === 'register' && (
                <>
                  <input
                    required
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Nama Lengkap"
                    className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                  />
                  <input
                    required
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="Nomor WhatsApp (08xxxxxxxxxx)"
                    className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                  />
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="Email (opsional)"
                    className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                  />
                  <textarea
                    rows={2}
                    value={regAddress}
                    onChange={(e) => setRegAddress(e.target.value)}
                    placeholder="Alamat lengkap"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                  />
                </>
              )}

              {authTab !== 'register' && (
                <input
                  required
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Nomor WhatsApp atau Email"
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                />
              )}

              {authTab !== 'forgot' && (
                <input
                  required
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Kata sandi (min. 6 karakter)"
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                />
              )}

              <button
                type="submit"
                disabled={busy}
                className="min-h-[46px] w-full rounded-xl bg-zinc-950 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
              >
                {busy
                  ? 'Memproses...'
                  : authTab === 'login'
                    ? 'Masuk ke Akun'
                    : authTab === 'register'
                      ? 'Daftar Akun Pelanggan'
                      : 'Kirim Permintaan Reset'}
              </button>
            </form>
            <p className="mt-3 text-xs text-zinc-500">
              Anda juga tetap dapat mengisi profil pengiriman di samping untuk checkout cepat
              sebagai tamu.
            </p>
          </section>
        )}

        {/* Profile & Address Editor */}
        <section
          className={`rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 ${
            profile?.isAuthenticated ? 'lg:col-span-2' : ''
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-zinc-950">Profil & Alamat Tersimpan</h2>
              <p className="text-xs text-zinc-500">
                Digunakan otomatis saat Anda melakukan checkout.
              </p>
            </div>
          </div>

          <form onSubmit={handleProfileSave} className="mt-5 space-y-3.5">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <input
                required
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nama lengkap"
                className="h-11 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none sm:col-span-2"
              />
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Nomor WhatsApp"
                className="h-11 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
              />
              <input
                required
                type="tel"
                value={telephone}
                onChange={(e) => setTelephone(e.target.value)}
                placeholder="Nomor Telepon"
                className="h-11 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
              />
            </div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (opsional)"
              className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
            />
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Alamat lengkap pengiriman"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
            />
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <select
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                className="h-11 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm"
              >
                {INDONESIAN_PROVINCES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={regency}
                onChange={(e) => setRegency(e.target.value)}
                placeholder="Kabupaten/Kota"
                className="h-11 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="Kecamatan"
                className="h-11 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm"
              />
              <input
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="Desa/Kelurahan"
                className="h-11 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm"
              />
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="Kode Pos"
                className="h-11 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 font-mono text-sm tabular-nums"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[46px] w-full rounded-xl bg-zinc-950 px-5 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
            >
              Simpan Profil & Alamat
            </button>
          </form>
        </section>
      </div>

      {/* Create / Reset Password Without Old Password (Authenticated Users) */}
      {profile?.isAuthenticated && onSetPassword && (
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-100 text-zinc-900">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-zinc-950">Buat / Ubah Password Baru</h2>
              <p className="text-xs text-zinc-500">
                Langsung atur password baru untuk akun Anda tanpa perlu memasukkan password lama.
              </p>
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setFeedback(null);
              if (newPwd.length < 6) {
                setFeedback({ type: 'err', text: 'Password baru wajib minimal 6 karakter.' });
                return;
              }
              if (newPwd !== confirmNewPwd) {
                setFeedback({ type: 'err', text: 'Konfirmasi password baru tidak sama.' });
                return;
              }
              setPwdBusy(true);
              try {
                const res = await onSetPassword(newPwd);
                setFeedback({ type: res.ok ? 'ok' : 'err', text: res.message });
                if (res.ok) {
                  setNewPwd('');
                  setConfirmNewPwd('');
                }
              } finally {
                setPwdBusy(false);
              }
            }}
            className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              placeholder="Password baru (min. 6 karakter)"
              className="h-11 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmNewPwd}
              onChange={(e) => setConfirmNewPwd(e.target.value)}
              placeholder="Ulangi password baru"
              className="h-11 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={pwdBusy}
              className="min-h-[44px] rounded-xl bg-zinc-950 px-5 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60 whitespace-nowrap"
            >
              {pwdBusy ? 'Menyimpan...' : 'Simpan Password Baru'}
            </button>
          </form>
        </section>
      )}

      {/* Transaction History & Local Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-zinc-950">Ringkasan Transaksi</h2>
            <button
              type="button"
              onClick={() => onNavigate('pesanan')}
              className="text-xs font-semibold text-zinc-700 hover:text-zinc-950"
            >
              Semua →
            </button>
          </div>
          {orders.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-500">Belum ada riwayat transaksi tersimpan.</p>
          ) : (
            <ul className="mt-4 space-y-2.5 divide-y divide-zinc-100 text-sm">
              {orders.slice(0, 5).map((o) => (
                <li key={o.orderNumber} className="flex items-center justify-between pt-2.5 first:pt-0">
                  <div>
                    <p className="font-mono text-xs font-semibold text-zinc-950 tabular-nums">
                      {o.orderNumber}
                    </p>
                    <p className="text-xs text-zinc-500">{o.status}</p>
                  </div>
                  <span className="font-mono text-xs font-bold text-zinc-950 tabular-nums">
                    {formatRupiah(o.total)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
          <h2 className="text-xl font-bold text-zinc-950">Riwayat Aktivitas Lokal</h2>
          {activity.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-500">Belum ada aktivitas tercatat.</p>
          ) : (
            <ul className="mt-4 max-h-56 space-y-2.5 overflow-y-auto pr-1 text-xs">
              {activity.slice(0, 12).map((entry) => (
                <li key={entry.id} className="border-b border-zinc-100 pb-2 last:border-0">
                  <p className="font-semibold text-zinc-900">{entry.action}</p>
                  <p className="text-zinc-600">{entry.detail}</p>
                  <p className="mt-0.5 text-[11px] text-zinc-400">
                    {formatDateTimeID(entry.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

interface NotificationsViewProps {
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onRefresh: () => void;
  onOpenOrders?: () => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications,
  onMarkAllRead,
  onRefresh,
  onOpenOrders,
}) => {
  const [notifPerm, setNotifPerm] = useState<string>(() =>
    typeof window !== 'undefined' && typeof Notification !== 'undefined'
      ? Notification.permission
      : 'unsupported'
  );

  const handleEnableDeviceNotif = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const res = await Notification.requestPermission();
      setNotifPerm(res);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-950">Notifikasi</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-zinc-600">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Pemberitahuan pesanan, info selesai produksi, dan update status otomatis dari Admin.</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {notifPerm === 'default' && (
            <button
              type="button"
              onClick={() => void handleEnableDeviceNotif()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              <Bell className="h-3.5 w-3.5" />
              <span>Aktifkan Notifikasi HP / Laptop</span>
            </button>
          )}
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 text-xs font-semibold text-zinc-900 hover:bg-zinc-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Segarkan</span>
          </button>
          {notifications.some((n) => !n.read) && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex min-h-[38px] items-center rounded-xl bg-zinc-950 px-3.5 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              Tandai Dibaca
            </button>
          )}
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
          <Bell className="mx-auto h-10 w-10 text-zinc-400" />
          <h2 className="mt-3 text-xl font-bold text-zinc-950">Belum Ada Notifikasi</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Notifikasi pesanan dan update status produksi dari Admin akan masuk otomatis ke sini.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <article
              key={n.id}
              className={`rounded-2xl border p-4 transition ${
                n.read ? 'border-zinc-200 bg-white' : 'border-zinc-950 bg-zinc-50 shadow-sm'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-zinc-950">{n.title}</h3>
                    {n.source === 'server' && (
                      <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                        Resmi Admin
                      </span>
                    )}
                    {n.orderNumber && (
                      <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-700">
                        {n.orderNumber}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-zinc-600">{n.message}</p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-zinc-400">
                      {formatDateTimeID(n.createdAt)} ·{' '}
                      {n.source === 'server' ? 'Server Admin CONSPIRACY' : 'Sinkronisasi Status'}
                    </p>
                    {n.orderNumber && onOpenOrders && (
                      <button
                        type="button"
                        onClick={onOpenOrders}
                        className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-900 hover:bg-zinc-100"
                      >
                        Lihat Pesanan →
                      </button>
                    )}
                  </div>
                </div>
                {!n.read && (
                  <span className="rounded-md bg-zinc-950 px-2 py-0.5 text-[10px] font-semibold text-white shrink-0">
                    Baru
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

interface AboutViewProps {
  integrationStatus: IntegrationStatus | null;
  onCheckIntegration: () => void;
  checking: boolean;
}

export const AboutView: React.FC<AboutViewProps> = ({
  integrationStatus,
  onCheckIntegration,
  checking,
}) => {
  return (
    <div className="space-y-6 pb-8">
      <section className="overflow-hidden rounded-3xl bg-zinc-950 text-white">
        <div className="grid grid-cols-1 lg:grid-cols-2 lg:items-stretch">
          <div className="p-6 sm:p-10 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3.5">
                <ConspiracyLogo size="lg" className="ring-1 ring-white/20" />
                <div>
                  <h1 className="text-2xl font-bold tracking-wide sm:text-3xl">
                    {STORE_INFO.appName}
                  </h1>
                  <p className="text-xs tracking-[0.2em] text-zinc-400">
                    {STORE_INFO.brandName}
                  </p>
                </div>
              </div>
              <p className="mt-6 text-sm leading-relaxed text-zinc-300">
                CONSPIRACY SCREEN PRINTING menyediakan berbagai produk kaos dan layanan sablon
                dengan mengutamakan kualitas, kreativitas, dan kepuasan pelanggan.
              </p>
              <dl className="mt-6 space-y-3 text-sm">
                <div className="flex items-start gap-2.5">
                  <User className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                  <div>
                    <dt className="text-xs text-zinc-400">Pemilik</dt>
                    <dd className="font-semibold text-white">{STORE_INFO.ownerName}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                  <div>
                    <dt className="text-xs text-zinc-400">Alamat Toko</dt>
                    <dd className="text-zinc-200">
                      {STORE_INFO.address} {STORE_INFO.postalCode}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                  <div>
                    <dt className="text-xs text-zinc-400">WhatsApp Resmi</dt>
                    <dd className="font-mono font-semibold text-white">
                      {STORE_INFO.whatsappDisplay}
                    </dd>
                  </div>
                </div>
              </dl>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#25d366] px-5 text-sm font-semibold text-zinc-950 transition hover:bg-[#34e075]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Chat WhatsApp</span>
              </a>
              <PWAInstallButton variant="card" />
            </div>
          </div>

          <div className="min-h-[260px] bg-zinc-900">
            <img
              src={STORE_INFO.showcaseBannerSrc}
              alt="Koleksi kaos katun CONSPIRACY"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Transparent Admin Integration Readiness Panel (Read-Only Info, NOT an Admin Dashboard) */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                integrationStatus?.connected
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-zinc-950">Status Integrasi Sistem Admin</h2>
              <p className="mt-0.5 text-sm text-zinc-600">
                {integrationStatus?.connected
                  ? `Terhubung ke database Admin (${integrationStatus.adminBaseUrlHost}).`
                  : 'Menunggu konfigurasi variabel server untuk menghubungkan backend Admin yang sudah ada.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCheckIntegration}
            disabled={checking}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 text-xs font-semibold text-zinc-900 hover:bg-zinc-100"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
            <span>Periksa Ulang</span>
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
          <div className="rounded-xl bg-zinc-50 p-4 space-y-1.5">
            <p className="font-semibold text-zinc-900">Aplikasi Admin Terpisah (Tidak Diubah)</p>
            <a
              href={STORE_INFO.adminPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-zinc-700 hover:text-zinc-950 hover:underline break-all"
            >
              <span>{STORE_INFO.adminPortalUrl}</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
            <p className="pt-1 text-zinc-500">
              Seluruh pengelolaan produk, stok, harga, dan status pesanan tetap dilakukan hanya di
              aplikasi Admin tersebut.
            </p>
          </div>

          <div className="rounded-xl bg-zinc-50 p-4 space-y-1.5">
            <p className="font-semibold text-zinc-900">Database Firestore Admin Terdeteksi</p>
            <p className="font-mono text-zinc-700 break-all">
              Proyek: {integrationStatus?.firestoreProjectId || 'vertical-ally-wdrm3'}
            </p>
            <p className="font-mono text-zinc-700 break-all">
              DB: {integrationStatus?.firestoreDatabaseId || 'ai-studio-61b46fbc-f8fa-453a-bcdf-7ad59330221f'}
            </p>
            <p className="pt-1 text-zinc-500">
              Mode aktif: <span className="font-semibold uppercase">{integrationStatus?.mode || 'firestore'}</span>. Kredensial tetap aman di sisi server.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
