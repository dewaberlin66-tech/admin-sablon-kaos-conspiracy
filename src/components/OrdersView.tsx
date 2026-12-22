import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  MessageCircle,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ALL_ORDER_STATUSES,
  formatDateTimeID,
  formatRupiah,
  getOrderStatusBadgeClass,
  getPaymentStatusLabel,
  STORE_DEFAULTS,
} from '../lib/constants';
import { downloadNotaPdf } from '../lib/notaPdf';
import type { Order, OrderStatus, PaymentStatus, Product, StoreSettings } from '../types';

interface OrdersViewProps {
  orders: Order[];
  products: Product[];
  settings?: StoreSettings;
  selectedOrder: Order | null;
  onSelectOrder: (order: Order | null) => void;
  onCreateOrder: (payload: Record<string, unknown>) => Promise<void>;
  onUpdateOrder: (
    orderNumber: string,
    patch: Partial<{
      status: OrderStatus;
      statusNote: string;
      paymentStatus: PaymentStatus;
      paidAmount: number;
      dueDate: string;
      notes: string;
    }>
  ) => Promise<void>;
  onDeleteOrder: (orderNumber: string) => Promise<void>;
}

export const OrdersView: React.FC<OrdersViewProps> = ({
  orders,
  products,
  settings,
  selectedOrder,
  onSelectOrder,
  onCreateOrder,
  onUpdateOrder,
  onDeleteOrder,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [createOpen, setCreateOpen] = useState(false);

  // Edit drawer state
  const [editStatus, setEditStatus] = useState<OrderStatus>('Pesanan Baru');
  const [editNote, setEditNote] = useState('');
  const [editPaymentStatus, setEditPaymentStatus] = useState<PaymentStatus>('belum_bayar');
  const [editPaidAmount, setEditPaidAmount] = useState('0');
  const [editDueDate, setEditDueDate] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notaOrder, setNotaOrder] = useState<Order | null>(null);
  const [savingPdf, setSavingPdf] = useState(false);
  const [pdfFeedback, setPdfFeedback] = useState<string | null>(null);

  // Create order modal state
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newAddress, setNewAddress] = useState('Desa Tri Rukun, Wonosari, Kab. Boalemo');
  const [newProductId, setNewProductId] = useState(products[0]?.id || '');
  const [newSize, setNewSize] = useState('L');
  const [newColor, setNewColor] = useState('Hitam');
  const [newQty, setNewQty] = useState('12');
  const [newPaid, setNewPaid] = useState('0');
  const [newDueDate, setNewDueDate] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [creating, setCreating] = useState(false);

  const openOrderModal = (order: Order) => {
    onSelectOrder(order);
    setEditStatus(order.status);
    setEditNote(order.statusNote || '');
    setEditPaymentStatus(order.paymentStatus);
    setEditPaidAmount(String(order.paidAmount || 0));
    setEditDueDate(order.dueDate || '');
  };

  const buildMergedOrderForNota = (baseOrder: Order): Order => {
    const paid = Math.min(baseOrder.total, Math.max(0, Number(editPaidAmount) || 0));
    const remaining = Math.max(0, baseOrder.total - paid);
    return {
      ...baseOrder,
      status: editStatus,
      statusNote: editNote.trim() || baseOrder.statusNote,
      paymentStatus: editPaymentStatus,
      paidAmount: paid,
      remainingAmount: remaining,
      dueDate: editDueDate.trim() || baseOrder.dueDate,
    };
  };

  const handleOpenNotaPreview = (baseOrder: Order) => {
    setPdfFeedback(null);
    setNotaOrder(buildMergedOrderForNota(baseOrder));
  };

  const handleDownloadPdf = async (targetOrder: Order) => {
    setSavingPdf(true);
    setPdfFeedback(null);
    try {
      const fileName = await downloadNotaPdf(targetOrder, settings);
      setPdfFeedback(`File ${fileName} berhasil disimpan dalam format PDF.`);
    } catch {
      setPdfFeedback('Gagal membuat file PDF. Coba lagi.');
    } finally {
      setSavingPdf(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  const handleSaveUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSavingEdit(true);
    try {
      await onUpdateOrder(selectedOrder.orderNumber, {
        status: editStatus,
        statusNote: editNote.trim(),
        paymentStatus: editPaymentStatus,
        paidAmount: Math.max(0, Number(editPaidAmount) || 0),
        dueDate: editDueDate.trim(),
      });
      onSelectOrder(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomerName.trim() || !newCustomerPhone.trim()) return;
    setCreating(true);
    try {
      const prod = products.find((p) => p.id === newProductId) || products[0];
      const unitPrice = prod ? (prod.discountPrice ?? prod.price) : 95000;
      const qty = Math.max(1, Number(newQty) || 1);
      await onCreateOrder({
        customerName: newCustomerName.trim(),
        customerPhone: newCustomerPhone.trim(),
        shippingAddress: newAddress.trim(),
        dueDate: newDueDate.trim(),
        paidAmount: Math.max(0, Number(newPaid) || 0),
        notes: newNotes.trim(),
        items: [
          {
            productId: prod?.id || 'custom',
            name: prod?.name || 'Sablon Kaos Custom',
            size: newSize,
            color: newColor.trim() || 'Hitam',
            quantity: qty,
            unitPrice,
            imageUrl: prod?.images[0] || '',
          },
        ],
      });
      setCreateOpen(false);
      setNewCustomerName('');
      setNewCustomerPhone('');
      setNewNotes('');
    } finally {
      setCreating(false);
    }
  };

  const handleCopySummary = async (order: Order) => {
    const lines = [
      `NOTA PESANAN CONSPIRACY SCREEN PRINTING`,
      `No. Order: ${order.orderNumber}`,
      `Pelanggan: ${order.customerName} (${order.customerPhone})`,
      `Status Produksi: ${order.status}`,
      ...order.items.map(
        (i) => `- ${i.name} (${i.size}, ${i.color}) x${i.quantity} = ${formatRupiah(i.lineTotal)}`
      ),
      `Total: ${formatRupiah(order.total)}`,
      `Sudah Dibayar: ${formatRupiah(order.paidAmount)} | Sisa: ${formatRupiah(order.remainingAmount)}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(lines);
      setCopiedId(order.orderNumber);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard restriction
    }
  };

  const brandName = settings?.brandName || STORE_DEFAULTS.brandName;
  const storeAddress = settings?.address || STORE_DEFAULTS.address;
  const storePostal = settings?.postalCode || STORE_DEFAULTS.postalCode;
  const storeWhatsapp = settings?.whatsapp || STORE_DEFAULTS.whatsapp;

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            Pesanan &amp; Produksi 9 Tahap
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Perbarui status produksi dari Pesanan Baru hingga Selesai, cetak nota resmi PDF/printer,
            serta catat DP dan pelunasan.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 text-xs font-semibold text-white hover:bg-zinc-800"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Catat Pesanan Baru</span>
        </button>
      </div>

      {/* Filters */}
      <div className="no-print flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor order, nama pelanggan, atau nomor WA..."
            className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 pl-9 pr-3 text-xs focus:border-zinc-950 focus:bg-white focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`h-8 shrink-0 rounded-lg px-3 text-xs font-semibold ${
              statusFilter === 'all'
                ? 'bg-zinc-950 text-white'
                : 'bg-zinc-100 text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Semua ({orders.length})
          </button>
          {ALL_ORDER_STATUSES.map((st) => {
            const count = orders.filter((o) => o.status === st).length;
            if (count === 0 && statusFilter !== st) return null;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`h-8 shrink-0 rounded-lg px-3 text-xs font-semibold ${
                  statusFilter === st
                    ? 'bg-zinc-950 text-white'
                    : 'bg-zinc-100 text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {st} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Orders Table */}
      <div className="no-print overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="px-4 py-3">Order &amp; Tanggal</th>
                <th className="px-4 py-3">Pelanggan</th>
                <th className="px-4 py-3">Ringkasan Item</th>
                <th className="px-4 py-3">Status Produksi</th>
                <th className="px-4 py-3">Pembayaran</th>
                <th className="px-4 py-3 text-right">Tagihan</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-zinc-500">
                    Belum ada pesanan yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filtered.map((order) => {
                  const pay = getPaymentStatusLabel(order.paymentStatus);
                  const totalQty = order.items.reduce((s, i) => s + i.quantity, 0);
                  return (
                    <tr key={order.orderNumber} className="hover:bg-zinc-50/70">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-mono font-bold text-zinc-950">
                          {order.orderNumber}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          {formatDateTimeID(order.createdAt)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-zinc-900">{order.customerName}</div>
                        <div className="font-mono text-[11px] text-zinc-500">
                          {order.customerPhone}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="max-w-xs truncate font-medium text-zinc-800">
                          {order.items[0]?.name || 'Custom Order'}
                        </div>
                        <div className="font-mono text-[11px] text-zinc-500 tabular-nums">
                          {totalQty} pcs
                          {order.dueDate ? ` · Target: ${order.dueDate}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold ${getOrderStatusBadgeClass(
                            order.status
                          )}`}
                        >
                          {order.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold ${pay.className}`}
                        >
                          {pay.label}
                        </span>
                        {order.remainingAmount > 0 && (
                          <div className="mt-0.5 font-mono text-[10px] text-zinc-500 tabular-nums">
                            Sisa: {formatRupiah(order.remainingAmount)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-zinc-950 tabular-nums whitespace-nowrap">
                        {formatRupiah(order.total)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openOrderModal(order)}
                            className="h-8 rounded-lg bg-zinc-950 px-3 text-[11px] font-semibold text-white hover:bg-zinc-800"
                          >
                            Kelola
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteOrder(order.orderNumber)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            aria-label={`Hapus ${order.orderNumber}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manage / 9-Stage Status Modal */}
      {selectedOrder && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white shadow-xl">
            <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-white px-6 py-4">
              <div>
                <p className="font-mono text-xs font-semibold text-zinc-500">
                  {selectedOrder.orderNumber}
                </p>
                <h2 className="text-xl font-bold text-zinc-950">
                  {selectedOrder.customerName}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenNotaPreview(selectedOrder)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-zinc-950 px-3 text-[11px] font-semibold text-white hover:bg-zinc-800"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Cetak Nota</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopySummary(selectedOrder)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 px-2.5 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100"
                >
                  {copiedId === selectedOrder.orderNumber ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedId === selectedOrder.orderNumber ? 'Disalin' : 'Salin Nota'}</span>
                </button>
                <a
                  href={`https://wa.me/${selectedOrder.customerPhone.replace(/^0/, '62').replace(/[^\d]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#25d366] px-2.5 text-[11px] font-semibold text-zinc-950 hover:bg-[#22c55e]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WA</span>
                </a>
                <button
                  type="button"
                  onClick={() => onSelectOrder(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100"
                  aria-label="Tutup modal kelola"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveUpdate} className="space-y-5 p-6 text-xs">
              {/* Line items */}
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                <p className="font-semibold text-zinc-900">Detail Item &amp; Pengiriman</p>
                <p className="mt-1 text-zinc-600">{selectedOrder.shippingAddress || '-'}</p>
                {selectedOrder.notes && (
                  <p className="mt-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-amber-900">
                    Catatan Pelanggan: {selectedOrder.notes}
                  </p>
                )}
                <ul className="mt-3 divide-y divide-zinc-200 border-t border-zinc-200 pt-2">
                  {selectedOrder.items.map((item, idx) => (
                    <li key={idx} className="flex justify-between py-1.5">
                      <span>
                        {item.name} ({item.size}
                        {item.sleeve ? ` · ${item.sleeve}` : ''} · {item.color}) &times;{' '}
                        <strong className="font-mono">{item.quantity}</strong>
                      </span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatRupiah(item.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex justify-between border-t border-zinc-200 pt-2 font-mono text-sm font-bold text-zinc-950">
                  <span>Total Tagihan</span>
                  <span className="tabular-nums">{formatRupiah(selectedOrder.total)}</span>
                </div>
              </div>

              {/* 9-stage picker */}
              <div>
                <label className="mb-2 block font-semibold text-zinc-900">
                  Pilih Tahap Produksi (9 Tahap)
                </label>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {ALL_ORDER_STATUSES.map((st, idx) => {
                    const active = editStatus === st;
                    const isCancel = st === 'Dibatalkan';
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setEditStatus(st)}
                        className={`rounded-lg border px-2 py-2 text-left transition ${
                          active
                            ? isCancel
                              ? 'border-red-600 bg-red-600 text-white'
                              : 'border-zinc-950 bg-zinc-950 text-white'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                        }`}
                      >
                        {!isCancel && (
                          <span
                            className={`block font-mono text-[10px] ${
                              active ? 'text-zinc-300' : 'text-zinc-400'
                            }`}
                          >
                            0{idx + 1}
                          </span>
                        )}
                        <span className="block font-semibold leading-tight">{st}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-zinc-700">
                  Catatan Progres untuk Pelanggan
                </label>
                <input
                  type="text"
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Contoh: Sablon naik meja tahap 2, besok masuk QC"
                  className="h-10 w-full rounded-lg border border-zinc-300 px-3 text-xs focus:border-zinc-950 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">
                    Status Pembayaran
                  </label>
                  <select
                    value={editPaymentStatus}
                    onChange={(e) => {
                      const next = e.target.value as PaymentStatus;
                      setEditPaymentStatus(next);
                      if (next === 'lunas') {
                        setEditPaidAmount(String(selectedOrder.total));
                      }
                    }}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 text-xs focus:border-zinc-950 focus:outline-none"
                  >
                    <option value="belum_bayar">Belum Bayar</option>
                    <option value="dp">DP Masuk</option>
                    <option value="sebagian">Bayar Sebagian</option>
                    <option value="lunas">Lunas</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">
                    Nominal Sudah Dibayar (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={selectedOrder.total}
                    value={editPaidAmount}
                    onChange={(e) => setEditPaidAmount(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono text-xs focus:border-zinc-950 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">
                    Estimasi Selesai
                  </label>
                  <input
                    type="date"
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono text-xs focus:border-zinc-950 focus:outline-none"
                  />
                </div>
              </div>

              {/* History */}
              {selectedOrder.statusHistory.length > 0 && (
                <div className="border-t border-zinc-100 pt-3">
                  <p className="mb-2 font-semibold text-zinc-900">Riwayat Perubahan Status</p>
                  <ul className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                    {selectedOrder.statusHistory.map((h, i) => (
                      <li
                        key={i}
                        className="flex items-start justify-between gap-2 rounded-lg bg-zinc-50 px-3 py-2"
                      >
                        <div>
                          <span className="font-semibold text-zinc-900">{h.status}</span>
                          {h.note && <span className="text-zinc-600"> — {h.note}</span>}
                          <div className="text-[10px] text-zinc-400">Oleh {h.updatedBy}</div>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-zinc-400">
                          {formatDateTimeID(h.updatedAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {pdfFeedback && !notaOrder && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-800">
                  {pdfFeedback}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 border-t border-zinc-200 pt-4">
                <div className="mr-auto flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenNotaPreview(selectedOrder)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 font-semibold text-zinc-800 hover:bg-zinc-100"
                  >
                    <Printer className="h-4 w-4" />
                    <span>Cetak Nota</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingPdf}
                    onClick={() => void handleDownloadPdf(buildMergedOrderForNota(selectedOrder))}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-zinc-950 bg-zinc-950 px-3.5 font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
                  >
                    <Download className="h-4 w-4" />
                    <span>{savingPdf ? 'Menyiapkan PDF...' : 'Simpan PDF'}</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectOrder(null)}
                  className="h-10 rounded-lg border border-zinc-300 px-4 font-semibold text-zinc-700 hover:bg-zinc-100"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="h-10 rounded-lg bg-zinc-950 px-5 font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
                >
                  {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Nota Modal (PDF & Direct Printer) */}
      {notaOrder && (
        <div className="nota-print-backdrop fixed inset-0 z-[60] flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
          <div className="nota-print-modal max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white shadow-2xl">
            {/* Modal Toolbar (Hidden when printing) */}
            <div className="no-print sticky top-0 z-20 border-b border-zinc-200 bg-zinc-50 px-6 py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-zinc-950">
                    Pratinjau Nota — {notaOrder.orderNumber}
                  </h3>
                  <p className="text-[11px] text-zinc-500">
                    Simpan langsung sebagai file PDF atau cetak dengan printer.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={savingPdf}
                    onClick={() => void handleDownloadPdf(notaOrder)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-4 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
                  >
                    <Download className="h-4 w-4" />
                    <span>{savingPdf ? 'Menyiapkan PDF...' : 'Simpan PDF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100"
                  >
                    <Printer className="h-4 w-4" />
                    <span>Cetak Printer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotaOrder(null)}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                  >
                    <X className="h-4 w-4" />
                    <span>Tutup</span>
                  </button>
                </div>
              </div>
              {pdfFeedback && (
                <div className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-medium text-emerald-800">
                  {pdfFeedback}
                </div>
              )}
            </div>

            {/* Printable Invoice / Nota Sheet */}
            <div className="nota-print-sheet bg-white p-8 text-zinc-950">
              {/* Header Nota */}
              <div className="flex flex-col justify-between gap-4 border-b-2 border-zinc-950 pb-5 sm:flex-row sm:items-start">
                <div className="flex items-start gap-3.5">
                  <img
                    src={STORE_DEFAULTS.logoSrc}
                    alt="Logo Sablon Kaos Conspiracy"
                    className="h-16 w-16 shrink-0 rounded-xl bg-black object-contain"
                  />
                  <div className="space-y-0.5">
                    <h2 className="font-display-heading text-xl font-bold tracking-wide text-zinc-950">
                      {brandName}
                    </h2>
                    <p className="text-xs font-semibold text-zinc-700">
                      {STORE_DEFAULTS.appName}
                    </p>
                    <p className="max-w-xs text-[11px] leading-snug text-zinc-600">
                      {storeAddress} {storePostal}
                    </p>
                    <p className="font-mono text-[11px] font-medium text-zinc-700">
                      WA / Telp: {storeWhatsapp}
                    </p>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <span className="inline-block rounded-md bg-zinc-950 px-3 py-1 font-display-heading text-sm font-bold tracking-widest text-white">
                    NOTA PESANAN
                  </span>
                  <div className="mt-2 space-y-0.5 text-xs">
                    <p className="font-mono font-bold text-zinc-950">{notaOrder.orderNumber}</p>
                    <p className="text-[11px] text-zinc-600">
                      Tanggal: {formatDateTimeID(notaOrder.createdAt)}
                    </p>
                    {notaOrder.dueDate && (
                      <p className="text-[11px] text-zinc-600">
                        Target Selesai: <span className="font-mono font-semibold">{notaOrder.dueDate}</span>
                      </p>
                    )}
                    <p className="text-[11px] font-semibold text-zinc-800">
                      Status: {notaOrder.status}
                    </p>
                  </div>
                </div>
              </div>

              {/* Customer Info */}
              <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 text-xs sm:grid-cols-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Kepada Pelanggan
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-zinc-950">
                    {notaOrder.customerName}
                  </p>
                  <p className="font-mono text-zinc-700">{notaOrder.customerPhone}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Alamat Pengiriman &amp; Catatan
                  </p>
                  <p className="mt-0.5 text-zinc-700">{notaOrder.shippingAddress || '-'}</p>
                  {notaOrder.notes && (
                    <p className="mt-1 text-[11px] italic text-zinc-600">
                      Catatan: {notaOrder.notes}
                    </p>
                  )}
                </div>
              </div>

              {/* List Orderan (Terpisah jelas dari area Cap & TTD) */}
              <div className="mt-5 overflow-hidden rounded-xl border border-zinc-300">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-zinc-300 bg-zinc-100 text-[11px] font-bold uppercase tracking-wider text-zinc-700">
                    <tr>
                      <th className="px-3 py-2.5 text-center w-10">No</th>
                      <th className="px-3 py-2.5">Item &amp; Spesifikasi</th>
                      <th className="px-3 py-2.5 text-center w-16">Qty</th>
                      <th className="px-3 py-2.5 text-right w-28">Harga</th>
                      <th className="px-3 py-2.5 text-right w-32">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {notaOrder.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2.5 text-center font-mono text-zinc-600">
                          {idx + 1}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-zinc-950">{item.name}</div>
                          <div className="text-[11px] text-zinc-600">
                            Ukuran: <span className="font-mono font-semibold">{item.size}</span>
                            {item.sleeve ? ` · ${item.sleeve}` : ''} · Warna: {item.color}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono font-semibold tabular-nums">
                          {item.quantity}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-zinc-700">
                          {formatRupiah(item.unitPrice)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-semibold tabular-nums text-zinc-950">
                          {formatRupiah(item.lineTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Ringkasan Jumlah Pembayaran (Tetap bebas & tidak tertutup cap) */}
              <div className="mt-4 flex flex-col items-end border-b border-zinc-200 pb-6">
                <div className="w-full max-w-xs space-y-1.5 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 text-xs">
                  <div className="flex justify-between text-zinc-600">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">{formatRupiah(notaOrder.subtotal)}</span>
                  </div>
                  {notaOrder.discount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Diskon</span>
                      <span className="font-mono tabular-nums">
                        - {formatRupiah(notaOrder.discount)}
                      </span>
                    </div>
                  )}
                  {notaOrder.shippingFee > 0 && (
                    <div className="flex justify-between text-zinc-600">
                      <span>Ongkos Kirim</span>
                      <span className="font-mono tabular-nums">
                        {formatRupiah(notaOrder.shippingFee)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-zinc-300 pt-2 text-sm font-bold text-zinc-950">
                    <span>Total Tagihan</span>
                    <span className="font-mono tabular-nums">{formatRupiah(notaOrder.total)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-700">
                    <span>Sudah Dibayar / DP</span>
                    <span className="font-mono font-semibold tabular-nums text-emerald-700">
                      {formatRupiah(notaOrder.paidAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-dashed border-zinc-300 pt-1.5 font-bold text-zinc-950">
                    <span>Sisa Tagihan</span>
                    <span className="font-mono tabular-nums">
                      {formatRupiah(notaOrder.remainingAmount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1 text-[11px] text-zinc-600">
                    <span>Status: {getPaymentStatusLabel(notaOrder.paymentStatus).label}</span>
                    <span>{notaOrder.paymentMethod}</span>
                  </div>
                </div>
              </div>

              {/* Footer & Tanda Tangan Pemilik + Cap Toko (Terpisah di bawah, cap menimpa sedikit TTD & Nama) */}
              <div className="mt-6 flex flex-col justify-between gap-6 pt-2 sm:flex-row sm:items-end">
                <div className="max-w-sm space-y-1.5 text-[11px] text-zinc-600">
                  <p className="font-semibold text-zinc-800">Keterangan Nota:</p>
                  <p>
                    1. Nota ini merupakan bukti pemesanan resmi {brandName}.
                  </p>
                  <p>
                    2. Harap periksa detail ukuran, warna, serta jumlah pembayaran di atas.
                  </p>
                  <p>3. Terima kasih atas kepercayaan Anda!</p>
                </div>

                <div className="flex w-64 shrink-0 flex-col items-center self-end text-center">
                  <p className="text-xs font-medium text-zinc-700">Hormat Kami,</p>
                  <p className="text-[11px] text-zinc-500">Pemilik {STORE_DEFAULTS.appName}</p>

                  {/* TTD & Cap Toko Container */}
                  <div className="relative mt-2 h-24 w-52">
                    <img
                      src={STORE_DEFAULTS.ownerSignatureSrc}
                      alt="Tanda Tangan Dewa Berlin"
                      className="relative z-10 mx-auto h-24 w-40 object-contain mix-blend-multiply"
                    />
                    <img
                      src={STORE_DEFAULTS.storeStampSrc}
                      alt="Cap Toko Conspiracy"
                      className="pointer-events-none absolute -bottom-5 left-2 z-20 h-24 w-24 -rotate-6 object-contain opacity-90 mix-blend-multiply"
                    />
                  </div>

                  <p className="relative z-10 mt-1 border-t border-zinc-800 px-5 pt-1 text-xs font-bold tracking-wide text-zinc-950">
                    {STORE_DEFAULTS.ownerFullName}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create New Order Modal */}
      {createOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
              <h2 className="text-xl font-bold text-zinc-950">Catat Pesanan Baru</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="space-y-4 p-6 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Nama Pelanggan *</label>
                  <input
                    required
                    type="text"
                    value={newCustomerName}
                    onChange={(e) => setNewCustomerName(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">No. WhatsApp *</label>
                  <input
                    required
                    type="tel"
                    value={newCustomerPhone}
                    onChange={(e) => setNewCustomerPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-zinc-700">Alamat Pengiriman</label>
                <input
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  className="h-10 w-full rounded-lg border border-zinc-300 px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-zinc-700">Pilih Produk / Jasa</label>
                <select
                  value={newProductId}
                  onChange={(e) => setNewProductId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-zinc-300 px-3"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatRupiah(p.discountPrice ?? p.price)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Ukuran</label>
                  <input
                    type="text"
                    value={newSize}
                    onChange={(e) => setNewSize(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Warna</label>
                  <input
                    type="text"
                    value={newColor}
                    onChange={(e) => setNewColor(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Jumlah (pcs)</label>
                  <input
                    type="number"
                    min={1}
                    value={newQty}
                    onChange={(e) => setNewQty(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">DP / Bayar Awal (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    value={newPaid}
                    onChange={(e) => setNewPaid(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Estimasi Selesai</label>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-zinc-700">Catatan Sablon</label>
                <textarea
                  rows={2}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 p-3"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="h-10 rounded-lg border border-zinc-300 px-4 font-semibold text-zinc-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="h-10 rounded-lg bg-zinc-950 px-5 font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
                >
                  {creating ? 'Menyimpan...' : 'Simpan Pesanan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
