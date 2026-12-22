import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Download,
  Edit3,
  Image as ImageIcon,
  Plus,
  Search,
  Shirt,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  formatRupiah,
  GALLERY_PRESETS,
  PRODUCT_CATEGORIES,
  STANDARD_SIZES,
} from '../lib/constants';
import type { ItemType, Product, SleeveSelectionType } from '../types';

interface ProductsViewProps {
  products: Product[];
  onSaveProduct: (payload: Partial<Product>, existingId?: string) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onUploadImages: (files: File[]) => Promise<string[]>;
}

interface ProductFormState {
  id?: string;
  sku: string;
  name: string;
  description: string;
  category: string;
  itemType: ItemType;
  price: string;
  discountPrice: string;
  unit: string;
  stock: string;
  sleeveType: SleeveSelectionType;
  priceShortSxl: string;
  priceShort2xl3xl: string;
  priceShort4xl5xl: string;
  priceLongSxl: string;
  priceLong2xl3xl: string;
  priceLong4xl5xl: string;
  sizes: string[];
  colorsText: string;
  imagesText: string;
  sizePrices: Record<string, string>;
  isBestSeller: boolean;
  isFeatured: boolean;
  isPublished: boolean;
}

function toInitialForm(p?: Product): ProductFormState {
  if (!p) {
    return {
      sku: `CNSP-${String(Date.now()).slice(-4)}`,
      name: '',
      description: '',
      category: 'Kaos Custom',
      itemType: 'produk',
      price: '95000',
      discountPrice: '',
      unit: 'pcs',
      stock: '30',
      sleeveType: 'keduanya',
      priceShortSxl: '95000',
      priceShort2xl3xl: '105000',
      priceShort4xl5xl: '115000',
      priceLongSxl: '110000',
      priceLong2xl3xl: '120000',
      priceLong4xl5xl: '130000',
      sizes: ['S', 'M', 'L', 'XL', '2XL'],
      colorsText: 'Hitam Jet, Putih Optic',
      imagesText: GALLERY_PRESETS[0].url,
      sizePrices: {},
      isBestSeller: false,
      isFeatured: false,
      isPublished: true,
    };
  }
  const spStr: Record<string, string> = {};
  if (p.sizePrices) {
    for (const [k, v] of Object.entries(p.sizePrices)) {
      if (STANDARD_SIZES.includes(k)) {
        spStr[k] = String(v);
      }
    }
  }
  const sp = p.sleevePrices || {};
  const shortSxl = sp['Lengan Pendek S-XL'] ?? sp['Lengan Pendek'] ?? p.sizePrices?.S ?? p.price;
  const short2xl3xl =
    sp['Lengan Pendek 2XL-3XL'] ?? p.sizePrices?.['2XL'] ?? (shortSxl ? shortSxl + 10000 : 0);
  const short4xl5xl =
    sp['Lengan Pendek 4XL-5XL'] ?? p.sizePrices?.['4XL'] ?? (shortSxl ? shortSxl + 20000 : 0);

  const longSxl = sp['Lengan Panjang S-XL'] ?? sp['Lengan Panjang'] ?? (shortSxl ? shortSxl + 15000 : 0);
  const long2xl3xl =
    sp['Lengan Panjang 2XL-3XL'] ?? (longSxl ? longSxl + 10000 : 0);
  const long4xl5xl =
    sp['Lengan Panjang 4XL-5XL'] ?? (longSxl ? longSxl + 20000 : 0);

  return {
    id: p.id,
    sku: p.sku,
    name: p.name,
    description: p.description,
    category: p.category,
    itemType: p.itemType,
    price: String(p.price),
    discountPrice: p.discountPrice !== null ? String(p.discountPrice) : '',
    unit: p.unit || 'pcs',
    stock: String(p.stock),
    sleeveType: p.sleeveType || 'keduanya',
    priceShortSxl: shortSxl ? String(shortSxl) : '',
    priceShort2xl3xl: short2xl3xl ? String(short2xl3xl) : '',
    priceShort4xl5xl: short4xl5xl ? String(short4xl5xl) : '',
    priceLongSxl: longSxl ? String(longSxl) : '',
    priceLong2xl3xl: long2xl3xl ? String(long2xl3xl) : '',
    priceLong4xl5xl: long4xl5xl ? String(long4xl5xl) : '',
    sizes: p.sizes.length > 0 ? p.sizes : ['M', 'L', 'XL'],
    colorsText: p.colors.join(', '),
    imagesText: p.images.join('\n'),
    sizePrices: spStr,
    isBestSeller: p.isBestSeller,
    isFeatured: p.isFeatured,
    isPublished: p.isPublished,
  };
}

export const ProductsView: React.FC<ProductsViewProps> = ({
  products,
  onSaveProduct,
  onDeleteProduct,
  onUploadImages,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'produk' | 'jasa'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(() => toInitialForm());
  const [saving, setSaving] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (typeFilter !== 'all' && p.itemType !== typeFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, search, typeFilter]);

  const parsedImages = useMemo(
    () =>
      form.imagesText
        .split(/\n+/)
        .map((u) => u.trim())
        .filter(Boolean),
    [form.imagesText]
  );

  const handleOpenAdd = () => {
    setForm(toInitialForm());
    setModalOpen(true);
  };

  const handleOpenEdit = (p: Product) => {
    setForm(toInitialForm(p));
    setModalOpen(true);
  };

  const handleToggleSize = (size: string) => {
    setForm((prev) => {
      const exists = prev.sizes.includes(size);
      return {
        ...prev,
        sizes: exists ? prev.sizes.filter((s) => s !== size) : [...prev.sizes, size],
      };
    });
  };

  const handleFileUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    setUploadingPhotos(true);
    try {
      const urls = await onUploadImages(files);
      if (urls.length > 0) {
        setForm((prev) => {
          const existing = prev.imagesText
            .split(/\n+/)
            .map((u) => u.trim())
            .filter(Boolean);
          const merged = [...existing];
          for (const url of urls) {
            if (!merged.includes(url)) {
              merged.push(url);
            }
          }
          return {
            ...prev,
            imagesText: merged.slice(0, 10).join('\n'),
          };
        });
      }
    } finally {
      setUploadingPhotos(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImageAt = (index: number) => {
    setForm((prev) => {
      const list = prev.imagesText
        .split(/\n+/)
        .map((u) => u.trim())
        .filter(Boolean);
      const next = list.filter((_, idx) => idx !== index);
      return { ...prev, imagesText: next.join('\n') };
    });
  };

  const handleMoveImagePrimary = (index: number) => {
    if (index <= 0) return;
    setForm((prev) => {
      const list = prev.imagesText
        .split(/\n+/)
        .map((u) => u.trim())
        .filter(Boolean);
      if (index >= list.length) return prev;
      const chosen = list[index];
      const next = [chosen, ...list.filter((_, idx) => idx !== index)];
      return { ...prev, imagesText: next.join('\n') };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const basePrice = Math.max(0, Number(form.price) || 0);
      const discVal =
        form.discountPrice.trim() !== '' ? Math.max(0, Number(form.discountPrice) || 0) : null;

      const sleevePrices: NonNullable<Product['sleevePrices']> = {};
      const shortSxl = Number(form.priceShortSxl);
      const short2xl3xl = Number(form.priceShort2xl3xl);
      const short4xl5xl = Number(form.priceShort4xl5xl);
      const longSxl = Number(form.priceLongSxl);
      const long2xl3xl = Number(form.priceLong2xl3xl);
      const long4xl5xl = Number(form.priceLong4xl5xl);

      if (Number.isFinite(shortSxl) && shortSxl > 0) {
        sleevePrices['Lengan Pendek'] = shortSxl;
        sleevePrices['Lengan Pendek S-XL'] = shortSxl;
      }
      if (Number.isFinite(short2xl3xl) && short2xl3xl > 0) {
        sleevePrices['Lengan Pendek 2XL-3XL'] = short2xl3xl;
      }
      if (Number.isFinite(short4xl5xl) && short4xl5xl > 0) {
        sleevePrices['Lengan Pendek 4XL-5XL'] = short4xl5xl;
      }
      if (Number.isFinite(longSxl) && longSxl > 0) {
        sleevePrices['Lengan Panjang'] = longSxl;
        sleevePrices['Lengan Panjang S-XL'] = longSxl;
      }
      if (Number.isFinite(long2xl3xl) && long2xl3xl > 0) {
        sleevePrices['Lengan Panjang 2XL-3XL'] = long2xl3xl;
      }
      if (Number.isFinite(long4xl5xl) && long4xl5xl > 0) {
        sleevePrices['Lengan Panjang 4XL-5XL'] = long4xl5xl;
      }

      const sizePrices: Record<string, number> = {};
      for (const s of form.sizes) {
        const manualVal = Number(form.sizePrices[s]);
        if (Number.isFinite(manualVal) && manualVal > 0) {
          sizePrices[s] = manualVal;
        } else if (['S', 'M', 'L', 'XL'].includes(s) && shortSxl > 0) {
          sizePrices[s] = shortSxl;
        } else if (['2XL', '3XL'].includes(s) && short2xl3xl > 0) {
          sizePrices[s] = short2xl3xl;
        } else if (['4XL', '5XL'].includes(s) && short4xl5xl > 0) {
          sizePrices[s] = short4xl5xl;
        }
      }

      const payload: Partial<Product> = {
        sku: form.sku.trim(),
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category.trim(),
        itemType: form.itemType,
        price: basePrice,
        discountPrice: discVal !== null && discVal < basePrice ? discVal : null,
        unit: form.unit.trim() || 'pcs',
        stock: Math.max(0, Number(form.stock) || 0),
        sleeveType: form.sleeveType,
        sleevePrices,
        sizePrices,
        sizes: form.sizes,
        colors: form.colorsText
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
        images: parsedImages.slice(0, 10),
        isBestSeller: form.isBestSeller,
        isFeatured: form.isFeatured,
        isPublished: form.isPublished,
        active: form.isPublished,
      };

      await onSaveProduct(payload, form.id);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleExportCatalogJson = () => {
    const activeCatalog = products
      .filter((p) => p.isPublished && p.active)
      .map((p) => {
        const sp = p.sleevePrices || {};
        return {
          ...p,
          sellPriceShort: sp['Lengan Pendek S-XL'] ?? sp['Lengan Pendek'] ?? p.price,
          sellPriceShort2xl3xl: sp['Lengan Pendek 2XL-3XL'] ?? p.sizePrices?.['2XL'] ?? p.price,
          sellPriceShort4xl5xl: sp['Lengan Pendek 4XL-5XL'] ?? p.sizePrices?.['4XL'] ?? p.price,
          sellPriceLong: sp['Lengan Panjang S-XL'] ?? sp['Lengan Panjang'] ?? p.price,
          sellPriceLong2xl3xl: sp['Lengan Panjang 2XL-3XL'] ?? p.price,
          sellPriceLong4xl5xl: sp['Lengan Panjang 4XL-5XL'] ?? p.price,
        };
      });
    const blob = new Blob([JSON.stringify({ products: activeCatalog }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `katalog-conspiracy-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const categoriesForSelect = PRODUCT_CATEGORIES.includes(form.category)
    ? PRODUCT_CATEGORIES
    : [form.category, ...PRODUCT_CATEGORIES];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            Produk &amp; Jasa Sablon
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Kelola katalog kaos, tarif sablon, harga lengan S-XL hingga 5XL, galeri multi-foto,
            serta ekspor JSON untuk aplikasi Customer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCatalogJson}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Ekspor JSON Katalog</span>
          </button>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tambah Item</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama produk, SKU, atau kategori..."
            className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 pl-9 pr-3 text-xs focus:border-zinc-950 focus:bg-white focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'produk', label: 'Produk Kaos' },
              { id: 'jasa', label: 'Jasa Sablon' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTypeFilter(f.id)}
              className={`h-8 rounded-lg px-3 text-xs font-semibold transition ${
                typeFilter === f.id
                  ? 'bg-zinc-950 text-white'
                  : 'bg-zinc-100 text-zinc-600 hover:text-zinc-950'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Catalog Table */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Jenis / Kategori</th>
                <th className="px-4 py-3">Ukuran &amp; Lengan</th>
                <th className="px-4 py-3 text-right">Harga</th>
                <th className="px-4 py-3 text-right">Stok</th>
                <th className="px-4 py-3">Publikasi</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-zinc-500">
                    Tidak ada item yang cocok dengan pencarian Anda.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100">
                          {p.images[0] ? (
                            <img
                              src={p.images[0]}
                              alt={p.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-zinc-400">
                              <Shirt className="h-5 w-5" />
                            </div>
                          )}
                          {p.images.length > 1 && (
                            <span className="absolute bottom-0.5 right-0.5 rounded bg-black/80 px-1 font-mono text-[9px] font-bold text-white">
                              +{p.images.length - 1}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-zinc-950 line-clamp-1">{p.name}</p>
                          <p className="font-mono text-[11px] text-zinc-500">
                            {p.sku}
                            {p.images.length > 1 ? ` · ${p.images.length} foto` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-medium text-zinc-800">{p.category}</span>
                      <div className="text-[11px] text-zinc-500">
                        {p.itemType === 'jasa' ? 'Jasa Sablon' : 'Produk Jadi'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-[11px] text-zinc-700">
                        {p.sizes.length > 0 ? p.sizes.join(', ') : 'Standar'}
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        {p.sleeveType === 'keduanya'
                          ? 'Pendek & Panjang'
                          : p.sleeveType === 'panjang'
                            ? 'Lengan Panjang'
                            : p.sleeveType === 'pendek'
                              ? 'Lengan Pendek'
                              : '-'}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {p.discountPrice !== null ? (
                        <>
                          <div className="font-bold text-zinc-950">
                            {formatRupiah(p.discountPrice)}
                          </div>
                          <div className="text-[10px] text-zinc-400 line-through">
                            {formatRupiah(p.price)}
                          </div>
                        </>
                      ) : (
                        <div className="font-bold text-zinc-950">{formatRupiah(p.price)}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <span
                        className={`inline-block rounded-md border px-2 py-0.5 font-semibold ${
                          p.stock === 0
                            ? 'border-red-200 bg-red-50 text-red-700'
                            : p.stock <= 15
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-zinc-200 bg-zinc-50 text-zinc-800'
                        }`}
                      >
                        {p.stock} {p.unit}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                          p.isPublished
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-zinc-200 bg-zinc-100 text-zinc-600'
                        }`}
                      >
                        {p.isPublished ? 'Aktif' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(p)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100"
                          aria-label={`Ubah ${p.name}`}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteProduct(p.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Hapus ${p.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white shadow-xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-200 bg-white px-6 py-4">
              <h2 className="text-xl font-bold text-zinc-950">
                {form.id ? 'Edit Produk / Jasa' : 'Tambah Produk / Jasa Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6 text-xs">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-zinc-700">Nama Produk / Jasa *</label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Contoh: Kaos Streetwear CONSPIRACY — Yellow Series"
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-950 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">SKU *</label>
                  <input
                    required
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono text-xs focus:border-zinc-950 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Tipe</label>
                  <select
                    value={form.itemType}
                    onChange={(e) =>
                      setForm({ ...form, itemType: e.target.value as ItemType })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 text-xs focus:border-zinc-950 focus:outline-none"
                  >
                    <option value="produk">Produk Kaos</option>
                    <option value="jasa">Jasa Sablon</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Kategori</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 text-xs focus:border-zinc-950 focus:outline-none"
                  >
                    {categoriesForSelect.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Model Lengan</label>
                  <select
                    value={form.sleeveType}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        sleeveType: e.target.value as SleeveSelectionType,
                      })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 text-xs focus:border-zinc-950 focus:outline-none"
                  >
                    <option value="keduanya">Pendek &amp; Panjang</option>
                    <option value="pendek">Lengan Pendek Saja</option>
                    <option value="panjang">Lengan Panjang Saja</option>
                    <option value="">Tidak Berlaku</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Harga Normal (Rp) *</label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono text-xs focus:border-zinc-950 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Harga Diskon (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.discountPrice}
                    onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
                    placeholder="Kosongkan jika tidak"
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono text-xs focus:border-zinc-950 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Stok *</label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono text-xs focus:border-zinc-950 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Satuan</label>
                  <input
                    type="text"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 text-xs focus:border-zinc-950 focus:outline-none"
                  />
                </div>
              </div>

              {/* 6 Kolom Harga Lengan Pendek & Lengan Panjang per Ukuran */}
              <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                <p className="font-semibold text-zinc-900">
                  Pengaturan Harga per Lengan &amp; Kelompok Ukuran
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-semibold text-zinc-700">
                      Harga Lengan pendek S-XL (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.priceShortSxl}
                      onChange={(e) => setForm({ ...form, priceShortSxl: e.target.value })}
                      placeholder="Contoh: 95000"
                      className="h-9 w-full rounded-lg border border-zinc-300 bg-white px-3 font-mono text-xs focus:border-zinc-950 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-zinc-700">
                      Harga Lengan pendek 2XL-3XL (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.priceShort2xl3xl}
                      onChange={(e) => setForm({ ...form, priceShort2xl3xl: e.target.value })}
                      placeholder="Contoh: 105000"
                      className="h-9 w-full rounded-lg border border-zinc-300 bg-white px-3 font-mono text-xs focus:border-zinc-950 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-zinc-700">
                      Harga Lengan pendek 4XL-5XL (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.priceShort4xl5xl}
                      onChange={(e) => setForm({ ...form, priceShort4xl5xl: e.target.value })}
                      placeholder="Contoh: 115000"
                      className="h-9 w-full rounded-lg border border-zinc-300 bg-white px-3 font-mono text-xs focus:border-zinc-950 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 border-t border-zinc-200 pt-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-semibold text-zinc-700">
                      Harga Lengan Panjang S-XL (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.priceLongSxl}
                      onChange={(e) => setForm({ ...form, priceLongSxl: e.target.value })}
                      placeholder="Contoh: 110000"
                      className="h-9 w-full rounded-lg border border-zinc-300 bg-white px-3 font-mono text-xs focus:border-zinc-950 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-zinc-700">
                      Harga Lengan Panjang 2XL-3XL (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.priceLong2xl3xl}
                      onChange={(e) => setForm({ ...form, priceLong2xl3xl: e.target.value })}
                      placeholder="Contoh: 120000"
                      className="h-9 w-full rounded-lg border border-zinc-300 bg-white px-3 font-mono text-xs focus:border-zinc-950 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-zinc-700">
                      Harga Lengan Panjang 4XL-5XL (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.priceLong4xl5xl}
                      onChange={(e) => setForm({ ...form, priceLong4xl5xl: e.target.value })}
                      placeholder="Contoh: 130000"
                      className="h-9 w-full rounded-lg border border-zinc-300 bg-white px-3 font-mono text-xs focus:border-zinc-950 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-semibold text-zinc-700">
                  Ukuran Tersedia &amp; Penyesuaian Harga Satuan (Opsional)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {STANDARD_SIZES.map((s) => {
                    const active = form.sizes.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleToggleSize(s)}
                        className={`h-8 min-w-[44px] rounded-lg border px-2.5 font-mono text-xs font-semibold transition ${
                          active
                            ? 'border-zinc-950 bg-zinc-950 text-white'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
                {form.sizes.length > 0 && (
                  <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {form.sizes.map((s) => (
                      <div
                        key={s}
                        className="flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1"
                      >
                        <span className="w-8 font-mono font-bold text-zinc-700">{s}</span>
                        <input
                          type="number"
                          min={0}
                          placeholder={form.price}
                          value={form.sizePrices[s] || ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              sizePrices: { ...form.sizePrices, [s]: e.target.value },
                            })
                          }
                          className="w-full bg-transparent font-mono text-[11px] focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block font-semibold text-zinc-700">
                  Pilihan Warna (pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={form.colorsText}
                  onChange={(e) => setForm({ ...form, colorsText: e.target.value })}
                  placeholder="Hitam Jet, Putih Optic, Kuning Mustard"
                  className="h-10 w-full rounded-lg border border-zinc-300 px-3 text-xs focus:border-zinc-950 focus:outline-none"
                />
              </div>

              {/* URL Foto Produk + Multi-Upload & Multi-Image Preview */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-semibold text-zinc-700">
                    URL Foto Produk (satu URL per baris) — {parsedImages.length} Foto
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      multiple
                      onChange={(e) => void handleFileUploadChange(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingPhotos}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-zinc-950 px-2.5 text-[11px] font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
                    >
                      <Upload className="h-3 w-3" />
                      <span>{uploadingPhotos ? 'Mengunggah...' : 'Upload Foto (Bisa Banyak)'}</span>
                    </button>
                    {GALLERY_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            imagesText: prev.imagesText.trim()
                              ? `${prev.imagesText.trim()}\n${preset.url}`
                              : preset.url,
                          }))
                        }
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2 text-[10px] font-medium text-zinc-700 hover:bg-zinc-100"
                      >
                        <ImageIcon className="h-3 w-3" />
                        <span>+ {preset.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={form.imagesText}
                  onChange={(e) => setForm({ ...form, imagesText: e.target.value })}
                  placeholder="Masukkan satu URL foto per baris atau klik Upload Foto di atas..."
                  className="w-full rounded-lg border border-zinc-300 p-2.5 font-mono text-[11px] focus:border-zinc-950 focus:outline-none"
                />

                {parsedImages.length > 0 && (
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-zinc-700">
                        Pratinjau Galeri Foto ({parsedImages.length} gambar ditampilkan)
                      </span>
                      <span className="text-[10px] text-zinc-500">
                        Foto 1 tampil sebagai foto utama
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                      {parsedImages.map((imgUrl, idx) => (
                        <div
                          key={`${imgUrl}-${idx}`}
                          className="group relative overflow-hidden rounded-lg border border-zinc-200 bg-white"
                        >
                          <div className="aspect-square w-full bg-zinc-100">
                            <img
                              src={imgUrl}
                              alt={`Foto Produk ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="flex items-center justify-between border-t border-zinc-100 px-1.5 py-1 text-[10px]">
                            <span className="font-mono font-semibold text-zinc-700">
                              {idx === 0 ? 'Utama' : `#${idx + 1}`}
                            </span>
                            <div className="flex items-center gap-0.5">
                              {idx > 0 && (
                                <button
                                  type="button"
                                  onClick={() => handleMoveImagePrimary(idx)}
                                  title="Jadikan Foto Utama"
                                  className="flex h-5 w-5 items-center justify-center rounded text-zinc-600 hover:bg-zinc-200"
                                >
                                  <ArrowUp className="h-3 w-3" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleRemoveImageAt(idx)}
                                title="Hapus Foto"
                                className="flex h-5 w-5 items-center justify-center rounded text-red-600 hover:bg-red-50"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block font-semibold text-zinc-700">Deskripsi</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Spesifikasi bahan cotton combed, jenis tinta sablon, estimasi pengerjaan..."
                  className="w-full rounded-lg border border-zinc-300 p-3 text-xs focus:border-zinc-950 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-4 border-t border-zinc-100 pt-3">
                <label className="inline-flex items-center gap-2 font-medium text-zinc-800">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                    className="h-4 w-4 rounded border-zinc-300 accent-zinc-950"
                  />
                  <span>Tampilkan di Katalog Customer</span>
                </label>
                <label className="inline-flex items-center gap-2 font-medium text-zinc-800">
                  <input
                    type="checkbox"
                    checked={form.isBestSeller}
                    onChange={(e) => setForm({ ...form, isBestSeller: e.target.checked })}
                    className="h-4 w-4 rounded border-zinc-300 accent-zinc-950"
                  />
                  <span>Terlaris</span>
                </label>
                <label className="inline-flex items-center gap-2 font-medium text-zinc-800">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                    className="h-4 w-4 rounded border-zinc-300 accent-zinc-950"
                  />
                  <span>Produk Unggulan</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-10 rounded-lg border border-zinc-300 px-4 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-10 rounded-lg bg-zinc-950 px-5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
