import type { OrderStatus, PaymentStatus } from '../types';

export const STORE_DEFAULTS = {
  appName: 'Sablon Kaos Conspiracy',
  brandName: 'CONSPIRACY SCREEN PRINTING',
  ownerName: 'Dewa',
  ownerFullName: 'Dewa Berlin',
  whatsapp: '085341942254',
  address: 'Desa Tri Rukun, Kec. Wonosari, Kab. Boalemo, Prov. Gorontalo',
  postalCode: '96262',
  logoSrc: '/assets/aistudio/square-image_b766d78f.jpg',
  ownerSignatureSrc: '/assets/aistudio/TTD_Dewa_2_5b49f0f5.png',
  storeStampSrc: '/assets/aistudio/Cap_Conspiracy2_964362bf.png',
};

export const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  'Pesanan Baru',
  'Dikonfirmasi',
  'Desain Dicek',
  'Proses Cetak',
  'Finishing',
  'Quality Check',
  'Siap Dikirim',
  'Dalam Pengiriman',
  'Selesai',
];

export const ALL_ORDER_STATUSES: OrderStatus[] = [...ORDER_STATUS_SEQUENCE, 'Dibatalkan'];

export const STANDARD_SIZES = ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];

export const PRODUCT_CATEGORIES = [
  'Kaos Polos',
  'Kaos Custom',
  'Kaos Komunitas',
  'Jasa Sablon Plastisol',
  'Jasa Sablon DTF',
  'Jasa Sablon DTF + Manual',
  'Jasa Sablon Rubber',
  'Paket Grosir',
];

export const GALLERY_PRESETS = [
  {
    label: 'Yellow Series',
    url: '/assets/aistudio/IMG-20231212-WA0021_e366f369.jpg',
  },
  {
    label: 'Blue Series',
    url: '/assets/aistudio/IMG-20240219-WA0005_def6f4f2.jpg',
  },
  {
    label: 'Green Series',
    url: '/assets/aistudio/IMG-20241102-WA0015_11f8e1c0.jpg',
  },
  {
    label: 'Brown Series',
    url: '/assets/aistudio/IMG-20241104-WA0005_bfd9defa.jpg',
  },
];

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatDateTimeID(iso: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function getOrderStatusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case 'Selesai':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    case 'Dibatalkan':
      return 'border-red-200 bg-red-50 text-red-700';
    case 'Pesanan Baru':
      return 'border-amber-200 bg-amber-50 text-amber-800';
    case 'Proses Cetak':
    case 'Finishing':
    case 'Quality Check':
      return 'border-blue-200 bg-blue-50 text-blue-800';
    case 'Siap Dikirim':
    case 'Dalam Pengiriman':
      return 'border-violet-200 bg-violet-50 text-violet-800';
    default:
      return 'border-zinc-200 bg-zinc-100 text-zinc-800';
  }
}

export function getPaymentStatusLabel(status: PaymentStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'lunas':
      return {
        label: 'Lunas',
        className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
      };
    case 'dp':
      return {
        label: 'DP Masuk',
        className: 'border-amber-200 bg-amber-50 text-amber-800',
      };
    case 'sebagian':
      return {
        label: 'Bayar Sebagian',
        className: 'border-blue-200 bg-blue-50 text-blue-800',
      };
    default:
      return {
        label: 'Belum Bayar',
        className: 'border-zinc-200 bg-zinc-100 text-zinc-700',
      };
  }
}
