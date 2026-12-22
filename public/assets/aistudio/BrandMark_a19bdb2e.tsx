import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  MessageCircle,
  RefreshCw,
  Share,
  Upload,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  ADMIN_FIREBASE_INFO,
  getWhatsAppUrl,
  parseInlineSizesAndPrices,
  parsePriceNumber,
  STORE_INFO,
} from '../lib/constants';
import type { IntegrationStatus, Product } from '../types';

export const ConspiracyLogo: React.FC<{
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}> = ({ size = 'md', className = '' }) => {
  const [src, setSrc] = useState<string>(STORE_INFO.logoSrc);
  const [failed, setFailed] = useState(false);

  const dims =
    size === 'sm'
      ? 'h-9 w-9 rounded-lg'
      : size === 'lg'
        ? 'h-16 w-16 rounded-2xl'
        : size === 'xl'
          ? 'h-28 w-28 rounded-3xl'
          : 'h-11 w-11 rounded-xl';

  if (failed) {
    return (
      <div
        className={`${dims} ${className} flex shrink-0 items-center justify-center bg-black text-white shadow-sm`}
        aria-label={STORE_INFO.brandName}
      >
        <span className="font-display-heading text-lg font-bold tracking-wider">C</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`Logo ${STORE_INFO.brandName}`}
      referrerPolicy="no-referrer"
      onError={() => {
        if (src !== STORE_INFO.logoFallbackSrc) {
          setSrc(STORE_INFO.logoFallbackSrc);
        } else {
          setFailed(true);
        }
      }}
      className={`${dims} ${className} shrink-0 bg-black object-contain shadow-sm`}
    />
  );
};

export const SplashScreen: React.FC<{ visible: boolean }> = ({ visible }) => {
  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black px-6 text-white transition-opacity duration-300"
      role="status"
      aria-label="Memuat Toko Sablon Kaos CONSPIRACY"
    >
      <div className="splash-logo-pop flex flex-col items-center text-center">
        <ConspiracyLogo size="xl" className="ring-1 ring-white/10 shadow-2xl" />
        <p className="mt-4 text-xs tracking-[0.28em] text-zinc-400">
          SCREEN PRINTING
        </p>
        <div className="mt-7 h-1 w-40 overflow-hidden rounded-full bg-zinc-900">
          <div className="splash-bar h-full w-1/2 rounded-full bg-white" />
        </div>
        <p className="mt-3 text-xs text-zinc-500">Menyiapkan katalog & mode offline...</p>
      </div>
    </div>
  );
};

export const PWAInstallButton: React.FC<{
  variant?: 'header' | 'card';
}> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          variant === 'card'
            ? 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 shadow-sm transition hover:bg-zinc-200 active:scale-[0.98] whitespace-nowrap shrink-0'
            : 'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-zinc-800 active:scale-[0.98] whitespace-nowrap shrink-0'
        }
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
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'card'
              ? 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-100 whitespace-nowrap shrink-0'
              : 'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-900 transition hover:bg-zinc-100 whitespace-nowrap shrink-0'
          }
        >
          <Share className="h-3.5 w-3.5" />
          <span>Instal iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-zinc-900 shadow-2xl">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-xl font-bold text-zinc-950">Instal di iPhone / iPad</h3>
                  <p className="mt-1 text-xs text-zinc-500">{STORE_INFO.appName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100"
                  aria-label="Tutup panduan instalasi"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm text-zinc-700">
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-xs font-semibold text-white">
                    1
                  </span>
                  <span>
                    Ketuk ikon <strong>Bagikan (Share)</strong> pada bilah navigasi Safari.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-xs font-semibold text-white">
                    2
                  </span>
                  <span>
                    Gulir ke bawah lalu pilih <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-xs font-semibold text-white">
                    3
                  </span>
                  <span>
                    Ketuk <strong>Tambah</strong>. Logo resmi CONSPIRACY akan tampil sebagai ikon aplikasi.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full rounded-xl bg-zinc-950 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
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

// Sleek, calm connection & catalog import panel (replaces scary error banner)
export const IntegrationNotice: React.FC<{
  status: IntegrationStatus | null;
  onRefresh: () => void;
  refreshing: boolean;
  onImportProducts?: (products: Product[]) => void;
  compact?: boolean;
}> = ({ status, onRefresh, refreshing, onImportProducts, compact = false }) => {
  const [showSolution, setShowSolution] = useState(false);
  const [copied, setCopied] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (status?.connected) return null;

  const handleCopyRules = async () => {
    try {
      await navigator.clipboard.writeText(ADMIN_FIREBASE_INFO.suggestedRulesSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImportProducts) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const rawList = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && 'products' in parsed && Array.isArray((parsed as { products: unknown }).products)
          ? (parsed as { products: unknown[] }).products
          : [];

      const normalized: Product[] = rawList
        .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object')
        .map((r, idx) => {
          const baseRaw = parsePriceNumber(r.sellPrice ?? r.price ?? r.harga ?? 0) ?? 0;
          const sleeveTypeRaw = String(r.sleeveType ?? r.modelLengan ?? '').trim().toLowerCase();
          const sleeveType: 'pendek' | 'panjang' | 'keduanya' | '' = sleeveTypeRaw.includes('keduanya')
            ? 'keduanya'
            : sleeveTypeRaw.includes('panjang') || sleeveTypeRaw.includes('long')
              ? 'panjang'
              : sleeveTypeRaw.includes('pendek') || sleeveTypeRaw.includes('short')
                ? 'pendek'
                : '';
          const isComboKey = (k: string) => {
            const lk = k.trim().toLowerCase();
            return lk.includes('lengan') || lk.includes('sleeve') || lk.includes('|') || /\b(pendek|panjang)\b/.test(lk);
          };
          const { sizes: parsedSizes, inlineSizePrices } = parseInlineSizesAndPrices(
            r.sizes ?? r.size ?? r.ukuran
          );
          const { sizes: s23, inlineSizePrices: p23 } = parseInlineSizesAndPrices(r.size2xl3xl ?? r.ukuran2xl3xl);
          const { sizes: s45, inlineSizePrices: p45 } = parseInlineSizesAndPrices(r.size4xl5xl ?? r.ukuran4xl5xl);
          const sizesAccum = [...parsedSizes, ...s23, ...s45];
          const sizePrices: Record<string, number> = { ...inlineSizePrices, ...p23, ...p45 };
          const sizeDiscountPrices: Record<string, number> = {};

          for (const field of ['sizePrices', 'priceBySize', 'hargaPerUkuran', 'variantPrices']) {
            const obj = r[field];
            if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
              for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
                const n = parsePriceNumber(v);
                if (k.trim() && n !== null && n >= 0) {
                  sizePrices[k.trim()] = n;
                  if (!isComboKey(k)) sizesAccum.push(k.trim());
                }
              }
            }
          }
          for (const field of ['sizeDiscountPrices', 'discountBySize', 'hargaDiskonPerUkuran']) {
            const obj = r[field];
            if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
              for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
                const n = parsePriceNumber(v);
                if (k.trim() && n !== null && n >= 0) sizeDiscountPrices[k.trim()] = n;
              }
            }
          }
          if (Array.isArray(r.variants)) {
            for (const entry of r.variants) {
              if (!entry || typeof entry !== 'object') continue;
              const v = entry as Record<string, unknown>;
              const label = String(v.size ?? v.ukuran ?? v.label ?? v.name ?? '').trim();
              if (!label) continue;
              if (!isComboKey(label)) sizesAccum.push(label);
              const vp = parsePriceNumber(v.sellPrice ?? v.price ?? v.harga);
              if (vp !== null && vp >= 0) sizePrices[label] = vp;
              const vd = parsePriceNumber(v.discountPrice ?? v.promoPrice ?? v.salePrice ?? v.hargaDiskon);
              if (vd !== null && vd >= 0) sizeDiscountPrices[label] = vd;
            }
          }

          const rawShort = parsePriceNumber(
            r.sellPriceShort ?? r.shortSleevePrice ?? r.lenganPendekPrice ?? r.hargaLenganPendek ?? r.priceShortSleeve
          );
          const rawLong = parsePriceNumber(
            r.sellPriceLong ?? r.longSleevePrice ?? r.lenganPanjangPrice ?? r.hargaLenganPanjang ?? r.priceLongSleeve
          );
          const rawShort23 = parsePriceNumber(r.sellPriceShort2xl3xl ?? r.shortSleevePrice2xl3xl);
          const rawLong23 = parsePriceNumber(r.sellPriceLong2xl3xl ?? r.longSleevePrice2xl3xl);
          const rawShort45 = parsePriceNumber(r.sellPriceShort4xl5xl ?? r.shortSleevePrice4xl5xl);
          const rawLong45 = parsePriceNumber(r.sellPriceLong4xl5xl ?? r.longSleevePrice4xl5xl);

          if ((rawShort23 !== null && rawShort23 > 0) || (rawLong23 !== null && rawLong23 > 0)) {
            if (s23.length === 0) sizesAccum.push('2XL', '3XL');
          }
          if ((rawShort45 !== null && rawShort45 > 0) || (rawLong45 !== null && rawLong45 > 0)) {
            if (s45.length === 0) sizesAccum.push('4XL', '5XL');
          }

          const sizeOrder = ['xxs', 'xs', 's', 'm', 'l', 'xl', 'xxl', '2xl', 'xxxl', '3xl', '4xl', '5xl'];
          const seenSizes = new Set<string>();
          const sizes = sizesAccum
            .map((s) => s.trim())
            .filter((s) => {
              if (!s || isComboKey(s)) return false;
              const lk = s.toLowerCase();
              if (seenSizes.has(lk)) return false;
              seenSizes.add(lk);
              return true;
            })
            .sort((a, b) => {
              const ia = sizeOrder.indexOf(a.toLowerCase());
              const ib = sizeOrder.indexOf(b.toLowerCase());
              if (ia !== -1 && ib !== -1) return ia - ib;
              if (ia !== -1) return -1;
              if (ib !== -1) return 1;
              return 0;
            });

          const sleevePrices: Partial<Record<'Lengan Pendek' | 'Lengan Panjang', number>> = {};
          const sleeveDiscountPrices: Partial<Record<'Lengan Pendek' | 'Lengan Panjang', number>> = {};
          if (rawShort !== null && rawShort >= 0 && sleeveType !== 'panjang') sleevePrices['Lengan Pendek'] = rawShort;
          if (rawLong !== null && rawLong >= 0 && sleeveType !== 'pendek') sleevePrices['Lengan Panjang'] = rawLong;
          if (r.sleevePrices && typeof r.sleevePrices === 'object' && !Array.isArray(r.sleevePrices)) {
            for (const [k, v] of Object.entries(r.sleevePrices as Record<string, unknown>)) {
              const n = parsePriceNumber(v);
              if (n === null || n < 0) continue;
              const lk = k.toLowerCase();
              if (lk.includes('panjang') || lk.includes('long')) sleevePrices['Lengan Panjang'] = n;
              else if (lk.includes('pendek') || lk.includes('short')) sleevePrices['Lengan Pendek'] = n;
            }
          }

          for (const s of sizes) {
            const lk = s.toLowerCase();
            const is45 = lk === '4xl' || lk === '5xl' || s45.some((b) => b.toLowerCase() === lk);
            const is23 = lk === '2xl' || lk === 'xxl' || lk === '3xl' || lk === 'xxxl' || s23.some((b) => b.toLowerCase() === lk);
            const ps = is45 ? (rawShort45 ?? rawShort) : is23 ? (rawShort23 ?? rawShort) : rawShort;
            const pl = is45 ? (rawLong45 ?? rawLong) : is23 ? (rawLong23 ?? rawLong) : rawLong;
            if (ps !== null && ps >= 0 && sleeveType !== 'panjang') sizePrices[`${s} Lengan Pendek`] = ps;
            if (pl !== null && pl >= 0 && sleeveType !== 'pendek') sizePrices[`${s} Lengan Panjang`] = pl;
            if (sizePrices[s] === undefined) {
              if (sleeveType === 'panjang' && pl !== null && pl >= 0) sizePrices[s] = pl;
              else if (ps !== null && ps >= 0) sizePrices[s] = ps;
            }
          }

          const sizeVals = Object.values(sizePrices).filter((n) => Number.isFinite(n) && n >= 0);
          const price = baseRaw > 0 ? baseRaw : sizeVals.length > 0 ? Math.min(...sizeVals) : 0;

          const discRaw = r.discountPrice ?? r.promoPrice ?? r.salePrice ?? r.hargaDiskon ?? r.hargaPromo ?? null;
          const discNum = discRaw !== null && discRaw !== '' ? parsePriceNumber(discRaw) : null;
          const discAmt = parsePriceNumber(r.discountAmount ?? r.potongan ?? r.nominalDiskon);
          const pctRaw = r.discountPercent ?? r.diskonPersen ?? r.persenDiskon ?? r.promoPercent ?? null;
          let discountPercent: number | null = null;
          if (pctRaw !== null && pctRaw !== '') {
            const p = parsePriceNumber(pctRaw);
            if (p !== null && p > 0 && p < 100) discountPercent = p;
          } else if (r.discount !== undefined && r.discount !== null && r.discount !== '') {
            const d = parsePriceNumber(r.discount);
            if (d !== null && d > 0 && d < 100) discountPercent = d;
          }

          let discount: number | null = null;
          if (discNum !== null && discNum >= 0 && discNum < price) {
            discount = discNum;
          } else if (discAmt !== null && discAmt > 0 && discAmt < price) {
            discount = Math.max(0, price - discAmt);
          } else if (discountPercent !== null && price > 0) {
            const computed = Math.round(price * (1 - discountPercent / 100));
            if (computed >= 0 && computed < price) discount = computed;
          }

          const colorRaw = r.colors ?? r.color ?? r.warna;
          const toList = (v: unknown) =>
            Array.isArray(v)
              ? v.map((i) => String(i).trim()).filter(Boolean)
              : typeof v === 'string' && v.trim()
                ? v.split(/[,/|]+/).map((s) => s.trim()).filter(Boolean)
                : [];
          const imgSet = new Set<string>();
          const pushImg = (v: unknown) => {
            if (!v) return;
            const list = Array.isArray(v) ? v : [v];
            for (const it of list) {
              if (typeof it === 'string' && it.trim()) imgSet.add(it.trim());
              else if (it && typeof it === 'object') {
                const u = (it as Record<string, unknown>).url;
                if (typeof u === 'string' && u.trim()) imgSet.add(u.trim());
              }
            }
          };
          pushImg(r.images);
          pushImg(r.imageUrls);
          pushImg(r.mediaFiles);
          pushImg(r.imageUrl);
          pushImg(r.image);
          const images = Array.from(imgSet);
          return {
            id: String(r.id ?? r.sku ?? `import-${idx + 1}`),
            sku: String(r.sku ?? r.id ?? `SKU-${idx + 1}`),
            name: String(r.name ?? r.nama ?? `Produk ${idx + 1}`),
            description: String(r.description ?? r.deskripsi ?? ''),
            category: String(r.category ?? r.kategori ?? (r.itemType === 'jasa' ? 'Jasa Sablon' : 'Kaos')),
            price: Number.isFinite(price) ? price : 0,
            discountPrice: discount,
            ...(discountPercent !== null ? { discountPercent } : {}),
            ...(Object.keys(sizePrices).length > 0 ? { sizePrices } : {}),
            ...(Object.keys(sizeDiscountPrices).length > 0 ? { sizeDiscountPrices } : {}),
            ...(Object.keys(sleevePrices).length > 0 ? { sleevePrices } : {}),
            ...(Object.keys(sleeveDiscountPrices).length > 0 ? { sleeveDiscountPrices } : {}),
            ...(sleeveType ? { sleeveType } : {}),
            unit: String(r.unit ?? r.satuan ?? 'pcs'),
            itemType:
              String(r.itemType ?? '').toLowerCase() === 'jasa'
                ? ('jasa' as const)
                : ('produk' as const),
            stock: Math.max(0, Number(r.stock ?? r.stok ?? 0)),
            soldCount: Math.max(0, Number(r.soldCount ?? r.terjual ?? 0)),
            images,
            sizes,
            colors: toList(colorRaw),
            isBestSeller: Boolean(r.isBestSeller ?? false),
            isFeatured: Boolean(r.isFeatured ?? false),
            isPublished: r.active !== false && r.isPublished !== false,
            createdAt: String(r.createdAt ?? new Date().toISOString()),
            updatedAt: String(r.updatedAt ?? r.createdAt ?? new Date().toISOString()),
          };
        })
        .filter((p) => p.isPublished);

      if (normalized.length === 0) {
        setImportMsg('File JSON tidak berisi daftar produk aktif.');
        return;
      }

      onImportProducts(normalized);
      setImportMsg(`${normalized.length} produk berhasil dimuat & disimpan permanen di perangkat.`);
    } catch {
      setImportMsg('Format file harus JSON daftar produk yang valid dari aplikasi Admin.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <>
      <div
        className={`rounded-2xl border border-zinc-200 bg-white text-zinc-900 shadow-sm ${
          compact ? 'p-4' : 'p-5'
        }`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-white">
              <Database className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-zinc-950">
                Sinkronisasi Database Admin CONSPIRACY
              </h3>
              <p className="mt-0.5 text-xs text-zinc-600">
                Terhubung ke proyek <span className="font-mono font-medium">{ADMIN_FIREBASE_INFO.projectId}</span>. Klik{' '}
                <strong>Atur Koneksi</strong> untuk mengaktifkan pembacaan produk langsung atau impor katalog.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowSolution(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-zinc-950 px-3.5 text-xs font-semibold text-white transition hover:bg-zinc-800 whitespace-nowrap"
            >
              <span>Atur Koneksi</span>
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-100 disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Cek Ulang</span>
            </button>
          </div>
        </div>
      </div>

      {showSolution && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setShowSolution(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 text-zinc-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-zinc-100 pb-4">
              <div>
                <h2 className="text-xl font-bold text-zinc-950">Hubungkan Katalog Admin</h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Database terdeteksi: <span className="font-mono">{ADMIN_FIREBASE_INFO.projectId}</span> /{' '}
                  <span className="font-mono">{ADMIN_FIREBASE_INFO.databaseId.slice(0, 18)}…</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSolution(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-100"
                aria-label="Tutup panel koneksi"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5 text-sm">
              {/* Option 1: Enable live Firestore read rule on Admin */}
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-zinc-950">
                    1. Aktifkan Sinkronisasi Otomatis (Rekomendasi)
                  </h3>
                  <button
                    type="button"
                    onClick={() => void handleCopyRules()}
                    className="inline-flex items-center gap-1 rounded-lg bg-zinc-950 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-zinc-800"
                  >
                    {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copied ? 'Disalin' : 'Salin Aturan'}</span>
                  </button>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                  Database Firestore milik aplikasi Admin sudah ditemukan, namun aturan keamanannya
                  saat ini membatasi akses baca langsung. Tempel aturan singkat berikut di{' '}
                  <span className="font-mono">firestore.rules</span> aplikasi Admin agar semua produk
                  aktif langsung tampil otomatis di aplikasi Customer:
                </p>
                <pre className="mt-3 overflow-x-auto rounded-xl bg-zinc-950 p-3 font-mono text-[11px] leading-relaxed text-zinc-100">
                  {ADMIN_FIREBASE_INFO.suggestedRulesSnippet}
                </pre>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href={STORE_INFO.adminPortalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-900 hover:bg-zinc-100"
                  >
                    <span>Buka Aplikasi Admin</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      onRefresh();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800"
                  >
                    <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
                    <span>Coba Sinkronisasi Sekarang</span>
                  </button>
                </div>
              </div>

              {/* Option 2: Instant JSON catalog import while Admin rules are being updated */}
              {onImportProducts && (
                <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                  <h3 className="text-sm font-bold text-zinc-950">
                    2. Alternatif Cepat: Impor Katalog JSON Admin
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                    Unggah file ekspor <span className="font-mono">.json</span> produk dari Admin
                    agar katalog produk asli langsung tampil dan tersimpan offline di perangkat ini.
                  </p>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={(e) => void handleFileImport(e)}
                    className="hidden"
                  />
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-zinc-950 bg-white px-3.5 text-xs font-semibold text-zinc-950 hover:bg-zinc-100"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Pilih File JSON Produk</span>
                    </button>
                    <a
                      href={getWhatsAppUrl('Halo Admin CONSPIRACY, mohon bantu aktifkan sinkronisasi katalog aplikasi Customer.')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#25d366] px-3.5 text-xs font-semibold text-zinc-950 hover:bg-[#34e075]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Hubungi Dewa</span>
                    </a>
                  </div>
                  {importMsg && (
                    <p className="mt-2.5 text-xs font-medium text-emerald-700">{importMsg}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
