import React, { useState } from 'react';
import { Bell, Edit3, Plus, Send, Trash2, X } from 'lucide-react';
import {
  formatDateTimeID,
  GALLERY_PRESETS,
  PRODUCT_CATEGORIES,
} from '../lib/constants';
import type { Banner, NotificationItem } from '../types';

interface BannersViewProps {
  banners: Banner[];
  onSaveBanner: (payload: Partial<Banner>, existingId?: string) => Promise<void>;
  onDeleteBanner: (id: string) => Promise<void>;
}

export const BannersView: React.FC<BannersViewProps> = ({
  banners,
  onSaveBanner,
  onDeleteBanner,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [imageUrl, setImageUrl] = useState(GALLERY_PRESETS[0].url);
  const [ctaLabel, setCtaLabel] = useState('Lihat Katalog');
  const [targetCategory, setTargetCategory] = useState(PRODUCT_CATEGORIES[0]);
  const [active, setActive] = useState(true);
  const [sortOrder, setSortOrder] = useState('1');
  const [saving, setSaving] = useState(false);

  const openAdd = () => {
    setEditingId(undefined);
    setTitle('');
    setSubtitle('');
    setImageUrl(GALLERY_PRESETS[0].url);
    setCtaLabel('Lihat Katalog');
    setTargetCategory(PRODUCT_CATEGORIES[0]);
    setActive(true);
    setSortOrder(String(banners.length + 1));
    setModalOpen(true);
  };

  const openEdit = (b: Banner) => {
    setEditingId(b.id);
    setTitle(b.title);
    setSubtitle(b.subtitle);
    setImageUrl(b.imageUrl);
    setCtaLabel(b.ctaLabel);
    setTargetCategory(b.targetCategory);
    setActive(b.active);
    setSortOrder(String(b.sortOrder));
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onSaveBanner(
        {
          title: title.trim(),
          subtitle: subtitle.trim(),
          imageUrl: imageUrl.trim(),
          ctaLabel: ctaLabel.trim() || 'Lihat Katalog',
          targetCategory,
          active,
          sortOrder: Math.max(0, Number(sortOrder) || 1),
        },
        editingId
      );
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            Banner Promo Storefront
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Atur banner promosi utama yang tampil di halaman beranda toko pelanggan.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 text-xs font-semibold text-white hover:bg-zinc-800"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Tambah Banner</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {banners.map((b) => (
          <article
            key={b.id}
            className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white"
          >
            <div className="relative h-44 w-full bg-zinc-100">
              <img
                src={b.imageUrl}
                alt={b.title}
                className="h-full w-full object-cover"
              />
              <span
                className={`absolute left-3 top-3 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                  b.active
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-zinc-200 bg-zinc-100 text-zinc-700'
                }`}
              >
                {b.active ? 'Aktif' : 'Nonaktif'}
              </span>
              <span className="absolute right-3 top-3 rounded-md bg-zinc-950/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                Urutan #{b.sortOrder}
              </span>
            </div>
            <div className="flex flex-1 flex-col p-4">
              <h3 className="text-base font-bold text-zinc-950">{b.title}</h3>
              <p className="mt-1 text-xs text-zinc-600">{b.subtitle}</p>
              <div className="mt-auto flex items-center justify-between border-t border-zinc-100 pt-3 text-xs">
                <span className="font-medium text-zinc-500">
                  Tombol: <strong className="text-zinc-900">{b.ctaLabel}</strong>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(b)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 px-2.5 font-semibold text-zinc-700 hover:bg-zinc-100"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteBanner(b.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    aria-label={`Hapus ${b.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
              <h2 className="text-xl font-bold text-zinc-950">
                {editingId ? 'Edit Banner' : 'Tambah Banner Promo'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5 p-6 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-zinc-700">Judul Banner *</label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-10 w-full rounded-lg border border-zinc-300 px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-zinc-700">Subjudul</label>
                <textarea
                  rows={2}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 p-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-zinc-700">URL Gambar Banner</label>
                <div className="mb-1.5 flex flex-wrap gap-1">
                  {GALLERY_PRESETS.map((g) => (
                    <button
                      key={g.label}
                      type="button"
                      onClick={() => setImageUrl(g.url)}
                      className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[10px] font-medium hover:bg-zinc-100"
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono text-[11px]"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Teks Tombol</label>
                  <input
                    type="text"
                    value={ctaLabel}
                    onChange={(e) => setCtaLabel(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Kategori Target</label>
                  <select
                    value={targetCategory}
                    onChange={(e) => setTargetCategory(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-2.5"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Urutan</label>
                  <input
                    type="number"
                    min={1}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono"
                  />
                </div>
              </div>
              <label className="inline-flex items-center gap-2 font-medium text-zinc-800">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 accent-zinc-950"
                />
                <span>Tampilkan banner di aplikasi Customer</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-10 rounded-lg border border-zinc-300 px-4 font-semibold text-zinc-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-10 rounded-lg bg-zinc-950 px-5 font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Banner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface NotificationsViewProps {
  notifications: NotificationItem[];
  onCreateNotification: (payload: {
    title: string;
    message: string;
    type: NotificationItem['type'];
    orderNumber?: string;
    broadcast: boolean;
  }) => Promise<void>;
  onDeleteNotification: (id: string) => Promise<void>;
}

export const AdminNotificationsView: React.FC<NotificationsViewProps> = ({
  notifications,
  onCreateNotification,
  onDeleteNotification,
}) => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<NotificationItem['type']>('promo');
  const [orderNumber, setOrderNumber] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setSending(true);
    try {
      await onCreateNotification({
        title: title.trim(),
        message: message.trim(),
        type,
        orderNumber: orderNumber.trim() || undefined,
        broadcast: true,
      });
      setTitle('');
      setMessage('');
      setOrderNumber('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
          Notifikasi Pelanggan
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Kirim pengumuman promo, jadwal produksi, atau pemberitahuan status pesanan ke pelanggan.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleSend}
          className="space-y-3.5 rounded-xl border border-zinc-200 bg-white p-5 text-xs lg:col-span-1"
        >
          <h2 className="text-lg font-bold text-zinc-950">Buat Notifikasi Baru</h2>
          <div>
            <label className="mb-1 block font-semibold text-zinc-700">Jenis</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as NotificationItem['type'])}
              className="h-10 w-full rounded-lg border border-zinc-300 px-3"
            >
              <option value="promo">Promo / Diskon</option>
              <option value="order">Update Pesanan</option>
              <option value="info">Informasi Toko</option>
              <option value="sync">Sinkronisasi</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block font-semibold text-zinc-700">Judul *</label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Promo Kaos Komunitas"
              className="h-10 w-full rounded-lg border border-zinc-300 px-3"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-zinc-700">
              No. Order (Opsional)
            </label>
            <input
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="ORD-2026-1001"
              className="h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-zinc-700">Isi Pesan *</label>
            <textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tulis informasi promo atau progres pesanan..."
              className="w-full rounded-lg border border-zinc-300 p-3"
            />
          </div>
          <button
            type="submit"
            disabled={sending}
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-zinc-950 font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{sending ? 'Mengirim...' : 'Kirim Notifikasi'}</span>
          </button>
        </form>

        <div className="space-y-3 lg:col-span-2">
          {notifications.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center text-xs text-zinc-500">
              <Bell className="mx-auto h-8 w-8 text-zinc-400" />
              <p className="mt-2">Belum ada riwayat notifikasi terkirim.</p>
            </div>
          ) : (
            notifications.map((n) => (
              <article
                key={n.id}
                className="flex items-start justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-4 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-zinc-700">
                      {n.type}
                    </span>
                    {n.orderNumber && (
                      <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-800">
                        {n.orderNumber}
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-zinc-400">
                      {formatDateTimeID(n.createdAt)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold text-zinc-950">{n.title}</h3>
                  <p className="mt-0.5 text-zinc-600">{n.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void onDeleteNotification(n.id)}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                  aria-label="Hapus notifikasi"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
