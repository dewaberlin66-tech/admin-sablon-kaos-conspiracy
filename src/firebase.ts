import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDocFromServer,
  getDocs,
  limit,
  query,
  setDoc,
  deleteDoc,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type {
  Banner,
  CustomerProfile,
  NotificationItem,
  Order,
  Product,
  StoreSettings,
} from './types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  WRITE = 'write',
  GET = 'get',
  LIST = 'list',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const ALLOWED_ADMIN_EMAILS = [
  'ayuariindahyani95@gmail.com',
  'dewaberlin66@gmail.com',
  'iberlin01@guru.smp.belajar.id',
];

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
}

export async function signInFirebaseAdmin(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  const email = (cred.user.email || '').trim().toLowerCase();
  if (!ALLOWED_ADMIN_EMAILS.includes(email) || !cred.user.emailVerified) {
    await signOut(auth);
    throw new Error('Akun Google yang dipilih tidak termasuk dalam daftar email Admin resmi.');
  }
  try {
    await setDoc(
      doc(db, 'admins', cred.user.uid),
      {
        uid: cred.user.uid,
        email,
        displayName: cred.user.displayName || email.split('@')[0],
        role: 'admin',
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Allowlisted email rule already grants admin privileges
  }
  return cred.user;
}

export async function signOutFirebaseAdmin(): Promise<void> {
  await signOut(auth);
}

function getActiveOwnerUid(): string | null {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;
  if (!ALLOWED_ADMIN_EMAILS.includes((user.email || '').toLowerCase())) return null;
  return user.uid;
}

export async function pushProductToFirestore(product: Product): Promise<boolean> {
  const ownerUid = getActiveOwnerUid();
  if (!ownerUid) return false;
  const path = `products/${product.id}`;
  try {
    await setDoc(doc(db, 'products', product.id), {
      id: product.id,
      sku: product.sku,
      name: product.name,
      description: product.description || '',
      category: product.category,
      itemType: product.itemType,
      price: Number(product.price) || 0,
      discountPrice: product.discountPrice ?? null,
      discountPercent: product.discountPercent ?? null,
      sleeveType: product.sleeveType ?? '',
      unit: product.unit || 'pcs',
      stock: Number(product.stock) || 0,
      soldCount: Number(product.soldCount) || 0,
      images: product.images.slice(0, 10),
      sizes: product.sizes.slice(0, 15),
      colors: product.colors.slice(0, 20),
      sizePrices: product.sizePrices || {},
      sleevePrices: product.sleevePrices || {},
      isBestSeller: Boolean(product.isBestSeller),
      isFeatured: Boolean(product.isFeatured),
      isPublished: Boolean(product.isPublished),
      active: Boolean(product.active),
      ownerUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function pushOrderToFirestore(order: Order): Promise<boolean> {
  const ownerUid = getActiveOwnerUid();
  if (!ownerUid) return false;
  const path = `orders/${order.orderNumber}`;
  try {
    const itemSummary = order.items
      .map((i) => `${i.name} (${i.size}/${i.color}) x${i.quantity}`)
      .join('; ')
      .slice(0, 1500);
    await setDoc(doc(db, 'orders', order.orderNumber), {
      orderNumber: order.orderNumber,
      ownerUid,
      customerId: order.customerId,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      customerEmail: order.customerEmail || '',
      shippingAddress: order.shippingAddress || '',
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      subtotal: Number(order.subtotal) || 0,
      discount: Number(order.discount) || 0,
      shippingFee: Number(order.shippingFee) || 0,
      total: Number(order.total) || 0,
      paidAmount: Number(order.paidAmount) || 0,
      remainingAmount: Number(order.remainingAmount) || 0,
      dueDate: order.dueDate || '',
      notes: order.notes || '',
      statusNote: order.statusNote || '',
      itemSummary,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function pushCustomerToFirestore(customer: CustomerProfile): Promise<boolean> {
  const ownerUid = getActiveOwnerUid();
  if (!ownerUid) return false;
  const path = `customers/${customer.customerId}`;
  try {
    await setDoc(doc(db, 'customers', customer.customerId), {
      customerId: customer.customerId,
      ownerUid,
      fullName: customer.fullName,
      phone: customer.phone,
      email: customer.email || '',
      address: customer.address,
      province: customer.province || '',
      regency: customer.regency || '',
      district: customer.district || '',
      village: customer.village || '',
      postalCode: customer.postalCode || '',
      totalOrders: Number(customer.totalOrders) || 0,
      totalSpent: Number(customer.totalSpent) || 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function pushBannerToFirestore(banner: Banner): Promise<boolean> {
  const ownerUid = getActiveOwnerUid();
  if (!ownerUid) return false;
  const path = `banners/${banner.id}`;
  try {
    await setDoc(doc(db, 'banners', banner.id), {
      id: banner.id,
      title: banner.title,
      subtitle: banner.subtitle,
      imageUrl: banner.imageUrl,
      ctaLabel: banner.ctaLabel,
      targetCategory: banner.targetCategory || '',
      active: Boolean(banner.active),
      sortOrder: Number(banner.sortOrder) || 0,
      ownerUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function pushNotificationToFirestore(notif: NotificationItem): Promise<boolean> {
  const ownerUid = getActiveOwnerUid();
  if (!ownerUid) return false;
  const path = `notifications/${notif.id}`;
  try {
    await setDoc(doc(db, 'notifications', notif.id), {
      id: notif.id,
      title: notif.title,
      message: notif.message,
      type: notif.type,
      orderNumber: notif.orderNumber || '',
      broadcast: Boolean(notif.broadcast),
      ownerUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function pushSettingsToFirestore(settings: StoreSettings): Promise<boolean> {
  const ownerUid = getActiveOwnerUid();
  if (!ownerUid) return false;
  const path = `storeSettings/${settings.id}`;
  try {
    await setDoc(doc(db, 'storeSettings', settings.id), {
      id: settings.id,
      appName: settings.appName,
      brandName: settings.brandName,
      ownerName: settings.ownerName,
      whatsapp: settings.whatsapp,
      address: settings.address,
      postalCode: settings.postalCode || '',
      ownerUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteDocInFirestore(collectionName: string, docId: string): Promise<boolean> {
  const ownerUid = getActiveOwnerUid();
  if (!ownerUid) return false;
  const path = `${collectionName}/${docId}`;
  try {
    await deleteDoc(doc(db, collectionName, docId));
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

function tsToIso(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function pullAllFromFirestore(): Promise<{
  products: Product[];
  orders: Order[];
  customers: CustomerProfile[];
  banners: Banner[];
  notifications: NotificationItem[];
  settings?: StoreSettings;
} | null> {
  const ownerUid = getActiveOwnerUid();
  if (!ownerUid) return null;

  try {
    const [prodSnap, ordSnap, custSnap, banSnap, notifSnap, setSnap] = await Promise.all([
      getDocs(query(collection(db, 'products'), limit(500))),
      getDocs(query(collection(db, 'orders'), limit(500))),
      getDocs(query(collection(db, 'customers'), limit(500))),
      getDocs(query(collection(db, 'banners'), limit(100))),
      getDocs(query(collection(db, 'notifications'), limit(200))),
      getDocs(query(collection(db, 'storeSettings'), limit(5))),
    ]);

    const products: Product[] = prodSnap.docs.map((d) => {
      const raw = d.data();
      return {
        id: String(raw.id || d.id),
        sku: String(raw.sku || d.id),
        name: String(raw.name || ''),
        description: String(raw.description || ''),
        category: String(raw.category || 'Kaos Custom'),
        itemType: raw.itemType === 'jasa' ? 'jasa' : 'produk',
        price: Number(raw.price) || 0,
        discountPrice: raw.discountPrice != null ? Number(raw.discountPrice) : null,
        discountPercent: raw.discountPercent != null ? Number(raw.discountPercent) : null,
        sleeveType: (raw.sleeveType as Product['sleeveType']) || '',
        sleevePrices: (raw.sleevePrices as Product['sleevePrices']) || {},
        sizePrices: (raw.sizePrices as Product['sizePrices']) || {},
        unit: String(raw.unit || 'pcs'),
        stock: Number(raw.stock) || 0,
        soldCount: Number(raw.soldCount) || 0,
        images: Array.isArray(raw.images) ? raw.images.map(String) : [],
        sizes: Array.isArray(raw.sizes) ? raw.sizes.map(String) : [],
        colors: Array.isArray(raw.colors) ? raw.colors.map(String) : [],
        isBestSeller: Boolean(raw.isBestSeller),
        isFeatured: Boolean(raw.isFeatured),
        isPublished: raw.isPublished !== false,
        active: raw.active !== false,
        createdAt: tsToIso(raw.createdAt),
        updatedAt: tsToIso(raw.updatedAt),
      };
    });

    const orders: Order[] = ordSnap.docs.map((d) => {
      const raw = d.data();
      const total = Number(raw.total) || 0;
      const summary = String(raw.itemSummary || 'Pesanan Sablon');
      return {
        orderNumber: String(raw.orderNumber || d.id),
        customerId: String(raw.customerId || ''),
        customerName: String(raw.customerName || ''),
        customerPhone: String(raw.customerPhone || ''),
        customerEmail: String(raw.customerEmail || ''),
        shippingAddress: String(raw.shippingAddress || ''),
        items: [
          {
            productId: 'cloud-sync',
            name: summary,
            size: '-',
            color: '-',
            quantity: 1,
            unitPrice: total,
            lineTotal: total,
          },
        ],
        subtotal: Number(raw.subtotal) || total,
        discount: Number(raw.discount) || 0,
        shippingFee: Number(raw.shippingFee) || 0,
        total,
        paymentMethod: String(raw.paymentMethod || 'Transfer Bank / QRIS'),
        paymentStatus: (raw.paymentStatus as Order['paymentStatus']) || 'belum_bayar',
        paidAmount: Number(raw.paidAmount) || 0,
        remainingAmount: Number(raw.remainingAmount) || 0,
        dueDate: String(raw.dueDate || ''),
        notes: String(raw.notes || ''),
        status: (raw.status as Order['status']) || 'Pesanan Baru',
        statusNote: String(raw.statusNote || ''),
        statusHistory: [
          {
            status: (raw.status as Order['status']) || 'Pesanan Baru',
            note: String(raw.statusNote || 'Dipulihkan dari Cloud Firestore'),
            updatedBy: 'Cloud Firestore',
            updatedAt: tsToIso(raw.updatedAt),
          },
        ],
        createdAt: tsToIso(raw.createdAt),
        updatedAt: tsToIso(raw.updatedAt),
      };
    });

    const customers: CustomerProfile[] = custSnap.docs.map((d) => {
      const raw = d.data();
      return {
        customerId: String(raw.customerId || d.id),
        fullName: String(raw.fullName || ''),
        phone: String(raw.phone || ''),
        email: String(raw.email || ''),
        address: String(raw.address || ''),
        province: String(raw.province || ''),
        regency: String(raw.regency || ''),
        district: String(raw.district || ''),
        village: String(raw.village || ''),
        postalCode: String(raw.postalCode || ''),
        totalOrders: Number(raw.totalOrders) || 0,
        totalSpent: Number(raw.totalSpent) || 0,
        createdAt: tsToIso(raw.createdAt),
        updatedAt: tsToIso(raw.updatedAt),
      };
    });

    const banners: Banner[] = banSnap.docs.map((d) => {
      const raw = d.data();
      return {
        id: String(raw.id || d.id),
        title: String(raw.title || ''),
        subtitle: String(raw.subtitle || ''),
        imageUrl: String(raw.imageUrl || ''),
        ctaLabel: String(raw.ctaLabel || 'Lihat Katalog'),
        targetCategory: String(raw.targetCategory || ''),
        active: raw.active !== false,
        sortOrder: Number(raw.sortOrder) || 1,
        createdAt: tsToIso(raw.createdAt),
        updatedAt: tsToIso(raw.updatedAt),
      };
    });

    const notifications: NotificationItem[] = notifSnap.docs.map((d) => {
      const raw = d.data();
      return {
        id: String(raw.id || d.id),
        title: String(raw.title || ''),
        message: String(raw.message || ''),
        type: (raw.type as NotificationItem['type']) || 'info',
        orderNumber: raw.orderNumber ? String(raw.orderNumber) : undefined,
        broadcast: raw.broadcast !== false,
        createdAt: tsToIso(raw.createdAt),
        updatedAt: tsToIso(raw.updatedAt),
      };
    });

    const settingsDoc = setSnap.docs[0]?.data();
    const settings: StoreSettings | undefined = settingsDoc
      ? {
          id: String(settingsDoc.id || 'default'),
          appName: String(settingsDoc.appName || ''),
          brandName: String(settingsDoc.brandName || ''),
          ownerName: String(settingsDoc.ownerName || ''),
          whatsapp: String(settingsDoc.whatsapp || ''),
          address: String(settingsDoc.address || ''),
          postalCode: String(settingsDoc.postalCode || ''),
          updatedAt: tsToIso(settingsDoc.updatedAt),
        }
      : undefined;

    return { products, orders, customers, banners, notifications, settings };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'backup/restore');
  }
}
