import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ClipboardList,
  Package,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  formatDateTimeID,
  formatRupiah,
  getOrderStatusBadgeClass,
  getPaymentStatusLabel,
  ORDER_STATUS_SEQUENCE,
} from '../lib/constants';
import type { AdminTab, CustomerProfile, Order, Product } from '../types';

interface OverviewViewProps {
  products: Product[];
  orders: Order[];
  customers: CustomerProfile[];
  onNavigate: (tab: AdminTab) => void;
  onOpenOrder: (order: Order) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  products,
  orders,
  customers,
  onNavigate,
  onOpenOrder,
}) => {
  const stats = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'Dibatalkan');
    const totalRevenue = validOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const totalPaid = validOrders.reduce((sum, o) => sum + (Number(o.paidAmount) || 0), 0);
    const activeOrders = orders.filter(
      (o) => o.status !== 'Selesai' && o.status !== 'Dibatalkan'
    ).length;
    const lowStockProducts = products.filter((p) => p.active && p.stock <= 15);
    const publishedCount = products.filter((p) => p.isPublished && p.active).length;

    const stageCounts = ORDER_STATUS_SEQUENCE.map((stage) => ({
      stage,
      count: orders.filter((o) => o.status === stage).length,
    }));

    return {
      totalRevenue,
      totalPaid,
      activeOrders,
      lowStockProducts,
      publishedCount,
      stageCounts,
    };
  }, [products, orders]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            Ringkasan Operasional
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Pantau omzet, antrean produksi 9 tahap, stok kaos, dan aktivitas pelanggan.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('pesanan')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            <span>Kelola Pesanan</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Total Nilai Pesanan</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-zinc-950 tabular-nums">
            {formatRupiah(stats.totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-zinc-500 tabular-nums">
            Masuk: {formatRupiah(stats.totalPaid)}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Pesanan Dalam Proses</span>
            <ClipboardList className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-zinc-950 tabular-nums">
            {stats.activeOrders}
          </p>
          <p className="mt-1 text-xs text-zinc-500 tabular-nums">
            Dari total {orders.length} pesanan tercatat
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Katalog Aktif</span>
            <Package className="h-4 w-4 text-zinc-700" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-zinc-950 tabular-nums">
            {stats.publishedCount}
          </p>
          <p className="mt-1 text-xs text-zinc-500 tabular-nums">
            {stats.lowStockProducts.length} item stok menipis (&le; 15)
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Pelanggan Terdaftar</span>
            <Users className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-zinc-950 tabular-nums">
            {customers.length}
          </p>
          <p className="mt-1 text-xs text-zinc-500">Direktori kontak &amp; pengiriman</p>
        </div>
      </div>

      {/* 9-Stage Production Pipeline */}
      <section className="rounded-xl border border-zinc-200 bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-zinc-950">Alur Produksi 9 Tahap</h2>
          <button
            type="button"
            onClick={() => onNavigate('pesanan')}
            className="text-xs font-semibold text-zinc-600 hover:text-zinc-950"
          >
            Semua Pesanan &rarr;
          </button>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-9">
          {stats.stageCounts.map((item, idx) => (
            <div
              key={item.stage}
              className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-2.5 text-center"
            >
              <span className="font-mono text-[10px] font-semibold text-zinc-400">
                0{idx + 1}
              </span>
              <p className="mt-1 font-mono text-lg font-bold text-zinc-950 tabular-nums">
                {item.count}
              </p>
              <p className="mt-0.5 text-[11px] font-medium leading-tight text-zinc-600">
                {item.stage}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Orders Table */}
        <section className="rounded-xl border border-zinc-200 bg-white lg:col-span-2">
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
            <h2 className="text-lg font-bold text-zinc-950">Pesanan Terbaru</h2>
            <button
              type="button"
              onClick={() => onNavigate('pesanan')}
              className="text-xs font-semibold text-zinc-600 hover:text-zinc-950"
            >
              Lihat Semua &rarr;
            </button>
          </div>
          {orders.length === 0 ? (
            <p className="p-6 text-sm text-zinc-500">Belum ada pesanan tercatat.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-100 bg-zinc-50/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  <tr>
                    <th className="px-4 py-3">No. Order</th>
                    <th className="px-4 py-3">Pelanggan</th>
                    <th className="px-4 py-3">Tahap</th>
                    <th className="px-4 py-3">Pembayaran</th>
                    <th className="px-4 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {orders.slice(0, 6).map((order) => {
                    const payBadge = getPaymentStatusLabel(order.paymentStatus);
                    return (
                      <tr
                        key={order.orderNumber}
                        onClick={() => onOpenOrder(order)}
                        className="cursor-pointer transition hover:bg-zinc-50"
                      >
                        <td className="px-4 py-3 font-mono font-semibold text-zinc-950 whitespace-nowrap">
                          {order.orderNumber}
                          <div className="mt-0.5 font-sans text-[11px] font-normal text-zinc-400">
                            {formatDateTimeID(order.createdAt)}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-zinc-900">{order.customerName}</div>
                          <div className="font-mono text-[11px] text-zinc-500">
                            {order.customerPhone}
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
                            className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold ${payBadge.className}`}
                          >
                            {payBadge.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-zinc-950 tabular-nums whitespace-nowrap">
                          {formatRupiah(order.total)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Low Stock Alert List */}
        <section className="rounded-xl border border-zinc-200 bg-white">
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <h2 className="text-lg font-bold text-zinc-950">Stok Menipis</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('produk')}
              className="text-xs font-semibold text-zinc-600 hover:text-zinc-950"
            >
              Atur Stok &rarr;
            </button>
          </div>
          {stats.lowStockProducts.length === 0 ? (
            <p className="p-5 text-xs text-zinc-500">Semua stok produk dalam batas aman.</p>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {stats.lowStockProducts.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-zinc-900">{p.name}</p>
                    <p className="font-mono text-[11px] text-zinc-500">{p.sku}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-xs font-bold tabular-nums ${
                      p.stock === 0
                        ? 'border-red-200 bg-red-50 text-red-700'
                        : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    {p.stock} {p.unit}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
