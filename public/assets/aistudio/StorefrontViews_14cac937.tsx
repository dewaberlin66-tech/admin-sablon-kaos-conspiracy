import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  Megaphone,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Search,
  Shirt,
  ShoppingCart,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  formatDateTimeID,
  formatRupiah,
  getAvailableSleeves,
  getDisplaySizes,
  getProductPriceRange,
  getSleeveTypeLabel,
  getWhatsAppUrl,
  parseProductUpdateBadge,
  resolveProductPrice,
  STORE_INFO,
} from '../lib/constants';
import type {
  AppRoute,
  Banner,
  IntegrationStatus,
  NotificationItem,
  Product,
  SleeveType,
} from '../types';
import { IntegrationNotice, PWAInstallButton } from './BrandMark';
import { Icon3DBadge, MENU_3D_ITEMS } from './Icons3D';

export interface SleeveSelection {
  sleeve: SleeveType;
  quantity: number;
}

export const ProductImage: React.FC<{
  src?: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-zinc-200/80 text-zinc-500 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Shirt className="h-10 w-10 stroke-[1.5]" />
        <span className="mt-2 px-3 text-center text-[11px] font-medium line-clamp-1">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
};

interface ProductCardProps {
  product: Product;
  allProducts?: Product[];
  isFavorite: boolean;
  onToggleFavorite: (productId: string) => void;
  onSelect: (product: Product) => void;
  onQuickAdd: (product: Product, size?: string, selections?: SleeveSelection[]) => void;
  onQuickCheckout: (product: Product, size?: string, selections?: SleeveSelection[]) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  allProducts,
  isFavorite,
  onToggleFavorite,
  onSelect,
  onQuickAdd,
  onQuickCheckout,
}) => {
  const displaySizes = useMemo(() => getDisplaySizes(product), [product]);
  const availableSleeves = useMemo(() => getAvailableSleeves(product), [product]);
  const sleevesKey = availableSleeves.join('|');
  const sleeveTypeLabel = getSleeveTypeLabel(product);
  const showSleeveSelector = availableSleeves.length > 0;
  const hasShortSleeve = availableSleeves.includes('Lengan Pendek');
  const hasLongSleeve = availableSleeves.includes('Lengan Panjang');

  const [selectedSize, setSelectedSize] = useState<string>(() => displaySizes[0] || 'Standar');
  const [shortQty, setShortQty] = useState<number>(() => (hasShortSleeve ? 1 : 0));
  const [longQty, setLongQty] = useState<number>(() => (!hasShortSleeve && hasLongSleeve ? 1 : 0));

  useEffect(() => {
    setShortQty(hasShortSleeve ? 1 : 0);
    setLongQty(!hasShortSleeve && hasLongSleeve ? 1 : 0);
  }, [product.id, sleevesKey, hasShortSleeve, hasLongSleeve]);

  useEffect(() => {
    if (displaySizes.length === 0) {
      setSelectedSize('Standar');
      return;
    }
    if (!displaySizes.includes(selectedSize)) {
      setSelectedSize(displaySizes[0]);
    }
  }, [product.id, displaySizes, selectedSize]);

  const activeSize = displaySizes.length > 0 ? selectedSize : 'Standar';
  const shortResolved = resolveProductPrice(product, activeSize, 'Lengan Pendek', allProducts);
  const longResolved = resolveProductPrice(product, activeSize, 'Lengan Panjang', allProducts);
  const baseResolved = resolveProductPrice(
    product,
    activeSize,
    availableSleeves.length === 1 ? availableSleeves[0] : undefined,
    allProducts
  );
  const priceRange = getProductPriceRange(product, allProducts);
  const updateBadge = parseProductUpdateBadge(product);
  const outOfStock = product.stock <= 0;
  const maxStock = product.stock > 0 ? product.stock : 0;

  const totalSleeveQty =
    (hasShortSleeve ? shortQty : 0) + (hasLongSleeve ? longQty : 0);
  const hasAnySelectedSleeve = !showSleeveSelector || totalSleeveQty > 0;

  const totalEffective = showSleeveSelector
    ? (hasShortSleeve ? shortQty * shortResolved.effectivePrice : 0) +
      (hasLongSleeve ? longQty * longResolved.effectivePrice : 0)
    : baseResolved.effectivePrice;
  const totalBase = showSleeveSelector
    ? (hasShortSleeve ? shortQty * shortResolved.basePrice : 0) +
      (hasLongSleeve ? longQty * longResolved.basePrice : 0)
    : baseResolved.basePrice;
  const totalSavings = Math.max(0, totalBase - totalEffective);
  const displayEffective =
    showSleeveSelector && totalSleeveQty === 0 ? baseResolved.effectivePrice : totalEffective;
  const displayHasDiscount =
    showSleeveSelector && totalSleeveQty > 0
      ? totalSavings > 0
      : baseResolved.hasDiscount;
  const displayBase =
    showSleeveSelector && totalSleeveQty > 0 ? totalBase : baseResolved.basePrice;
  const displaySavings =
    showSleeveSelector && totalSleeveQty > 0 ? totalSavings : baseResolved.savings;

  const activeSelections: SleeveSelection[] = showSleeveSelector
    ? ([
        hasShortSleeve && shortQty > 0
          ? { sleeve: 'Lengan Pendek' as const, quantity: shortQty }
          : null,
        hasLongSleeve && longQty > 0
          ? { sleeve: 'Lengan Panjang' as const, quantity: longQty }
          : null,
      ].filter(Boolean) as SleeveSelection[])
    : [];

  const handleToggleSleeve = (sleeve: SleeveType) => {
    if (outOfStock) return;
    if (sleeve === 'Lengan Pendek') {
      if (shortQty > 0) {
        setShortQty(0);
      } else {
        const remaining = Math.max(0, maxStock - (hasLongSleeve ? longQty : 0));
        if (remaining > 0) setShortQty(1);
      }
    } else {
      if (longQty > 0) {
        setLongQty(0);
      } else {
        const remaining = Math.max(0, maxStock - (hasShortSleeve ? shortQty : 0));
        if (remaining > 0) setLongQty(1);
      }
    }
  };

  const handleAdjustSleeve = (sleeve: SleeveType, delta: number) => {
    if (outOfStock) return;
    if (sleeve === 'Lengan Pendek') {
      setShortQty((prev) => {
        const maxForShort = Math.max(0, maxStock - (hasLongSleeve ? longQty : 0));
        return Math.max(0, Math.min(maxForShort, prev + delta));
      });
    } else {
      setLongQty((prev) => {
        const maxForLong = Math.max(0, maxStock - (hasShortSleeve ? shortQty : 0));
        return Math.max(0, Math.min(maxForLong, prev + delta));
      });
    }
  };

  const selectedDiscountPct =
    displayHasDiscount && displayBase > 0
      ? Math.max(1, Math.round((displaySavings / displayBase) * 100))
      : 0;
  const badgeDiscountPct =
    selectedDiscountPct > 0
      ? selectedDiscountPct
      : baseResolved.hasDiscount
        ? baseResolved.discountPercent
        : hasShortSleeve && shortResolved.hasDiscount
          ? shortResolved.discountPercent
          : hasLongSleeve && longResolved.hasDiscount
            ? longResolved.discountPercent
            : priceRange.maxDiscountPercent;
  const isVariantOnlyDiscount = !displayHasDiscount && priceRange.hasAnyDiscount;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-zinc-950/5">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-100">
        <button
          type="button"
          onClick={() => onSelect(product)}
          className="block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
          aria-label={`Lihat detail ${product.name}`}
        >
          <ProductImage
            src={product.images[0]}
            alt={product.name}
            className="h-full w-full transition duration-300 group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={() => onToggleFavorite(product.id)}
          aria-label={isFavorite ? `Hapus ${product.name} dari favorit` : `Simpan ${product.name} ke favorit`}
          className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-zinc-700 shadow-sm backdrop-blur-sm transition hover:bg-white active:scale-95"
        >
          <Heart
            className={`h-4 w-4 ${isFavorite ? 'fill-red-600 text-red-600' : 'text-zinc-700'}`}
          />
        </button>

        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-wrap items-center gap-1.5">
          {(displayHasDiscount || priceRange.hasAnyDiscount) && badgeDiscountPct > 0 && (
            <span className="rounded-lg bg-red-600 px-2 py-1 text-[11px] font-extrabold text-white shadow-sm tabular-nums">
              {isVariantOnlyDiscount ? `DISKON s/d ${badgeDiscountPct}%` : `DISKON ${badgeDiscountPct}%`}
            </span>
          )}
          {updateBadge === 'baru' && (
            <span className="rounded-lg bg-emerald-600 px-2 py-1 text-[10px] font-bold tracking-wide text-white shadow-sm">
              BARU
            </span>
          )}
          {updateBadge === 'diperbarui' && (
            <span className="rounded-lg bg-amber-500 px-2 py-1 text-[10px] font-bold tracking-wide text-zinc-950 shadow-sm">
              UPDATE
            </span>
          )}
        </div>

        {product.images.length > 1 && (
          <span className="pointer-events-none absolute bottom-2.5 right-2.5 rounded-lg bg-zinc-950/75 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm tabular-nums">
            {product.images.length} foto
          </span>
        )}

        {outOfStock && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-zinc-950/55">
            <span className="rounded-lg bg-white px-3 py-1 text-xs font-bold text-zinc-950">
              Stok Habis
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-zinc-500">
          <span className="truncate">{product.category}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums whitespace-nowrap">
            Stok {product.stock}{product.unit && product.unit !== 'pcs' ? ` ${product.unit}` : ''}
          </span>
          {sleeveTypeLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate text-zinc-600 font-medium">{sleeveTypeLabel}</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="mt-1.5 text-left text-[15px] font-semibold leading-snug text-zinc-950 line-clamp-2 hover:underline"
        >
          {product.name}
        </button>

        {displaySizes.length > 0 ? (
          <div className="mt-2.5">
            <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500">
              <span>Pilih ukuran:</span>
              {product.colors.length > 0 && (
                <span className="truncate tabular-nums">{product.colors.length} warna</span>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {displaySizes.map((s) => {
                const isSelected = activeSize === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedSize(s);
                    }}
                    className={`min-h-[28px] min-w-[34px] rounded-md border px-2 text-[11px] font-semibold transition ${
                      isSelected
                        ? 'border-zinc-950 bg-zinc-950 text-white shadow-sm'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-400'
                    }`}
                    aria-pressed={isSelected}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
            {product.colors.length > 0 && (
              <p className="mt-1.5 text-[11px] text-zinc-500 line-clamp-1">
                Warna: <span className="text-zinc-700">{product.colors.slice(0, 3).join(', ')}</span>
                {product.colors.length > 3 ? ` +${product.colors.length - 3}` : ''}
              </p>
            )}
          </div>
        ) : (
          product.colors.length > 0 && (
            <p className="mt-1.5 text-[11px] text-zinc-500 line-clamp-1">
              Warna: <span className="text-zinc-700">{product.colors.slice(0, 3).join(', ')}</span>
              {product.colors.length > 3 ? ` +${product.colors.length - 3}` : ''}
            </p>
          )
        )}

        {showSleeveSelector && (
          <div className="mt-3 space-y-1.5">
            <p className="text-[11px] text-zinc-500">Pilih lengan &amp; jumlah:</p>
            {availableSleeves.map((sleeve) => {
              const isShort = sleeve === 'Lengan Pendek';
              const qty = isShort ? shortQty : longQty;
              const active = qty > 0;
              const sRes = isShort ? shortResolved : longResolved;
              const canIncrement = !outOfStock && totalSleeveQty < maxStock;

              return (
                <div
                  key={sleeve}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 transition ${
                    active
                      ? 'border-zinc-950 bg-zinc-50'
                      : 'border-zinc-200 bg-white'
                  }`}
                >
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleSleeve(sleeve);
                    }}
                    aria-pressed={active}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left disabled:opacity-50"
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                        active
                          ? 'border-zinc-950 bg-zinc-950 text-white'
                          : 'border-zinc-300 bg-white'
                      }`}
                    >
                      {active && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11px] font-semibold leading-tight text-zinc-900">
                        {sleeve}
                      </span>
                      <span className="block font-mono text-[10px] text-zinc-500 tabular-nums">
                        {formatRupiah(sRes.effectivePrice)}
                        {sRes.hasDiscount && (
                          <span className="ml-1 text-[9px] text-red-600 font-bold">
                            -{sRes.discountPercent}%
                          </span>
                        )}
                      </span>
                    </span>
                  </button>

                  {active ? (
                    <div className="flex shrink-0 items-center gap-1 rounded-lg border border-zinc-200 bg-white p-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAdjustSleeve(sleeve, -1);
                        }}
                        className="flex h-6 w-6 items-center justify-center rounded text-zinc-700 hover:bg-zinc-100"
                        aria-label={`Kurangi jumlah ${sleeve}`}
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-5 text-center font-mono text-[11px] font-bold tabular-nums text-zinc-950">
                        {qty}
                      </span>
                      <button
                        type="button"
                        disabled={!canIncrement}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAdjustSleeve(sleeve, 1);
                        }}
                        className="flex h-6 w-6 items-center justify-center rounded text-zinc-700 hover:bg-zinc-100 disabled:opacity-40"
                        aria-label={`Tambah jumlah ${sleeve}`}
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={outOfStock || totalSleeveQty >= maxStock}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleSleeve(sleeve);
                      }}
                      className="shrink-0 rounded-lg border border-zinc-200 px-2 py-1 text-[10px] font-semibold text-zinc-600 hover:border-zinc-950 hover:text-zinc-950 disabled:opacity-40"
                    >
                      + Pilih
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-auto pt-4 space-y-2.5">
          <div>
            {displayHasDiscount && (
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="font-mono text-xs text-zinc-400 line-through tabular-nums">
                  {formatRupiah(displayBase)}
                </p>
                <span className="text-[11px] font-bold text-red-600 tabular-nums">
                  Hemat {formatRupiah(displaySavings)}
                </span>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono text-[16px] font-bold text-zinc-950 tabular-nums">
                {formatRupiah(displayEffective)}
              </p>
              {showSleeveSelector && totalSleeveQty > 0 && (
                <span className="text-[11px] font-semibold text-zinc-500 tabular-nums whitespace-nowrap">
                  {totalSleeveQty} pcs
                </span>
              )}
            </div>
            {showSleeveSelector && totalSleeveQty === 0 ? (
              <p className="mt-0.5 text-[11px] font-medium text-amber-700">
                {availableSleeves.length === 2
                  ? 'Pilih Lengan Pendek atau Lengan Panjang'
                  : `Pilih ${availableSleeves[0]}`}
              </p>
            ) : (
              priceRange.hasVaryingPrices && (
                <p className="mt-0.5 text-[11px] text-zinc-500 tabular-nums">
                  Ukuran {activeSize} · Rentang {formatRupiah(priceRange.minEffective)}–{formatRupiah(priceRange.maxEffective)}
                </p>
              )
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={outOfStock || !hasAnySelectedSleeve}
              onClick={() =>
                onQuickAdd(product, activeSize, showSleeveSelector ? activeSelections : undefined)
              }
              className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-zinc-950 bg-white px-2.5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-100 active:scale-95 disabled:cursor-not-allowed disabled:border-zinc-200 disabled:bg-zinc-100 disabled:text-zinc-400 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span>Keranjang</span>
            </button>
            <button
              type="button"
              disabled={outOfStock || !hasAnySelectedSleeve}
              onClick={() =>
                onQuickCheckout(
                  product,
                  activeSize,
                  showSleeveSelector ? activeSelections : undefined
                )
              }
              className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-zinc-950 px-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800 active:scale-95 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-500 whitespace-nowrap"
            >
              <span>Check Out</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

interface ProductDetailModalProps {
  product: Product | null;
  allProducts?: Product[];
  isFavorite: boolean;
  onClose: () => void;
  onToggleFavorite: (productId: string) => void;
  onAddToCart: (
    product: Product,
    size: string,
    color: string,
    quantity: number,
    selections?: SleeveSelection[]
  ) => void;
  onBuyNow: (
    product: Product,
    size: string,
    color: string,
    quantity: number,
    selections?: SleeveSelection[]
  ) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  allProducts,
  isFavorite,
  onClose,
  onToggleFavorite,
  onAddToCart,
  onBuyNow,
}) => {
  const [activeImage, setActiveImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [shortQty, setShortQty] = useState(1);
  const [longQty, setLongQty] = useState(0);

  const displaySizes = useMemo(
    () => (product ? getDisplaySizes(product) : []),
    [product]
  );
  const availableSleeves = useMemo(
    () => (product ? getAvailableSleeves(product) : []),
    [product]
  );
  const sleevesKey = availableSleeves.join('|');
  const hasShortSleeve = availableSleeves.includes('Lengan Pendek');
  const hasLongSleeve = availableSleeves.includes('Lengan Panjang');

  useEffect(() => {
    setActiveImage(0);
    setSelectedSize(product ? getDisplaySizes(product)[0] || '' : '');
    setSelectedColor(product?.colors[0] || '');
    setQuantity(1);
    setShortQty(hasShortSleeve ? 1 : 0);
    setLongQty(!hasShortSleeve && hasLongSleeve ? 1 : 0);
  }, [product?.id, sleevesKey, hasShortSleeve, hasLongSleeve]);

  useEffect(() => {
    if (!product) return;
    if (displaySizes.length > 0 && !displaySizes.includes(selectedSize)) {
      setSelectedSize(displaySizes[0]);
    }
    if (product.colors.length > 0 && !product.colors.includes(selectedColor)) {
      setSelectedColor(product.colors[0]);
    }
    if (product.images.length > 0 && activeImage >= product.images.length) {
      setActiveImage(0);
    }
  }, [product, displaySizes, selectedSize, selectedColor, activeImage]);

  if (!product) return null;

  const showSleeveSelector = availableSleeves.length > 0;
  const sleeveTypeLabel = getSleeveTypeLabel(product);
  const size = selectedSize || displaySizes[0] || 'Standar';
  const color = selectedColor || product.colors[0] || 'Sesuai Gambar';
  const shortResolved = resolveProductPrice(product, size, 'Lengan Pendek', allProducts);
  const longResolved = resolveProductPrice(product, size, 'Lengan Panjang', allProducts);
  const singleSelectedSleeve: SleeveType | undefined =
    showSleeveSelector && hasShortSleeve && shortQty > 0 && (!hasLongSleeve || longQty === 0)
      ? 'Lengan Pendek'
      : showSleeveSelector && hasLongSleeve && longQty > 0 && (!hasShortSleeve || shortQty === 0)
        ? 'Lengan Panjang'
        : availableSleeves.length === 1
          ? availableSleeves[0]
          : undefined;
  const baseResolved = resolveProductPrice(product, size, singleSelectedSleeve, allProducts);
  const priceRange = getProductPriceRange(product, allProducts);
  const updateBadge = parseProductUpdateBadge(product);
  const outOfStock = product.stock <= 0;
  const maxStock = product.stock > 0 ? product.stock : 0;
  const safeActiveImage =
    product.images.length > 0 ? Math.min(activeImage, product.images.length - 1) : 0;

  const totalSleeveQty =
    (hasShortSleeve ? shortQty : 0) + (hasLongSleeve ? longQty : 0);
  const hasSelection = !showSleeveSelector || totalSleeveQty > 0;
  const totalEffective = showSleeveSelector
    ? (hasShortSleeve ? shortQty * shortResolved.effectivePrice : 0) +
      (hasLongSleeve ? longQty * longResolved.effectivePrice : 0)
    : baseResolved.effectivePrice * quantity;
  const totalBase = showSleeveSelector
    ? (hasShortSleeve ? shortQty * shortResolved.basePrice : 0) +
      (hasLongSleeve ? longQty * longResolved.basePrice : 0)
    : baseResolved.basePrice * quantity;
  const totalSavings = Math.max(0, totalBase - totalEffective);

  const activeSelections: SleeveSelection[] = showSleeveSelector
    ? ([
        hasShortSleeve && shortQty > 0
          ? { sleeve: 'Lengan Pendek' as const, quantity: shortQty }
          : null,
        hasLongSleeve && longQty > 0
          ? { sleeve: 'Lengan Panjang' as const, quantity: longQty }
          : null,
      ].filter(Boolean) as SleeveSelection[])
    : [];

  const handleToggleSleeve = (sleeve: SleeveType) => {
    if (outOfStock) return;
    if (sleeve === 'Lengan Pendek') {
      if (shortQty > 0) setShortQty(0);
      else if (maxStock - (hasLongSleeve ? longQty : 0) > 0) setShortQty(1);
    } else {
      if (longQty > 0) setLongQty(0);
      else if (maxStock - (hasShortSleeve ? shortQty : 0) > 0) setLongQty(1);
    }
  };

  const handleAdjustSleeve = (sleeve: SleeveType, delta: number) => {
    if (outOfStock) return;
    if (sleeve === 'Lengan Pendek') {
      setShortQty((prev) =>
        Math.max(0, Math.min(Math.max(0, maxStock - (hasLongSleeve ? longQty : 0)), prev + delta))
      );
    } else {
      setLongQty((prev) =>
        Math.max(0, Math.min(Math.max(0, maxStock - (hasShortSleeve ? shortQty : 0)), prev + delta))
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Detail ${product.name}`}
    >
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-zinc-200 bg-white/95 px-5 py-3.5 backdrop-blur-md">
          <div className="min-w-0">
            <p className="text-xs text-zinc-500 truncate">
              {product.category} · SKU {product.sku}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(product.id)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 text-zinc-700 hover:bg-zinc-100"
              aria-label="Simpan ke favorit"
            >
              <Heart className={`h-4 w-4 ${isFavorite ? 'fill-red-600 text-red-600' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 text-zinc-700 hover:bg-zinc-100"
              aria-label="Tutup detail produk"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 p-5 sm:grid-cols-2 sm:gap-8 sm:p-7">
          <div className="space-y-3">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-zinc-100">
              <ProductImage
                src={product.images[safeActiveImage] || product.images[0]}
                alt={product.name}
                className="h-full w-full"
              />
              {product.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImage(
                        (prev) => (prev - 1 + product.images.length) % product.images.length
                      )
                    }
                    aria-label="Foto sebelumnya"
                    className="absolute left-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-zinc-900 shadow-md backdrop-blur-sm transition hover:bg-white active:scale-95"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImage((prev) => (prev + 1) % product.images.length)
                    }
                    aria-label="Foto berikutnya"
                    className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-zinc-900 shadow-md backdrop-blur-sm transition hover:bg-white active:scale-95"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <span className="pointer-events-none absolute bottom-2.5 right-2.5 rounded-lg bg-zinc-950/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm tabular-nums">
                    {safeActiveImage + 1} / {product.images.length}
                  </span>
                </>
              )}
            </div>
            {product.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {product.images.map((img, idx) => (
                  <button
                    key={`${product.id}-img-${idx}`}
                    type="button"
                    onClick={() => setActiveImage(idx)}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                      safeActiveImage === idx ? 'border-zinc-950' : 'border-transparent opacity-70'
                    }`}
                  >
                    <ProductImage src={img} alt={`${product.name} ${idx + 1}`} className="h-full w-full" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2">
              {updateBadge === 'baru' && (
                <span className="rounded-lg bg-emerald-600 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white">
                  PRODUK BARU
                </span>
              )}
              {updateBadge === 'diperbarui' && (
                <span className="rounded-lg bg-amber-500 px-2 py-0.5 text-[10px] font-bold tracking-wide text-zinc-950">
                  DIPERBARUI ADMIN
                </span>
              )}
              {baseResolved.hasDiscount && (
                <span className="rounded-lg bg-red-600 px-2 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
                  DISKON {baseResolved.discountPercent}%
                </span>
              )}
            </div>

            <h2 className="mt-2 text-2xl font-bold leading-tight text-zinc-950 sm:text-3xl">
              {product.name}
            </h2>

            <div className="mt-3 flex flex-wrap items-baseline gap-3">
              <span className="font-mono text-2xl font-bold text-zinc-950 tabular-nums">
                {formatRupiah(baseResolved.effectivePrice)}
              </span>
              {baseResolved.hasDiscount && (
                <>
                  <span className="font-mono text-sm text-zinc-400 line-through tabular-nums">
                    {formatRupiah(baseResolved.basePrice)}
                  </span>
                  <span className="text-xs font-bold text-red-600 tabular-nums">
                    Hemat {formatRupiah(baseResolved.savings)}
                  </span>
                </>
              )}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-600">
              <span className="font-medium text-zinc-900">
                {outOfStock ? 'Stok habis' : `Tersedia ${product.stock} ${product.unit || 'pcs'}`}
              </span>
              {sleeveTypeLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-zinc-800">{sleeveTypeLabel}</span>
                </>
              )}
              {displaySizes.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Harga Admin ({size}
                    {singleSelectedSleeve ? ` · ${singleSelectedSleeve}` : ''})
                  </span>
                </>
              )}
              {product.soldCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{product.soldCount} terjual</span>
                </>
              )}
            </div>

            {product.updatedAt && (
              <p className="mt-1 text-[11px] text-zinc-400">
                Update katalog Admin: {formatDateTimeID(product.updatedAt)}
              </p>
            )}

            {product.description && (
              <p className="mt-4 text-sm leading-relaxed text-zinc-600 whitespace-pre-line">
                {product.description}
              </p>
            )}

            {displaySizes.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-semibold text-zinc-900">Pilih Ukuran</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {displaySizes.map((s) => {
                    const sizeResolved = resolveProductPrice(
                      product,
                      s,
                      singleSelectedSleeve,
                      allProducts
                    );
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSelectedSize(s)}
                        className={`min-h-[42px] min-w-[54px] rounded-xl border px-3 py-1.5 text-center transition ${
                          size === s
                            ? 'border-zinc-950 bg-zinc-950 text-white shadow-sm'
                            : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400'
                        }`}
                      >
                        <span className="block text-sm font-semibold leading-tight">{s}</span>
                        {priceRange.hasVaryingPrices && (
                          <span
                            className={`mt-0.5 block font-mono text-[10px] tabular-nums ${
                              size === s ? 'text-zinc-200' : 'text-zinc-500'
                            }`}
                          >
                            {formatRupiah(sizeResolved.effectivePrice)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {showSleeveSelector && (
              <div className="mt-5 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-zinc-900">Pilih Lengan &amp; Jumlah</p>
                  <span className="text-[11px] text-zinc-500">
                    {availableSleeves.length === 2
                      ? 'Bisa pilih keduanya'
                      : `Tersedia: ${availableSleeves[0]}`}
                  </span>
                </div>
                <div className="space-y-2">
                  {availableSleeves.map((sleeve) => {
                    const isShort = sleeve === 'Lengan Pendek';
                    const qty = isShort ? shortQty : longQty;
                    const active = qty > 0;
                    const sRes = isShort ? shortResolved : longResolved;
                    const canIncrement = !outOfStock && totalSleeveQty < maxStock;

                    return (
                      <div
                        key={sleeve}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3 transition ${
                          active
                            ? 'border-zinc-950 bg-zinc-50 shadow-sm'
                            : 'border-zinc-200 bg-white hover:border-zinc-300'
                        }`}
                      >
                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={() => handleToggleSleeve(sleeve)}
                          aria-pressed={active}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left disabled:opacity-50"
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                              active
                                ? 'border-zinc-950 bg-zinc-950 text-white'
                                : 'border-zinc-300 bg-white'
                            }`}
                          >
                            {active && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-zinc-950">{sleeve}</p>
                            <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs tabular-nums">
                              <span className="font-semibold text-zinc-800">
                                {formatRupiah(sRes.effectivePrice)}
                              </span>
                              {sRes.hasDiscount && (
                                <>
                                  <span className="text-zinc-400 line-through">
                                    {formatRupiah(sRes.basePrice)}
                                  </span>
                                  <span className="text-[10px] font-bold text-red-600">
                                    -{sRes.discountPercent}%
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </button>

                        {active ? (
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white p-1">
                              <button
                                type="button"
                                onClick={() => handleAdjustSleeve(sleeve, -1)}
                                className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-zinc-100"
                                aria-label={`Kurangi jumlah ${sleeve}`}
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-7 text-center font-mono text-sm font-semibold tabular-nums">
                                {qty}
                              </span>
                              <button
                                type="button"
                                disabled={!canIncrement}
                                onClick={() => handleAdjustSleeve(sleeve, 1)}
                                className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-zinc-100 disabled:opacity-40"
                                aria-label={`Tambah jumlah ${sleeve}`}
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={outOfStock || totalSleeveQty >= maxStock}
                            onClick={() => handleToggleSleeve(sleeve)}
                            className="rounded-xl border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:border-zinc-950 hover:bg-zinc-950 hover:text-white disabled:opacity-40"
                          >
                            + Pilih
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {product.colors.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-semibold text-zinc-900">Pilih Warna</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSelectedColor(c)}
                      className={`min-h-[40px] rounded-xl border px-3.5 text-sm font-medium transition ${
                        color === c
                          ? 'border-zinc-950 bg-zinc-950 text-white'
                          : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!showSleeveSelector ? (
              <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-4">
                <span className="text-xs font-semibold text-zinc-900">Jumlah</span>
                <div className="flex items-center gap-2 rounded-xl border border-zinc-200 p-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-zinc-100"
                    aria-label="Kurangi jumlah"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center font-mono text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-zinc-100"
                    aria-label="Tambah jumlah"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-4">
                <div>
                  <span className="block text-xs font-semibold text-zinc-600">
                    Total ({totalSleeveQty} pcs)
                  </span>
                  {totalSavings > 0 && (
                    <span className="block text-[11px] font-bold text-red-600 tabular-nums">
                      Hemat {formatRupiah(totalSavings)}
                    </span>
                  )}
                </div>
                <div className="text-right">
                  {totalSavings > 0 && (
                    <span className="block font-mono text-xs text-zinc-400 line-through tabular-nums">
                      {formatRupiah(totalBase)}
                    </span>
                  )}
                  <span className="font-mono text-lg font-bold text-zinc-950 tabular-nums">
                    {formatRupiah(totalEffective)}
                  </span>
                </div>
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                disabled={outOfStock || !hasSelection}
                onClick={() => {
                  onAddToCart(
                    product,
                    size,
                    color,
                    showSleeveSelector ? totalSleeveQty : quantity,
                    showSleeveSelector ? activeSelections : undefined
                  );
                  onClose();
                }}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-zinc-950 bg-white px-4 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShoppingCart className="h-4 w-4" />
                <span>Tambah Keranjang</span>
              </button>
              <button
                type="button"
                disabled={outOfStock || !hasSelection}
                onClick={() => {
                  onBuyNow(
                    product,
                    size,
                    color,
                    showSleeveSelector ? totalSleeveQty : quantity,
                    showSleeveSelector ? activeSelections : undefined
                  );
                  onClose();
                }}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                <span>Pesan Sekarang</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface HomeViewProps {
  products: Product[];
  banners: Banner[];
  categories: string[];
  favorites: string[];
  notifications: NotificationItem[];
  integrationStatus: IntegrationStatus | null;
  lastSyncedAt?: string | null;
  loadingCatalog: boolean;
  onNavigate: (route: AppRoute, category?: string) => void;
  onSelectProduct: (product: Product) => void;
  onToggleFavorite: (productId: string) => void;
  onQuickAdd: (product: Product, size?: string, selections?: SleeveSelection[]) => void;
  onQuickCheckout: (product: Product, size?: string, selections?: SleeveSelection[]) => void;
  onRefreshCatalog: () => void;
  onImportProducts?: (products: Product[]) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  cartCount: number;
  pendingSyncCount: number;
}

interface DiscountAnnouncement {
  id: string;
  badge: string;
  text: string;
  ctaLabel: string;
  kind: 'discount' | 'promo';
  product?: Product;
}

export const HomeView: React.FC<HomeViewProps> = ({
  products,
  banners,
  categories,
  favorites,
  notifications,
  integrationStatus,
  lastSyncedAt,
  loadingCatalog,
  onNavigate,
  onSelectProduct,
  onToggleFavorite,
  onQuickAdd,
  onQuickCheckout,
  onRefreshCatalog,
  onImportProducts,
  searchQuery,
  onSearchChange,
  cartCount,
  pendingSyncCount,
}) => {
  const [bubbleDismissed, setBubbleDismissed] = useState(false);
  const [activeAnnouncementIdx, setActiveAnnouncementIdx] = useState(0);
  const [bubblePaused, setBubblePaused] = useState(false);

  const latestProducts = useMemo(
    () =>
      [...products]
        .sort((a, b) =>
          (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt)
        )
        .slice(0, 6),
    [products]
  );
  const promoProducts = useMemo(
    () => products.filter((p) => getProductPriceRange(p, products).hasAnyDiscount),
    [products]
  );
  const bestSellers = useMemo(
    () =>
      [...products]
        .sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller) || b.soldCount - a.soldCount)
        .slice(0, 6),
    [products]
  );

  // Build real discount & promo announcements exclusively from live Admin data
  const announcements = useMemo<DiscountAnnouncement[]>(() => {
    const list: DiscountAnnouncement[] = [];

    if (promoProducts.length > 0) {
      const sortedByPct = [...promoProducts].sort(
        (a, b) =>
          getProductPriceRange(b, products).maxDiscountPercent -
          getProductPriceRange(a, products).maxDiscountPercent
      );
      const top = sortedByPct[0];
      const topRange = getProductPriceRange(top, products);
      const maxPct = topRange.maxDiscountPercent;

      if (promoProducts.length === 1) {
        list.push({
          id: `disc-${top.id}`,
          badge: `DISKON ${maxPct}%`,
          text: `Halo! "${top.name}" lagi diskon jadi ${formatRupiah(topRange.minEffective)} nih!`,
          ctaLabel: 'Lihat Produk',
          kind: 'discount',
          product: top,
        });
      } else {
        list.push({
          id: `disc-multi-${promoProducts.length}-${maxPct}`,
          badge: `DISKON HINGGA ${maxPct}%`,
          text: `Halo! Ada promo diskon untuk ${promoProducts.length} produk pilihan hari ini. Yuk cek!`,
          ctaLabel: 'Lihat Promo',
          kind: 'discount',
        });
      }
    }

    const promoNotifs = notifications.filter((n) => {
      if (n.source !== 'server') return false;
      if (n.type === 'promo') return true;
      return /diskon|promo|sale|potongan|hemat|voucher|cashback|gratis\s+ongkir/i.test(
        `${n.title} ${n.message}`
      );
    });

    for (const pn of promoNotifs.slice(0, 3)) {
      list.push({
        id: `notif-${pn.id}`,
        badge: 'INFO PROMO',
        text: pn.message || pn.title,
        ctaLabel: 'Buka Info',
        kind: 'promo',
      });
    }

    return list;
  }, [promoProducts, notifications]);

  const safeIdx = announcements.length > 0 ? activeAnnouncementIdx % announcements.length : 0;
  const activeAnnouncement = announcements[safeIdx] || null;

  useEffect(() => {
    if (announcements.length <= 1 || bubbleDismissed || bubblePaused) return;
    const t = setInterval(() => {
      setActiveAnnouncementIdx((prev) => (prev + 1) % announcements.length);
    }, 6500);
    return () => clearInterval(t);
  }, [announcements.length, bubbleDismissed, bubblePaused]);

  const handleAnnouncementClick = (item: DiscountAnnouncement) => {
    if (item.kind === 'discount') {
      if (item.product) {
        onSelectProduct(item.product);
      } else {
        const section = document.getElementById('promo-pilihan');
        if (section) {
          section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          onNavigate('produk');
        }
      }
    } else {
      onNavigate('notifikasi');
    }
  };

  const activeBanner = banners[0];

  return (
    <div className="space-y-10 pb-8">
      {/* Hero Showcase / Kop Halaman Depan */}
      <section className="relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-3xl bg-zinc-950 p-4 text-white shadow-xl sm:min-h-[420px] sm:p-8 lg:min-h-[440px] lg:p-10">
        <img
          src={activeBanner?.imageUrl || STORE_INFO.heroBannerSrc}
          alt={activeBanner?.title || STORE_INFO.brandName}
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-70"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/20"
          aria-hidden="true"
        />

        {/* Baris Atas Kop: Info Pengumuman Diskon berbentuk Kolom Percakapan (Speech Bubble) di Pojok Kanan Atas */}
        <div className="relative z-20 flex w-full justify-end min-h-[2.5rem]">
          {activeAnnouncement && (
            <div
              onMouseEnter={() => setBubblePaused(true)}
              onMouseLeave={() => setBubblePaused(false)}
            >
              {bubbleDismissed ? (
                <button
                  type="button"
                  onClick={() => setBubbleDismissed(false)}
                  aria-label="Tampilkan info diskon"
                  className="relative flex h-11 w-11 items-center justify-center rounded-full border-2 border-amber-400 bg-white text-zinc-950 shadow-lg shadow-black/40 transition hover:scale-105 active:scale-95"
                >
                  <Megaphone className="h-5 w-5 text-red-600" />
                  <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
                    <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-red-600 ring-2 ring-white" />
                  </span>
                </button>
              ) : (
                <div
                  key={activeAnnouncement.id}
                  role="status"
                  aria-live="polite"
                  className="speech-bubble-pop relative mb-2 w-[250px] max-w-full rounded-2xl rounded-br-sm border-2 border-amber-400 bg-white/95 px-3.5 py-2.5 text-zinc-950 shadow-2xl shadow-black/45 backdrop-blur-md sm:w-[290px] sm:px-4 sm:py-3"
                >
                  {/* Segitiga ekor kolom percakapan */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-[8px] right-5 h-3.5 w-3.5 rotate-45 border-b-2 border-r-2 border-amber-400 bg-white"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-white shadow-sm">
                      <Megaphone className="h-3 w-3 shrink-0" />
                      <span>{activeAnnouncement.badge}</span>
                    </span>

                    <div className="flex items-center gap-1 shrink-0">
                      {announcements.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setActiveAnnouncementIdx((prev) => (prev + 1) % announcements.length)
                          }
                          aria-label="Info promo berikutnya"
                          className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                        >
                          {safeIdx + 1}/{announcements.length}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setBubbleDismissed(true)}
                        aria-label="Tutup pengumuman"
                        className="flex h-6 w-6 items-center justify-center rounded-full text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-800"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-1.5 text-xs font-semibold leading-snug text-zinc-900 line-clamp-3 sm:text-[13px]">
                    {activeAnnouncement.text}
                  </p>

                  <button
                    type="button"
                    onClick={() => handleAnnouncementClick(activeAnnouncement)}
                    className="mt-2 inline-flex items-center gap-0.5 text-[11px] font-extrabold text-amber-700 transition hover:text-amber-900 hover:underline"
                  >
                    <span>{activeAnnouncement.ctaLabel}</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Konten Utama Kop */}
        <div className="relative z-10 mt-6 max-w-2xl px-2 pb-2 sm:px-2 sm:pb-2">
          <p className="text-xs font-medium tracking-[0.2em] text-zinc-300">
            {STORE_INFO.brandName} · Boalemo, Gorontalo
          </p>
          <h1 className="mt-2.5 text-3xl font-bold leading-[1.06] tracking-tight text-white sm:text-5xl">
            {activeBanner?.title || 'Koleksi Kaos Streetwear & Sablon Berkualitas'}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-200 sm:text-base">
            {activeBanner?.subtitle ||
              'Pesan langsung produk resmi toko kami dengan keranjang permanen offline, pelacakan status pesanan real-time, dan konfirmasi cepat via WhatsApp.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('produk', activeBanner?.targetCategory || '')}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200 active:scale-[0.98] whitespace-nowrap"
            >
              <span>{activeBanner?.ctaLabel || 'Jelajahi Katalog'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <a
              href={getWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 whitespace-nowrap"
            >
              <span>Tanya Sablon Custom</span>
            </a>
            <PWAInstallButton variant="header" />
          </div>
        </div>
      </section>

      {/* Mobile Search Shortcut */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onNavigate('produk');
        }}
        className="flex items-center gap-2 md:hidden"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari kaos, sablon, atau ukuran..."
            className="h-12 w-full rounded-2xl border border-zinc-200 bg-white pl-10 pr-4 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-950 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="h-12 rounded-2xl bg-zinc-950 px-4 text-sm font-semibold text-white whitespace-nowrap"
        >
          Cari
        </button>
      </form>

      {/* 8 Color-Coded 3D Menu Grid */}
      <section aria-label="Menu Utama">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl">
            Akses Cepat Menu
          </h2>
          <span className="text-xs text-zinc-500">Pilih layanan pelanggan</span>
        </div>
        <div className="mt-4 grid grid-cols-4 gap-3 sm:gap-4 lg:grid-cols-8">
          {MENU_3D_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onNavigate(item.route)}
              className="group flex flex-col items-center gap-2 rounded-2xl border border-zinc-200/80 bg-white px-2 py-3.5 text-center transition hover:border-zinc-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
            >
              <Icon3DBadge
                item={item}
                size="md"
                badgeCount={
                  item.key === 'keranjang'
                    ? cartCount
                    : item.key === 'pesanan'
                      ? pendingSyncCount
                      : item.key === 'favorit'
                        ? favorites.length
                        : 0
                }
              />
              <span className="text-[11px] font-semibold leading-tight text-zinc-800 sm:text-xs whitespace-nowrap">
                {item.shortLabel}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Honest Admin Connection Status when not yet connected */}
      <IntegrationNotice
        status={integrationStatus}
        onRefresh={onRefreshCatalog}
        refreshing={loadingCatalog}
        onImportProducts={onImportProducts}
      />

      {/* Live Categories from Admin */}
      {categories.length > 0 && (
        <section>
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl">
              Kategori Produk
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('kategori')}
              className="text-xs font-semibold text-zinc-700 hover:text-zinc-950 whitespace-nowrap"
            >
              Lihat Semua →
            </button>
          </div>
          <div className="mt-4 flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onNavigate('produk', cat)}
                className="min-h-[42px] shrink-0 rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-900 transition hover:border-zinc-950 hover:bg-zinc-950 hover:text-white whitespace-nowrap"
              >
                {cat}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Live Products from Admin (Zero Fake Data Policy) */}
      <section>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl">
              Produk Terbaru & Update Admin
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Data langsung tersinkronisasi dari katalog resmi Admin CONSPIRACY
              {lastSyncedAt ? ` · Update ${formatDateTimeID(lastSyncedAt)}` : '.'}
            </p>
          </div>
          {products.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('produk')}
              className="text-xs font-semibold text-zinc-700 hover:text-zinc-950 whitespace-nowrap"
            >
              Semua Produk →
            </button>
          )}
        </div>

        {loadingCatalog ? (
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 animate-pulse rounded-2xl bg-zinc-200/70" />
            ))}
          </div>
        ) : latestProducts.length > 0 ? (
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {latestProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                allProducts={products}
                isFavorite={favorites.includes(product.id)}
                onToggleFavorite={onToggleFavorite}
                onSelect={onSelectProduct}
                onQuickAdd={onQuickAdd}
                onQuickCheckout={onQuickCheckout}
              />
            ))}
          </div>
        ) : (
          <div className="mt-5 flex flex-col items-center justify-center rounded-3xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500">
              <Package className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-zinc-950">
              {integrationStatus?.connected
                ? 'Belum Ada Produk Dipublikasikan'
                : 'Katalog Siap Tersinkronisasi dengan Admin'}
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-zinc-600">
              {integrationStatus?.connected
                ? 'Admin CONSPIRACY belum memublikasikan produk aktif di toko saat ini.'
                : 'Untuk menjaga keaslian harga dan stok, aplikasi tidak menampilkan produk contoh. Begitu backend Admin dihubungkan, seluruh produk aktif otomatis tampil di sini.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onRefreshCatalog}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-zinc-950 px-5 text-sm font-semibold text-white hover:bg-zinc-800"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Muat Ulang Katalog</span>
              </button>
              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-zinc-300 bg-white px-5 text-sm font-semibold text-zinc-900 hover:bg-zinc-100"
              >
                <span>Pesan via WhatsApp</span>
              </a>
            </div>
          </div>
        )}
      </section>

      {/* Best Sellers & Promo Sections when Admin provides data */}
      {bestSellers.length > 0 && (
        <section>
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl">
              Produk Terlaris
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('produk')}
              className="text-xs font-semibold text-zinc-700 hover:text-zinc-950 whitespace-nowrap"
            >
              Lihat Semua →
            </button>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {bestSellers.slice(0, 3).map((product) => (
              <ProductCard
                key={`best-${product.id}`}
                product={product}
                allProducts={products}
                isFavorite={favorites.includes(product.id)}
                onToggleFavorite={onToggleFavorite}
                onSelect={onSelectProduct}
                onQuickAdd={onQuickAdd}
                onQuickCheckout={onQuickCheckout}
              />
            ))}
          </div>
        </section>
      )}

      {promoProducts.length > 0 && (
        <section id="promo-pilihan" className="scroll-mt-20">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl">
              Promo Pilihan
            </h2>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {promoProducts.slice(0, 3).map((product) => (
              <ProductCard
                key={`promo-${product.id}`}
                product={product}
                allProducts={products}
                isFavorite={favorites.includes(product.id)}
                onToggleFavorite={onToggleFavorite}
                onSelect={onSelectProduct}
                onQuickAdd={onQuickAdd}
                onQuickCheckout={onQuickCheckout}
              />
            ))}
          </div>
        </section>
      )}

      {/* Brand Craftsmanship & Store Identity */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
        <div className="overflow-hidden rounded-3xl bg-zinc-900">
          <img
            src={STORE_INFO.craftBannerSrc}
            alt="Proses sablon manual CONSPIRACY SCREEN PRINTING"
            referrerPolicy="no-referrer"
            className="h-64 w-full object-cover lg:h-full"
          />
        </div>
        <div className="flex flex-col justify-between rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-zinc-500">
              {STORE_INFO.brandName}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-zinc-950 sm:text-3xl">
              Kualitas Sablon & Bahan Pilihan dari Boalemo
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-600">
              CONSPIRACY SCREEN PRINTING menyediakan berbagai produk kaos dan layanan sablon dengan
              mengutamakan kualitas, kreativitas, dan kepuasan pelanggan. Dikelola langsung oleh{' '}
              <strong className="text-zinc-950">{STORE_INFO.ownerName}</strong>.
            </p>
            <div className="mt-5 flex items-start gap-2.5 text-sm text-zinc-700">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-zinc-900" />
              <span>
                {STORE_INFO.address} {STORE_INFO.postalCode}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('tentang')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-zinc-950 px-5 text-sm font-semibold text-white hover:bg-zinc-800 whitespace-nowrap"
            >
              <span>Tentang Kami</span>
            </button>
            <a
              href={getWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-zinc-300 px-5 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 whitespace-nowrap"
            >
              <span>WhatsApp {STORE_INFO.whatsappDisplay}</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};

interface CatalogViewProps {
  mode: 'produk' | 'kategori';
  products: Product[];
  categories: string[];
  favorites: string[];
  integrationStatus: IntegrationStatus | null;
  lastSyncedAt?: string | null;
  loadingCatalog: boolean;
  searchQuery: string;
  selectedCategory: string;
  onSearchChange: (q: string) => void;
  onCategoryChange: (cat: string) => void;
  onSelectProduct: (product: Product) => void;
  onToggleFavorite: (productId: string) => void;
  onQuickAdd: (product: Product, size?: string, selections?: SleeveSelection[]) => void;
  onQuickCheckout: (product: Product, size?: string, selections?: SleeveSelection[]) => void;
  onRefreshCatalog: () => void;
  onImportProducts?: (products: Product[]) => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  mode,
  products,
  categories,
  favorites,
  integrationStatus,
  lastSyncedAt,
  loadingCatalog,
  searchQuery,
  selectedCategory,
  onSearchChange,
  onCategoryChange,
  onSelectProduct,
  onToggleFavorite,
  onQuickAdd,
  onQuickCheckout,
  onRefreshCatalog,
  onImportProducts,
}) => {
  const [sortBy, setSortBy] = useState<
    'diperbarui' | 'diskon' | 'terlaris' | 'harga-asc' | 'harga-desc'
  >('diperbarui');
  const [priceRange, setPriceRange] = useState<'all' | 'under-100' | '100-200' | 'over-200'>('all');
  const [quickFilter, setQuickFilter] = useState<'all' | 'discount' | 'updated'>('all');

  const discountedCount = useMemo(
    () => products.filter((p) => getProductPriceRange(p, products).hasAnyDiscount).length,
    [products]
  );
  const updatedCount = useMemo(
    () => products.filter((p) => parseProductUpdateBadge(p) !== null).length,
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory && p.category !== selectedCategory) return false;
      const range = getProductPriceRange(p, products);
      if (quickFilter === 'discount' && !range.hasAnyDiscount) return false;
      if (quickFilter === 'updated' && parseProductUpdateBadge(p) === null) return false;
      if (q) {
        const hay = `${p.name} ${p.description} ${p.category} ${p.sku} ${getDisplaySizes(p).join(' ')} ${p.colors.join(' ')} ${getSleeveTypeLabel(p)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      const price = range.minEffective;
      if (priceRange === 'under-100' && price >= 100000) return false;
      if (priceRange === '100-200' && (price < 100000 || price > 200000)) return false;
      if (priceRange === 'over-200' && price <= 200000) return false;
      return true;
    });

    if (sortBy === 'diskon') {
      return [...list].sort(
        (a, b) =>
          getProductPriceRange(b, products).maxDiscountPercent -
            getProductPriceRange(a, products).maxDiscountPercent ||
          (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt)
      );
    }
    if (sortBy === 'terlaris') {
      return [...list].sort(
        (a, b) => Number(b.isBestSeller) - Number(a.isBestSeller) || b.soldCount - a.soldCount
      );
    }
    if (sortBy === 'harga-asc') {
      return [...list].sort(
        (a, b) =>
          getProductPriceRange(a, products).minEffective - getProductPriceRange(b, products).minEffective
      );
    }
    if (sortBy === 'harga-desc') {
      return [...list].sort(
        (a, b) =>
          getProductPriceRange(b, products).minEffective - getProductPriceRange(a, products).minEffective
      );
    }
    return [...list].sort((a, b) =>
      (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt)
    );
  }, [products, searchQuery, selectedCategory, sortBy, priceRange, quickFilter]);

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-950">
            {mode === 'kategori' ? 'Kategori Produk' : 'Katalog Produk'}
          </h1>
          <p className="mt-1 text-sm text-zinc-600 tabular-nums">
            {filteredProducts.length} produk aktif dari Admin
            {discountedCount > 0 ? ` · ${discountedCount} sedang diskon` : ''}
            {lastSyncedAt ? ` · Sinkron ${formatDateTimeID(lastSyncedAt)}` : ''}.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefreshCatalog}
          disabled={loadingCatalog}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 disabled:opacity-60 whitespace-nowrap self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loadingCatalog ? 'animate-spin' : ''}`} />
          <span>Sinkronkan Katalog</span>
        </button>
      </div>

      {/* Quick Filter Chips: Semua / Promo Diskon / Baru & Diperbarui */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setQuickFilter('all')}
          className={`min-h-[36px] rounded-xl border px-3.5 text-xs font-semibold transition whitespace-nowrap ${
            quickFilter === 'all'
              ? 'border-zinc-950 bg-zinc-950 text-white'
              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
          }`}
        >
          Semua ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setQuickFilter('discount')}
          className={`min-h-[36px] rounded-xl border px-3.5 text-xs font-semibold transition whitespace-nowrap ${
            quickFilter === 'discount'
              ? 'border-red-600 bg-red-600 text-white shadow-sm'
              : discountedCount > 0
                ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400'
          }`}
        >
          Promo Diskon ({discountedCount})
        </button>
        <button
          type="button"
          onClick={() => setQuickFilter('updated')}
          className={`min-h-[36px] rounded-xl border px-3.5 text-xs font-semibold transition whitespace-nowrap ${
            quickFilter === 'updated'
              ? 'border-amber-500 bg-amber-500 text-zinc-950 shadow-sm'
              : updatedCount > 0
                ? 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100'
                : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400'
          }`}
        >
          Baru &amp; Diperbarui ({updatedCount})
        </button>
      </div>

      <IntegrationNotice
        status={integrationStatus}
        onRefresh={onRefreshCatalog}
        refreshing={loadingCatalog}
        onImportProducts={onImportProducts}
        compact
      />

      {/* Category Grid / Filter Bar */}
      {mode === 'kategori' && categories.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onCategoryChange('')}
            className={`rounded-2xl border p-4 text-left transition ${
              !selectedCategory
                ? 'border-zinc-950 bg-zinc-950 text-white'
                : 'border-zinc-200 bg-white text-zinc-900 hover:border-zinc-400'
            }`}
          >
            <p className="text-sm font-semibold">Semua Kategori</p>
            <p className={`mt-1 text-xs tabular-nums ${!selectedCategory ? 'text-zinc-300' : 'text-zinc-500'}`}>
              {products.length} produk
            </p>
          </button>
          {categories.map((cat) => {
            const count = products.filter((p) => p.category === cat).length;
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryChange(cat)}
                className={`rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-zinc-950 bg-zinc-950 text-white'
                    : 'border-zinc-200 bg-white text-zinc-900 hover:border-zinc-400'
                }`}
              >
                <p className="text-sm font-semibold truncate">{cat}</p>
                <p className={`mt-1 text-xs tabular-nums ${active ? 'text-zinc-300' : 'text-zinc-500'}`}>
                  {count} produk
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Search, Price Filter, Sort Toolbar */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-zinc-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari nama produk..."
            className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-9 pr-3 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter kategori"
          value={selectedCategory}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="h-10 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-950 focus:bg-white focus:outline-none"
        >
          <option value="">Semua Kategori</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter harga"
          value={priceRange}
          onChange={(e) =>
            setPriceRange(e.target.value as 'all' | 'under-100' | '100-200' | 'over-200')
          }
          className="h-10 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-zinc-950 focus:bg-white focus:outline-none"
        >
          <option value="all">Semua Harga</option>
          <option value="under-100">Di bawah Rp 100.000</option>
          <option value="100-200">Rp 100.000 – Rp 200.000</option>
          <option value="over-200">Di atas Rp 200.000</option>
        </select>

        <div className="relative flex items-center">
          <SlidersHorizontal className="pointer-events-none absolute left-3 h-4 w-4 text-zinc-400" />
          <select
            aria-label="Urutkan produk"
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as
                  | 'diperbarui'
                  | 'diskon'
                  | 'terlaris'
                  | 'harga-asc'
                  | 'harga-desc'
              )
            }
            className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-9 pr-3 text-sm text-zinc-900 focus:border-zinc-950 focus:bg-white focus:outline-none"
          >
            <option value="diperbarui">Urutkan: Terbaru / Diperbarui</option>
            <option value="diskon">Urutkan: Diskon Terbesar</option>
            <option value="terlaris">Urutkan: Terlaris</option>
            <option value="harga-asc">Harga Terendah</option>
            <option value="harga-desc">Harga Tertinggi</option>
          </select>
        </div>
      </div>

      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              allProducts={products}
              isFavorite={favorites.includes(product.id)}
              onToggleFavorite={onToggleFavorite}
              onSelect={onSelectProduct}
              onQuickAdd={onQuickAdd}
              onQuickCheckout={onQuickCheckout}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center">
          <Shirt className="mx-auto h-10 w-10 text-zinc-400" />
          <h3 className="mt-3 text-lg font-bold text-zinc-950">Tidak ada produk yang cocok</h3>
          <p className="mt-1 text-sm text-zinc-600">
            {products.length === 0
              ? 'Produk akan otomatis tampil begitu database Admin terhubung dan berisi produk aktif.'
              : 'Coba ubah kata kunci pencarian atau filter kategori/harga.'}
          </p>
        </div>
      )}
    </div>
  );
};
