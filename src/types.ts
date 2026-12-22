export type SleeveSelectionType = 'pendek' | 'panjang' | 'keduanya' | '';
export type SleeveLabel = 'Lengan Pendek' | 'Lengan Panjang';
export type SleeveTierPriceKey =
  | SleeveLabel
  | 'Lengan Pendek S-XL'
  | 'Lengan Pendek 2XL-3XL'
  | 'Lengan Pendek 4XL-5XL'
  | 'Lengan Panjang S-XL'
  | 'Lengan Panjang 2XL-3XL'
  | 'Lengan Panjang 4XL-5XL';
export type ItemType = 'produk' | 'jasa';

export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string;
  category: string;
  itemType: ItemType;
  price: number;
  discountPrice: number | null;
  discountPercent?: number | null;
  sleeveType?: SleeveSelectionType;
  sleevePrices?: Partial<Record<SleeveTierPriceKey, number>>;
  sizePrices?: Record<string, number>;
  unit: string;
  stock: number;
  soldCount: number;
  images: string[];
  sizes: string[];
  colors: string[];
  isBestSeller: boolean;
  isFeatured: boolean;
  isPublished: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type OrderStatus =
  | 'Pesanan Baru'
  | 'Dikonfirmasi'
  | 'Desain Dicek'
  | 'Proses Cetak'
  | 'Finishing'
  | 'Quality Check'
  | 'Siap Dikirim'
  | 'Dalam Pengiriman'
  | 'Selesai'
  | 'Dibatalkan';

export type PaymentStatus = 'belum_bayar' | 'dp' | 'sebagian' | 'lunas';

export interface OrderItem {
  productId: string;
  name: string;
  size: string;
  color: string;
  sleeve?: SleeveLabel;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  imageUrl?: string;
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  note?: string;
  updatedBy: string;
  updatedAt: string;
}

export interface Order {
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  paidAmount: number;
  remainingAmount: number;
  dueDate: string;
  notes: string;
  status: OrderStatus;
  statusNote: string;
  statusHistory: OrderStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface CustomerProfile {
  customerId: string;
  fullName: string;
  phone: string;
  email: string;
  address: string;
  province: string;
  regency: string;
  district: string;
  village: string;
  postalCode: string;
  totalOrders: number;
  totalSpent: number;
  createdAt: string;
  updatedAt: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  ctaLabel: string;
  targetCategory: string;
  active: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'order' | 'promo' | 'sync' | 'info';
  orderNumber?: string;
  broadcast: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  id: string;
  appName: string;
  brandName: string;
  ownerName: string;
  whatsapp: string;
  address: string;
  postalCode: string;
  updatedAt: string;
}

export interface AdminSession {
  token: string;
  accountName: string;
  name: string;
}

export type AdminTab =
  | 'ringkasan'
  | 'produk'
  | 'pesanan'
  | 'pelanggan'
  | 'banner'
  | 'notifikasi'
  | 'backup'
  | 'pengaturan';
