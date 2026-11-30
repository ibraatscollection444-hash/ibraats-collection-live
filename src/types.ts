export type Role = 'customer' | 'admin';

export interface User {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  phoneNumber?: string;
  createdAt: string;
  avatarUrl?: string;
}

export type ProductCategory =
  | 'Dress'
  | 'Makeup'
  | 'Beauty & Cosmetics'
  | 'Bags'
  | 'Shoes'
  | 'Jewellery'
  | 'Accessories'
  | 'New Collection'
  | string;

export interface CategoryItem {
  id: string;
  name: string;
  nameBn?: string;
  slug: string;
  image?: string;
  active: boolean;
  isActive?: boolean;
  itemCount?: number;
}

export interface ProductVariant {
  id: string;
  size?: string;
  color?: string;
  priceModifier?: number;
  stock?: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  brand: string;
  category: string;
  regularPrice: number;
  salePrice: number;
  stockQuantity: number;
  sku: string;
  images: string[];
  variants?: ProductVariant[];
  sizes: string[];
  colors: string[];
  weight: string;
  status: 'active' | 'inactive';
  featured: boolean;
  newArrival: boolean;
  discountPercentage: number;
  rating: number;
  reviewCount: number;
  createdAt: string;
  videoUrl?: string;
  facebookPostId?: string;
  facebookPermalink?: string;
  facebookSyncedAt?: string;
}

export interface CartItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  regularPrice: number;
  image: string;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
  sku: string;
  maxStock: number;
  category?: string;
  product?: Product;
}

export interface WishlistItem {
  productId: string;
  name: string;
  price: number;
  regularPrice: number;
  image: string;
  category: string;
  inStock: boolean;
  rating: number;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned';

export type PaymentMethod =
  | 'Cash on Delivery'
  | 'Online Payment (bKash / Nagad / Card)'
  | 'Visa / Mastercard / Card'
  | 'bKash'
  | 'Nagad'
  | 'Manual bKash'
  | 'Manual Nagad'
  | 'Bank Transfer'
  | 'Internet Banking'
  | string;

export type PaymentStatus =
  | 'Pending'
  | 'Paid'
  | 'Failed'
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PAYMENT_FAILED'
  | 'PAYMENT_CANCELLED'
  | 'PAYMENT_VERIFICATION_REQUIRED';

export interface OrderItem {
  productId: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
  size?: string;
  color?: string;
  sku: string;
}

export interface ManualPaymentDetails {
  method: 'bKash' | 'Nagad' | 'Bank' | string;
  senderNumber?: string;
  transactionId?: string;
  bankName?: string;
  branchName?: string;
  notes?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerEmail?: string;
  phone: string;
  deliveryAddress: string;
  city: string;
  area: string;
  postalCode: string;
  division?: string;
  district?: string;
  thana?: string;
  products: OrderItem[];
  quantity: number;
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  trackingCode: string;
  transactionReference?: string;
  paymentGateway?: string;
  paymentGatewaySessionId?: string;
  paymentGatewayValId?: string;
  paymentVerifiedAt?: string;
  paymentRejectionReason?: string;
  manualPaymentDetails?: ManualPaymentDetails;
  notes?: string;
  createdAt: string;
  createdAtMillis?: number;
  updatedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  cancelledBy?: 'customer' | 'admin' | string;
  aiHandled?: boolean;
  placedVia?: 'storefront' | 'ai_chat';
  aiConfirmedAt?: string;
  timeline: {
    status: OrderStatus | PaymentStatus | string;
    timestamp: string;
    description: string;
  }[];
}

export interface Address {
  id: string;
  userId: string;
  label: string; // e.g., 'Home', 'Office'
  recipientName: string;
  phone: string;
  city: string;
  area: string;
  addressLine: string;
  postalCode: string;
  division?: string;
  district?: string;
  thana?: string;
  isDefault: boolean;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
  verifiedPurchase?: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  discountAmount?: number;
  minOrderAmount: number;
  maxDiscount?: number;
  validUntil: string;
  expiryDate?: string;
  usageCount: number;
  active: boolean;
  description: string;
}

export interface Banner {
  id: string;
  title: string;
  titleBn?: string;
  subtitle: string;
  image: string;
  badge?: string;
  ctaText: string;
  categoryLink: string;
  active: boolean;
}

export interface ManualPaymentMethodConfig {
  enabled: boolean;
  accountType: 'Personal' | 'Merchant' | 'Agent';
  accountNumber: string;
  instructions: string;
  qrCodeUrl?: string;
}

export interface BankAccountConfig {
  enabled: boolean;
  bankName: string;
  accountName: string;
  accountNumber: string;
  branchName: string;
  routingNumber?: string;
  instructions: string;
}

export interface PaymentGatewayConfig {
  gateway: 'SSLCOMMERZ' | 'Shurjopay' | 'AamarPay' | 'None';
  isSandbox: boolean;
  onlinePaymentEnabled: boolean;
  codEnabled: boolean;
  storeId?: string;
}

export interface FacebookPageConfig {
  enabled: boolean;
  pageName: string;
  pageUrl: string;
  pageId?: string;
  publicStoreUrl?: string;
  autoPostOnProductAdd?: boolean;
  liveCatalogEnabled?: boolean;
  hasAccessToken?: boolean;
  lastSyncAt?: string;
}

export interface AiAutopilotConfig {
  enabled: boolean;
  agentName: string;
  autoReplyEnabled: boolean;
  autoConfirmChatOrders: boolean;
  autoConfirmStorefrontCodOrders: boolean;
  chatOrderDefaultStatus: 'Confirmed' | 'Pending';
  autoTrackInventoryAndPrices: boolean;
  autoShareDeliveryRates: boolean;
  tone: 'friendly_human' | 'luxury_boutique' | 'fast_sales';
  welcomeMessage: string;
  areaDeliveryNotes: string;
  customInstructions: string;
  updatedAt?: string;
}

export type InboxChannel = 'app' | 'whatsapp' | 'messenger';

export interface InboxMessage {
  id: string;
  threadId: string;
  sender: 'customer' | 'ai' | 'admin';
  text: string;
  channel: InboxChannel;
  timestamp: string;
  timestampMs: number;
  externalMessageId?: string;
  deliveryStatus?: 'delivered' | 'sent_to_channel' | 'saved_only' | 'failed';
  deliveryError?: string;
  matchedProductIds?: string[];
  createdOrder?: Order | null;
}

export interface InboxThread {
  id: string;
  channel: InboxChannel;
  externalUserId?: string;
  customerName: string;
  customerPhone?: string;
  lastMessageText: string;
  lastMessageAt: string;
  lastMessageMs: number;
  lastSender: 'customer' | 'ai' | 'admin';
  unreadCount: number;
  aiAutoReply: boolean;
  status: 'open' | 'resolved';
  messages: InboxMessage[];
}

export interface InboxChannelsConfig {
  appInbox: {
    enabled: boolean;
    autoReplyWithAi: boolean;
  };
  whatsapp: {
    enabled: boolean;
    connected: boolean;
    businessPhoneDisplay: string;
    phoneNumberId: string;
    hasAccessToken: boolean;
    verifyToken: string;
    autoReplyWithAi: boolean;
    lastWebhookAt?: string;
  };
  messenger: {
    enabled: boolean;
    connected: boolean;
    pageId: string;
    pageName: string;
    pageUsername: string;
    hasAccessToken: boolean;
    verifyToken: string;
    autoReplyWithAi: boolean;
    lastWebhookAt?: string;
  };
  updatedAt?: string;
}

export interface StoreSettings {
  storeName: string;
  storeDescription?: string;
  logoUrl?: string;
  logoStoragePath?: string;
  logoUpdatedAt?: string;
  currency: string;
  phone: string;
  email: string;
  address: string;
  insideDhakaDeliveryCharge: number;
  outsideDhakaDeliveryCharge: number;
  freeShippingThreshold: number;
  announcementText: string;
  allowCashOnDelivery: boolean;
  allowOnlinePayment: boolean;
  onlinePaymentEnabled?: boolean;
  paymentGateway?: PaymentGatewayConfig;
  deliveryChargeInsideDhaka?: number;
  deliveryChargeOutsideDhaka?: number;
  paymentGatewayConfig?: PaymentGatewayConfig;
  manualBkash?: ManualPaymentMethodConfig;
  manualNagad?: ManualPaymentMethodConfig;
  bankAccount?: BankAccountConfig;
  facebookIntegration?: FacebookPageConfig;
  aiAutopilot?: AiAutopilotConfig;
  inboxChannels?: InboxChannelsConfig;
}

export interface AuditLogItem {
  id: string;
  timestamp: string;
  action: string;
  targetId?: string;
  targetName?: string;
  performedBy: string;
  summary: string;
  details?: Record<string, any>;
  previousState?: Record<string, any>;
  canRollback?: boolean;
}

export interface AiActionProposal {
  id: string;
  action:
    | 'UPDATE_PRODUCT'
    | 'UPDATE_PRICE'
    | 'UPDATE_STOCK'
    | 'UPDATE_SETTINGS'
    | 'CREATE_BANNER'
    | 'CREATE_COUPON'
    | 'DELETE_COUPON'
    | 'DIAGNOSTIC_CHECK';
  summary: string;
  explanation: string;
  targetId?: string;
  targetName?: string;
  field?: string;
  oldValue?: any;
  newValue?: any;
  payload?: any;
  requiresConfirmation: boolean;
  rollbackPayload?: any;
}

