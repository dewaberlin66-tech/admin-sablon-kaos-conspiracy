import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  MessageCircle,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
  Truck,
  WifiOff,
} from 'lucide-react';
import {
  calculateShippingByArea,
  formatRupiah,
  getAvailableSleeves,
  getDisplaySizes,
  getWhatsAppUrl,
  INDONESIAN_PROVINCES,
  PAYMENT_METHODS,
  SHIPPING_DISTRICT_SUGGESTIONS,
  type ShippingQuote,
  WONOSARI_VILLAGE_SUGGESTIONS,
} from '../lib/constants';
import type {
  AppRoute,
  CartItem,
  CustomerProfile,
  Order,
  Product,
  SleeveType,
} from '../types';
import { ProductImage } from './StorefrontViews';

interface CartViewProps {
  items: CartItem[];
  products: Product[];
  defaultProvince: string;
  onUpdateQty: (key: string, quantity: number) => void;
  onUpdateVariant: (key: string, size: string, color: string, sleeve?: SleeveType) => void;
  onRemoveItem: (key: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export const CartView: React.FC<CartViewProps> = ({
  items,
  products,
  onUpdateQty,
  onUpdateVariant,
  onRemoveItem,
  onNavigate,
}) => {
  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const discount = items.reduce(
      (sum, item) =>
        sum + (item.discountPrice !== null ? (item.price - item.discountPrice) * item.quantity : 0),
      0
    );
    const netSubtotal = Math.max(0, subtotal - discount);
    return {
      subtotal,
      discount,
      netSubtotal,
    };
  }, [items]);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500">
          <ShoppingCart className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-zinc-950">Keranjang Belanja Kosong</h1>
        <p className="mt-2 max-w-md text-sm text-zinc-600">
          Tambahkan produk pilihan Anda ke keranjang. Isi keranjang tersimpan permanen di perangkat
          meskipun aplikasi ditutup atau koneksi terputus.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('produk')}
          className="mt-6 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-zinc-950 px-6 text-sm font-semibold text-white hover:bg-zinc-800"
        >
          <span>Lihat Katalog Produk</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-950">Keranjang Belanja</h1>
        <p className="mt-1 text-sm text-zinc-600 tabular-nums">
          {items.reduce((s, i) => s + i.quantity, 0)} item tersimpan permanen di perangkat ini.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
        <div className="space-y-4 lg:col-span-2">
          {items.map((item) => {
            const productRef = products.find((p) => p.id === item.productId);
            const effectiveUnit = item.discountPrice ?? item.price;
            const rawSizes = productRef ? getDisplaySizes(productRef) : [item.size];
            const sizeChoices = rawSizes.includes(item.size) ? rawSizes : [item.size, ...rawSizes];
            const colorChoices = productRef?.colors.length ? productRef.colors : [item.color];
            const sleeveChoices = productRef
              ? getAvailableSleeves(productRef)
              : item.sleeve
                ? [item.sleeve]
                : [];
            const effectiveSleeveChoices =
              item.sleeve && !sleeveChoices.includes(item.sleeve)
                ? [item.sleeve, ...sleeveChoices]
                : sleeveChoices;
            const showSleeveSelect = effectiveSleeveChoices.length > 0;

            return (
              <div
                key={item.key}
                className="flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-white p-4 sm:flex-row"
              >
                <div className="h-28 w-full shrink-0 overflow-hidden rounded-xl bg-zinc-100 sm:w-28">
                  <ProductImage src={item.imageUrl} alt={item.name} className="h-full w-full" />
                </div>

                <div className="flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-zinc-500">{item.category}</p>
                      <h3 className="text-base font-semibold text-zinc-950 leading-snug">
                        {item.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.key)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition hover:bg-red-50 hover:text-red-600"
                      aria-label={`Hapus ${item.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <select
                      aria-label={`Ukuran ${item.name}`}
                      value={item.size}
                      onChange={(e) =>
                        onUpdateVariant(item.key, e.target.value, item.color, item.sleeve)
                      }
                      className="h-8 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-800"
                    >
                      {sizeChoices.map((s) => (
                        <option key={s} value={s}>
                          Ukuran: {s}
                        </option>
                      ))}
                    </select>
                    {showSleeveSelect && (
                      <select
                        aria-label={`Lengan ${item.name}`}
                        value={item.sleeve || effectiveSleeveChoices[0]}
                        onChange={(e) =>
                          onUpdateVariant(
                            item.key,
                            item.size,
                            item.color,
                            e.target.value as SleeveType
                          )
                        }
                        className="h-8 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-800"
                      >
                        {effectiveSleeveChoices.map((sl) => (
                          <option key={sl} value={sl}>
                            {sl}
                          </option>
                        ))}
                      </select>
                    )}
                    <select
                      aria-label={`Warna ${item.name}`}
                      value={item.color}
                      onChange={(e) =>
                        onUpdateVariant(item.key, item.size, e.target.value, item.sleeve)
                      }
                      className="h-8 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-800"
                    >
                      {colorChoices.map((c) => (
                        <option key={c} value={c}>
                          Warna: {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
                    <div>
                      {item.discountPrice !== null && (
                        <p className="font-mono text-xs text-zinc-400 line-through tabular-nums">
                          {formatRupiah(item.price)}
                        </p>
                      )}
                      <p className="font-mono text-sm font-semibold text-zinc-950 tabular-nums">
                        {formatRupiah(effectiveUnit * item.quantity)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl border border-zinc-200 p-1">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.key, Math.max(1, item.quantity - 1))}
                        className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-zinc-100"
                        aria-label="Kurangi jumlah"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQty(item.key, Math.min(Math.max(1, item.maxStock), item.quantity + 1))
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-zinc-100"
                        aria-label="Tambah jumlah"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary Card */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 lg:sticky lg:top-24">
          <h2 className="text-xl font-bold text-zinc-950">Ringkasan Belanja</h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between text-zinc-600">
              <dt>Subtotal</dt>
              <dd className="font-mono tabular-nums text-zinc-900">{formatRupiah(totals.subtotal)}</dd>
            </div>
            {totals.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Diskon Promo</dt>
                <dd className="font-mono tabular-nums">- {formatRupiah(totals.discount)}</dd>
              </div>
            )}
            <div className="border-t border-zinc-200 pt-3 flex justify-between text-base font-bold text-zinc-950">
              <dt>Total Produk</dt>
              <dd className="font-mono tabular-nums">{formatRupiah(totals.netSubtotal)}</dd>
            </div>
          </dl>
          <p className="mt-2 text-xs text-zinc-500">
            Cek dan tambahkan ongkos kirim sesuai Kecamatan & Desa di halaman Checkout.
          </p>

          <button
            type="button"
            onClick={() => onNavigate('checkout')}
            className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-5 text-sm font-semibold text-white transition hover:bg-zinc-800 active:scale-[0.98]"
          >
            <span>Lanjut ke Checkout</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

interface CheckoutViewProps {
  items: CartItem[];
  profile: CustomerProfile | null;
  isOnline: boolean;
  onBack: () => void;
  onPlaceOrder: (formData: {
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
  }) => Promise<Order>;
  onGoToOrders: () => void;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  items,
  profile,
  isOnline,
  onBack,
  onPlaceOrder,
  onGoToOrders,
}) => {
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
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0].id);
  const [notes, setNotes] = useState('');

  // Cek Ongkir & +Ongkir state
  const [shippingQuote, setShippingQuote] = useState<ShippingQuote | null>(null);
  const [includeShipping, setIncludeShipping] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState<Order | null>(null);

  const appliedShippingFee =
    includeShipping && shippingQuote && shippingQuote.fee !== null ? shippingQuote.fee : 0;

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const discount = items.reduce(
      (sum, item) =>
        sum + (item.discountPrice !== null ? (item.price - item.discountPrice) * item.quantity : 0),
      0
    );
    const netSubtotal = Math.max(0, subtotal - discount);
    return {
      subtotal,
      discount,
      netSubtotal,
      total: netSubtotal + appliedShippingFee,
    };
  }, [items, appliedShippingFee]);

  const handleCheckShipping = () => {
    const quote = calculateShippingByArea(district, village);
    setShippingQuote(quote);
    if (quote.fee === null) {
      setIncludeShipping(false);
    }
  };

  const handleToggleAddShipping = () => {
    const quote = calculateShippingByArea(district, village);
    setShippingQuote(quote);
    if (quote.fee === null) {
      setIncludeShipping(false);
      return;
    }
    setIncludeShipping((prev) => !prev);
  };

  // Keep quote fresh when customer edits district/village
  const handleDistrictChange = (val: string) => {
    setDistrict(val);
    if (shippingQuote || includeShipping) {
      const next = calculateShippingByArea(val, village);
      setShippingQuote(next);
      if (next.fee === null) setIncludeShipping(false);
    }
  };

  const handleVillageChange = (val: string) => {
    setVillage(val);
    if (shippingQuote || includeShipping) {
      const next = calculateShippingByArea(district, val);
      setShippingQuote(next);
      if (next.fee === null) setIncludeShipping(false);
    }
  };

  if (submittedOrder) {
    const isConfirmedByServer = submittedOrder.syncState === 'synced';

    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-zinc-200 bg-white p-6 text-center sm:p-10">
        <div
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
            isConfirmedByServer ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
          }`}
        >
          {isConfirmedByServer ? (
            <CheckCircle2 className="h-9 w-9" />
          ) : (
            <Clock className="h-9 w-9" />
          )}
        </div>

        <h1 className="mt-5 text-2xl font-bold text-zinc-950 sm:text-3xl">
          {isConfirmedByServer ? 'Pesanan Diterima Sistem Admin' : 'MENUNGGU SINKRONISASI'}
        </h1>

        <div className="mt-5 rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-amber-300 via-yellow-300 to-lime-300 px-5 py-4 shadow-md">
          <p className="text-lg font-extrabold leading-snug tracking-wide text-zinc-950 sm:text-xl">
            TERIMA KASIH SUDAH ORDER, TUNGGU KONFIRMASI ADMIN YA 😊
          </p>
        </div>

        <p className="mt-4 font-mono text-sm font-semibold text-zinc-800 tabular-nums">
          Nomor Pesanan: {submittedOrder.orderNumber}
        </p>

        <p className="mt-3 text-sm leading-relaxed text-zinc-600">
          {isConfirmedByServer
            ? 'Pesanan Anda telah divalidasi server dan tercatat di database Admin CONSPIRACY. Pantau perubahan status pesanan melalui menu Pesanan Saya.'
            : submittedOrder.syncError ||
              'Pesanan disimpan aman dalam antrean lokal perangkat Anda. Data akan dikirim otomatis ke database Admin begitu koneksi kembali tersedia.'}
        </p>

        <div className="mt-6 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-left text-sm">
          <div className="flex justify-between">
            <span className="text-zinc-500">Status</span>
            <span
              className={`font-semibold ${
                isConfirmedByServer ? 'text-emerald-700' : 'text-amber-800'
              }`}
            >
              {submittedOrder.status}
            </span>
          </div>
          <div className="mt-2 flex justify-between">
            <span className="text-zinc-500">Metode Pembayaran</span>
            <span className="font-medium text-zinc-900">{submittedOrder.paymentMethod}</span>
          </div>
          <div className="mt-2 flex justify-between border-t border-zinc-200 pt-2">
            <span className="font-semibold text-zinc-900">Total Pembayaran</span>
            <span className="font-mono font-bold text-zinc-950 tabular-nums">
              {formatRupiah(submittedOrder.total)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onGoToOrders}
          className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-zinc-950 px-6 text-sm font-semibold text-white hover:bg-zinc-800"
        >
          Lihat Pesanan Saya
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!fullName.trim() || !phone.trim() || !telephone.trim() || !address.trim()) {
      setErrorMsg(
        'Nama lengkap, Nomor WhatsApp, Nomor Telepon, dan alamat lengkap wajib diisi.'
      );
      return;
    }
    if (items.length === 0) {
      setErrorMsg('Keranjang belanja kosong.');
      return;
    }

    const latestQuote = calculateShippingByArea(district, village);
    const feeToApply =
      includeShipping && latestQuote.fee !== null ? latestQuote.fee : 0;

    setSubmitting(true);
    try {
      const order = await onPlaceOrder({
        fullName: fullName.trim(),
        phone: phone.trim(),
        telephone: telephone.trim(),
        email: email.trim(),
        address: address.trim(),
        province: province.trim(),
        regency: regency.trim(),
        district: district.trim(),
        village: village.trim(),
        postalCode: postalCode.trim(),
        paymentMethod,
        notes: notes.trim(),
        includeShipping,
        shippingFee: feeToApply,
        shippingNote: latestQuote.note,
      });
      setSubmittedOrder(order);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Terjadi kesalahan saat memproses pesanan.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-10">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-100"
          aria-label="Kembali ke keranjang"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-950">Checkout Pemesanan</h1>
          <p className="text-xs text-zinc-500">
            {profile?.isAuthenticated
              ? `Masuk sebagai ${profile.fullName}`
              : 'Checkout sebagai Tamu atau masuk akun pelanggan'}
          </p>
        </div>
      </div>

      {!isOnline && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-semibold">Anda Sedang Offline</p>
            <p className="mt-0.5 text-xs text-amber-900">
              Pesanan tetap disimpan dengan status <strong>MENUNGGU SINKRONISASI</strong> dan
              otomatis dikirim ke server Admin begitu koneksi internet kembali normal.
            </p>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-4">
            <h2 className="text-xl font-bold text-zinc-950">Data Pelanggan & Pengiriman</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                  Nama Lengkap *
                </label>
                <input
                  required
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama penerima"
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                  Nomor WhatsApp *
                </label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                  Nomor Telepon *
                </label>
                <input
                  required
                  type="tel"
                  value={telephone}
                  onChange={(e) => setTelephone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Email (Opsional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@contoh.com"
                className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Alamat Lengkap *
              </label>
              <textarea
                required
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Nama jalan, nomor rumah, RT/RW, patokan"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700">Provinsi</label>
                <select
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                >
                  {INDONESIAN_PROVINCES.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                  Kabupaten / Kota
                </label>
                <input
                  type="text"
                  value={regency}
                  onChange={(e) => setRegency(e.target.value)}
                  placeholder="Contoh: Kabupaten Boalemo"
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700">Kecamatan</label>
                <input
                  type="text"
                  list="conspiracy-districts"
                  value={district}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  placeholder="Contoh: Wonosari"
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                />
                <datalist id="conspiracy-districts">
                  {SHIPPING_DISTRICT_SUGGESTIONS.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                  Desa / Kelurahan
                </label>
                <input
                  type="text"
                  list="conspiracy-villages"
                  value={village}
                  onChange={(e) => handleVillageChange(e.target.value)}
                  placeholder="Contoh: Tri Rukun"
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                />
                <datalist id="conspiracy-villages">
                  {WONOSARI_VILLAGE_SUGGESTIONS.map((v) => (
                    <option key={v} value={v} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700">Kode Pos</label>
                <input
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="96262"
                  maxLength={10}
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 font-mono text-sm tabular-nums focus:border-zinc-950 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Tombol Cek Ongkir & +Ongkir tepat di atas Catatan Pesanan */}
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCheckShipping}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-zinc-950 bg-white px-4 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-100 active:scale-[0.98]"
                >
                  <Truck className="h-4 w-4" />
                  <span>Cek Ongkir</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleAddShipping}
                  className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition active:scale-[0.98] ${
                    includeShipping && shippingQuote?.fee !== null
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-zinc-950 text-white hover:bg-zinc-800'
                  }`}
                >
                  {includeShipping && shippingQuote?.fee !== null ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Ongkir Ditambahkan</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      <span>+Ongkir</span>
                    </>
                  )}
                </button>
              </div>

              {shippingQuote && (
                <div
                  className={`rounded-xl border p-3 text-xs ${
                    shippingQuote.requiresAdminContact
                      ? 'border-amber-200 bg-amber-50 text-amber-950'
                      : shippingQuote.isFree
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                        : 'border-zinc-200 bg-white text-zinc-900'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold">{shippingQuote.label}</p>
                      <p className="mt-0.5 text-[11px] opacity-85">{shippingQuote.note}</p>
                    </div>
                    {shippingQuote.requiresAdminContact && (
                      <a
                        href={getWhatsAppUrl(
                          `Halo Admin CONSPIRACY, saya ingin cek ongkir ke Kecamatan ${district || '-'}, Desa ${village || '-'}.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#25d366] px-3 py-1.5 text-[11px] font-semibold text-zinc-950 hover:bg-[#34e075]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Hubungi Admin</span>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Catatan Pesanan (Opsional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan sablon, ukuran khusus, atau instruksi kurir"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
              />
            </div>
          </section>

          <section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
            <h2 className="text-xl font-bold text-zinc-950">Metode Pembayaran</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {PAYMENT_METHODS.map((pm) => {
                const active = paymentMethod === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      active
                        ? 'border-zinc-950 bg-zinc-950 text-white'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-900 hover:border-zinc-400'
                    }`}
                  >
                    <p className="text-sm font-semibold">{pm.label}</p>
                    <p className={`mt-1 text-xs ${active ? 'text-zinc-300' : 'text-zinc-500'}`}>
                      {pm.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Ringkasan Pesanan (tanpa baris Ongkos Kirim) */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 lg:sticky lg:top-24">
          <h2 className="text-xl font-bold text-zinc-950">Ringkasan Pesanan</h2>
          <ul className="mt-4 space-y-3 divide-y divide-zinc-100">
            {items.map((item) => (
              <li key={item.key} className="flex gap-3 pt-3 first:pt-0">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                  <ProductImage src={item.imageUrl} alt={item.name} className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-zinc-950 truncate">{item.name}</p>
                  <p className="text-xs text-zinc-500">
                    {item.size}
                    {item.sleeve ? ` · ${item.sleeve}` : ''} · {item.color} · {item.quantity} pcs
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-semibold text-zinc-900 tabular-nums">
                    {formatRupiah((item.discountPrice ?? item.price) * item.quantity)}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <dl className="mt-5 space-y-2 border-t border-zinc-200 pt-4 text-sm">
            <div className="flex justify-between text-zinc-600">
              <dt>Subtotal</dt>
              <dd className="font-mono tabular-nums">{formatRupiah(totals.subtotal)}</dd>
            </div>
            {totals.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Diskon</dt>
                <dd className="font-mono tabular-nums">- {formatRupiah(totals.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-zinc-200 pt-3 text-base font-bold text-zinc-950">
              <dt>Total</dt>
              <dd className="font-mono tabular-nums">{formatRupiah(totals.total)}</dd>
            </div>
          </dl>

          {includeShipping && shippingQuote && shippingQuote.fee !== null && (
            <p className="mt-1.5 text-right text-[11px] font-medium text-emerald-700">
              {shippingQuote.isFree
                ? 'Sudah termasuk gratis ongkir'
                : `Sudah termasuk ongkir ${formatRupiah(shippingQuote.fee)}`}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-zinc-950 px-5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60"
          >
            {submitting ? 'Memvalidasi & Mengirim...' : 'Konfirmasi Pemesanan'}
          </button>
          <p className="mt-2.5 text-center text-[11px] text-zinc-500">
            Nomor pesanan otomatis & unik dibuat saat konfirmasi. Validasi akhir dilakukan oleh
            server Admin.
          </p>
        </div>
      </div>
    </form>
  );
};
