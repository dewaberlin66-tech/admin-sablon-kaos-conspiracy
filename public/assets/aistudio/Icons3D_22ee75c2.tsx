import React from 'react';
import {
  Grid3X3,
  Heart,
  Home,
  MessageCircle,
  PackageCheck,
  Shirt,
  ShoppingCart,
  UserCircle2,
} from 'lucide-react';
import { getWhatsAppUrl, STORE_INFO } from '../lib/constants';
import type { AppRoute } from '../types';

export type MenuKey =
  | 'beranda'
  | 'kategori'
  | 'produk'
  | 'keranjang'
  | 'pesanan'
  | 'favorit'
  | 'akun'
  | 'tentang';

export interface MenuDefinition {
  key: MenuKey;
  route: AppRoute;
  label: string;
  shortLabel: string;
  colorName: string;
  gradient: string;
  edge: string;
  shadow: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

export const MENU_3D_ITEMS: MenuDefinition[] = [
  {
    key: 'beranda',
    route: 'beranda',
    label: 'Beranda',
    shortLabel: 'Beranda',
    colorName: 'Biru',
    gradient: 'linear-gradient(145deg, #60a5fa 0%, #2563eb 55%, #1d4ed8 100%)',
    edge: '#1e3a8a',
    shadow: 'rgba(37, 99, 235, 0.42)',
    icon: Home,
  },
  {
    key: 'kategori',
    route: 'kategori',
    label: 'Kategori',
    shortLabel: 'Kategori',
    colorName: 'Ungu',
    gradient: 'linear-gradient(145deg, #c084fc 0%, #7c3aed 55%, #5b21b6 100%)',
    edge: '#4c1d95',
    shadow: 'rgba(124, 58, 237, 0.42)',
    icon: Grid3X3,
  },
  {
    key: 'produk',
    route: 'produk',
    label: 'Produk',
    shortLabel: 'Produk',
    colorName: 'Oranye',
    gradient: 'linear-gradient(145deg, #fb923c 0%, #ea580c 55%, #c2410c 100%)',
    edge: '#7c2d12',
    shadow: 'rgba(234, 88, 12, 0.42)',
    icon: Shirt,
  },
  {
    key: 'keranjang',
    route: 'keranjang',
    label: 'Keranjang',
    shortLabel: 'Keranjang',
    colorName: 'Hijau',
    gradient: 'linear-gradient(145deg, #4ade80 0%, #16a34a 55%, #15803d 100%)',
    edge: '#14532d',
    shadow: 'rgba(22, 163, 74, 0.42)',
    icon: ShoppingCart,
  },
  {
    key: 'pesanan',
    route: 'pesanan',
    label: 'Pesanan Saya',
    shortLabel: 'Pesanan',
    colorName: 'Kuning',
    gradient: 'linear-gradient(145deg, #fde047 0%, #eab308 55%, #ca8a04 100%)',
    edge: '#854d0e',
    shadow: 'rgba(234, 179, 8, 0.44)',
    icon: PackageCheck,
  },
  {
    key: 'favorit',
    route: 'favorit',
    label: 'Favorit',
    shortLabel: 'Favorit',
    colorName: 'Merah',
    gradient: 'linear-gradient(145deg, #f87171 0%, #dc2626 55%, #b91c1c 100%)',
    edge: '#7f1d1d',
    shadow: 'rgba(220, 38, 38, 0.42)',
    icon: Heart,
  },
  {
    key: 'akun',
    route: 'akun',
    label: 'Akun Saya',
    shortLabel: 'Akun',
    colorName: 'Biru muda',
    gradient: 'linear-gradient(145deg, #38bdf8 0%, #0ea5e9 55%, #0284c7 100%)',
    edge: '#075985',
    shadow: 'rgba(14, 165, 233, 0.42)',
    icon: UserCircle2,
  },
  {
    key: 'tentang',
    route: 'tentang',
    label: 'Hubungi Kami',
    shortLabel: 'Kontak',
    colorName: 'Hijau WhatsApp',
    gradient: 'linear-gradient(145deg, #4ade80 0%, #25d366 55%, #128c44 100%)',
    edge: '#0d6e35',
    shadow: 'rgba(37, 211, 102, 0.45)',
    icon: MessageCircle,
  },
];

interface Icon3DBadgeProps {
  item: MenuDefinition;
  size?: 'sm' | 'md' | 'lg';
  active?: boolean;
  badgeCount?: number;
}

export const Icon3DBadge: React.FC<Icon3DBadgeProps> = ({
  item,
  size = 'md',
  active = false,
  badgeCount = 0,
}) => {
  const Icon = item.icon;
  const dims =
    size === 'sm'
      ? 'h-9 w-9 rounded-[11px]'
      : size === 'lg'
        ? 'h-12 w-12 rounded-[16px]'
        : 'h-10 w-10 rounded-[13px]';
  const iconSize = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';

  return (
    <span className="relative inline-flex shrink-0">
      <span
        className={`icon-3d ${dims} ${active ? 'icon-3d-active ring-2 ring-zinc-900 ring-offset-2' : ''}`}
        style={{
          background: item.gradient,
          ['--icon-edge' as string]: item.edge,
          ['--icon-shadow' as string]: item.shadow,
        }}
        aria-hidden="true"
      >
        <Icon className={`${iconSize} relative z-10 drop-shadow-sm`} strokeWidth={2.2} />
      </span>
      {badgeCount > 0 && (
        <span className="absolute -top-1.5 -right-1.5 z-20 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-zinc-950 px-1 text-[10px] font-bold text-white shadow-md tabular-nums">
          {badgeCount > 99 ? '99+' : badgeCount}
        </span>
      )}
    </span>
  );
};

export const FloatingWhatsAppButton: React.FC = () => {
  return (
    <a
      href={getWhatsAppUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat WhatsApp ${STORE_INFO.brandName} (${STORE_INFO.whatsappDisplay})`}
      title={`Chat WhatsApp ${STORE_INFO.brandName}`}
      className="fixed bottom-24 right-4 z-40 lg:bottom-6 lg:right-6 group flex items-center"
    >
      <span className="pointer-events-none mr-3 hidden rounded-xl bg-zinc-950 px-3 py-1.5 text-xs font-medium text-white shadow-lg opacity-0 transition-opacity duration-200 group-hover:opacity-100 lg:inline-block whitespace-nowrap">
        Chat {STORE_INFO.brandName}
      </span>
      <span className="relative flex h-14 w-14 items-center justify-center">
        <span
          className="wa-pulse-ring absolute inset-0 rounded-full bg-[#25d366]/55"
          aria-hidden="true"
        />
        <span className="wa-3d-btn relative flex h-14 w-14 items-center justify-center rounded-full text-white">
          <svg
            className="h-7 w-7 drop-shadow-sm"
            viewBox="0 0 32 32"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M16.01 3.2c-7.07 0-12.8 5.73-12.8 12.8 0 2.26.59 4.46 1.71 6.4L3.1 28.9l6.68-1.75a12.74 12.74 0 0 0 6.23 1.62h.01c7.06 0 12.79-5.73 12.79-12.79 0-3.42-1.33-6.64-3.75-9.05A12.72 12.72 0 0 0 16.01 3.2zm0 23.43h-.01a10.6 10.6 0 0 1-5.41-1.48l-.39-.23-4.02 1.05 1.07-3.92-.25-.4a10.6 10.6 0 0 1-1.63-5.65c0-5.87 4.78-10.65 10.65-10.65 2.84 0 5.51 1.11 7.52 3.12a10.58 10.58 0 0 1 3.11 7.53c0 5.87-4.78 10.63-10.64 10.63zm5.84-7.97c-.32-.16-1.9-.94-2.19-1.05-.29-.11-.51-.16-.72.16-.21.32-.83 1.05-1.02 1.26-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.89-1.78-2.21-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.72-1.74-.99-2.38-.26-.62-.53-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.1-1.12 2.67s1.15 3.1 1.31 3.31c.16.21 2.26 3.45 5.47 4.84.76.33 1.36.53 1.82.67.77.24 1.46.21 2.01.13.61-.09 1.9-.78 2.17-1.53.27-.75.27-1.39.19-1.53-.08-.13-.29-.21-.61-.37z" />
          </svg>
        </span>
      </span>
    </a>
  );
};
