import {
  collection,
  doc,
  setDoc,
  getDocs,
  getDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  where,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, auth } from './config';
import { Product, Order, CategoryItem, StoreSettings, CartItem, Review, Address, User, Banner, Coupon, AuditLogItem } from '../types';
import { handleFirestoreError, OperationType } from './errors';
import { INITIAL_PRODUCTS, INITIAL_CATEGORIES, INITIAL_SETTINGS, INITIAL_BANNERS, INITIAL_COUPONS } from '../data/initialData';

// Collection references
export const PRODUCTS_COLLECTION = 'products';
export const ORDERS_COLLECTION = 'orders';
export const CATEGORIES_COLLECTION = 'categories';
export const SETTINGS_COLLECTION = 'settings';
export const CARTS_COLLECTION = 'carts';
export const REVIEWS_COLLECTION = 'reviews';
export const USERS_COLLECTION = 'users';
export const BANNERS_COLLECTION = 'banners';
export const COUPONS_COLLECTION = 'coupons';
export const AUDIT_LOGS_COLLECTION = 'audit_logs';

/**
 * Recursively removes undefined fields from an object or array.
 * Firestore setDoc and updateDoc reject any property whose value is undefined.
 */
export function removeUndefinedFields<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return null as any;
  }
  if (Array.isArray(obj)) {
    return obj.map((item) => removeUndefinedFields(item)) as any;
  }
  if (typeof obj === 'object' && !(obj instanceof Date)) {
    const cleaned: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj as Record<string, any>)) {
      if (value !== undefined) {
        cleaned[key] = removeUndefinedFields(value);
      }
    }
    return cleaned as T;
  }
  return obj;
}

/**
 * Real-time listener for products.
 * If collection is empty on first load, serves initial products.
 * Only the authenticated store administrator seeds initial products to Firestore.
 */
export function subscribeToProducts(
  onUpdate: (products: Product[]) => void,
  onError?: (error: unknown) => void
) {
  const colRef = collection(db, PRODUCTS_COLLECTION);
  
  return onSnapshot(
    colRef,
    async (snapshot) => {
      const firestoreProducts: Product[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as any;
        let createdAtStr = new Date().toISOString();
        if (data.createdAt) {
          if (typeof data.createdAt === 'string') {
            createdAtStr = data.createdAt;
          } else if (typeof data.createdAt?.toDate === 'function') {
            createdAtStr = data.createdAt.toDate().toISOString();
          } else if (typeof data.createdAt?.seconds === 'number') {
            createdAtStr = new Date(data.createdAt.seconds * 1000).toISOString();
          }
        }
        let imagesArray: string[] = [];
        if (Array.isArray(data.images)) {
          imagesArray = data.images.filter((img: any) => typeof img === 'string' && img.trim().length > 0);
        } else if (typeof data.image === 'string' && data.image) {
          imagesArray = [data.image];
        } else if (typeof data.imageUrl === 'string' && data.imageUrl) {
          imagesArray = [data.imageUrl];
        }

        // Safeguard existing demo products: preserve demo image URLs if Firestore version had empty images
        const demoMatch = INITIAL_PRODUCTS.find((p) => p.id === docSnap.id || (data.sku && p.sku === data.sku));
        if (imagesArray.length === 0 && demoMatch?.images?.length) {
          imagesArray = [...demoMatch.images];
        }
        if (imagesArray.length === 0) {
          imagesArray = ['https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80'];
        }

        firestoreProducts.push({
          ...data,
          id: docSnap.id,
          name: data.name || demoMatch?.name || 'Product',
          category: data.category || demoMatch?.category || 'Dress',
          regularPrice: typeof data.regularPrice === 'number' ? data.regularPrice : (demoMatch?.regularPrice || 0),
          salePrice: typeof data.salePrice === 'number' ? data.salePrice : (demoMatch?.salePrice || 0),
          stockQuantity: typeof data.stockQuantity === 'number' ? data.stockQuantity : (demoMatch?.stockQuantity || 10),
          sku: data.sku || demoMatch?.sku || `IC-${docSnap.id}`,
          createdAt: createdAtStr,
          images: imagesArray,
          sizes: Array.isArray(data.sizes) && data.sizes.length > 0 ? data.sizes : (demoMatch?.sizes || ['Free Size']),
          colors: Array.isArray(data.colors) && data.colors.length > 0 ? data.colors : (demoMatch?.colors || ['Standard']),
          status: data.status || 'active',
          featured: typeof data.featured === 'boolean' ? data.featured : (demoMatch?.featured ?? false),
          newArrival: typeof data.newArrival === 'boolean' ? data.newArrival : (demoMatch?.newArrival ?? false),
          discountPercentage: typeof data.discountPercentage === 'number' ? data.discountPercentage : 0,
          rating: typeof data.rating === 'number' ? data.rating : (demoMatch?.rating || 5.0),
          reviewCount: typeof data.reviewCount === 'number' ? data.reviewCount : (demoMatch?.reviewCount || 0),
        });
      });

      // Sort by createdAt descending so new products appear at the top
      firestoreProducts.sort((a, b) => {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      });

      // Firestore is the sole authoritative source of truth for products
      onUpdate(firestoreProducts);
    },
    (err) => {
      console.warn('Products subscription note (preserving active cache):', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Seed initial catalog to Firestore if empty.
 * Requires admin privileges.
 */
export async function seedInitialProducts() {
  const currentEmail = auth.currentUser?.email?.toLowerCase();
  if (currentEmail !== 'ibraatscollection444@gmail.com') {
    return;
  }

  try {
    const batch = writeBatch(db);
    INITIAL_PRODUCTS.forEach((prod) => {
      const docRef = doc(db, PRODUCTS_COLLECTION, prod.id);
      batch.set(docRef, {
        ...prod,
        status: prod.status || 'active',
        createdAt: prod.createdAt || new Date().toISOString(),
      });
    });
    await batch.commit();
    console.log('Initial catalog seeded to Firestore successfully.');
  } catch (err) {
    console.warn('Initial catalog seeding note:', err);
  }
}

/**
 * Add a new product to Firestore.
 */
export async function addProductToFirestore(
  productData: Omit<Product, 'id' | 'createdAt' | 'rating' | 'reviewCount'>
): Promise<Product> {
  const newId = 'prod-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
  const now = new Date().toISOString();
  
  const newProduct: Product = {
    ...productData,
    id: newId,
    createdAt: now,
    rating: 5.0,
    reviewCount: 0,
    status: productData.status || 'active',
  };

  try {
    const docRef = doc(db, PRODUCTS_COLLECTION, newId);
    const sanitized = removeUndefinedFields(newProduct);
    await setDoc(docRef, sanitized);
    return newProduct;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `${PRODUCTS_COLLECTION}/${newId}`, auth.currentUser);
    throw err;
  }
}

/**
 * Update an existing product in Firestore.
 */
export async function updateProductInFirestore(
  productId: string,
  updates: Partial<Product>
): Promise<void> {
  try {
    const docRef = doc(db, PRODUCTS_COLLECTION, productId);
    const sanitized = removeUndefinedFields({
      ...updates,
      updatedAt: new Date().toISOString(),
    });
    await setDoc(docRef, sanitized, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${PRODUCTS_COLLECTION}/${productId}`, auth.currentUser);
    throw err;
  }
}

/**
 * Decrement product stock quantity during customer order placement.
 * Permitted for customers according to firestore.rules (updates stockQuantity and updatedAt).
 */
export async function decrementProductStockInFirestore(
  productId: string,
  newStockQuantity: number
): Promise<void> {
  try {
    const docRef = doc(db, PRODUCTS_COLLECTION, productId);
    await updateDoc(docRef, {
      stockQuantity: Math.max(0, newStockQuantity),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn(`Product stock decrement note for ${productId}:`, err);
  }
}

/**
 * Delete a product from Firestore.
 * Performs direct Firestore client deletion with reliable backend fallback.
 */
export async function deleteProductFromFirestore(productId: string): Promise<void> {
  let directError: any = null;
  try {
    const docRef = doc(db, PRODUCTS_COLLECTION, productId);
    await deleteDoc(docRef);
    return;
  } catch (err: any) {
    directError = err;
    console.warn(`Direct client product deletion notice for ${productId}:`, err?.message || err);
  }

  // Fallback to backend admin endpoint
  try {
    const response = await fetch('/api/admin/delete-product', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ productId }),
    });

    if (response.ok) {
      const data = await response.json();
      if (data.success) {
        return;
      }
      throw new Error(data.error || 'Server reported failure while deleting product.');
    } else {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.error || `Server responded with status ${response.status}`);
    }
  } catch (backendErr: any) {
    console.error('All delete attempts failed:', backendErr);
    handleFirestoreError(directError || backendErr, OperationType.DELETE, `${PRODUCTS_COLLECTION}/${productId}`, auth.currentUser);
    throw backendErr;
  }
}

/**
 * Real-time listener for orders.
 */
export function subscribeToOrders(
  onUpdate: (orders: Order[]) => void,
  customerId?: string,
  isAdminUser?: boolean,
  onError?: (error: unknown) => void
) {
  const colRef = collection(db, ORDERS_COLLECTION);
  let q: any;
  if (isAdminUser) {
    q = colRef;
  } else if (customerId && customerId !== 'guest') {
    q = query(colRef, where('customerId', '==', customerId));
  } else {
    onUpdate([]);
    return () => {};
  }
  
  return onSnapshot(
    q,
    (snapshot) => {
      const orders: Order[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as any;
        let createdAtMillis = typeof data.createdAtMillis === 'number' && !isNaN(data.createdAtMillis) ? data.createdAtMillis : 0;
        let createdAtStr = new Date().toISOString();

        if (data.createdAt) {
          if (typeof data.createdAt === 'string') {
            createdAtStr = data.createdAt;
            if (!createdAtMillis) {
              const ms = new Date(data.createdAt).getTime();
              if (!isNaN(ms) && ms > 0) createdAtMillis = ms;
            }
          } else if (typeof data.createdAt?.toMillis === 'function') {
            try {
              const ms = data.createdAt.toMillis();
              createdAtStr = new Date(ms).toISOString();
              if (!createdAtMillis) createdAtMillis = ms;
            } catch {}
          } else if (typeof data.createdAt?.toDate === 'function') {
            try {
              const dt = data.createdAt.toDate();
              createdAtStr = dt.toISOString();
              if (!createdAtMillis) createdAtMillis = dt.getTime();
            } catch {}
          } else if (typeof data.createdAt?.seconds === 'number') {
            const ms = data.createdAt.seconds * 1000 + Math.floor((data.createdAt.nanoseconds || 0) / 1000000);
            createdAtStr = new Date(ms).toISOString();
            if (!createdAtMillis) createdAtMillis = ms;
          }
        }

        if (!createdAtMillis && typeof docSnap.id === 'string') {
          const match = docSnap.id.match(/^ord-(\d{11,14})/);
          if (match) {
            const parsed = parseInt(match[1], 10);
            if (!isNaN(parsed) && parsed > 1600000000000) {
              createdAtMillis = parsed;
              createdAtStr = new Date(parsed).toISOString();
            }
          }
        }

        const timeline = Array.isArray(data.timeline) && data.timeline.length > 0
          ? data.timeline
          : [
              {
                status: data.orderStatus || 'Pending',
                timestamp: createdAtStr,
                description: 'Order created',
              },
            ];

        orders.push({
          ...data,
          id: docSnap.id,
          createdAt: createdAtStr,
          createdAtMillis: createdAtMillis || Date.now(),
          timeline,
        });
      });

      // Sort by createdAt descending
      orders.sort((a, b) => {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      });

      onUpdate(orders);
    },
    (err) => {
      console.warn('Orders subscription note:', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Place a new order into Firestore.
 */
export async function createOrderInFirestore(order: Order): Promise<Order> {
  try {
    const docRef = doc(db, ORDERS_COLLECTION, order.id);
    const sanitizedOrder = removeUndefinedFields(order);
    await setDoc(docRef, sanitizedOrder);
    return order;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `${ORDERS_COLLECTION}/${order.id}`, auth.currentUser);
    throw err;
  }
}

/**
 * Update an order's status in Firestore.
 */
export async function updateOrderStatusInFirestore(
  orderId: string,
  newStatus: Order['orderStatus'],
  timeline: Order['timeline']
): Promise<void> {
  try {
    const docRef = doc(db, ORDERS_COLLECTION, orderId);
    const sanitized = removeUndefinedFields({
      orderStatus: newStatus,
      timeline,
      updatedAt: new Date().toISOString(),
    });
    await updateDoc(docRef, sanitized);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${ORDERS_COLLECTION}/${orderId}`, auth.currentUser);
    throw err;
  }
}

/**
 * Update arbitrary order fields in Firestore (e.g. paymentStatus, transactionReference, etc.)
 */
export async function updateOrderInFirestore(
  orderId: string,
  updates: Partial<Order>
): Promise<void> {
  try {
    const docRef = doc(db, ORDERS_COLLECTION, orderId);
    const sanitized = removeUndefinedFields({
      ...updates,
      updatedAt: new Date().toISOString(),
    });
    await updateDoc(docRef, sanitized);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${ORDERS_COLLECTION}/${orderId}`, auth.currentUser);
    throw err;
  }
}

/**
 * Cancel an order in Firestore according to security rules.
 * Customers are permitted by firestore.rules to cancel within 30 minutes of creation.
 */
export async function cancelOrderInFirestore(
  orderId: string,
  reason?: string,
  cancelledBy: 'customer' | 'admin' = 'customer'
): Promise<void> {
  try {
    const docRef = doc(db, ORDERS_COLLECTION, orderId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      throw new Error('Order not found in database');
    }
    const data = snap.data();
    const existingTimeline = Array.isArray(data.timeline) ? data.timeline : [];
    const nowIso = new Date().toISOString();
    const reasonText = reason?.trim() || 'Customer requested cancellation';

    const newTimeline = [
      ...existingTimeline,
      {
        status: 'Cancelled',
        timestamp: new Date().toLocaleString(),
        description: `Order cancelled by ${cancelledBy}. Reason: ${reasonText}`,
      },
    ];

    const sanitized = removeUndefinedFields({
      orderStatus: 'Cancelled',
      cancelledAt: nowIso,
      cancellationReason: reasonText,
      cancelledBy,
      updatedAt: nowIso,
      timeline: newTimeline,
    });

    await updateDoc(docRef, sanitized);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${ORDERS_COLLECTION}/${orderId}`, auth.currentUser);
    throw err;
  }
}


/**
 * Persistent Cart in Firestore.
 */
export async function saveCartToFirestore(cartKey: string, cartItems: CartItem[]): Promise<void> {
  try {
    const docRef = doc(db, CARTS_COLLECTION, cartKey);
    await setDoc(docRef, {
      items: cartItems,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  } catch (err) {
    console.warn('Failed to save cart to Firestore:', err);
  }
}

export async function fetchCartFromFirestore(cartKey: string): Promise<CartItem[] | null> {
  try {
    const docRef = doc(db, CARTS_COLLECTION, cartKey);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data()?.items || [];
    }
  } catch (err) {
    console.warn('Failed to fetch cart from Firestore:', err);
  }
  return null;
}

/**
 * Store settings persistence.
 */
export async function fetchSettingsFromFirestore(): Promise<StoreSettings> {
  try {
    const docRef = doc(db, SETTINGS_COLLECTION, 'main');
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as StoreSettings;
    }
  } catch (err) {
    console.warn('Direct settings fetch note (using fallback):', err);
  }
  return INITIAL_SETTINGS;
}

export function subscribeToSettings(
  onUpdate: (settings: StoreSettings) => void,
  onError?: (error: unknown) => void
) {
  const docRef = doc(db, SETTINGS_COLLECTION, 'main');
  return onSnapshot(
    docRef,
    (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as any;
        const inside = data.insideDhakaDeliveryCharge ?? data.deliveryChargeInsideDhaka ?? 60;
        const outside = data.outsideDhakaDeliveryCharge ?? data.deliveryChargeOutsideDhaka ?? 120;

        const normalized: StoreSettings = {
          ...INITIAL_SETTINGS,
          ...data,
          insideDhakaDeliveryCharge: inside,
          deliveryChargeInsideDhaka: inside,
          outsideDhakaDeliveryCharge: outside,
          deliveryChargeOutsideDhaka: outside,
          storeName: data.storeName || INITIAL_SETTINGS.storeName,
          phone: data.phone || INITIAL_SETTINGS.phone,
          email: data.email || INITIAL_SETTINGS.email,
          address: data.address || INITIAL_SETTINGS.address,
        };
        onUpdate(normalized);
      } else {
        // Fallback to default initial settings in memory
        onUpdate(INITIAL_SETTINGS);
        // Only seed settings document if user is authenticated admin
        const currentEmail = auth.currentUser?.email?.toLowerCase();
        if (currentEmail === 'ibraatscollection444@gmail.com') {
          setDoc(docRef, INITIAL_SETTINGS).catch((err) => {
            console.warn('Initial settings seeding note:', err);
          });
        }
      }
    },
    (err) => {
      console.warn('Settings subscription note (using initial settings fallback):', err);
      onUpdate(INITIAL_SETTINGS);
      if (onError) onError(err);
    }
  );
}

export async function updateSettingsInFirestore(newSettings: Partial<StoreSettings>): Promise<void> {
  try {
    const docRef = doc(db, SETTINGS_COLLECTION, 'main');
    
    // Normalize delivery charges so both naming patterns stay synchronized
    const normalizedSettings = { ...newSettings };
    if (newSettings.deliveryChargeInsideDhaka !== undefined) {
      normalizedSettings.insideDhakaDeliveryCharge = newSettings.deliveryChargeInsideDhaka;
    } else if (newSettings.insideDhakaDeliveryCharge !== undefined) {
      normalizedSettings.deliveryChargeInsideDhaka = newSettings.insideDhakaDeliveryCharge;
    }

    if (newSettings.deliveryChargeOutsideDhaka !== undefined) {
      normalizedSettings.outsideDhakaDeliveryCharge = newSettings.deliveryChargeOutsideDhaka;
    } else if (newSettings.outsideDhakaDeliveryCharge !== undefined) {
      normalizedSettings.deliveryChargeOutsideDhaka = newSettings.outsideDhakaDeliveryCharge;
    }

    const sanitized = removeUndefinedFields(normalizedSettings);

    let timeoutId: any;
    const syncTimeout = new Promise((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error('Firestore sync timed out after 6 seconds')), 6000);
    });

    try {
      await Promise.race([
        setDoc(docRef, sanitized, { merge: true }),
        syncTimeout,
      ]);
    } finally {
      clearTimeout(timeoutId);
    }
  } catch (err: any) {
    console.warn('Error saving settings to Firestore:', err);
    if (err.code === 'permission-denied') {
      throw new Error('Permission Denied: Your account does not have administrator privileges to update store settings.');
    }
    throw err;
  }
}

/**
 * Real-time listener for registered customer profiles in Firestore.
 */
export function subscribeToUsers(
  onUpdate: (users: User[]) => void,
  onError?: (error: unknown) => void
) {
  const colRef = collection(db, USERS_COLLECTION);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const users: User[] = [];
      snapshot.forEach((docSnap) => {
        users.push({
          ...(docSnap.data() as User),
          id: docSnap.id,
        });
      });
      onUpdate(users);
    },
    (err) => {
      console.warn('Users collection query notice:', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Seed initial categories to Firestore if the collection is empty.
 * Requires admin privileges.
 */
export async function seedInitialCategoriesToFirestore(): Promise<void> {
  const currentEmail = auth.currentUser?.email?.toLowerCase();
  if (currentEmail !== 'ibraatscollection444@gmail.com') {
    return;
  }

  try {
    const colRef = collection(db, CATEGORIES_COLLECTION);
    const snap = await getDocs(colRef);
    if (snap.empty) {
      const batch = writeBatch(db);
      const now = new Date().toISOString();
      INITIAL_CATEGORIES.forEach((cat) => {
        const docRef = doc(db, CATEGORIES_COLLECTION, cat.id);
        const isActive = cat.active !== undefined ? cat.active : true;
        batch.set(docRef, {
          id: cat.id,
          name: cat.name,
          nameBn: cat.nameBn || '',
          slug: cat.slug || cat.id,
          image: cat.image || '',
          active: isActive,
          isActive: isActive,
          status: isActive ? 'active' : 'inactive',
          itemCount: cat.itemCount || 0,
          createdAt: now,
          updatedAt: now,
        });
      });
      await batch.commit();
      console.log('Default categories initialized in Firestore.');
    }
  } catch (err) {
    console.warn('Initial categories seeding notice:', err);
  }
}

/**
 * Fetch categories once from Firestore with fallback to initial categories.
 */
export async function fetchCategoriesFromFirestore(): Promise<CategoryItem[]> {
  try {
    const colRef = collection(db, CATEGORIES_COLLECTION);
    const snapshot = await getDocs(colRef);
    if (snapshot.empty) {
      return INITIAL_CATEGORIES;
    }

    const list: CategoryItem[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data() as any;
      const name = (data.name || data.title || data.category || data.label || data.Name || '').trim();
      if (!name) return;
      const nameBn = (data.nameBn || data.titleBn || '').trim();
      const slug = (
        data.slug ||
        name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') ||
        docSnap.id
      ).trim();
      const image = (data.image || data.imageUrl || '').trim();

      let isActive = true;
      if (typeof data.active === 'boolean') {
        isActive = data.active;
      } else if (typeof data.isActive === 'boolean') {
        isActive = data.isActive;
      } else if (typeof data.status === 'string') {
        isActive = data.status.toLowerCase() === 'active';
      } else if (typeof data.active === 'string') {
        isActive = data.active.toLowerCase() === 'true';
      } else if (typeof data.active === 'number') {
        isActive = data.active === 1;
      }

      list.push({
        id: docSnap.id,
        name,
        nameBn,
        slug,
        image,
        active: isActive,
        isActive: isActive,
        itemCount: typeof data.itemCount === 'number' ? data.itemCount : 0,
      });
    });

    list.sort((a, b) => {
      if (a.active !== b.active) {
        return (b.active ? 1 : 0) - (a.active ? 1 : 0);
      }
      return a.name.localeCompare(b.name);
    });

    return list;
  } catch (err) {
    console.warn('Categories fetch from Firestore note (using fallback):', err);
    return INITIAL_CATEGORIES;
  }
}

/**
 * Real-time listener for categories from Firestore.
 * Automatically synchronizes changes to all connected customer devices.
 * Firestore is the single authoritative source of truth.
 */
export function subscribeToCategories(
  onUpdate: (categories: CategoryItem[]) => void,
  onError?: (error: unknown) => void
) {
  const colRef = collection(db, CATEGORIES_COLLECTION);
  return onSnapshot(
    colRef,
    async (snapshot) => {
      if (snapshot.empty) {
        // If Firestore collection is empty and admin is signed in, seed initial categories
        const currentEmail = auth.currentUser?.email?.toLowerCase();
        if (currentEmail === 'ibraatscollection444@gmail.com') {
          seedInitialCategoriesToFirestore().catch(console.warn);
        }
        onUpdate(INITIAL_CATEGORIES);
        return;
      }

      const list: CategoryItem[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as any;
        const name = (data.name || data.title || data.category || data.label || data.Name || '').trim();
        if (!name) return;
        const nameBn = (data.nameBn || data.titleBn || '').trim();
        const slug = (
          data.slug ||
          name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') ||
          docSnap.id
        ).trim();
        const image = (data.image || data.imageUrl || '').trim();

        let isActive = true;
        if (typeof data.active === 'boolean') {
          isActive = data.active;
        } else if (typeof data.isActive === 'boolean') {
          isActive = data.isActive;
        } else if (typeof data.status === 'string') {
          isActive = data.status.toLowerCase() === 'active';
        } else if (typeof data.active === 'string') {
          isActive = data.active.toLowerCase() === 'true';
        } else if (typeof data.active === 'number') {
          isActive = data.active === 1;
        }

        list.push({
          id: docSnap.id,
          name,
          nameBn,
          slug,
          image,
          active: isActive,
          isActive: isActive,
          itemCount: typeof data.itemCount === 'number' ? data.itemCount : 0,
        });
      });

      // Sort categories: active first, then alphabetically by name
      list.sort((a, b) => {
        if (a.active !== b.active) {
          return (b.active ? 1 : 0) - (a.active ? 1 : 0);
        }
        return a.name.localeCompare(b.name);
      });

      // Real-time authoritative categories from Firestore
      onUpdate(list);
    },
    (err) => {
      console.warn('Firestore categories subscription note (using initial categories fallback):', err);
      onUpdate(INITIAL_CATEGORIES);
      if (onError) onError(err);
    }
  );
}

/**
 * Add a new category to Firestore with unique automatically generated ID.
 */
export async function addCategoryToFirestore(
  categoryData: Omit<CategoryItem, 'id'> & { id?: string }
): Promise<CategoryItem> {
  const cleanSlug = (categoryData.slug || categoryData.name)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'cat';

  const uniqueSuffix = Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 7);
  const id = categoryData.id || `cat-${cleanSlug}-${uniqueSuffix}`;
  const now = new Date().toISOString();
  const isActive = categoryData.active !== undefined ? Boolean(categoryData.active) : true;

  const newCat: CategoryItem = {
    id,
    name: categoryData.name.trim(),
    nameBn: categoryData.nameBn?.trim() || '',
    slug: categoryData.slug?.trim() || cleanSlug,
    image: categoryData.image?.trim() || '',
    active: isActive,
    isActive: isActive,
    itemCount: categoryData.itemCount ?? 0,
  };

  try {
    const docRef = doc(db, CATEGORIES_COLLECTION, id);
    await setDoc(
      docRef,
      {
        ...newCat,
        status: isActive ? 'active' : 'inactive',
        createdAt: now,
        updatedAt: now,
      },
      { merge: true }
    );
    return newCat;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `${CATEGORIES_COLLECTION}/${id}`, auth.currentUser);
    throw err;
  }
}

/**
 * Update existing category in Firestore.
 * Uses setDoc with merge: true so it works reliably even if document was initialized from defaults.
 */
export async function updateCategoryInFirestore(
  categoryId: string,
  updates: Partial<CategoryItem>
): Promise<void> {
  try {
    const docRef = doc(db, CATEGORIES_COLLECTION, categoryId);
    const dataToSave: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    if (updates.active !== undefined) {
      dataToSave.active = Boolean(updates.active);
      dataToSave.isActive = Boolean(updates.active);
      dataToSave.status = updates.active ? 'active' : 'inactive';
    } else if (updates.isActive !== undefined) {
      dataToSave.active = Boolean(updates.isActive);
      dataToSave.isActive = Boolean(updates.isActive);
      dataToSave.status = updates.isActive ? 'active' : 'inactive';
    }

    await setDoc(docRef, dataToSave, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${CATEGORIES_COLLECTION}/${categoryId}`, auth.currentUser);
    throw err;
  }
}

/**
 * Delete category from Firestore.
 */
export async function deleteCategoryFromFirestore(categoryId: string): Promise<void> {
  try {
    const docRef = doc(db, CATEGORIES_COLLECTION, categoryId);
    await deleteDoc(docRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${CATEGORIES_COLLECTION}/${categoryId}`, auth.currentUser);
    throw err;
  }
}

/**
 * Real-time listener for homepage banners from Firestore.
 */
export function subscribeToBanners(
  onUpdate: (banners: Banner[]) => void,
  onError?: (error: unknown) => void
) {
  const colRef = collection(db, BANNERS_COLLECTION);
  return onSnapshot(
    colRef,
    async (snapshot) => {
      if (snapshot.empty) {
        onUpdate(INITIAL_BANNERS);
        // Seed default banners if master admin
        const currentEmail = auth.currentUser?.email?.toLowerCase();
        if (currentEmail === 'ibraatscollection444@gmail.com') {
          try {
            const batch = writeBatch(db);
            INITIAL_BANNERS.forEach((ban) => {
              const docRef = doc(db, BANNERS_COLLECTION, ban.id);
              batch.set(docRef, ban);
            });
            await batch.commit();
          } catch (e) {
            console.warn('Initial banners seeding note:', e);
          }
        }
        return;
      }

      const list: Banner[] = [];
      snapshot.forEach((docSnap) => {
        list.push({
          ...(docSnap.data() as Banner),
          id: docSnap.id,
        });
      });
      onUpdate(list);
    },
    (err) => {
      console.warn('Banners subscription note (using initial banners fallback):', err);
      onUpdate(INITIAL_BANNERS);
      if (onError) onError(err);
    }
  );
}

export async function saveBannerToFirestore(banner: Banner): Promise<void> {
  try {
    const docRef = doc(db, BANNERS_COLLECTION, banner.id);
    await setDoc(docRef, banner, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${BANNERS_COLLECTION}/${banner.id}`, auth.currentUser);
    throw err;
  }
}

export async function deleteBannerFromFirestore(bannerId: string): Promise<void> {
  try {
    const docRef = doc(db, BANNERS_COLLECTION, bannerId);
    await deleteDoc(docRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${BANNERS_COLLECTION}/${bannerId}`, auth.currentUser);
    throw err;
  }
}

/**
 * Real-time listener for coupons and offers from Firestore.
 */
export function subscribeToCoupons(
  onUpdate: (coupons: Coupon[]) => void,
  onError?: (error: unknown) => void
) {
  const colRef = collection(db, COUPONS_COLLECTION);
  return onSnapshot(
    colRef,
    async (snapshot) => {
      if (snapshot.empty) {
        onUpdate(INITIAL_COUPONS);
        // Seed default coupons if master admin
        const currentEmail = auth.currentUser?.email?.toLowerCase();
        if (currentEmail === 'ibraatscollection444@gmail.com') {
          try {
            const batch = writeBatch(db);
            INITIAL_COUPONS.forEach((c) => {
              const docRef = doc(db, COUPONS_COLLECTION, c.id);
              batch.set(docRef, c);
            });
            await batch.commit();
          } catch (e) {
            console.warn('Initial coupons seeding note:', e);
          }
        }
        return;
      }

      const list: Coupon[] = [];
      snapshot.forEach((docSnap) => {
        list.push({
          ...(docSnap.data() as Coupon),
          id: docSnap.id,
        });
      });
      onUpdate(list);
    },
    (err) => {
      console.warn('Coupons subscription note (using initial coupons fallback):', err);
      onUpdate(INITIAL_COUPONS);
      if (onError) onError(err);
    }
  );
}

export async function saveCouponToFirestore(coupon: Coupon): Promise<void> {
  try {
    const docRef = doc(db, COUPONS_COLLECTION, coupon.id);
    await setDoc(docRef, coupon, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${COUPONS_COLLECTION}/${coupon.id}`, auth.currentUser);
    throw err;
  }
}

export async function deleteCouponFromFirestore(couponId: string): Promise<void> {
  try {
    const docRef = doc(db, COUPONS_COLLECTION, couponId);
    await deleteDoc(docRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${COUPONS_COLLECTION}/${couponId}`, auth.currentUser);
    throw err;
  }
}

/**
 * Audit Logging & Rollback System for Admin Operations
 */
export async function saveAuditLogToFirestore(logItem: Omit<AuditLogItem, 'id' | 'timestamp'>): Promise<AuditLogItem> {
  const newId = 'audit-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);
  const now = new Date().toISOString();
  const entry: AuditLogItem = {
    ...logItem,
    id: newId,
    timestamp: now,
  };

  try {
    const docRef = doc(db, AUDIT_LOGS_COLLECTION, newId);
    await setDoc(docRef, entry);
  } catch (err) {
    console.warn('Audit log write notice:', err);
    try {
      const prev = JSON.parse(localStorage.getItem('ic_audit_logs') || '[]');
      localStorage.setItem('ic_audit_logs', JSON.stringify([entry, ...prev].slice(0, 50)));
    } catch {}
  }
  return entry;
}

export function subscribeToAuditLogs(
  onUpdate: (logs: AuditLogItem[]) => void,
  onError?: (error: unknown) => void
) {
  const colRef = collection(db, AUDIT_LOGS_COLLECTION);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: AuditLogItem[] = [];
      snapshot.forEach((docSnap) => {
        list.push({
          ...(docSnap.data() as AuditLogItem),
          id: docSnap.id,
        });
      });
      list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      onUpdate(list);
    },
    (err) => {
      console.warn('Audit logs subscription note:', err);
      try {
        const localLogs = JSON.parse(localStorage.getItem('ic_audit_logs') || '[]');
        onUpdate(localLogs);
      } catch {
        onUpdate([]);
      }
      if (onError) onError(err);
    }
  );
}



