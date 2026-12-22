import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import type {
  Banner,
  CustomerProfile,
  NotificationItem,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  StoreSettings,
} from './src/types';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'conspiracy-admin.json');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const NEW_LOGO_PATH = '/assets/aistudio/square-image_b766d78f.jpg';
const OLD_LOGO_PATH = '/assets/aistudio/conspiracy-logo_4db959b5.jpg';

const ADMIN_ACCOUNT_NAME = 'Dewa Admin Conspiracy';
const ADMIN_OWNER_DISPLAY_NAME = 'Dewa Berlin';

const DEFAULT_PASSCODE_SCRYPT =
  '55f5c3bc28091b173d69eb7253322d51:dad9351f8e928f01dc08eb1c132d3e91811bfeb74ee687f410de7476122cf19f69daa0b071737467642957d276c7902c54590cfa820ddee4a6f4f2f2cd0bf44c';

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const VALID_ORDER_STATUSES = new Set<OrderStatus>([
  'Pesanan Baru',
  'Dikonfirmasi',
  'Desain Dicek',
  'Proses Cetak',
  'Finishing',
  'Quality Check',
  'Siap Dikirim',
  'Dalam Pengiriman',
  'Selesai',
  'Dibatalkan',
]);

const VALID_PAYMENT_STATUSES = new Set<PaymentStatus>([
  'belum_bayar',
  'dp',
  'sebagian',
  'lunas',
]);

interface StoreData {
  products: Product[];
  orders: Order[];
  customers: CustomerProfile[];
  banners: Banner[];
  notifications: NotificationItem[];
  settings: StoreSettings;
}

function nowIso(): string {
  return new Date().toISOString();
}

function createInitialStore(): StoreData {
  const t = nowIso();
  return {
    products: [
      {
        id: 'cnsp-yellow-series',
        sku: 'CNSP-YS-01',
        name: 'Kaos Streetwear CONSPIRACY — Yellow Series (Combed 24s)',
        description:
          'Kaos cotton combed 24s reaktif dengan sablon plastisol high-opacity tahan cuci. Tersedia pilihan lengan pendek & panjang dari ukuran S hingga 5XL.',
        category: 'Kaos Custom',
        itemType: 'produk',
        price: 95000,
        discountPrice: 85000,
        discountPercent: 11,
        sleeveType: 'keduanya',
        sleevePrices: {
          'Lengan Pendek': 95000,
          'Lengan Panjang': 110000,
        },
        sizePrices: {
          S: 95000,
          M: 95000,
          L: 95000,
          XL: 95000,
          '2XL': 105000,
          '3XL': 105000,
          '4XL': 115000,
          '5XL': 115000,
        },
        unit: 'pcs',
        stock: 64,
        soldCount: 42,
        images: ['/assets/aistudio/IMG-20231212-WA0021_e366f369.jpg'],
        sizes: ['S', 'M', 'L', 'XL', '2XL', '3XL'],
        colors: ['Kuning Mustard', 'Hitam Jet'],
        isBestSeller: true,
        isFeatured: true,
        isPublished: true,
        active: true,
        createdAt: t,
        updatedAt: t,
      },
      {
        id: 'cnsp-blue-series',
        sku: 'CNSP-BS-02',
        name: 'Kaos Sablon Plastisol CONSPIRACY — Blue Series',
        description:
          'Kaos streetwear biru navy/cobalt berbahan cotton combed 24s adem dengan finishing curing press matte.',
        category: 'Kaos Custom',
        itemType: 'produk',
        price: 95000,
        discountPrice: null,
        discountPercent: null,
        sleeveType: 'keduanya',
        sleevePrices: {
          'Lengan Pendek': 95000,
          'Lengan Panjang': 110000,
        },
        sizePrices: {
          S: 95000,
          M: 95000,
          L: 95000,
          XL: 95000,
          '2XL': 105000,
          '3XL': 105000,
        },
        unit: 'pcs',
        stock: 48,
        soldCount: 31,
        images: ['/assets/aistudio/IMG-20240219-WA0005_def6f4f2.jpg'],
        sizes: ['S', 'M', 'L', 'XL', '2XL', '3XL'],
        colors: ['Biru Cobalt', 'Hitam Jet'],
        isBestSeller: true,
        isFeatured: true,
        isPublished: true,
        active: true,
        createdAt: t,
        updatedAt: t,
      },
      {
        id: 'cnsp-green-series',
        sku: 'CNSP-GS-03',
        name: 'Kaos Komunitas CONSPIRACY — Green Forest Series',
        description:
          'Seri hijau botol favorit pesanan komunitas & event daerah Boalemo. Sablon detail tajam dan tidak mudah pecah.',
        category: 'Kaos Komunitas',
        itemType: 'produk',
        price: 90000,
        discountPrice: null,
        discountPercent: null,
        sleeveType: 'keduanya',
        sleevePrices: {
          'Lengan Pendek': 90000,
          'Lengan Panjang': 105000,
        },
        sizePrices: {
          S: 90000,
          M: 90000,
          L: 90000,
          XL: 90000,
          '2XL': 100000,
          '3XL': 100000,
        },
        unit: 'pcs',
        stock: 8,
        soldCount: 57,
        images: ['/assets/aistudio/IMG-20241102-WA0015_11f8e1c0.jpg'],
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        colors: ['Hijau Botol', 'Olive'],
        isBestSeller: true,
        isFeatured: false,
        isPublished: true,
        active: true,
        createdAt: t,
        updatedAt: t,
      },
      {
        id: 'cnsp-brown-series',
        sku: 'CNSP-BR-04',
        name: 'Kaos Heavyweight CONSPIRACY — Earth Brown Series',
        description:
          'Seri warna earthy brown premium, cocok untuk merchandise brand, distro, maupun seragam kedai kopi.',
        category: 'Kaos Polos',
        itemType: 'produk',
        price: 98000,
        discountPrice: 89000,
        discountPercent: 9,
        sleeveType: 'pendek',
        sleevePrices: {
          'Lengan Pendek': 98000,
        },
        sizePrices: {
          M: 98000,
          L: 98000,
          XL: 98000,
          '2XL': 108000,
        },
        unit: 'pcs',
        stock: 29,
        soldCount: 19,
        images: ['/assets/aistudio/IMG-20241104-WA0005_bfd9defa.jpg'],
        sizes: ['M', 'L', 'XL', '2XL'],
        colors: ['Cokelat Earth', 'Cream'],
        isBestSeller: false,
        isFeatured: true,
        isPublished: true,
        active: true,
        createdAt: t,
        updatedAt: t,
      },
      {
        id: 'jasa-sablon-plastisol-a3',
        sku: 'JASA-PLS-A3',
        name: 'Jasa Sablon Plastisol Custom Desain (Ukuran A3)',
        description:
          'Layanan sablon plastisol manual presisi hingga 4 warna separasi, minimal order 12 pcs. Sudah termasuk finishing press doff/gloss.',
        category: 'Jasa Sablon Plastisol',
        itemType: 'jasa',
        price: 45000,
        discountPrice: null,
        discountPercent: null,
        sleeveType: 'keduanya',
        unit: 'pcs',
        stock: 250,
        soldCount: 185,
        images: [NEW_LOGO_PATH],
        sizes: ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'],
        colors: ['Hitam', 'Putih', 'Custom Warna'],
        isBestSeller: true,
        isFeatured: true,
        isPublished: true,
        active: true,
        createdAt: t,
        updatedAt: t,
      },
    ],
    customers: [
      {
        customerId: 'CUST-085240112233',
        fullName: 'Rizky Pratama',
        phone: '085240112233',
        email: 'rizky.pratama@example.com',
        address: 'Jl. Trans Sulawesi No. 14, Dusun Makmur',
        province: 'Gorontalo',
        regency: 'Kabupaten Boalemo',
        district: 'Wonosari',
        village: 'Tri Rukun',
        postalCode: '96262',
        totalOrders: 2,
        totalSpent: 1275000,
        createdAt: t,
        updatedAt: t,
      },
      {
        customerId: 'CUST-082199887766',
        fullName: 'Nadia Safitri',
        phone: '082199887766',
        email: 'nadia.safitri@example.com',
        address: 'Komplek Pasar Tilamuta Blok B-03',
        province: 'Gorontalo',
        regency: 'Kabupaten Boalemo',
        district: 'Tilamuta',
        village: 'Pentadu Barat',
        postalCode: '96263',
        totalOrders: 1,
        totalSpent: 540000,
        createdAt: t,
        updatedAt: t,
      },
    ],
    orders: [
      {
        orderNumber: 'ORD-2026-1001',
        customerId: 'CUST-085240112233',
        customerName: 'Rizky Pratama',
        customerPhone: '085240112233',
        customerEmail: 'rizky.pratama@example.com',
        shippingAddress: 'Jl. Trans Sulawesi No. 14, Tri Rukun, Wonosari, Kab. Boalemo',
        items: [
          {
            productId: 'cnsp-yellow-series',
            name: 'Kaos Streetwear CONSPIRACY — Yellow Series (Combed 24s)',
            size: 'L',
            color: 'Kuning Mustard',
            sleeve: 'Lengan Pendek',
            quantity: 15,
            unitPrice: 85000,
            lineTotal: 1275000,
            imageUrl: '/assets/aistudio/IMG-20231212-WA0021_e366f369.jpg',
          },
        ],
        subtotal: 1425000,
        discount: 150000,
        shippingFee: 0,
        total: 1275000,
        paymentMethod: 'Transfer Bank / QRIS',
        paymentStatus: 'dp',
        paidAmount: 650000,
        remainingAmount: 625000,
        dueDate: '2026-12-26',
        notes: 'Sablon punggung ukuran A3 tulisan Karang Taruna Tri Rukun.',
        status: 'Proses Cetak',
        statusNote: 'Film afdruk selesai, sedang naik meja sablon tahap 1.',
        statusHistory: [
          {
            status: 'Pesanan Baru',
            note: 'Pesanan diterima sistem.',
            updatedBy: 'Sistem',
            updatedAt: t,
          },
          {
            status: 'Dikonfirmasi',
            note: 'DP Rp 650.000 terverifikasi.',
            updatedBy: 'Dewa Berlin',
            updatedAt: t,
          },
          {
            status: 'Proses Cetak',
            note: 'Film afdruk selesai, sedang naik meja sablon tahap 1.',
            updatedBy: 'Dewa Berlin',
            updatedAt: t,
          },
        ],
        createdAt: t,
        updatedAt: t,
      },
      {
        orderNumber: 'ORD-2026-1002',
        customerId: 'CUST-082199887766',
        customerName: 'Nadia Safitri',
        customerPhone: '082199887766',
        customerEmail: 'nadia.safitri@example.com',
        shippingAddress: 'Komplek Pasar Tilamuta Blok B-03, Tilamuta, Kab. Boalemo',
        items: [
          {
            productId: 'cnsp-green-series',
            name: 'Kaos Komunitas CONSPIRACY — Green Forest Series',
            size: 'M',
            color: 'Hijau Botol',
            sleeve: 'Lengan Pendek',
            quantity: 6,
            unitPrice: 90000,
            lineTotal: 540000,
            imageUrl: '/assets/aistudio/IMG-20241102-WA0015_11f8e1c0.jpg',
          },
        ],
        subtotal: 540000,
        discount: 0,
        shippingFee: 15000,
        total: 555000,
        paymentMethod: 'COD / Bayar di Tempat',
        paymentStatus: 'belum_bayar',
        paidAmount: 0,
        remainingAmount: 555000,
        dueDate: '2026-12-28',
        notes: 'Tambahkan label ukuran di kerah dalam.',
        status: 'Pesanan Baru',
        statusNote: 'Menunggu konfirmasi admin dan pengecekan file desain.',
        statusHistory: [
          {
            status: 'Pesanan Baru',
            note: 'Menunggu konfirmasi admin dan pengecekan file desain.',
            updatedBy: 'Sistem',
            updatedAt: t,
          },
        ],
        createdAt: t,
        updatedAt: t,
      },
    ],
    banners: [
      {
        id: 'banner-promo-komunitas',
        title: 'Paket Sablon Kaos Komunitas Mulai 12 Pcs',
        subtitle:
          'Gratis konsultasi desain & ongkir area Desa Tri Rukun, Kecamatan Wonosari.',
        imageUrl: '/assets/aistudio/IMG-20231212-WA0021_e366f369.jpg',
        ctaLabel: 'Pesan Sekarang',
        targetCategory: 'Kaos Komunitas',
        active: true,
        sortOrder: 1,
        createdAt: t,
        updatedAt: t,
      },
      {
        id: 'banner-blue-series',
        title: 'Koleksi Baru: Blue & Earth Series Combed 24s',
        subtitle: 'Tersedia ukuran lengkap S s/d 5XL dengan pilihan lengan pendek & panjang.',
        imageUrl: '/assets/aistudio/IMG-20240219-WA0005_def6f4f2.jpg',
        ctaLabel: 'Lihat Katalog',
        targetCategory: 'Kaos Custom',
        active: true,
        sortOrder: 2,
        createdAt: t,
        updatedAt: t,
      },
    ],
    notifications: [
      {
        id: 'notif-welcome-promo',
        title: 'Promo Akhir Tahun Sablon Kaos Conspiracy',
        message:
          'Diskon spesial seri Yellow & Earth Brown hingga 11% plus gratis ongkir wilayah Desa Tri Rukun.',
        type: 'promo',
        broadcast: true,
        createdAt: t,
        updatedAt: t,
      },
    ],
    settings: {
      id: 'default',
      appName: 'Sablon Kaos Conspiracy',
      brandName: 'CONSPIRACY SCREEN PRINTING',
      ownerName: 'Dewa',
      whatsapp: '085341942254',
      address: 'Desa Tri Rukun, Kec. Wonosari, Kab. Boalemo, Prov. Gorontalo',
      postalCode: '96262',
      updatedAt: t,
    },
  };
}

function loadStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const initial = createInitialStore();
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    const initial = createInitialStore();
    let migrated = false;
    const rawProducts = Array.isArray(parsed.products) ? parsed.products : initial.products;
    const products = rawProducts.map((p) => {
      if (!Array.isArray(p.images)) return p;
      const nextImages = p.images.map((img) => {
        if (img === OLD_LOGO_PATH) {
          migrated = true;
          return NEW_LOGO_PATH;
        }
        return img;
      });
      return { ...p, images: nextImages };
    });
    const result: StoreData = {
      products,
      orders: Array.isArray(parsed.orders) ? parsed.orders : initial.orders,
      customers: Array.isArray(parsed.customers) ? parsed.customers : initial.customers,
      banners: Array.isArray(parsed.banners) ? parsed.banners : initial.banners,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : initial.notifications,
      settings: parsed.settings || initial.settings,
    };
    if (migrated) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(result, null, 2), 'utf8');
    }
    return result;
  } catch {
    const fallback = createInitialStore();
    fs.writeFileSync(DATA_FILE, JSON.stringify(fallback, null, 2), 'utf8');
    return fallback;
  }
}

function saveStore(store: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function verifyPasscode(candidate: string): boolean {
  if (typeof candidate !== 'string' || candidate.length === 0 || candidate.length > 200) {
    return false;
  }

  const envPlain = process.env.ADMIN_PASSCODE;
  if (envPlain && envPlain.length > 0) {
    const a = Buffer.from(candidate, 'utf8');
    const b = Buffer.from(envPlain, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  const scryptPair =
    process.env.ADMIN_PASSCODE_SCRYPT && process.env.ADMIN_PASSCODE_SCRYPT.includes(':')
      ? process.env.ADMIN_PASSCODE_SCRYPT.trim()
      : DEFAULT_PASSCODE_SCRYPT;

  const [saltHex, expectedHex] = scryptPair.split(':');
  if (!saltHex || !expectedHex) return false;

  const derived = crypto.scryptSync(candidate, saltHex, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function isAllowedAccount(accountName: unknown): accountName is string {
  if (typeof accountName !== 'string') return false;
  return accountName.trim().toLowerCase() === ADMIN_ACCOUNT_NAME.toLowerCase();
}

function signSessionToken(): string {
  const payload = {
    accountName: ADMIN_ACCOUNT_NAME,
    name: ADMIN_OWNER_DISPLAY_NAME,
    iat: Date.now(),
    exp: Date.now() + 12 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(
  token: string
): { accountName: string; name: string } | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      accountName?: string;
      name?: string;
      exp?: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (!isAllowedAccount(parsed.accountName)) return null;
    return {
      accountName: ADMIN_ACCOUNT_NAME,
      name: parsed.name || ADMIN_OWNER_DISPLAY_NAME,
    };
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  adminUser?: { accountName: string; name: string };
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const verified = verifySessionToken(token);
  if (!verified) {
    res.status(401).json({ ok: false, message: 'Sesi admin tidak valid atau sudah berakhir.' });
    return;
  }
  req.adminUser = verified;
  next();
}

function slugId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
}

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cleanNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function cleanPriceMap(raw: unknown, maxEntries: number): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (Object.keys(result).length >= maxEntries) break;
    const key = cleanStr(k, 40);
    const num = Number(v);
    if (key && Number.isFinite(num) && num >= 0) {
      result[key] = num;
    }
  }
  return result;
}

function cleanImageUrl(val: unknown): string {
  const s = cleanStr(val, 1000);
  if (!s) return '';
  if (s.startsWith('/') || s.startsWith('https://') || s.startsWith('http://')) {
    return s;
  }
  return '';
}

async function startServer() {
  const app = express();
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  app.use('/uploads', express.static(UPLOADS_DIR));
  app.use('/api/admin/upload', express.json({ limit: '25mb' }));
  app.use('/api/admin/backup', express.json({ limit: '10mb' }));
  app.use(express.json({ limit: '2mb' }));

  let store = loadStore();

  // --- Auth Endpoints ---
  app.post('/api/auth/verify-inputs', (req: Request, res: Response) => {
    const accountValid = isAllowedAccount(req.body?.accountName);
    const passwordRaw = typeof req.body?.password === 'string' ? req.body.password : '';
    const passwordValid = verifyPasscode(passwordRaw);
    res.json({
      accountValid,
      passwordValid,
      canLogin: accountValid && passwordValid,
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const accountValid = isAllowedAccount(req.body?.accountName);
    const passwordRaw = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!accountValid || !verifyPasscode(passwordRaw)) {
      res.status(401).json({
        ok: false,
        message: 'Nama akun atau kata sandi admin tidak sesuai.',
      });
      return;
    }

    const token = signSessionToken();
    res.json({
      ok: true,
      token,
      admin: {
        accountName: ADMIN_ACCOUNT_NAME,
        name: ADMIN_OWNER_DISPLAY_NAME,
      },
    });
  });

  app.get('/api/auth/session', (req: Request, res: Response) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    const verified = verifySessionToken(token);
    if (!verified) {
      res.json({ authenticated: false, admin: null });
      return;
    }
    res.json({ authenticated: true, admin: verified });
  });

  app.post('/api/auth/logout', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // --- Admin Bootstrap ---
  app.get('/api/admin/bootstrap', requireAdmin, (_req: AuthedRequest, res: Response) => {
    res.json({ ok: true, data: store });
  });

  // --- Authenticated Multi-Image Upload ---
  app.post('/api/admin/upload', requireAdmin, (req: AuthedRequest, res: Response) => {
    const filesRaw = Array.isArray(req.body?.files) ? req.body.files : [];
    if (filesRaw.length === 0) {
      res.status(400).json({ ok: false, message: 'Tidak ada file gambar yang dikirim.' });
      return;
    }
    const maxBatch = Math.min(filesRaw.length, 10);
    const savedUrls: string[] = [];
    const ALLOWED_EXT: Record<string, string> = {
      png: 'png',
      jpeg: 'jpg',
      jpg: 'jpg',
      webp: 'webp',
    };

    for (let i = 0; i < maxBatch; i++) {
      const item = filesRaw[i] as { dataUrl?: unknown };
      const dataUrl = typeof item?.dataUrl === 'string' ? item.dataUrl.trim() : '';
      const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match) {
        res.status(400).json({
          ok: false,
          message: 'Format gambar harus PNG, JPG/JPEG, atau WEBP.',
        });
        return;
      }
      const ext = ALLOWED_EXT[match[1].toLowerCase()];
      const buf = Buffer.from(match[2], 'base64');
      if (!ext || buf.length === 0 || buf.length > 5 * 1024 * 1024) {
        res.status(400).json({
          ok: false,
          message: 'Ukuran tiap foto maksimal 5 MB.',
        });
        return;
      }
      const filename = `img-${Date.now().toString(36)}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
      const targetPath = path.join(UPLOADS_DIR, filename);
      fs.writeFileSync(targetPath, buf);
      savedUrls.push(`/uploads/${filename}`);
    }

    res.json({ ok: true, urls: savedUrls });
  });

  // --- Products CRUD ---
  app.post('/api/admin/products', requireAdmin, (req: AuthedRequest, res: Response) => {
    const body = req.body || {};
    const name = cleanStr(body.name, 200);
    const category = cleanStr(body.category, 100) || 'Kaos Custom';
    if (!name) {
      res.status(400).json({ ok: false, message: 'Nama produk wajib diisi.' });
      return;
    }
    const t = nowIso();
    const id = cleanStr(body.id, 128).replace(/[^a-zA-Z0-9_-]/g, '') || slugId('prod');
    const price = cleanNum(body.price, 0);
    const rawDisc =
      body.discountPrice !== null && body.discountPrice !== '' && body.discountPrice !== undefined
        ? cleanNum(body.discountPrice, 0)
        : null;
    const discountPrice = rawDisc !== null && rawDisc < price ? rawDisc : null;
    const discountPercent =
      discountPrice !== null && price > 0
        ? Math.max(1, Math.round(((price - discountPrice) / price) * 100))
        : null;

    const product: Product = {
      id,
      sku: cleanStr(body.sku, 64) || `SKU-${Date.now().toString().slice(-6)}`,
      name,
      description: cleanStr(body.description, 4000),
      category,
      itemType: body.itemType === 'jasa' ? 'jasa' : 'produk',
      price,
      discountPrice,
      discountPercent,
      sleeveType:
        body.sleeveType === 'pendek' ||
        body.sleeveType === 'panjang' ||
        body.sleeveType === 'keduanya'
          ? body.sleeveType
          : '',
      sleevePrices: cleanPriceMap(body.sleevePrices, 10),
      sizePrices: cleanPriceMap(body.sizePrices, 30),
      unit: cleanStr(body.unit, 32) || 'pcs',
      stock: cleanNum(body.stock, 0),
      soldCount: cleanNum(body.soldCount, 0),
      images: Array.isArray(body.images)
        ? body.images.map((x: unknown) => cleanStr(x, 1000)).filter(Boolean).slice(0, 10)
        : [],
      sizes: Array.isArray(body.sizes)
        ? body.sizes.map((x: unknown) => cleanStr(x, 32)).filter(Boolean).slice(0, 15)
        : [],
      colors: Array.isArray(body.colors)
        ? body.colors.map((x: unknown) => cleanStr(x, 60)).filter(Boolean).slice(0, 20)
        : [],
      isBestSeller: Boolean(body.isBestSeller),
      isFeatured: Boolean(body.isFeatured),
      isPublished: body.isPublished !== false,
      active: body.active !== false,
      createdAt: t,
      updatedAt: t,
    };

    store.products = [product, ...store.products.filter((p) => p.id !== product.id)];
    saveStore(store);
    res.json({ ok: true, product });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = req.params.id;
    const idx = store.products.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ ok: false, message: 'Produk tidak ditemukan.' });
      return;
    }
    const existing = store.products[idx];
    const body = req.body || {};
    const price = body.price !== undefined ? cleanNum(body.price, existing.price) : existing.price;
    const rawDisc =
      body.discountPrice !== undefined
        ? body.discountPrice === null || body.discountPrice === ''
          ? null
          : cleanNum(body.discountPrice, 0)
        : existing.discountPrice;
    const discountPrice = rawDisc !== null && rawDisc < price ? rawDisc : null;
    const discountPercent =
      discountPrice !== null && price > 0
        ? Math.max(1, Math.round(((price - discountPrice) / price) * 100))
        : null;

    const updated: Product = {
      ...existing,
      sku: body.sku !== undefined ? cleanStr(body.sku, 64) || existing.sku : existing.sku,
      name: body.name !== undefined ? cleanStr(body.name, 200) || existing.name : existing.name,
      description:
        body.description !== undefined
          ? cleanStr(body.description, 4000)
          : existing.description,
      category:
        body.category !== undefined
          ? cleanStr(body.category, 100) || existing.category
          : existing.category,
      itemType:
        body.itemType === 'jasa' || body.itemType === 'produk'
          ? body.itemType
          : existing.itemType,
      price,
      discountPrice,
      discountPercent,
      sleeveType:
        body.sleeveType !== undefined
          ? body.sleeveType === 'pendek' ||
            body.sleeveType === 'panjang' ||
            body.sleeveType === 'keduanya'
            ? body.sleeveType
            : ''
          : existing.sleeveType,
      sleevePrices:
        body.sleevePrices !== undefined
          ? cleanPriceMap(body.sleevePrices, 10)
          : existing.sleevePrices,
      sizePrices:
        body.sizePrices !== undefined ? cleanPriceMap(body.sizePrices, 30) : existing.sizePrices,
      unit: body.unit !== undefined ? cleanStr(body.unit, 32) || existing.unit : existing.unit,
      stock: body.stock !== undefined ? cleanNum(body.stock, existing.stock) : existing.stock,
      soldCount:
        body.soldCount !== undefined
          ? cleanNum(body.soldCount, existing.soldCount)
          : existing.soldCount,
      images: Array.isArray(body.images)
        ? body.images.map((x: unknown) => cleanStr(x, 1000)).filter(Boolean).slice(0, 10)
        : existing.images,
      sizes: Array.isArray(body.sizes)
        ? body.sizes.map((x: unknown) => cleanStr(x, 32)).filter(Boolean).slice(0, 15)
        : existing.sizes,
      colors: Array.isArray(body.colors)
        ? body.colors.map((x: unknown) => cleanStr(x, 60)).filter(Boolean).slice(0, 20)
        : existing.colors,
      isBestSeller:
        body.isBestSeller !== undefined ? Boolean(body.isBestSeller) : existing.isBestSeller,
      isFeatured: body.isFeatured !== undefined ? Boolean(body.isFeatured) : existing.isFeatured,
      isPublished:
        body.isPublished !== undefined ? Boolean(body.isPublished) : existing.isPublished,
      active: body.active !== undefined ? Boolean(body.active) : existing.active,
      updatedAt: nowIso(),
    };
    store.products[idx] = updated;
    saveStore(store);
    res.json({ ok: true, product: updated });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = req.params.id;
    store.products = store.products.filter((p) => p.id !== id);
    saveStore(store);
    res.json({ ok: true });
  });

  // --- Orders CRUD & 9-Stage Status Update ---
  app.post('/api/admin/orders', requireAdmin, (req: AuthedRequest, res: Response) => {
    const body = req.body || {};
    const customerName = cleanStr(body.customerName, 160);
    const customerPhone = cleanStr(body.customerPhone, 40);
    if (!customerName || !customerPhone) {
      res.status(400).json({ ok: false, message: 'Nama dan nomor telepon pelanggan wajib diisi.' });
      return;
    }

    const t = nowIso();
    const orderNumber =
      cleanStr(body.orderNumber, 64).replace(/[^a-zA-Z0-9_-]/g, '') ||
      `ORD-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const items = rawItems.map((it: Record<string, unknown>) => {
      const qty = Math.max(1, cleanNum(it.quantity, 1));
      const unitPrice = cleanNum(it.unitPrice, 0);
      return {
        productId: cleanStr(it.productId, 128) || 'custom',
        name: cleanStr(it.name, 200) || 'Pesanan Sablon Custom',
        size: cleanStr(it.size, 32) || 'L',
        color: cleanStr(it.color, 60) || 'Hitam',
        ...(it.sleeve === 'Lengan Pendek' || it.sleeve === 'Lengan Panjang'
          ? { sleeve: it.sleeve }
          : {}),
        quantity: qty,
        unitPrice,
        lineTotal: qty * unitPrice,
        imageUrl: cleanStr(it.imageUrl, 1000),
      };
    });

    const subtotal =
      items.length > 0
        ? items.reduce((s: number, i: { lineTotal: number }) => s + i.lineTotal, 0)
        : cleanNum(body.subtotal, 0);
    const discount = cleanNum(body.discount, 0);
    const shippingFee = cleanNum(body.shippingFee, 0);
    const total = Math.max(0, subtotal - discount + shippingFee);
    const paidAmount = Math.min(total, cleanNum(body.paidAmount, 0));
    const remainingAmount = Math.max(0, total - paidAmount);
    const paymentStatus: PaymentStatus = VALID_PAYMENT_STATUSES.has(body.paymentStatus)
      ? body.paymentStatus
      : paidAmount >= total && total > 0
        ? 'lunas'
        : paidAmount > 0
          ? 'dp'
          : 'belum_bayar';
    const status: OrderStatus = VALID_ORDER_STATUSES.has(body.status)
      ? body.status
      : 'Pesanan Baru';
    const customerId =
      cleanStr(body.customerId, 128) ||
      `CUST-${customerPhone.replace(/[^\d]/g, '') || Date.now()}`;

    const order: Order = {
      orderNumber,
      customerId,
      customerName,
      customerPhone,
      customerEmail: cleanStr(body.customerEmail, 160),
      shippingAddress: cleanStr(body.shippingAddress, 500),
      items,
      subtotal,
      discount,
      shippingFee,
      total,
      paymentMethod: cleanStr(body.paymentMethod, 80) || 'Transfer Bank / QRIS',
      paymentStatus,
      paidAmount,
      remainingAmount,
      dueDate: cleanStr(body.dueDate, 40),
      notes: cleanStr(body.notes, 1000),
      status,
      statusNote: cleanStr(body.statusNote, 500) || 'Pesanan dicatat oleh Admin.',
      statusHistory: [
        {
          status,
          note: cleanStr(body.statusNote, 500) || 'Pesanan dicatat oleh Admin.',
          updatedBy: req.adminUser?.name || 'Admin',
          updatedAt: t,
        },
      ],
      createdAt: t,
      updatedAt: t,
    };

    store.orders = [order, ...store.orders];

    // Upsert customer directory entry automatically
    const existingCustIdx = store.customers.findIndex((c) => c.customerId === customerId);
    if (existingCustIdx === -1) {
      store.customers.unshift({
        customerId,
        fullName: customerName,
        phone: customerPhone,
        email: cleanStr(body.customerEmail, 160),
        address: cleanStr(body.shippingAddress, 500) || 'Kabupaten Boalemo',
        province: 'Gorontalo',
        regency: 'Kabupaten Boalemo',
        district: 'Wonosari',
        village: 'Tri Rukun',
        postalCode: '96262',
        totalOrders: 1,
        totalSpent: total,
        createdAt: t,
        updatedAt: t,
      });
    } else {
      const cust = store.customers[existingCustIdx];
      store.customers[existingCustIdx] = {
        ...cust,
        totalOrders: cust.totalOrders + 1,
        totalSpent: cust.totalSpent + total,
        updatedAt: t,
      };
    }

    saveStore(store);
    res.json({ ok: true, order });
  });

  app.patch('/api/admin/orders/:orderNumber', requireAdmin, (req: AuthedRequest, res: Response) => {
    const orderNumber = req.params.orderNumber;
    const idx = store.orders.findIndex((o) => o.orderNumber === orderNumber);
    if (idx === -1) {
      res.status(404).json({ ok: false, message: 'Pesanan tidak ditemukan.' });
      return;
    }

    const existing = store.orders[idx];
    const body = req.body || {};
    const t = nowIso();

    const nextStatus: OrderStatus = VALID_ORDER_STATUSES.has(body.status)
      ? body.status
      : existing.status;
    const nextNote =
      body.statusNote !== undefined ? cleanStr(body.statusNote, 500) : existing.statusNote;
    const nextPaid =
      body.paidAmount !== undefined ? cleanNum(body.paidAmount, existing.paidAmount) : existing.paidAmount;
    const nextTotal =
      body.total !== undefined ? cleanNum(body.total, existing.total) : existing.total;
    const nextRemaining = Math.max(0, nextTotal - nextPaid);
    const nextPaymentStatus: PaymentStatus = VALID_PAYMENT_STATUSES.has(body.paymentStatus)
      ? body.paymentStatus
      : nextRemaining === 0 && nextTotal > 0
        ? 'lunas'
        : nextPaid > 0
          ? 'dp'
          : 'belum_bayar';

    const statusChanged = nextStatus !== existing.status || (nextNote && nextNote !== existing.statusNote);
    const nextHistory = statusChanged
      ? [
          ...existing.statusHistory,
          {
            status: nextStatus,
            note: nextNote || `Status diperbarui menjadi ${nextStatus}`,
            updatedBy: req.adminUser?.name || 'Admin',
            updatedAt: t,
          },
        ]
      : existing.statusHistory;

    const updated: Order = {
      ...existing,
      status: nextStatus,
      statusNote: nextNote,
      paymentStatus: nextPaymentStatus,
      paidAmount: nextPaid,
      remainingAmount: nextRemaining,
      total: nextTotal,
      dueDate: body.dueDate !== undefined ? cleanStr(body.dueDate, 40) : existing.dueDate,
      notes: body.notes !== undefined ? cleanStr(body.notes, 1000) : existing.notes,
      statusHistory: nextHistory,
      updatedAt: t,
    };

    store.orders[idx] = updated;
    saveStore(store);
    res.json({ ok: true, order: updated });
  });

  app.delete('/api/admin/orders/:orderNumber', requireAdmin, (req: AuthedRequest, res: Response) => {
    const orderNumber = req.params.orderNumber;
    store.orders = store.orders.filter((o) => o.orderNumber !== orderNumber);
    saveStore(store);
    res.json({ ok: true });
  });

  // --- Customers CRUD ---
  app.post('/api/admin/customers', requireAdmin, (req: AuthedRequest, res: Response) => {
    const body = req.body || {};
    const fullName = cleanStr(body.fullName, 160);
    const phone = cleanStr(body.phone, 40);
    const address = cleanStr(body.address, 500);
    if (!fullName || !phone || !address) {
      res.status(400).json({ ok: false, message: 'Nama, nomor WhatsApp/telepon, dan alamat wajib diisi.' });
      return;
    }
    const t = nowIso();
    const customerId =
      cleanStr(body.customerId, 128).replace(/[^a-zA-Z0-9_-]/g, '') ||
      `CUST-${phone.replace(/[^\d]/g, '') || Date.now()}`;
    const customer: CustomerProfile = {
      customerId,
      fullName,
      phone,
      email: cleanStr(body.email, 160),
      address,
      province: cleanStr(body.province, 100) || 'Gorontalo',
      regency: cleanStr(body.regency, 100) || 'Kabupaten Boalemo',
      district: cleanStr(body.district, 100),
      village: cleanStr(body.village, 100),
      postalCode: cleanStr(body.postalCode, 16),
      totalOrders: cleanNum(body.totalOrders, 0),
      totalSpent: cleanNum(body.totalSpent, 0),
      createdAt: t,
      updatedAt: t,
    };
    store.customers = [customer, ...store.customers.filter((c) => c.customerId !== customerId)];
    saveStore(store);
    res.json({ ok: true, customer });
  });

  app.put('/api/admin/customers/:customerId', requireAdmin, (req: AuthedRequest, res: Response) => {
    const customerId = req.params.customerId;
    const idx = store.customers.findIndex((c) => c.customerId === customerId);
    if (idx === -1) {
      res.status(404).json({ ok: false, message: 'Pelanggan tidak ditemukan.' });
      return;
    }
    const existing = store.customers[idx];
    const body = req.body || {};
    const updated: CustomerProfile = {
      ...existing,
      fullName: cleanStr(body.fullName, 160) || existing.fullName,
      phone: cleanStr(body.phone, 40) || existing.phone,
      email: body.email !== undefined ? cleanStr(body.email, 160) : existing.email,
      address: cleanStr(body.address, 500) || existing.address,
      province: body.province !== undefined ? cleanStr(body.province, 100) : existing.province,
      regency: body.regency !== undefined ? cleanStr(body.regency, 100) : existing.regency,
      district: body.district !== undefined ? cleanStr(body.district, 100) : existing.district,
      village: body.village !== undefined ? cleanStr(body.village, 100) : existing.village,
      postalCode:
        body.postalCode !== undefined ? cleanStr(body.postalCode, 16) : existing.postalCode,
      updatedAt: nowIso(),
    };
    store.customers[idx] = updated;
    saveStore(store);
    res.json({ ok: true, customer: updated });
  });

  app.delete('/api/admin/customers/:customerId', requireAdmin, (req: AuthedRequest, res: Response) => {
    const customerId = req.params.customerId;
    store.customers = store.customers.filter((c) => c.customerId !== customerId);
    saveStore(store);
    res.json({ ok: true });
  });

  // --- Banners CRUD ---
  app.post('/api/admin/banners', requireAdmin, (req: AuthedRequest, res: Response) => {
    const body = req.body || {};
    const title = cleanStr(body.title, 160);
    if (!title) {
      res.status(400).json({ ok: false, message: 'Judul banner wajib diisi.' });
      return;
    }
    const t = nowIso();
    const banner: Banner = {
      id: slugId('ban'),
      title,
      subtitle: cleanStr(body.subtitle, 300),
      imageUrl: cleanStr(body.imageUrl, 1000) || '/assets/aistudio/IMG-20231212-WA0021_e366f369.jpg',
      ctaLabel: cleanStr(body.ctaLabel, 60) || 'Lihat Katalog',
      targetCategory: cleanStr(body.targetCategory, 100),
      active: body.active !== false,
      sortOrder: cleanNum(body.sortOrder, store.banners.length + 1),
      createdAt: t,
      updatedAt: t,
    };
    store.banners = [banner, ...store.banners];
    saveStore(store);
    res.json({ ok: true, banner });
  });

  app.put('/api/admin/banners/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = req.params.id;
    const idx = store.banners.findIndex((b) => b.id === id);
    if (idx === -1) {
      res.status(404).json({ ok: false, message: 'Banner tidak ditemukan.' });
      return;
    }
    const existing = store.banners[idx];
    const body = req.body || {};
    const updated: Banner = {
      ...existing,
      title: cleanStr(body.title, 160) || existing.title,
      subtitle: body.subtitle !== undefined ? cleanStr(body.subtitle, 300) : existing.subtitle,
      imageUrl: body.imageUrl !== undefined ? cleanStr(body.imageUrl, 1000) : existing.imageUrl,
      ctaLabel: body.ctaLabel !== undefined ? cleanStr(body.ctaLabel, 60) : existing.ctaLabel,
      targetCategory:
        body.targetCategory !== undefined
          ? cleanStr(body.targetCategory, 100)
          : existing.targetCategory,
      active: body.active !== undefined ? Boolean(body.active) : existing.active,
      sortOrder:
        body.sortOrder !== undefined ? cleanNum(body.sortOrder, existing.sortOrder) : existing.sortOrder,
      updatedAt: nowIso(),
    };
    store.banners[idx] = updated;
    saveStore(store);
    res.json({ ok: true, banner: updated });
  });

  app.delete('/api/admin/banners/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    store.banners = store.banners.filter((b) => b.id !== req.params.id);
    saveStore(store);
    res.json({ ok: true });
  });

  // --- Notifications CRUD ---
  app.post('/api/admin/notifications', requireAdmin, (req: AuthedRequest, res: Response) => {
    const body = req.body || {};
    const title = cleanStr(body.title, 160);
    const message = cleanStr(body.message, 1000);
    if (!title || !message) {
      res.status(400).json({ ok: false, message: 'Judul dan isi notifikasi wajib diisi.' });
      return;
    }
    const t = nowIso();
    const type =
      body.type === 'order' || body.type === 'promo' || body.type === 'sync' || body.type === 'info'
        ? body.type
        : 'promo';
    const notif: NotificationItem = {
      id: slugId('notif'),
      title,
      message,
      type,
      orderNumber: cleanStr(body.orderNumber, 64) || undefined,
      broadcast: body.broadcast !== false,
      createdAt: t,
      updatedAt: t,
    };
    store.notifications = [notif, ...store.notifications];
    saveStore(store);
    res.json({ ok: true, notification: notif });
  });

  app.delete('/api/admin/notifications/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    store.notifications = store.notifications.filter((n) => n.id !== req.params.id);
    saveStore(store);
    res.json({ ok: true });
  });

  // --- Store Settings ---
  app.put('/api/admin/settings', requireAdmin, (req: AuthedRequest, res: Response) => {
    const body = req.body || {};
    const updated: StoreSettings = {
      ...store.settings,
      appName: cleanStr(body.appName, 120) || store.settings.appName,
      brandName: cleanStr(body.brandName, 120) || store.settings.brandName,
      ownerName: cleanStr(body.ownerName, 120) || store.settings.ownerName,
      whatsapp: cleanStr(body.whatsapp, 40) || store.settings.whatsapp,
      address: cleanStr(body.address, 400) || store.settings.address,
      postalCode:
        body.postalCode !== undefined ? cleanStr(body.postalCode, 16) : store.settings.postalCode,
      updatedAt: nowIso(),
    };
    store.settings = updated;
    saveStore(store);
    res.json({ ok: true, settings: updated });
  });

  // --- Backup Data Export & Import ---
  app.get('/api/admin/backup/export', requireAdmin, (_req: AuthedRequest, res: Response) => {
    res.json({
      ok: true,
      backup: {
        version: '1.0',
        appName: store.settings.appName,
        brandName: store.settings.brandName,
        exportedAt: nowIso(),
        data: store,
      },
    });
  });

  app.post('/api/admin/backup/import', requireAdmin, (req: AuthedRequest, res: Response) => {
    const mode = req.body?.mode === 'replace' ? 'replace' : 'merge';
    const rawRoot = req.body?.data && typeof req.body.data === 'object' ? req.body.data : req.body;
    const raw =
      rawRoot?.data && typeof rawRoot.data === 'object' && !Array.isArray(rawRoot.data)
        ? rawRoot.data
        : rawRoot;

    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      res.status(400).json({ ok: false, message: 'Format file backup JSON tidak valid.' });
      return;
    }

    const hasAnyCollection =
      Array.isArray(raw.products) ||
      Array.isArray(raw.orders) ||
      Array.isArray(raw.customers) ||
      Array.isArray(raw.banners) ||
      Array.isArray(raw.notifications) ||
      (raw.settings && typeof raw.settings === 'object');

    if (!hasAnyCollection) {
      res.status(400).json({
        ok: false,
        message: 'File JSON tidak memuat data produk, pesanan, pelanggan, banner, atau pengaturan.',
      });
      return;
    }

    const t = nowIso();

    const sanitizedProducts: Product[] = Array.isArray(raw.products)
      ? raw.products
          .slice(0, 500)
          .map((item: Record<string, unknown>): Product | null => {
            const name = cleanStr(item?.name, 200);
            if (!name) return null;
            const id =
              cleanStr(item?.id, 128).replace(/[^a-zA-Z0-9_-]/g, '') || slugId('prod');
            const price = cleanNum(item?.price, 0);
            const rawDisc =
              item?.discountPrice !== null &&
              item?.discountPrice !== '' &&
              item?.discountPrice !== undefined
                ? cleanNum(item.discountPrice, 0)
                : null;
            const discountPrice = rawDisc !== null && rawDisc < price ? rawDisc : null;
            const discountPercent =
              discountPrice !== null && price > 0
                ? Math.max(1, Math.round(((price - discountPrice) / price) * 100))
                : null;
            return {
              id,
              sku: cleanStr(item?.sku, 64) || `SKU-${id.slice(-6)}`,
              name,
              description: cleanStr(item?.description, 4000),
              category: cleanStr(item?.category, 100) || 'Kaos Custom',
              itemType: item?.itemType === 'jasa' ? 'jasa' : 'produk',
              price,
              discountPrice,
              discountPercent,
              sleeveType:
                item?.sleeveType === 'pendek' ||
                item?.sleeveType === 'panjang' ||
                item?.sleeveType === 'keduanya'
                  ? item.sleeveType
                  : '',
              sleevePrices: cleanPriceMap(item?.sleevePrices, 10),
              sizePrices: cleanPriceMap(item?.sizePrices, 30),
              unit: cleanStr(item?.unit, 32) || 'pcs',
              stock: cleanNum(item?.stock, 0),
              soldCount: cleanNum(item?.soldCount, 0),
              images: Array.isArray(item?.images)
                ? item.images.map(cleanImageUrl).filter(Boolean).slice(0, 10)
                : [],
              sizes: Array.isArray(item?.sizes)
                ? item.sizes.map((s) => cleanStr(s, 32)).filter(Boolean).slice(0, 15)
                : [],
              colors: Array.isArray(item?.colors)
                ? item.colors.map((c) => cleanStr(c, 60)).filter(Boolean).slice(0, 20)
                : [],
              isBestSeller: Boolean(item?.isBestSeller),
              isFeatured: Boolean(item?.isFeatured),
              isPublished: item?.isPublished !== false,
              active: item?.active !== false,
              createdAt: cleanStr(item?.createdAt, 64) || t,
              updatedAt: cleanStr(item?.updatedAt, 64) || t,
            };
          })
          .filter((x: Product | null): x is Product => x !== null)
      : [];

    const sanitizedOrders: Order[] = Array.isArray(raw.orders)
      ? raw.orders
          .slice(0, 1000)
          .map((item: Record<string, unknown>): Order | null => {
            const customerName = cleanStr(item?.customerName, 160);
            const customerPhone = cleanStr(item?.customerPhone, 40);
            if (!customerName || !customerPhone) return null;
            const orderNumber =
              cleanStr(item?.orderNumber, 64).replace(/[^a-zA-Z0-9_-]/g, '') ||
              `ORD-${Date.now().toString().slice(-6)}`;
            const itemsRaw = Array.isArray(item?.items) ? item.items : [];
            const items = itemsRaw.slice(0, 50).map((it: Record<string, unknown>) => {
              const qty = Math.max(1, cleanNum(it?.quantity, 1));
              const unitPrice = cleanNum(it?.unitPrice, 0);
              const sleeveLabel: 'Lengan Pendek' | 'Lengan Panjang' | undefined =
                it?.sleeve === 'Lengan Pendek'
                  ? 'Lengan Pendek'
                  : it?.sleeve === 'Lengan Panjang'
                    ? 'Lengan Panjang'
                    : undefined;
              return {
                productId: cleanStr(it?.productId, 128) || 'custom',
                name: cleanStr(it?.name, 200) || 'Sablon Kaos Custom',
                size: cleanStr(it?.size, 32) || 'L',
                color: cleanStr(it?.color, 60) || 'Hitam',
                ...(sleeveLabel ? { sleeve: sleeveLabel } : {}),
                quantity: qty,
                unitPrice,
                lineTotal: cleanNum(it?.lineTotal, qty * unitPrice),
                imageUrl: cleanImageUrl(it?.imageUrl),
              };
            });
            const subtotal =
              items.length > 0
                ? items.reduce((s, i) => s + i.lineTotal, 0)
                : cleanNum(item?.subtotal, cleanNum(item?.total, 0));
            const discount = cleanNum(item?.discount, 0);
            const shippingFee = cleanNum(item?.shippingFee, 0);
            const total = cleanNum(item?.total, Math.max(0, subtotal - discount + shippingFee));
            const paidAmount = Math.min(total, cleanNum(item?.paidAmount, 0));
            const remainingAmount = Math.max(0, total - paidAmount);
            const status: OrderStatus = VALID_ORDER_STATUSES.has(item?.status as OrderStatus)
              ? (item.status as OrderStatus)
              : 'Pesanan Baru';
            const paymentStatus: PaymentStatus = VALID_PAYMENT_STATUSES.has(
              item?.paymentStatus as PaymentStatus
            )
              ? (item.paymentStatus as PaymentStatus)
              : remainingAmount === 0 && total > 0
                ? 'lunas'
                : paidAmount > 0
                  ? 'dp'
                  : 'belum_bayar';
            const historyRaw = Array.isArray(item?.statusHistory) ? item.statusHistory : [];
            const statusHistory =
              historyRaw.length > 0
                ? historyRaw.slice(0, 30).map((h: Record<string, unknown>) => ({
                    status: VALID_ORDER_STATUSES.has(h?.status as OrderStatus)
                      ? (h.status as OrderStatus)
                      : status,
                    note: cleanStr(h?.note, 500),
                    updatedBy: cleanStr(h?.updatedBy, 100) || ADMIN_OWNER_DISPLAY_NAME,
                    updatedAt: cleanStr(h?.updatedAt, 64) || t,
                  }))
                : [
                    {
                      status,
                      note: cleanStr(item?.statusNote, 500) || 'Diimpor dari file backup.',
                      updatedBy: ADMIN_OWNER_DISPLAY_NAME,
                      updatedAt: cleanStr(item?.updatedAt, 64) || t,
                    },
                  ];
            return {
              orderNumber,
              customerId:
                cleanStr(item?.customerId, 128).replace(/[^a-zA-Z0-9_-]/g, '') ||
                `CUST-${customerPhone.replace(/[^\d]/g, '') || Date.now()}`,
              customerName,
              customerPhone,
              customerEmail: cleanStr(item?.customerEmail, 160),
              shippingAddress: cleanStr(item?.shippingAddress, 500),
              items,
              subtotal,
              discount,
              shippingFee,
              total,
              paymentMethod: cleanStr(item?.paymentMethod, 80) || 'Transfer Bank / QRIS',
              paymentStatus,
              paidAmount,
              remainingAmount,
              dueDate: cleanStr(item?.dueDate, 40),
              notes: cleanStr(item?.notes, 1000),
              status,
              statusNote: cleanStr(item?.statusNote, 500),
              statusHistory,
              createdAt: cleanStr(item?.createdAt, 64) || t,
              updatedAt: cleanStr(item?.updatedAt, 64) || t,
            };
          })
          .filter((x: Order | null): x is Order => x !== null)
      : [];

    const sanitizedCustomers: CustomerProfile[] = Array.isArray(raw.customers)
      ? raw.customers
          .slice(0, 1000)
          .map((item: Record<string, unknown>): CustomerProfile | null => {
            const fullName = cleanStr(item?.fullName, 160);
            const phone = cleanStr(item?.phone, 40);
            if (!fullName || !phone) return null;
            const customerId =
              cleanStr(item?.customerId, 128).replace(/[^a-zA-Z0-9_-]/g, '') ||
              `CUST-${phone.replace(/[^\d]/g, '') || Date.now()}`;
            return {
              customerId,
              fullName,
              phone,
              email: cleanStr(item?.email, 160),
              address: cleanStr(item?.address, 500) || '-',
              province: cleanStr(item?.province, 100) || 'Gorontalo',
              regency: cleanStr(item?.regency, 100) || 'Kabupaten Boalemo',
              district: cleanStr(item?.district, 100),
              village: cleanStr(item?.village, 100),
              postalCode: cleanStr(item?.postalCode, 16),
              totalOrders: cleanNum(item?.totalOrders, 0),
              totalSpent: cleanNum(item?.totalSpent, 0),
              createdAt: cleanStr(item?.createdAt, 64) || t,
              updatedAt: cleanStr(item?.updatedAt, 64) || t,
            };
          })
          .filter((x: CustomerProfile | null): x is CustomerProfile => x !== null)
      : [];

    const sanitizedBanners: Banner[] = Array.isArray(raw.banners)
      ? raw.banners
          .slice(0, 50)
          .map((item: Record<string, unknown>): Banner | null => {
            const title = cleanStr(item?.title, 160);
            if (!title) return null;
            const id =
              cleanStr(item?.id, 128).replace(/[^a-zA-Z0-9_-]/g, '') || slugId('ban');
            return {
              id,
              title,
              subtitle: cleanStr(item?.subtitle, 300),
              imageUrl: cleanImageUrl(item?.imageUrl) || NEW_LOGO_PATH,
              ctaLabel: cleanStr(item?.ctaLabel, 60) || 'Lihat Katalog',
              targetCategory: cleanStr(item?.targetCategory, 100),
              active: item?.active !== false,
              sortOrder: cleanNum(item?.sortOrder, 1),
              createdAt: cleanStr(item?.createdAt, 64) || t,
              updatedAt: cleanStr(item?.updatedAt, 64) || t,
            };
          })
          .filter((x: Banner | null): x is Banner => x !== null)
      : [];

    const sanitizedNotifications: NotificationItem[] = Array.isArray(raw.notifications)
      ? raw.notifications
          .slice(0, 200)
          .map((item: Record<string, unknown>): NotificationItem | null => {
            const title = cleanStr(item?.title, 160);
            const message = cleanStr(item?.message, 1000);
            if (!title || !message) return null;
            const id =
              cleanStr(item?.id, 128).replace(/[^a-zA-Z0-9_-]/g, '') || slugId('notif');
            const type =
              item?.type === 'order' ||
              item?.type === 'promo' ||
              item?.type === 'sync' ||
              item?.type === 'info'
                ? item.type
                : 'info';
            return {
              id,
              title,
              message,
              type,
              orderNumber: cleanStr(item?.orderNumber, 64) || undefined,
              broadcast: item?.broadcast !== false,
              createdAt: cleanStr(item?.createdAt, 64) || t,
              updatedAt: cleanStr(item?.updatedAt, 64) || t,
            };
          })
          .filter((x: NotificationItem | null): x is NotificationItem => x !== null)
      : [];

    const mergeByKey = <T>(existing: T[], incoming: T[], getKey: (x: T) => string): T[] => {
      const map = new Map<string, T>();
      for (const item of existing) map.set(getKey(item), item);
      for (const item of incoming) map.set(getKey(item), item);
      return Array.from(map.values());
    };

    const nextSettings: StoreSettings =
      raw.settings && typeof raw.settings === 'object'
        ? {
            id: 'default',
            appName: cleanStr(raw.settings.appName, 120) || store.settings.appName,
            brandName: cleanStr(raw.settings.brandName, 120) || store.settings.brandName,
            ownerName: cleanStr(raw.settings.ownerName, 120) || store.settings.ownerName,
            whatsapp: cleanStr(raw.settings.whatsapp, 40) || store.settings.whatsapp,
            address: cleanStr(raw.settings.address, 400) || store.settings.address,
            postalCode:
              raw.settings.postalCode !== undefined
                ? cleanStr(raw.settings.postalCode, 16)
                : store.settings.postalCode,
            updatedAt: t,
          }
        : store.settings;

    if (mode === 'replace') {
      store = {
        products: Array.isArray(raw.products) ? sanitizedProducts : store.products,
        orders: Array.isArray(raw.orders) ? sanitizedOrders : store.orders,
        customers: Array.isArray(raw.customers) ? sanitizedCustomers : store.customers,
        banners: Array.isArray(raw.banners) ? sanitizedBanners : store.banners,
        notifications: Array.isArray(raw.notifications)
          ? sanitizedNotifications
          : store.notifications,
        settings: nextSettings,
      };
    } else {
      store = {
        products: mergeByKey(store.products, sanitizedProducts, (p) => p.id),
        orders: mergeByKey(store.orders, sanitizedOrders, (o) => o.orderNumber),
        customers: mergeByKey(store.customers, sanitizedCustomers, (c) => c.customerId),
        banners: mergeByKey(store.banners, sanitizedBanners, (b) => b.id),
        notifications: mergeByKey(store.notifications, sanitizedNotifications, (n) => n.id),
        settings: nextSettings,
      };
    }

    saveStore(store);
    res.json({
      ok: true,
      data: store,
      summary: {
        products: sanitizedProducts.length,
        orders: sanitizedOrders.length,
        customers: sanitizedCustomers.length,
        banners: sanitizedBanners.length,
        notifications: sanitizedNotifications.length,
      },
    });
  });

  // --- Vite / Static Serving ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Admin Sablon Kaos Conspiracy server running on port ${PORT}`);
  });
}

void startServer();
