import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  Product,
  CategoryItem,
  Order,
  CartItem,
  WishlistItem,
  Coupon,
  Banner,
  StoreSettings,
  User,
  Review,
  Address,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ManualPaymentDetails,
  Role,
  AuditLogItem,
  AiActionProposal,
} from '../types';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import {
  INITIAL_PRODUCTS,
  INITIAL_CATEGORIES,
  INITIAL_COUPONS,
  INITIAL_BANNERS,
  INITIAL_SETTINGS,
} from '../data/initialData';
import {
  subscribeToProducts,
  addProductToFirestore,
  updateProductInFirestore,
  decrementProductStockInFirestore,
  deleteProductFromFirestore,
  subscribeToOrders,
  createOrderInFirestore,
  updateOrderStatusInFirestore,
  updateOrderInFirestore,
  cancelOrderInFirestore,
  subscribeToSettings,
  updateSettingsInFirestore,
  subscribeToCategories,
  fetchCategoriesFromFirestore,
  addCategoryToFirestore,
  updateCategoryInFirestore,
  deleteCategoryFromFirestore,
  seedInitialCategoriesToFirestore,
  saveCartToFirestore,
  fetchCartFromFirestore,
  subscribeToUsers,
  subscribeToBanners,
  saveBannerToFirestore,
  deleteBannerFromFirestore,
  subscribeToCoupons,
  saveCouponToFirestore,
  deleteCouponFromFirestore,
  saveAuditLogToFirestore,
  subscribeToAuditLogs,
} from '../firebase/db';
import { extractOrderCreationMs } from '../utils/orderCancellation';
import { checkIsInsideDhaka } from '../data/bangladeshGeo';
import {
  loginWithFirebase,
  registerWithFirebase,
  loginAsDemoFirebase,
  logoutFirebase,
  subscribeToAuth,
  ADMIN_EMAIL,
  ADMIN_PHONE,
  setupMasterAdminAccount,
  sendAdminPasswordReset,
  sendCustomerPasswordReset,
  confirmCustomerPasswordReset,
  verifyCustomerResetCode,
  updateCurrentUserPassword,
  generateStrongPassword,
  sendPhoneResetOtp,
  verifyPhoneOtpAndReset,
} from '../firebase/auth';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

interface StoreContextType {
  // Auth
  currentUser: User | null;
  isAdmin: boolean;
  authLoading: boolean;
  login: (identifier: string, pass: string) => Promise<{ success: boolean; message: string; user?: User; code?: string; rawMessage?: string }>;
  loginAdmin: (identifier: string, pass: string) => Promise<{ success: boolean; message: string; user?: User; code?: string; rawMessage?: string }>;
  setupInitialAdmin: (data: {
    pass: string;
    name?: string;
    phone?: string;
  }) => Promise<{ success: boolean; message: string; user?: User }>;
  sendAdminPasswordReset: (email?: string) => Promise<{ success: boolean; message: string }>;
  sendCustomerPasswordReset: (identifier: string) => Promise<{ success: boolean; message: string; email?: string }>;
  sendPhoneResetOtp: (phone: string) => Promise<{ success: boolean; message: string; otpPreview?: string; phone: string }>;
  verifyPhoneOtpAndReset: (phone: string, otp: string, newPassword: string) => Promise<{ success: boolean; message: string; phone?: string }>;
  confirmCustomerPasswordReset: (code: string, newPass: string) => Promise<{ success: boolean; message: string }>;
  verifyCustomerResetCode: (code: string) => Promise<{ success: boolean; email?: string; message: string }>;
  updateCurrentUserPassword: (newPass: string) => Promise<{ success: boolean; message: string }>;
  generateStrongPassword: (prefix?: string) => string;
  register: (
    emailOrPhone: string,
    pass: string,
    name: string,
    phone?: string
  ) => Promise<{ success: boolean; message: string; user?: User }>;
  loginAsDemo: (role: 'customer' | 'admin') => Promise<{ success: boolean; message: string }>;
  loginWithEmail: (email: string, pass: string, asAdmin?: boolean) => Promise<{ success: boolean; message: string }>;
  registerUser: (name: string, email: string, phone: string, pass: string) => Promise<{ success: boolean; message: string }>;
  logout: () => Promise<void>;

  // Registered Customers
  registeredCustomers: User[];

  // Catalog
  products: Product[];
  categories: CategoryItem[];
  banners: Banner[];
  settings: StoreSettings;
  settingsLoading: boolean;
  reviews: Review[];
  loadingCatalog: boolean;

  // Customer state
  cart: CartItem[];
  wishlist: WishlistItem[];
  orders: Order[];
  addresses: Address[];
  activeCoupon: Coupon | null;

  // Cart operations
  addToCart: (product: Product, quantity?: number, selectedSize?: string, selectedColor?: string) => void;
  buyNow: (product: Product, quantity?: number, selectedSize?: string, selectedColor?: string) => void;
  removeFromCart: (cartItemIdOrProductId: string) => void;
  updateCartQuantity: (cartItemIdOrProductId: string, quantity: number) => void;
  updateCartItemQuantity?: (cartItemIdOrProductId: string, quantity: number) => void;
  appliedCoupon?: Coupon | null;
  clearCart: () => void;
  cartTotal: number;
  cartRegularTotal: number;
  cartSavings: number;
  cartItemCount: number;

  // Wishlist operations
  toggleWishlist: (product: Product) => void;
  isInWishlist: (productId: string) => boolean;
  moveToCartFromWishlist: (productId: string) => void;

  // Coupons
  coupons: Coupon[];
  applyCoupon: (code: string) => { success: boolean; message: string };
  removeCoupon: () => void;
  couponDiscountAmount: number;

  // Orders
  placeOrder: (orderData: {
    customerName: string;
    phone: string;
    deliveryAddress: string;
    city: string;
    area: string;
    postalCode: string;
    division?: string;
    district?: string;
    thana?: string;
    deliveryCharge?: number;
    paymentMethod: PaymentMethod;
    notes?: string;
    transactionReference?: string;
    manualPaymentDetails?: ManualPaymentDetails;
    paymentStatus?: PaymentStatus;
    paymentGateway?: string;
    orderStatus?: OrderStatus;
  }) => Promise<Order>;
  registerAiOrder: (order: Order) => void;
  getOrderById: (orderId: string) => Order | undefined;
  getOrderByTrackingCode: (code: string) => Order | undefined;
  updateOrderStatus: (orderId: string, status: OrderStatus, note?: string) => Promise<void>;
  updateOrderPayment: (
    orderId: string,
    paymentStatus: PaymentStatus,
    paymentDetails?: {
      valId?: string;
      tranId?: string;
      cardType?: string;
      note?: string;
    }
  ) => Promise<void>;
  verifyManualPayment: (
    orderId: string,
    approved: boolean,
    rejectionReason?: string
  ) => Promise<void>;
  cancelOrder: (orderId: string, reason?: string) => Promise<{ success: boolean; message: string }>;

  // Addresses
  addAddress: (address: Omit<Address, 'id' | 'userId'>) => void;
  updateAddress: (id: string, address: Partial<Address>) => void;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;

  // Reviews
  addReview: (productId: string, rating: number, comment: string) => void;
  getProductReviews: (productId: string) => Review[];

  // Admin Product Management
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'rating' | 'reviewCount'>) => Promise<Product | void>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;

  // Admin Category Management
  categoriesLoading: boolean;
  categoriesError: string | null;
  refetchCategories: () => Promise<void>;
  addCategory: (category: Omit<CategoryItem, 'id' | 'itemCount'> & { id?: string }) => Promise<CategoryItem | void>;
  updateCategory: (id: string, updates: Partial<CategoryItem>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  toggleCategoryActive: (id: string, active?: boolean) => Promise<void>;
  seedCategories: () => Promise<void>;

  // Admin Banner Management
  addBanner: (banner: Omit<Banner, 'id'>) => void;
  updateBanner: (id: string, updates: Partial<Banner>) => void;
  deleteBanner: (id: string) => void;

  // Admin Coupon Management
  addCoupon: (coupon: Omit<Coupon, 'id' | 'usageCount'>) => void;
  updateCoupon: (id: string, updates: Partial<Coupon>) => void;
  deleteCoupon: (id: string) => void;

  // Admin Settings
  updateSettings: (newSettings: Partial<StoreSettings>) => Promise<void>;

  // Toasts
  toasts: Toast[];
  showToast: (message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  removeToast: (id: string) => void;

  // Audit Logs & Rollback
  auditLogs: AuditLogItem[];
  addAuditLog: (log: Omit<AuditLogItem, 'id' | 'timestamp'>) => Promise<AuditLogItem>;
  rollbackAction: (logItem: AuditLogItem) => Promise<void>;

  // Admin Analytics helpers
  stats: {
    todaySales: number;
    totalSales: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    totalCustomers: number;
    totalProducts: number;
    lowStockProducts: Product[];
  };
}

const StoreContext = createContext<StoreContextType | null>(null);

const DEFAULT_ADMIN: User = {
  id: 'usr-admin-default',
  email: ADMIN_EMAIL,
  displayName: "Ibraat's Store Admin",
  role: 'admin',
  phoneNumber: '01639201444',
  createdAt: '2024-12-01T08:00:00Z',
};

const DEFAULT_CUSTOMER: User = {
  id: 'cust-demo-1',
  email: 'customer@ibraats.store',
  displayName: 'Sumaiya Akter',
  role: 'customer',
  phoneNumber: '01711998877',
  createdAt: '2025-01-15T10:30:00Z',
};

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('ic_active_session');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Failed to parse cached session:', e);
    }
    return null;
  });
  const [authLoading, setAuthLoading] = useState(true);
  const [registeredCustomers, setRegisteredCustomers] = useState<User[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Persistent Collections with Firestore
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem('ic_products_cache');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch {}
    return INITIAL_PRODUCTS;
  });
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  // Auxiliary state
  const [categories, setCategories] = useState<CategoryItem[]>(() => {
    try {
      const saved = localStorage.getItem('ic_categories');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {}
    return INITIAL_CATEGORIES;
  });

  const [categoriesLoading, setCategoriesLoading] = useState<boolean>(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);

  const [settings, setSettings] = useState<StoreSettings>(() => {
    try {
      const saved = localStorage.getItem('ic_settings_cache');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return { ...INITIAL_SETTINGS, ...parsed };
        }
      }
    } catch {}
    return INITIAL_SETTINGS;
  });

  const [settingsLoading, setSettingsLoading] = useState<boolean>(true);

  const [reviews, setReviews] = useState<Review[]>(() => {
    try {
      const saved = localStorage.getItem('ic_reviews');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [banners, setBanners] = useState<Banner[]>(() => {
    try {
      const saved = localStorage.getItem('ic_banners');
      return saved ? JSON.parse(saved) : INITIAL_BANNERS;
    } catch {
      return INITIAL_BANNERS;
    }
  });

  const [coupons, setCoupons] = useState<Coupon[]>(() => {
    try {
      const saved = localStorage.getItem('ic_coupons');
      return saved ? JSON.parse(saved) : INITIAL_COUPONS;
    } catch {
      return INITIAL_COUPONS;
    }
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('ic_cart');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return parsed.map((item: any) => ({
        ...item,
        image: item.image || item.product?.images?.[0] || 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
      }));
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<WishlistItem[]>(() => {
    try {
      const saved = localStorage.getItem('ic_wishlist');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [addresses, setAddresses] = useState<Address[]>(() => {
    try {
      const saved = localStorage.getItem('ic_addresses');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [activeCoupon, setActiveCoupon] = useState<Coupon | null>(null);

  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>(() => {
    try {
      const saved = localStorage.getItem('ic_audit_logs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Auth computed status
  const isAdmin =
    currentUser?.role === 'admin' ||
    currentUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() ||
    currentUser?.phoneNumber === ADMIN_PHONE;

  // Persist session to localStorage
  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem('ic_active_session', JSON.stringify(currentUser));
      } else {
        localStorage.removeItem('ic_active_session');
      }
    } catch (e) {
      console.warn('Session cache error:', e);
    }
  }, [currentUser]);

  // Initialize Firebase Auth listener
  useEffect(() => {
    const unsubscribeAuth = subscribeToAuth((user) => {
      // If Firebase Auth returns null but we already have a validated local session (e.g. phone login or admin session),
      // do not overwrite with null unless explicit logout occurred.
      if (user) {
        setCurrentUser(user);
      } else {
        const cached = localStorage.getItem('ic_active_session');
        if (!cached) {
          setCurrentUser(null);
        }
      }
      setAuthLoading(false);
    });

    return () => {
      unsubscribeAuth();
    };
  }, []);

  // Real-time listener for user profile updates and active admin role revocation
  useEffect(() => {
    if (!currentUser?.id) return;
    const isMasterAdmin = currentUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    if (isMasterAdmin) return; // Master admin is immutable

    const userDocRef = doc(db, 'users', currentUser.id);
    const unsubscribeProfile = onSnapshot(
      userDocRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (data.role && data.role !== currentUser.role) {
            if (currentUser.role === 'admin' && data.role !== 'admin') {
              showToast('Administrator privileges have been modified. Access updated.', 'warning');
            }
            setCurrentUser((prev) => (prev ? { ...prev, role: data.role as Role } : null));
          }
        }
      },
      (err) => {
        console.warn('Real-time profile listener note:', err);
      }
    );

    return () => {
      unsubscribeProfile();
    };
  }, [currentUser?.id, currentUser?.email, currentUser?.role]);

  // Initialize real-time Firestore listener for products
  useEffect(() => {
    const unsubscribeProducts = subscribeToProducts(
      (firestoreProducts) => {
        if (firestoreProducts) {
          setProducts(firestoreProducts);
        }
        setLoadingCatalog(false);
      },
      () => {
        setLoadingCatalog(false);
      }
    );

    return () => {
      unsubscribeProducts();
    };
  }, []);

  // Initialize real-time Firestore listener for orders
  useEffect(() => {
    const unsubscribeOrders = subscribeToOrders(
      (firestoreOrders) => {
        setOrders(firestoreOrders);
      },
      currentUser?.id,
      isAdmin
    );

    return () => {
      unsubscribeOrders();
    };
  }, [currentUser?.id, isAdmin]);

  // Initialize real-time Firestore listener for store settings
  useEffect(() => {
    setSettingsLoading(true);

    const unsubscribeSettings = subscribeToSettings(
      (firestoreSettings) => {
        setSettings((prev) => {
          const merged: StoreSettings = {
            ...prev,
            ...firestoreSettings,
            storeName: firestoreSettings.storeName || prev.storeName || "Ibraat's Collection",
            phone: firestoreSettings.phone || prev.phone || '01639201444',
            email: firestoreSettings.email || prev.email || 'ibraatscollection444@gmail.com',
            address: firestoreSettings.address || prev.address || 'Basumati Bazar, Vatara, Dhaka 1212, Bangladesh',
            aiAutopilot: {
              ...INITIAL_SETTINGS.aiAutopilot!,
              ...(prev.aiAutopilot || {}),
              ...(firestoreSettings.aiAutopilot || {}),
            },
          };
          try {
            localStorage.setItem('ic_settings_cache', JSON.stringify(merged));
          } catch {}
          return merged;
        });
        setSettingsLoading(false);
      },
      (err) => {
        console.warn('Settings subscription fallback:', err);
        setSettingsLoading(false);
      }
    );

    return () => {
      unsubscribeSettings();
    };
  }, []);

  // Refetch categories manually on demand
  const refetchCategories = async () => {
    setCategoriesLoading(true);
    setCategoriesError(null);
    try {
      const fetchedCats = await fetchCategoriesFromFirestore();
      setCategories(fetchedCats);
    } catch (err: any) {
      console.warn('Manual categories fetch note:', err);
      setCategoriesError(err.message || 'Failed to fetch categories from database');
    } finally {
      setCategoriesLoading(false);
    }
  };

  // Initialize real-time Firestore listener for categories
  useEffect(() => {
    setCategoriesLoading(true);
    setCategoriesError(null);

    // Initial immediate fetch from Firestore
    fetchCategoriesFromFirestore()
      .then((fetchedCats) => {
        if (fetchedCats && fetchedCats.length > 0) {
          setCategories(fetchedCats);
        }
      })
      .catch((err) => {
        console.warn('Initial categories fetch note:', err);
      });

    // Real-time listener: all category changes from Firestore sync instantly to this client
    const unsubscribeCategories = subscribeToCategories(
      (firestoreCategories) => {
        setCategories(firestoreCategories);
        setCategoriesLoading(false);
        setCategoriesError(null);
      },
      (err: any) => {
        console.warn('Firestore categories subscription note in StoreContext:', err);
        setCategoriesLoading(false);
        setCategoriesError(err?.message || 'Could not synchronize categories with server');
      }
    );

    return () => {
      unsubscribeCategories();
    };
  }, []);

  // Initialize real-time Firestore listener for banners
  useEffect(() => {
    const unsubscribeBanners = subscribeToBanners(
      (firestoreBanners) => {
        if (firestoreBanners) {
          setBanners(firestoreBanners);
        }
      },
      (err) => {
        console.warn('Firestore banners subscription note:', err);
      }
    );

    return () => {
      unsubscribeBanners();
    };
  }, []);

  // Initialize real-time Firestore listener for coupons
  useEffect(() => {
    const unsubscribeCoupons = subscribeToCoupons(
      (firestoreCoupons) => {
        if (firestoreCoupons) {
          setCoupons(firestoreCoupons);
        }
      },
      (err) => {
        console.warn('Firestore coupons subscription note:', err);
      }
    );

    return () => {
      unsubscribeCoupons();
    };
  }, []);

  // Initialize real-time Firestore listener for audit logs (admin only)
  useEffect(() => {
    if (!isAdmin) return;
    const unsubscribeAudit = subscribeToAuditLogs(
      (logs) => {
        setAuditLogs(logs);
      },
      (err) => {
        console.warn('Firestore audit logs subscription note:', err);
      }
    );

    return () => {
      unsubscribeAudit();
    };
  }, [isAdmin]);

  useEffect(() => {
    try {
      localStorage.setItem('ic_products_cache', JSON.stringify(products));
    } catch (err) {
      console.warn('Could not cache products to localStorage', err);
    }
  }, [products]);

  // Synchronize cart to localStorage and Firestore with safe error handling
  useEffect(() => {
    try {
      localStorage.setItem('ic_cart', JSON.stringify(cart));
    } catch (err) {
      console.warn('Could not persist cart to localStorage (session cart preserved safely in memory):', err);
    }
    const cartKey = currentUser ? `cart_${currentUser.id}` : 'cart_guest_local';
    saveCartToFirestore(cartKey, cart).catch(console.warn);
  }, [cart, currentUser]);

  useEffect(() => {
    try {
      localStorage.setItem('ic_wishlist', JSON.stringify(wishlist));
    } catch (err) {
      console.warn('Could not persist wishlist to localStorage:', err);
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      localStorage.setItem('ic_categories', JSON.stringify(categories));
    } catch (err) {
      console.warn('Could not persist categories to localStorage:', err);
    }
  }, [categories]);

  useEffect(() => {
    try {
      localStorage.setItem('ic_coupons', JSON.stringify(coupons));
    } catch (err) {
      console.warn('Could not persist coupons to localStorage:', err);
    }
  }, [coupons]);

  useEffect(() => {
    try {
      localStorage.setItem('ic_banners', JSON.stringify(banners));
    } catch (err) {
      console.warn('Could not persist banners to localStorage:', err);
    }
  }, [banners]);

  useEffect(() => {
    try {
      localStorage.setItem('ic_reviews', JSON.stringify(reviews));
    } catch (err) {
      console.warn('Could not persist reviews to localStorage:', err);
    }
  }, [reviews]);

  useEffect(() => {
    try {
      localStorage.setItem('ic_addresses', JSON.stringify(addresses));
    } catch (err) {
      console.warn('Could not persist addresses to localStorage:', err);
    }
  }, [addresses]);

  const showToast = (message: string, type: 'success' | 'info' | 'warning' | 'error' = 'success') => {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 5);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Listen for registered customers when user is admin
  useEffect(() => {
    if (!isAdmin) return;
    const unsubscribeUsers = subscribeToUsers((firestoreUsers) => {
      if (firestoreUsers && firestoreUsers.length > 0) {
        setRegisteredCustomers(firestoreUsers);
      }
    });

    return () => {
      if (unsubscribeUsers) unsubscribeUsers();
    };
  }, [isAdmin]);

  const login = async (
    identifier: string,
    pass: string
  ): Promise<{ success: boolean; message: string; user?: User; code?: string; rawMessage?: string }> => {
    if (!identifier.trim() || !pass.trim()) {
      const msg = 'Please enter your mobile number or email and password.';
      showToast(msg, 'warning');
      return { success: false, message: msg };
    }

    try {
      const user = await loginWithFirebase(identifier.trim(), pass);
      setCurrentUser(user);
      const isUserAdmin =
        user.role === 'admin' || user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
      showToast(`Welcome back, ${user.displayName}!`, 'success');
      return {
        success: true,
        message: isUserAdmin ? 'Admin login successful' : 'Login successful',
        user,
      };
    } catch (err: any) {
      const msg = err.message || 'Authentication failed. Please verify your credentials.';
      const code = err.code || '';
      showToast(msg, 'error');
      return { success: false, message: msg, code, rawMessage: err.rawMessage };
    }
  };

  const loginAdmin = async (
    identifier: string,
    pass: string
  ): Promise<{ success: boolean; message: string; user?: User; code?: string; rawMessage?: string }> => {
    if (!identifier.trim() || !pass.trim()) {
      const msg = 'Please enter your admin credentials (email or mobile) and password.';
      showToast(msg, 'warning');
      return { success: false, message: msg };
    }

    try {
      const user = await loginWithFirebase(identifier.trim(), pass);
      const isUserAdmin =
        user.role === 'admin' ||
        user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() ||
        user.phoneNumber === ADMIN_PHONE;

      if (!isUserAdmin) {
        await logoutFirebase();
        setCurrentUser(null);
        const msg = 'Access Denied: This account is not authorized as a store administrator.';
        showToast(msg, 'error');
        return { success: false, message: msg, code: 'auth/admin-restricted' };
      }

      setCurrentUser(user);
      showToast(`Admin authenticated. Welcome back, ${user.displayName}!`, 'success');
      return {
        success: true,
        message: 'Admin authenticated successfully',
        user,
      };
    } catch (err: any) {
      const msg = err.message || 'Admin authentication failed.';
      const code = err.code || '';
      showToast(msg, 'error');
      return { success: false, message: msg, code, rawMessage: err.rawMessage };
    }
  };

  const setupInitialAdmin = async (data: {
    pass: string;
    name?: string;
    phone?: string;
  }): Promise<{ success: boolean; message: string; user?: User }> => {
    try {
      const user = await setupMasterAdminAccount(data.pass, data.name, data.phone);
      setCurrentUser(user);
      showToast('Master admin account initialized successfully in Firebase!', 'success');
      return {
        success: true,
        message: 'Admin account initialized successfully',
        user,
      };
    } catch (err: any) {
      const msg = err.message || 'Admin account setup failed.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const handleSendAdminPasswordReset = async (email?: string) => {
    try {
      const targetEmail = email || ADMIN_EMAIL;
      await sendAdminPasswordReset(targetEmail);
      const msg = `Password reset link sent to ${targetEmail}. Please check your inbox.`;
      showToast(msg, 'info');
      return { success: true, message: msg };
    } catch (err: any) {
      const msg = err.message || 'Failed to send reset email.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const handleSendCustomerPasswordReset = async (identifier: string) => {
    try {
      const res = await sendCustomerPasswordReset(identifier);
      showToast(res.message, 'success');
      return { success: true, message: res.message, email: res.email };
    } catch (err: any) {
      const msg = err.message || 'Failed to send password reset request.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const handleSendPhoneResetOtp = async (phone: string) => {
    try {
      const res = await sendPhoneResetOtp(phone);
      showToast(res.message, 'success');
      return res;
    } catch (err: any) {
      const msg = err.message || 'OTP পাঠাতে ব্যর্থ হয়েছে।';
      showToast(msg, 'error');
      throw new Error(msg);
    }
  };

  const handleVerifyPhoneOtpAndReset = async (phone: string, otp: string, newPass: string) => {
    try {
      const res = await verifyPhoneOtpAndReset(phone, otp, newPass);
      showToast(res.message, 'success');
      return res;
    } catch (err: any) {
      const msg = err.message || 'পাসওয়ার্ড রিসেট ব্যর্থ হয়েছে।';
      showToast(msg, 'error');
      throw new Error(msg);
    }
  };

  const handleConfirmCustomerPasswordReset = async (code: string, newPass: string) => {
    try {
      const res = await confirmCustomerPasswordReset(code, newPass);
      showToast(res.message, 'success');
      return { success: true, message: res.message };
    } catch (err: any) {
      const msg = err.message || 'Failed to reset password. Please verify your reset link/code.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const handleVerifyCustomerResetCode = async (code: string) => {
    try {
      const res = await verifyCustomerResetCode(code);
      return { success: true, email: res.email, message: res.message };
    } catch (err: any) {
      const msg = err.message || 'Invalid or expired reset code.';
      return { success: false, message: msg };
    }
  };

  const handleUpdateCurrentUserPassword = async (newPass: string) => {
    try {
      const res = await updateCurrentUserPassword(newPass);
      showToast(res.message, 'success');
      return { success: true, message: res.message };
    } catch (err: any) {
      const msg = err.message || 'Could not update password.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const register = async (
    emailOrPhone: string,
    pass: string,
    name: string,
    phone?: string
  ): Promise<{ success: boolean; message: string; user?: User }> => {
    if (!name.trim()) {
      const msg = 'Please enter your full name.';
      showToast(msg, 'warning');
      return { success: false, message: msg };
    }
    if (!emailOrPhone.trim() && !phone?.trim()) {
      const msg = 'Please provide your mobile number or email.';
      showToast(msg, 'warning');
      return { success: false, message: msg };
    }
    if (!pass || pass.length < 6) {
      const msg = 'Password must be at least 6 characters long.';
      showToast(msg, 'warning');
      return { success: false, message: msg };
    }

    try {
      const user = await registerWithFirebase(name, emailOrPhone, pass, phone);
      setCurrentUser(user);
      showToast(`Welcome to Ibraat's Collection, ${user.displayName}!`, 'success');
      return { success: true, message: 'Account created successfully', user };
    } catch (err: any) {
      const msg = err.message || 'Registration failed. Please try again.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const loginWithEmail = async (email: string, pass: string, asAdmin = false) => {
    return login(email, pass);
  };

  const registerUser = async (name: string, email: string, phone: string, pass: string) => {
    return register(email, pass, name, phone);
  };

  const loginAsDemo = async (role: 'customer' | 'admin'): Promise<{ success: boolean; message: string }> => {
    try {
      const user = await loginAsDemoFirebase(role);
      setCurrentUser(user);
      const isUserAdmin =
        user.role === 'admin' || user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
      showToast(
        isUserAdmin
          ? 'Signed in as Store Admin via Firebase Auth'
          : `Signed in as Demo Customer (${user.displayName})`,
        'success'
      );
      return { success: true, message: 'Demo sign in successful' };
    } catch (err: any) {
      const msg = err.message || 'Demo authentication failed.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const logout = async () => {
    try {
      await logoutFirebase();
    } catch (err) {
      console.warn('Logout warning:', err);
    }
    setCurrentUser(null);
    showToast('Logged out successfully', 'info');
  };

  // Cart operations
  const addToCart = (product: Product, quantity = 1, selectedSize?: string, selectedColor?: string) => {
    const size = selectedSize || (product.sizes?.length ? product.sizes[0] : undefined);
    const color = selectedColor || (product.colors?.length ? product.colors[0] : undefined);
    const cartItemId = `${product.id}-${size || ''}-${color || ''}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.id === cartItemId);
      if (existing) {
        const newQty = Math.min(existing.quantity + quantity, product.stockQuantity);
        return prev.map((item) => (item.id === cartItemId ? { ...item, quantity: newQty } : item));
      } else {
        const newItem: CartItem = {
          id: cartItemId,
          productId: product.id,
          name: product.name,
          price: product.salePrice,
          regularPrice: product.regularPrice,
          image: product.images?.[0] || (product as any).image || 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
          quantity: Math.min(quantity, Math.max(1, product.stockQuantity)),
          selectedSize: size,
          selectedColor: color,
          sku: product.sku,
          maxStock: product.stockQuantity,
          category: product.category,
          product: product,
        };
        return [...prev, newItem];
      }
    });

    showToast(`Added "${product.name.slice(0, 24)}..." to bag!`, 'success');
  };

  const buyNow = (product: Product, quantity = 1, selectedSize?: string, selectedColor?: string) => {
    const size = selectedSize || (product.sizes?.length ? product.sizes[0] : undefined);
    const color = selectedColor || (product.colors?.length ? product.colors[0] : undefined);
    const cartItemId = `${product.id}-${size || ''}-${color || ''}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.id === cartItemId);
      if (existing) {
        return prev;
      }
      const newItem: CartItem = {
        id: cartItemId,
        productId: product.id,
        name: product.name,
        price: product.salePrice,
        regularPrice: product.regularPrice,
        image: product.images?.[0] || (product as any).image || 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
        quantity: Math.min(quantity, Math.max(1, product.stockQuantity)),
        selectedSize: size,
        selectedColor: color,
        sku: product.sku,
        maxStock: product.stockQuantity,
        category: product.category,
        product: product,
      };
      return [...prev, newItem];
    });
  };

  const removeFromCart = (identifier: string) => {
    setCart((prev) => prev.filter((item) => item.id !== identifier && item.productId !== identifier));
    showToast('Item removed from shopping bag', 'info');
  };

  const updateCartQuantity = (identifier: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(identifier);
      return;
    }
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === identifier || item.productId === identifier) {
          const capped = Math.min(quantity, item.maxStock || 99);
          return { ...item, quantity: capped };
        }
        return item;
      })
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartTotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const cartRegularTotal = cart.reduce((acc, item) => acc + item.regularPrice * item.quantity, 0);
  const cartSavings = Math.max(0, cartRegularTotal - cartTotal);
  const cartItemCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  // Wishlist operations
  const toggleWishlist = (product: Product) => {
    const exists = wishlist.some((item) => item.productId === product.id);
    if (exists) {
      setWishlist((prev) => prev.filter((item) => item.productId !== product.id));
      showToast('Removed from wishlist', 'info');
    } else {
      const newItem: WishlistItem = {
        productId: product.id,
        name: product.name,
        price: product.salePrice,
        regularPrice: product.regularPrice,
        image: product.images?.[0] || (product as any).image || '',
        category: product.category,
        inStock: product.stockQuantity > 0,
        rating: product.rating,
      };
      setWishlist((prev) => [...prev, newItem]);
      showToast('Added to wishlist!', 'success');
    }
  };

  const isInWishlist = (productId: string) => {
    return wishlist.some((item) => item.productId === productId);
  };

  const moveToCartFromWishlist = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    if (product) {
      addToCart(product);
      setWishlist((prev) => prev.filter((item) => item.productId !== productId));
    }
  };

  // Coupons
  const applyCoupon = (code: string) => {
    const clean = code.trim().toUpperCase();
    const found = coupons.find((c) => c.code.toUpperCase() === clean && c.active);

    if (!found) {
      return { success: false, message: 'Invalid or expired voucher code' };
    }

    if (cartTotal < found.minOrderAmount) {
      return {
        success: false,
        message: `Minimum order amount of ৳${found.minOrderAmount.toLocaleString()} required for this coupon`,
      };
    }

    setActiveCoupon(found);
    showToast(`Voucher "${found.code}" applied successfully!`, 'success');
    return { success: true, message: 'Coupon applied successfully!' };
  };

  const removeCoupon = () => {
    setActiveCoupon(null);
    showToast('Coupon removed', 'info');
  };

  let couponDiscountAmount = 0;
  if (activeCoupon) {
    if (activeCoupon.discountType === 'percentage') {
      const calc = (cartTotal * activeCoupon.discountValue) / 100;
      couponDiscountAmount = activeCoupon.maxDiscount ? Math.min(calc, activeCoupon.maxDiscount) : calc;
    } else {
      couponDiscountAmount = activeCoupon.discountValue;
    }
  }

  // Orders
  const placeOrder = async (orderData: {
    customerName: string;
    phone: string;
    deliveryAddress: string;
    city: string;
    area: string;
    postalCode: string;
    division?: string;
    district?: string;
    thana?: string;
    deliveryCharge?: number;
    paymentMethod: PaymentMethod;
    notes?: string;
    transactionReference?: string;
    manualPaymentDetails?: ManualPaymentDetails;
    paymentStatus?: PaymentStatus;
    paymentGateway?: string;
    orderStatus?: OrderStatus;
  }): Promise<Order> => {
    const isDhaka = checkIsInsideDhaka(
      orderData.division || 'Dhaka',
      orderData.district || orderData.city,
      orderData.thana || orderData.area
    );

    const deliveryCharge =
      orderData.deliveryCharge !== undefined
        ? orderData.deliveryCharge
        : cartTotal >= settings.freeShippingThreshold
        ? 0
        : isDhaka
        ? settings.insideDhakaDeliveryCharge
        : settings.outsideDhakaDeliveryCharge;

    const discount = couponDiscountAmount;
    const totalAmount = Math.max(0, cartTotal + deliveryCharge - discount);

    const orderNumber = `IC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const trackingCode = `TRK-BD-${Math.floor(10000 + Math.random() * 90000)}`;
    const orderId = 'ord-' + Date.now() + '-' + Math.floor(Math.random() * 1000);

    const isManualPayment =
      orderData.paymentMethod === 'Manual bKash' ||
      orderData.paymentMethod === 'Manual Nagad' ||
      orderData.paymentMethod === 'Bank Transfer' ||
      Boolean(orderData.manualPaymentDetails);

    const initialPaymentStatus: PaymentStatus =
      orderData.paymentStatus ||
      (isManualPayment
        ? 'PAYMENT_VERIFICATION_REQUIRED'
        : orderData.paymentMethod === 'Cash on Delivery'
        ? 'Pending'
        : 'PENDING_PAYMENT');

    let initialTimelineDesc = 'Order placed successfully by customer';
    if (isManualPayment) {
      initialTimelineDesc = `Order submitted with ${orderData.paymentMethod}. Transaction Ref: ${orderData.transactionReference || 'Pending verification'}`;
    } else if (orderData.paymentMethod === 'Cash on Delivery') {
      initialTimelineDesc = 'Order placed with Cash on Delivery (COD)';
    } else {
      initialTimelineDesc = `Order initiated with online payment gateway (${orderData.paymentMethod})`;
    }

    const shouldAutoConfirmCod = Boolean(
      settings.aiAutopilot?.enabled &&
      settings.aiAutopilot?.autoConfirmStorefrontCodOrders &&
      orderData.paymentMethod === 'Cash on Delivery' &&
      !orderData.orderStatus
    );
    const resolvedOrderStatus: OrderStatus =
      orderData.orderStatus || (shouldAutoConfirmCod ? 'Confirmed' : 'Pending');
    const nowIso = new Date().toISOString();

    const newOrder: Order = {
      id: orderId,
      orderNumber,
      customerId: currentUser?.id || 'guest-' + Date.now(),
      customerName: orderData.customerName,
      phone: orderData.phone,
      deliveryAddress: orderData.deliveryAddress,
      city: orderData.city,
      area: orderData.area,
      postalCode: orderData.postalCode,
      ...(orderData.division ? { division: orderData.division } : {}),
      ...(orderData.district || orderData.city ? { district: orderData.district || orderData.city } : {}),
      ...(orderData.thana ? { thana: orderData.thana } : {}),
      products: cart.map((item) => ({
        productId: item.productId,
        name: item.name,
        image: item.image,
        price: item.price,
        quantity: item.quantity,
        ...(item.selectedSize ? { size: item.selectedSize } : {}),
        ...(item.selectedColor ? { color: item.selectedColor } : {}),
        sku: item.sku,
      })),
      quantity: cartItemCount,
      subtotal: cartTotal,
      deliveryCharge,
      discount,
      totalAmount,
      paymentMethod: orderData.paymentMethod,
      paymentStatus: initialPaymentStatus,
      orderStatus: resolvedOrderStatus,
      trackingCode,
      placedVia: 'storefront',
      ...(shouldAutoConfirmCod ? { aiHandled: true, aiConfirmedAt: nowIso } : {}),
      ...(orderData.transactionReference ? { transactionReference: orderData.transactionReference } : {}),
      ...(orderData.manualPaymentDetails ? { manualPaymentDetails: orderData.manualPaymentDetails } : {}),
      ...(orderData.paymentGateway ? { paymentGateway: orderData.paymentGateway } : {}),
      ...(orderData.notes ? { notes: orderData.notes } : {}),
      createdAt: nowIso,
      createdAtMillis: Date.now(),
      timeline: [
        {
          status: initialPaymentStatus === 'PAYMENT_VERIFICATION_REQUIRED' ? 'PAYMENT_VERIFICATION_REQUIRED' : 'Pending',
          timestamp: new Date().toLocaleString(),
          description: initialTimelineDesc,
        },
        ...(shouldAutoConfirmCod
          ? [
              {
                status: 'Confirmed',
                timestamp: new Date().toLocaleString(),
                description: 'Order automatically verified & confirmed by AI Autopilot',
              },
            ]
          : []),
      ],
    };

    // Deduct stock in Firestore using allowed customer update rule
    for (const item of cart) {
      const prod = products.find((p) => p.id === item.productId);
      if (prod) {
        const newStock = Math.max(0, prod.stockQuantity - item.quantity);
        decrementProductStockInFirestore(prod.id, newStock).catch(console.warn);
      }
    }

    // Persist order in Firestore
    try {
      await createOrderInFirestore(newOrder);
    } catch (err) {
      console.warn('Persisting order fallback:', err);
    }

    // Update local state as well for immediate UI feedback
    setOrders((prev) => [newOrder, ...prev.filter((o) => o.id !== newOrder.id)]);
    clearCart();
    setActiveCoupon(null);
    showToast(
      shouldAutoConfirmCod
        ? `Order #${orderNumber} placed & confirmed automatically by AI!`
        : `Order #${orderNumber} placed successfully!`,
      'success'
    );
    return newOrder;
  };

  // Register an order placed & confirmed autonomously via AI Customer Chat
  const registerAiOrder = (aiOrder: Order) => {
    if (!aiOrder || !aiOrder.id) return;
    setOrders((prev) => [aiOrder, ...prev.filter((o) => o.id !== aiOrder.id)]);
    if (Array.isArray(aiOrder.products) && aiOrder.products.length > 0) {
      setProducts((prev) =>
        prev.map((prod) => {
          const orderedItem = aiOrder.products.find((item) => item.productId === prod.id);
          if (!orderedItem) return prod;
          return {
            ...prod,
            stockQuantity: Math.max(0, prod.stockQuantity - (orderedItem.quantity || 1)),
          };
        })
      );
    }
  };

  const getOrderById = (orderId: string) => {
    return orders.find((o) => o.id === orderId || o.orderNumber === orderId);
  };

  const getOrderByTrackingCode = (code: string) => {
    const clean = code.trim().toUpperCase();
    return orders.find(
      (o) => o.trackingCode.toUpperCase() === clean || o.orderNumber.toUpperCase() === clean
    );
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus, note?: string) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    if (!targetOrder) return;

    const baseTimeline = Array.isArray(targetOrder.timeline) && targetOrder.timeline.length > 0
      ? targetOrder.timeline
      : [
          {
            status: targetOrder.orderStatus || 'Pending',
            timestamp: targetOrder.createdAt || new Date().toLocaleString(),
            description: 'Order created',
          },
        ];

    const newTimeline = [
      ...baseTimeline,
      {
        status,
        timestamp: new Date().toLocaleString(),
        description: note || `Order status updated to ${status} by admin`,
      },
    ];

    try {
      await updateOrderStatusInFirestore(orderId, status, newTimeline);
    } catch (err) {
      console.warn('Firestore update status fallback:', err);
    }

    setOrders((prev) =>
      prev.map((order) => {
        if (order.id === orderId) {
          return {
            ...order,
            orderStatus: status,
            updatedAt: new Date().toISOString(),
            timeline: newTimeline,
          };
        }
        return order;
      })
    );
    showToast(`Order status updated to ${status}`, 'success');
  };

  const updateOrderPayment = async (
    orderId: string,
    paymentStatus: PaymentStatus,
    paymentDetails?: {
      valId?: string;
      tranId?: string;
      cardType?: string;
      note?: string;
    }
  ) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    if (!targetOrder) return;

    let orderStatus = targetOrder.orderStatus;
    let description = paymentDetails?.note || `Payment status updated to ${paymentStatus}`;

    if (paymentStatus === 'PAID' || paymentStatus === 'Paid') {
      if (orderStatus === 'Pending') {
        orderStatus = 'Confirmed';
      }
      description = paymentDetails?.valId
        ? `Payment verified & confirmed via gateway (ValID: ${paymentDetails.valId}, TranID: ${paymentDetails.tranId || targetOrder.id})`
        : `Payment verified and marked as PAID.`;
    } else if (paymentStatus === 'PAYMENT_FAILED' || paymentStatus === 'Failed') {
      description = `Payment attempt failed or declined: ${paymentDetails?.note || 'Transaction incomplete'}`;
    } else if (paymentStatus === 'PAYMENT_CANCELLED') {
      description = `Customer cancelled online payment session`;
    }

    const baseTimeline = Array.isArray(targetOrder.timeline) && targetOrder.timeline.length > 0
      ? targetOrder.timeline
      : [
          {
            status: targetOrder.paymentStatus || 'Pending',
            timestamp: targetOrder.createdAt || new Date().toLocaleString(),
            description: 'Order initiated',
          },
        ];

    const newTimeline = [
      ...baseTimeline,
      {
        status: paymentStatus,
        timestamp: new Date().toLocaleString(),
        description,
      },
    ];

    const updates: Partial<Order> = {
      paymentStatus,
      orderStatus,
      updatedAt: new Date().toISOString(),
      timeline: newTimeline,
    };

    if (paymentDetails?.valId) updates.paymentGatewayValId = paymentDetails.valId;
    if (paymentDetails?.tranId) updates.transactionReference = paymentDetails.tranId;
    if (paymentDetails?.cardType) updates.paymentGateway = paymentDetails.cardType;
    if (paymentStatus === 'PAID' || paymentStatus === 'Paid') {
      updates.paymentVerifiedAt = new Date().toISOString();
    }

    try {
      await updateOrderInFirestore(orderId, updates);
    } catch (err) {
      console.warn('Firestore update payment fallback:', err);
    }

    setOrders((prev) =>
      prev.map((order) => {
        if (order.id === orderId) {
          return {
            ...order,
            ...updates,
          };
        }
        return order;
      })
    );
  };

  const verifyManualPayment = async (
    orderId: string,
    approved: boolean,
    rejectionReason?: string
  ) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    if (!targetOrder) return;

    const newPaymentStatus: PaymentStatus = approved ? 'PAID' : 'PAYMENT_FAILED';
    const newOrderStatus: OrderStatus = approved ? 'Confirmed' : targetOrder.orderStatus;

    const timelineNote = approved
      ? `Manual transaction reference (${targetOrder.transactionReference || 'N/A'}) verified and approved by admin. Marked as PAID.`
      : `Manual payment rejected by admin: ${rejectionReason || 'Reference could not be verified'}`;

    const baseTimeline = Array.isArray(targetOrder.timeline) && targetOrder.timeline.length > 0
      ? targetOrder.timeline
      : [
          {
            status: targetOrder.paymentStatus || 'Pending',
            timestamp: targetOrder.createdAt || new Date().toLocaleString(),
            description: 'Order initiated',
          },
        ];

    const newTimeline = [
      ...baseTimeline,
      {
        status: newPaymentStatus,
        timestamp: new Date().toLocaleString(),
        description: timelineNote,
      },
    ];

    const updates: Partial<Order> = {
      paymentStatus: newPaymentStatus,
      orderStatus: newOrderStatus,
      updatedAt: new Date().toISOString(),
      timeline: newTimeline,
      ...(approved
        ? { paymentVerifiedAt: new Date().toISOString() }
        : { paymentRejectionReason: rejectionReason || 'Transaction ID not found' }),
    };

    try {
      await updateOrderInFirestore(orderId, updates);
    } catch (err) {
      console.warn('Firestore verify manual payment fallback:', err);
    }

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, ...updates } : o))
    );

    showToast(
      approved
        ? `Order #${targetOrder.orderNumber} payment approved & confirmed!`
        : `Order #${targetOrder.orderNumber} payment rejected.`,
      approved ? 'success' : 'warning'
    );
  };

  const cancelOrder = async (
    orderId: string,
    reason?: string
  ): Promise<{ success: boolean; message: string }> => {
    const targetOrder = orders.find((o) => o.id === orderId);
    if (!targetOrder) {
      const msg = 'Order not found in records.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }

    const isUserAdmin =
      Boolean(isAdmin) ||
      currentUser?.role === 'admin' ||
      currentUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

    // Check customer ownership unless admin
    if (!isUserAdmin) {
      const isOwner =
        (currentUser && targetOrder.customerId && targetOrder.customerId === currentUser.id) ||
        (currentUser && targetOrder.phone && currentUser.phoneNumber && targetOrder.phone.replace(/[^0-9]/g, '') === currentUser.phoneNumber.replace(/[^0-9]/g, '')) ||
        (targetOrder.customerId === 'guest' || targetOrder.customerId.startsWith('guest-'));

      if (!isOwner) {
        const msg = 'You are only authorized to cancel your own orders.';
        showToast(msg, 'error');
        return { success: false, message: msg };
      }
    }

    // Do not allow cancellation if order is already shipped, delivered, or cancelled
    const rawStatus = (targetOrder.orderStatus || 'Pending').toLowerCase();
    const terminalStatuses = ['shipped', 'delivered', 'cancelled', 'returned'];
    if (terminalStatuses.includes(rawStatus)) {
      const msg = rawStatus === 'cancelled'
        ? 'This order has already been cancelled.'
        : `Order cannot be cancelled because it is already ${rawStatus}.`;
      showToast(msg, 'warning');
      return { success: false, message: msg };
    }

    // Check 30-minute limit
    const creationTimeMs = extractOrderCreationMs(targetOrder);
    const elapsed = Date.now() - creationTimeMs;
    const THIRTY_MINUTES_MS = 30 * 60 * 1000;

    if (!isUserAdmin && (creationTimeMs <= 0 || elapsed > THIRTY_MINUTES_MS)) {
      const msg = 'Cancellation time has expired. Orders can only be cancelled within 30 minutes of order creation.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }

    const cancelReason = reason?.trim() || 'Customer requested cancellation within 30-minute window';
    const nowIso = new Date().toISOString();

    // 1. Call trusted server-side endpoint with server-clock verification
    try {
      const res = await fetch('/api/orders/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          reason: cancelReason,
          customerId: currentUser?.id,
          phone: currentUser?.phoneNumber || targetOrder.phone,
          isAdminRequest: isUserAdmin,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        const errorMsg = data.error || 'Failed to cancel order';
        showToast(errorMsg, 'error');
        return { success: false, message: errorMsg };
      }
    } catch (apiErr) {
      console.warn('Backend cancellation API warning, using direct Firestore security rule path:', apiErr);
      try {
        await cancelOrderInFirestore(orderId, cancelReason, isUserAdmin ? 'admin' : 'customer');
      } catch (fsErr: any) {
        const errorMsg = fsErr.message?.includes('permission')
          ? 'Cancellation time has expired (30-minute limit).'
          : (fsErr.message || 'Could not cancel order');
        showToast(errorMsg, 'error');
        return { success: false, message: errorMsg };
      }
    }

    // 2. Immediately update local state so customer and admin views refresh instantaneously
    const baseTimeline = Array.isArray(targetOrder.timeline) && targetOrder.timeline.length > 0
      ? targetOrder.timeline
      : [
          {
            status: targetOrder.orderStatus || 'Pending',
            timestamp: targetOrder.createdAt || new Date().toLocaleString(),
            description: 'Order created',
          },
        ];

    const newTimeline = [
      ...baseTimeline,
      {
        status: 'Cancelled',
        timestamp: new Date().toLocaleString(),
        description: `Order cancelled by ${isUserAdmin ? 'admin' : 'customer'}. Reason: ${cancelReason}`,
      },
    ];

    setOrders((prev) =>
      prev.map((order) => {
        if (order.id === orderId) {
          return {
            ...order,
            orderStatus: 'Cancelled',
            cancelledAt: nowIso,
            cancellationReason: cancelReason,
            cancelledBy: isUserAdmin ? 'admin' : 'customer',
            updatedAt: nowIso,
            timeline: newTimeline,
          };
        }
        return order;
      })
    );

    // 3. Restore stock in local state
    if (Array.isArray(targetOrder.products)) {
      setProducts((prev) =>
        prev.map((p) => {
          const matchItem = targetOrder.products.find((it) => it.productId === p.id);
          if (matchItem) {
            return {
              ...p,
              stockQuantity: p.stockQuantity + matchItem.quantity,
            };
          }
          return p;
        })
      );
    }

    const successMsg = `Order #${targetOrder.orderNumber} has been successfully cancelled.`;
    showToast(successMsg, 'success');
    return { success: true, message: successMsg };
  };

  // Addresses
  const addAddress = (addressData: Omit<Address, 'id' | 'userId'>) => {
    const newAddr: Address = {
      ...addressData,
      id: 'addr-' + Date.now(),
      userId: currentUser?.id || 'cust-demo-1',
    };
    if (newAddr.isDefault) {
      setAddresses((prev) => prev.map((a) => ({ ...a, isDefault: false })).concat(newAddr));
    } else {
      setAddresses((prev) => [...prev, newAddr]);
    }
    showToast('Delivery address saved', 'success');
  };

  const updateAddress = (id: string, updates: Partial<Address>) => {
    setAddresses((prev) =>
      prev.map((a) => {
        if (a.id === id) {
          return { ...a, ...updates };
        }
        if (updates.isDefault) {
          return { ...a, isDefault: false };
        }
        return a;
      })
    );
    showToast('Address updated', 'success');
  };

  const deleteAddress = (id: string) => {
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    showToast('Address removed', 'info');
  };

  const setDefaultAddress = (id: string) => {
    setAddresses((prev) => prev.map((a) => ({ ...a, isDefault: a.id === id })));
    showToast('Default address updated', 'success');
  };

  // Reviews
  const addReview = (productId: string, rating: number, comment: string) => {
    const newRev: Review = {
      id: 'rev-' + Date.now(),
      productId,
      userId: currentUser?.id || 'guest',
      userName: currentUser?.displayName || 'Customer',
      rating,
      comment,
      createdAt: new Date().toISOString(),
      verifiedPurchase: true,
    };
    setReviews((prev) => [newRev, ...prev]);

    // Recalculate product rating
    const prodReviews = [newRev, ...reviews.filter((r) => r.productId === productId)];
    const avg = prodReviews.reduce((sum, r) => sum + r.rating, 0) / prodReviews.length;
    const newRating = Number(avg.toFixed(1));
    const newCount = prodReviews.length;

    updateProductInFirestore(productId, {
      rating: newRating,
      reviewCount: newCount,
    }).catch(console.warn);

    showToast('Thank you! Your review has been submitted.', 'success');
  };

  const getProductReviews = (productId: string) => {
    return reviews.filter((r) => r.productId === productId);
  };

  // Admin Products (with Firestore)
  const addProduct = async (
    productData: Omit<Product, 'id' | 'createdAt' | 'rating' | 'reviewCount'>
  ) => {
    try {
      const created = await addProductToFirestore(productData);
      setProducts((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
      showToast(`Product "${productData.name}" published to store!`, 'success');
      return created;
    } catch (err: any) {
      console.warn('Firestore addProduct note:', err);
      const fallbackId = 'prod-' + Date.now();
      const localProduct: Product = {
        ...productData,
        id: fallbackId,
        createdAt: new Date().toISOString(),
        rating: 5.0,
        reviewCount: 0,
        status: productData.status || 'active',
      };
      setProducts((prev) => [localProduct, ...prev.filter((p) => p.id !== fallbackId)]);
      showToast(`Product "${productData.name}" published to catalog!`, 'success');
      return localProduct;
    }
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );
    try {
      await updateProductInFirestore(id, updates);
      showToast('Product details updated in database', 'success');
    } catch (err: any) {
      console.warn('Firestore updateProduct note:', err);
      showToast('Product details updated in catalog', 'info');
    }
  };

  const deleteProduct = async (id: string) => {
    const targetProduct = products.find((p) => p.id === id);
    // Optimistic removal from local state
    setProducts((prev) => prev.filter((p) => p.id !== id));
    try {
      await deleteProductFromFirestore(id);
      if (targetProduct) {
        addAuditLog({
          action: 'DELETE_PRODUCT',
          targetId: id,
          targetName: targetProduct.name,
          performedBy: currentUser?.email || 'admin',
          summary: `Deleted product "${targetProduct.name}" (SKU: ${targetProduct.sku})`,
          details: { entityType: 'product', deletedProduct: targetProduct },
          previousState: targetProduct,
          canRollback: true,
        }).catch(console.warn);
      }
      showToast(`Product "${targetProduct?.name || id}" permanently removed from catalog`, 'success');
    } catch (err: any) {
      // Roll back optimistic removal on failure
      if (targetProduct) {
        setProducts((prev) => {
          if (prev.some((p) => p.id === id)) return prev;
          return [targetProduct, ...prev];
        });
      }
      console.error('Firestore deleteProduct error:', err);
      const errorMessage = err?.message || 'Failed to delete product from database.';
      showToast(errorMessage, 'error');
      throw err;
    }
  };

  // Admin Categories
  const addCategory = async (categoryData: Omit<CategoryItem, 'id' | 'itemCount'> & { id?: string }) => {
    try {
      const created = await addCategoryToFirestore(categoryData);
      setCategories((prev) => {
        if (prev.some((c) => c.id === created.id)) {
          return prev.map((c) => (c.id === created.id ? created : c));
        }
        return [...prev, created];
      });
      addAuditLog({
        action: 'ADD_CATEGORY',
        targetId: created.id,
        targetName: created.name,
        performedBy: currentUser?.email || 'admin',
        summary: `Created category "${created.name}" (${created.nameBn || 'No Bengali'})`,
        details: { entityType: 'category', newState: created },
        canRollback: true,
      }).catch(console.warn);
      showToast(`Category "${created.name}" created and synced with Firestore!`, 'success');
      return created;
    } catch (err: any) {
      showToast(err.message || 'Failed to create category in database', 'error');
      throw err;
    }
  };

  const updateCategory = async (id: string, updates: Partial<CategoryItem>) => {
    const existing = categories.find((c) => c.id === id);
    try {
      await updateCategoryInFirestore(id, updates);
      setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));

      // If category was renamed, also sync products assigned to this category in Firestore and state
      if (existing && updates.name && updates.name.trim() !== existing.name) {
        const oldName = existing.name;
        const newName = updates.name.trim();
        const affectedProducts = products.filter((p) => p.category === oldName);
        for (const prod of affectedProducts) {
          updateProductInFirestore(prod.id, { category: newName }).catch(console.warn);
        }
        setProducts((prev) =>
          prev.map((p) => (p.category === oldName ? { ...p, category: newName } : p))
        );
      }

      addAuditLog({
        action: 'UPDATE_CATEGORY',
        targetId: id,
        targetName: existing?.name || id,
        performedBy: currentUser?.email || 'admin',
        summary: `Updated category "${existing?.name || id}"`,
        details: { entityType: 'category', updates },
        previousState: existing,
        canRollback: true,
      }).catch(console.warn);

      showToast('Category updated and synced with Firestore!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update category in database', 'error');
      throw err;
    }
  };

  const toggleCategoryActive = async (id: string, active?: boolean) => {
    const existing = categories.find((c) => c.id === id);
    if (!existing) return;
    const currentActive = existing.active !== undefined ? existing.active : (existing.isActive !== undefined ? existing.isActive : true);
    const targetActive = active !== undefined ? active : !currentActive;

    await updateCategory(id, {
      active: targetActive,
      isActive: targetActive,
    });
  };

  const deleteCategory = async (id: string) => {
    const existing = categories.find((c) => c.id === id);
    if (!existing) return;

    // Check if products are currently assigned to this category
    const assignedProducts = products.filter(
      (p) => p.category === existing.name || p.category === existing.id || p.category === existing.slug
    );

    if (assignedProducts.length > 0) {
      const msg = `Cannot delete category "${existing.name}". There are currently ${assignedProducts.length} product(s) assigned to it. Please reassign or move those products first.`;
      showToast(msg, 'error');
      throw new Error(msg);
    }

    try {
      await deleteCategoryFromFirestore(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      addAuditLog({
        action: 'DELETE_CATEGORY',
        targetId: id,
        targetName: existing.name,
        performedBy: currentUser?.email || 'admin',
        summary: `Deleted category "${existing.name}" from catalog`,
        details: { entityType: 'category' },
        previousState: existing,
        canRollback: true,
      }).catch(console.warn);
      showToast(`Category "${existing.name}" removed from Firestore!`, 'info');
    } catch (err: any) {
      showToast(err.message || 'Failed to delete category from database', 'error');
      throw err;
    }
  };

  const seedCategories = async () => {
    try {
      await seedInitialCategoriesToFirestore();
      showToast('Default categories synced with Firestore!', 'success');
      await refetchCategories();
    } catch (err: any) {
      showToast(err.message || 'Failed to seed categories', 'error');
    }
  };

  // Admin Banners
  const addBanner = async (bannerData: Omit<Banner, 'id'>) => {
    const newBanner: Banner = {
      ...bannerData,
      id: 'ban-' + Date.now(),
    };
    setBanners((prev) => [...prev, newBanner]);
    try {
      await saveBannerToFirestore(newBanner);
      showToast('Banner created and synced to Firebase', 'success');
    } catch {
      showToast('Banner created locally', 'info');
    }
    addAuditLog({
      action: 'CREATE_BANNER',
      targetId: newBanner.id,
      targetName: newBanner.title,
      performedBy: currentUser?.email || 'admin',
      summary: `Created banner: ${newBanner.title}`,
      details: newBanner,
      canRollback: true,
    }).catch(console.warn);
  };

  const updateBanner = async (id: string, updates: Partial<Banner>) => {
    const oldBanner = banners.find((b) => b.id === id);
    const updated = { ...(oldBanner || {}), ...updates, id } as Banner;
    setBanners((prev) => prev.map((b) => (b.id === id ? updated : b)));
    try {
      await saveBannerToFirestore(updated);
      showToast('Banner updated in Firebase', 'success');
    } catch {
      showToast('Banner updated locally', 'info');
    }
    if (oldBanner) {
      addAuditLog({
        action: 'UPDATE_BANNER',
        targetId: id,
        targetName: oldBanner.title,
        performedBy: currentUser?.email || 'admin',
        summary: `Updated banner: ${oldBanner.title}`,
        details: updates,
        previousState: oldBanner,
        canRollback: true,
      }).catch(console.warn);
    }
  };

  const deleteBanner = async (id: string) => {
    const oldBanner = banners.find((b) => b.id === id);
    setBanners((prev) => prev.filter((b) => b.id !== id));
    try {
      await deleteBannerFromFirestore(id);
      showToast('Banner removed from Firebase', 'info');
    } catch {
      showToast('Banner removed locally', 'info');
    }
    if (oldBanner) {
      addAuditLog({
        action: 'DELETE_BANNER',
        targetId: id,
        targetName: oldBanner.title,
        performedBy: currentUser?.email || 'admin',
        summary: `Deleted banner: ${oldBanner.title}`,
        previousState: oldBanner,
        canRollback: true,
      }).catch(console.warn);
    }
  };

  // Admin Coupons
  const addCoupon = async (couponData: Omit<Coupon, 'id' | 'usageCount'>) => {
    const newCoupon: Coupon = {
      ...couponData,
      id: 'cpn-' + Date.now(),
      usageCount: 0,
    };
    setCoupons((prev) => [...prev, newCoupon]);
    try {
      await saveCouponToFirestore(newCoupon);
      showToast(`Coupon ${couponData.code} created and synced to Firebase`, 'success');
    } catch {
      showToast(`Coupon ${couponData.code} created locally`, 'info');
    }
    addAuditLog({
      action: 'CREATE_COUPON',
      targetId: newCoupon.id,
      targetName: newCoupon.code,
      performedBy: currentUser?.email || 'admin',
      summary: `Created voucher coupon: ${newCoupon.code}`,
      details: newCoupon,
      canRollback: true,
    }).catch(console.warn);
  };

  const updateCoupon = async (id: string, updates: Partial<Coupon>) => {
    const oldCoupon = coupons.find((c) => c.id === id);
    const updated = { ...(oldCoupon || {}), ...updates, id } as Coupon;
    setCoupons((prev) => prev.map((c) => (c.id === id ? updated : c)));
    try {
      await saveCouponToFirestore(updated);
      showToast('Coupon updated in Firebase', 'success');
    } catch {
      showToast('Coupon updated locally', 'info');
    }
    if (oldCoupon) {
      addAuditLog({
        action: 'UPDATE_COUPON',
        targetId: id,
        targetName: oldCoupon.code,
        performedBy: currentUser?.email || 'admin',
        summary: `Updated voucher coupon: ${oldCoupon.code}`,
        details: updates,
        previousState: oldCoupon,
        canRollback: true,
      }).catch(console.warn);
    }
  };

  const deleteCoupon = async (id: string) => {
    const oldCoupon = coupons.find((c) => c.id === id);
    setCoupons((prev) => prev.filter((c) => c.id !== id));
    try {
      await deleteCouponFromFirestore(id);
      showToast('Coupon removed from Firebase', 'info');
    } catch {
      showToast('Coupon removed locally', 'info');
    }
    if (oldCoupon) {
      addAuditLog({
        action: 'DELETE_COUPON',
        targetId: id,
        targetName: oldCoupon.code,
        performedBy: currentUser?.email || 'admin',
        summary: `Deleted voucher coupon: ${oldCoupon.code}`,
        previousState: oldCoupon,
        canRollback: true,
      }).catch(console.warn);
    }
  };

  // Admin Settings
  const updateSettings = async (newSettings: Partial<StoreSettings>) => {
    const previous = { ...settings };
    const updatedSettings: StoreSettings = { ...settings, ...newSettings };
    setSettings(updatedSettings);
    try {
      localStorage.setItem('ic_settings_cache', JSON.stringify(updatedSettings));
    } catch {}

    try {
      await updateSettingsInFirestore(newSettings);
      showToast('Store settings saved to Firebase database', 'success');
    } catch (err: any) {
      if (err.message?.includes('Permission Denied')) {
        showToast(err.message, 'error');
        throw err;
      }
      showToast('Saved locally; sync error with database', 'warning');
    }
    addAuditLog({
      action: 'UPDATE_SETTINGS',
      performedBy: currentUser?.email || 'admin',
      summary: 'Updated store configuration & business settings',
      details: newSettings,
      previousState: previous,
      canRollback: true,
    }).catch(console.warn);
  };

  // Audit Logs & Rollback
  const addAuditLog = async (logItem: Omit<AuditLogItem, 'id' | 'timestamp'>): Promise<AuditLogItem> => {
    const entry = await saveAuditLogToFirestore(logItem);
    setAuditLogs((prev) => [entry, ...prev.filter((l) => l.id !== entry.id)]);
    return entry;
  };

  const rollbackAction = async (logItem: AuditLogItem) => {
    if (!logItem.canRollback || !logItem.previousState) {
      showToast('This action does not have a previous state to restore', 'warning');
      return;
    }

    try {
      if (logItem.action.includes('PRODUCT') && logItem.targetId) {
        await updateProduct(logItem.targetId, logItem.previousState as Partial<Product>);
      } else if (logItem.action.includes('SETTINGS')) {
        await updateSettings(logItem.previousState as Partial<StoreSettings>);
      } else if (logItem.action.includes('BANNER') && logItem.previousState) {
        await saveBannerToFirestore(logItem.previousState as Banner);
        setBanners((prev) => {
          const exists = prev.some((b) => b.id === (logItem.previousState as Banner).id);
          return exists
            ? prev.map((b) => (b.id === (logItem.previousState as Banner).id ? (logItem.previousState as Banner) : b))
            : [...prev, logItem.previousState as Banner];
        });
      } else if (logItem.action.includes('COUPON') && logItem.previousState) {
        await saveCouponToFirestore(logItem.previousState as Coupon);
        setCoupons((prev) => {
          const exists = prev.some((c) => c.id === (logItem.previousState as Coupon).id);
          return exists
            ? prev.map((c) => (c.id === (logItem.previousState as Coupon).id ? (logItem.previousState as Coupon) : c))
            : [...prev, logItem.previousState as Coupon];
        });
      } else if (logItem.action.includes('CATEGORY') && logItem.previousState) {
        if (logItem.action === 'DELETE_CATEGORY') {
          await addCategoryToFirestore(logItem.previousState as CategoryItem);
        } else {
          const catId = logItem.targetId || (logItem.previousState as any)?.id;
          if (catId) {
            await updateCategoryInFirestore(catId, logItem.previousState as Partial<CategoryItem>);
          }
        }
      }
      showToast(`Successfully rolled back: "${logItem.summary}"`, 'success');
      await addAuditLog({
        action: 'ROLLBACK',
        targetId: logItem.targetId,
        targetName: logItem.targetName,
        performedBy: currentUser?.email || 'admin',
        summary: `Rolled back: ${logItem.summary}`,
        details: { rolledBackLogId: logItem.id },
      });
    } catch (err: any) {
      showToast(`Rollback failed: ${err.message || 'Error restoring state'}`, 'error');
    }
  };

  // Stats for Admin
  const todayStr = new Date().toISOString().split('T')[0];
  const todayOrders = orders.filter((o) => {
    if (!o || !o.createdAt) return false;
    const dateStr = typeof o.createdAt === 'string'
      ? o.createdAt
      : (typeof (o.createdAt as any)?.toDate === 'function'
          ? (o.createdAt as any).toDate().toISOString()
          : String(o.createdAt));
    return typeof dateStr?.startsWith === 'function' ? dateStr.startsWith(todayStr) : false;
  });
  const todaySales = todayOrders.reduce((sum, o) => sum + (Number(o?.totalAmount) || 0), 0);
  const totalSales = orders.reduce((sum, o) => sum + (Number(o?.totalAmount) || 0), 0);
  const pendingOrders = orders.filter((o) => o?.orderStatus === 'Pending').length;
  const completedOrders = orders.filter((o) => o?.orderStatus === 'Delivered').length;
  const lowStockProducts = products.filter((p) => (Number(p?.stockQuantity) || 0) <= 5);

  const customerPhones = new Set(orders.map((o) => o?.phone).filter(Boolean));

  return (
    <StoreContext.Provider
      value={{
        currentUser,
        isAdmin,
        authLoading,
        login,
        loginAdmin,
        setupInitialAdmin,
        sendAdminPasswordReset: handleSendAdminPasswordReset,
        sendCustomerPasswordReset: handleSendCustomerPasswordReset,
        sendPhoneResetOtp: handleSendPhoneResetOtp,
        verifyPhoneOtpAndReset: handleVerifyPhoneOtpAndReset,
        confirmCustomerPasswordReset: handleConfirmCustomerPasswordReset,
        verifyCustomerResetCode: handleVerifyCustomerResetCode,
        updateCurrentUserPassword: handleUpdateCurrentUserPassword,
        generateStrongPassword,
        register,
        loginAsDemo,
        loginWithEmail,
        registerUser,
        logout,

        registeredCustomers,

        products,
        categories,
        banners,
        settings,
        settingsLoading,
        reviews,
        loadingCatalog,

        cart,
        wishlist,
        orders,
        addresses,
        activeCoupon,
        appliedCoupon: activeCoupon,

        addToCart,
        buyNow,
        removeFromCart,
        updateCartQuantity,
        updateCartItemQuantity: updateCartQuantity,
        clearCart,
        cartTotal,
        cartRegularTotal,
        cartSavings,
        cartItemCount,

        toggleWishlist,
        isInWishlist,
        moveToCartFromWishlist,

        coupons,
        applyCoupon,
        removeCoupon,
        couponDiscountAmount,

        placeOrder,
        registerAiOrder,
        getOrderById,
        getOrderByTrackingCode,
        updateOrderStatus,
        updateOrderPayment,
        verifyManualPayment,
        cancelOrder,

        addAddress,
        updateAddress,
        deleteAddress,
        setDefaultAddress,

        addReview,
        getProductReviews,

        addProduct,
        updateProduct,
        deleteProduct,

        addCategory,
        updateCategory,
        deleteCategory,
        toggleCategoryActive,
        seedCategories,
        categoriesLoading,
        categoriesError,
        refetchCategories,

        addBanner,
        updateBanner,
        deleteBanner,

        addCoupon,
        updateCoupon,
        deleteCoupon,

        updateSettings,

        toasts,
        showToast,
        removeToast,

        auditLogs,
        addAuditLog,
        rollbackAction,

        stats: {
          todaySales,
          totalSales,
          totalOrders: orders.length,
          pendingOrders,
          completedOrders,
          totalCustomers: Math.max(customerPhones.size, 1),
          totalProducts: products.length,
          lowStockProducts,
        },
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};
