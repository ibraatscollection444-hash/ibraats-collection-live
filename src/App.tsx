import React, { useState, useEffect, useRef } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Header } from './components/common/Header';
import { BottomNav } from './components/common/BottomNav';
import { Footer } from './components/common/Footer';
import { Product, Order } from './types';

// Customer Pages
import { HomePage } from './components/customer/HomePage';
import { CategoriesPage } from './components/customer/CategoriesPage';
import { ProductListingPage } from './components/customer/ProductListingPage';
import { ProductDetailsPage } from './components/customer/ProductDetailsPage';
import { SearchPage } from './components/customer/SearchPage';
import { CartPage } from './components/customer/CartPage';
import { WishlistPage } from './components/customer/WishlistPage';
import { CheckoutPage } from './components/customer/CheckoutPage';
import { LoginPage } from './components/customer/LoginPage';
import { AccountPage } from './components/customer/AccountPage';
import { OrdersPage } from './components/customer/OrdersPage';
import { OrderDetailsPage } from './components/customer/OrderDetailsPage';
import { OrderTrackingPage } from './components/customer/OrderTrackingPage';
import { SavedAddressesPage } from './components/customer/SavedAddressesPage';
import { OffersPage } from './components/customer/OffersPage';
import { NewArrivalsPage } from './components/customer/NewArrivalsPage';
import { ContactPage } from './components/customer/ContactPage';
import { AboutPage } from './components/customer/AboutPage';
import { FacebookLiveCatalogPage } from './components/customer/FacebookLiveCatalogPage';
import { CustomerInboxPage } from './components/customer/CustomerInboxPage';

// Admin Pages
import { AdminLayout } from './components/admin/AdminLayout';
import { AdminDashboardOverview } from './components/admin/AdminDashboardOverview';
import { AdminProducts } from './components/admin/AdminProducts';
import { AdminCategories } from './components/admin/AdminCategories';
import { AdminOrders } from './components/admin/AdminOrders';
import { AdminCustomers } from './components/admin/AdminCustomers';
import { AdminInventory } from './components/admin/AdminInventory';
import { AdminCoupons } from './components/admin/AdminCoupons';
import { AdminBanners } from './components/admin/AdminBanners';
import { AdminReviews } from './components/admin/AdminReviews';
import { AdminDelivery } from './components/admin/AdminDelivery';
import { AdminPayments } from './components/admin/AdminPayments';
import { AdminNotifications } from './components/admin/AdminNotifications';
import { AdminSettings } from './components/admin/AdminSettings';
import { AdminAiControlCenter } from './components/admin/AdminAiControlCenter';
import { AdminCustomerChecker } from './components/admin/AdminCustomerChecker';
import { AdminFacebookSync } from './components/admin/AdminFacebookSync';
import { AdminInbox } from './components/admin/AdminInbox';
import { AdminLoginPage } from './components/admin/AdminLoginPage';
import { ToastContainer } from './components/common/ToastContainer';
import { AiShoppingModal } from './components/common/AiShoppingModal';

import { ShieldAlert, ArrowRight, Sparkles } from 'lucide-react';
import { ADMIN_EMAIL } from './firebase/auth';

const AppContent: React.FC = () => {
  const { products, orders, isAdmin, currentUser, updateOrderPayment, showToast, clearCart } = useStore();

  const [currentTab, setCurrentTab] = useState<string>('home');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [trackingNumberParam, setTrackingNumberParam] = useState<string>('');
  const [checkerPhoneParam, setCheckerPhoneParam] = useState<string>('');
  const handledDeepLinkRef = useRef<boolean>(false);

  // Customer Shopping AI state
  const [isAiShoppingModalOpen, setIsAiShoppingModalOpen] = useState<boolean>(false);
  const [aiSearchInitialQuery, setAiSearchInitialQuery] = useState<string>('');

  const handleOpenAiShopping = (initialText?: string) => {
    setAiSearchInitialQuery(initialText || '');
    setIsAiShoppingModalOpen(true);
  };

  // Handle SSLCOMMERZ gateway redirect callbacks (?orderId=...&payment=success/fail/cancel)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const orderId = urlParams.get('orderId');
    const payment = urlParams.get('payment');
    const valId = urlParams.get('valId') || undefined;
    const tranId = urlParams.get('tranId') || undefined;
    const cardType = urlParams.get('cardType') || undefined;

    if (orderId && payment) {
      if (payment === 'success') {
        updateOrderPayment(orderId, 'PAID', {
          valId,
          tranId,
          cardType,
          note: `Payment verified via SSLCOMMERZ gateway (ValID: ${valId || 'N/A'}, Method: ${cardType || 'Online Gateway'})`,
        });
        clearCart();
        showToast('Online payment verified successfully! Your order is confirmed.', 'success');
        const target = orders.find(o => o.id === orderId);
        if (target) {
          setSelectedOrder({
            ...target,
            paymentStatus: 'PAID',
            orderStatus: 'Confirmed',
            paymentGatewayValId: valId,
          });
        }
        setCurrentTab('order-details');
      } else if (payment === 'fail') {
        updateOrderPayment(orderId, 'PAYMENT_FAILED', {
          note: 'Payment was declined or failed at online gateway.',
        });
        showToast('Online payment failed or was declined. You can retry from the order page.', 'error');
        const target = orders.find(o => o.id === orderId);
        if (target) {
          setSelectedOrder({ ...target, paymentStatus: 'PAYMENT_FAILED' });
        }
        setCurrentTab('order-details');
      } else if (payment === 'cancel') {
        updateOrderPayment(orderId, 'PAYMENT_CANCELLED', {
          note: 'Customer cancelled the gateway payment session.',
        });
        showToast('Payment was cancelled. You can retry or choose another payment method.', 'warning');
        const target = orders.find(o => o.id === orderId);
        if (target) {
          setSelectedOrder({ ...target, paymentStatus: 'PAYMENT_CANCELLED' });
        }
        setCurrentTab('order-details');
      }

      // Clear search query parameters from URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [orders.length]);

  // Handle Facebook Live Catalog (?view=live-catalog or /fb-live) & Direct Product (?product=<id>) deep links
  useEffect(() => {
    if (handledDeepLinkRef.current) return;
    const urlParams = new URLSearchParams(window.location.search);
    const viewParam = urlParams.get('view');
    const productParam = urlParams.get('product');
    const isFbLivePath = window.location.pathname === '/fb-live';
    const isInboxPath = window.location.pathname === '/inbox';

    if (viewParam === 'inbox' || isInboxPath) {
      handledDeepLinkRef.current = true;
      setCurrentTab('inbox');
      return;
    }

    if (viewParam === 'live-catalog' || isFbLivePath) {
      handledDeepLinkRef.current = true;
      setCurrentTab('live-catalog');
      return;
    }

    if (productParam && products.length > 0) {
      const targetProd = products.find((p) => p.id === productParam);
      if (targetProd) {
        handledDeepLinkRef.current = true;
        setSelectedProduct(targetProd);
        setCurrentTab('product-details');
      }
    }
  }, [products]);

  // Handle navigation smoothly and scroll to top
  const handleNavigate = (tab?: string, param?: any) => {
    const targetTab = tab || 'home';
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (targetTab === 'ai-search') {
      handleOpenAiShopping(param || '');
      return;
    }

    if (targetTab === 'product-listing') {
      if (typeof param === 'string') {
        setSelectedCategory(param);
      } else if (param && typeof param === 'object') {
        setSelectedCategory(param.category || param.slug || param.id || 'All');
      }
    } else if (targetTab === 'product-details' && param) {
      setSelectedProduct(param);
    } else if (targetTab === 'order-details' && param) {
      setSelectedOrder(param);
    } else if (targetTab === 'order-tracking') {
      setTrackingNumberParam(param || '');
    } else if (targetTab === 'admin-checker') {
      setCheckerPhoneParam(typeof param === 'string' ? param : '');
    }

    setCurrentTab(targetTab);
  };

  const handleProductSelect = (product: Product) => {
    setSelectedProduct(product);
    setCurrentTab('product-details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCategorySelect = (categoryName: string) => {
    setSelectedCategory(categoryName);
    setCurrentTab('product-listing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOrderPlaced = (orderId: string) => {
    const placedOrder = orders.find(o => o.id === orderId);
    if (placedOrder) {
      setSelectedOrder(placedOrder);
      setCurrentTab('order-details');
    } else {
      setCurrentTab('my-orders');
    }
  };

  // Dedicated Admin Login & Setup Portal
  if (currentTab === 'admin-login') {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex flex-col font-sans antialiased text-[#111827]">
        <Header
          currentTab={currentTab}
          onNavigate={handleNavigate}
          isAdminView={true}
          onToggleAdminView={() => handleNavigate('home')}
        />
        <main className="flex-1">
          <AdminLoginPage onNavigate={handleNavigate} />
        </main>
        <Footer onNavigate={handleNavigate} />
        <ToastContainer />
      </div>
    );
  }

  // Check if current tab is an admin route
  const isAdminRoute = Boolean(currentTab && typeof currentTab === 'string' && currentTab.startsWith('admin-'));

  if (isAdminRoute) {
    if (!isAdmin) {
      return (
        <div className="min-h-screen bg-[#FAFAFA] flex flex-col font-sans antialiased text-[#111827]">
          <Header
            currentTab={currentTab}
            onNavigate={handleNavigate}
            isAdminView={true}
            onToggleAdminView={() => handleNavigate('home')}
          />
          <main className="flex-1 flex items-center justify-center p-4 py-16">
            <div className="max-w-md w-full bg-white rounded-3xl border border-gray-100 p-8 shadow-xs text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <h1 className="text-xl font-extrabold text-[#111827]">Admin Access Restricted</h1>
                <p className="text-xs text-gray-500 max-w-xs mx-auto leading-relaxed">
                  The Admin Dashboard is protected. Please sign in with your authorized store admin account ({ADMIN_EMAIL}) to access management tools.
                </p>
              </div>
              <div className="flex flex-col gap-2 pt-2">
                <button
                  onClick={() => handleNavigate('admin-login')}
                  className="w-full py-3 bg-black hover:bg-gray-800 text-white font-bold rounded-full text-xs shadow-xs transition-all flex items-center justify-center gap-2"
                >
                  <span>Go to Admin Login & Setup</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleNavigate('home')}
                  className="w-full py-2.5 border border-gray-200 hover:border-gray-300 text-gray-700 font-semibold rounded-full text-xs transition-colors"
                >
                  Return to Storefront
                </button>
              </div>
            </div>
          </main>
          <Footer onNavigate={handleNavigate} />
          <BottomNav currentTab={currentTab} onNavigate={handleNavigate} />
          <ToastContainer />
        </div>
      );
    }

    return (
      <>
        <AdminLayout
          currentTab={currentTab}
          onNavigate={handleNavigate}
          onReturnToStore={() => handleNavigate('home')}
        >
          {currentTab === 'admin-dashboard' && (
            <AdminDashboardOverview
              onNavigate={handleNavigate}
              onSelectOrder={order => {
                setSelectedOrder(order);
                handleNavigate('admin-orders');
              }}
            />
          )}
          {currentTab === 'admin-ai' && (
            <AdminAiControlCenter onOpenCustomerAi={() => handleOpenAiShopping()} />
          )}
          {currentTab === 'admin-inbox' && <AdminInbox />}
          {currentTab === 'admin-products' && <AdminProducts />}
          {currentTab === 'admin-facebook' && (
            <AdminFacebookSync onPreviewLiveCatalog={() => handleNavigate('live-catalog')} />
          )}
          {currentTab === 'admin-categories' && <AdminCategories />}
          {currentTab === 'admin-orders' && (
            <AdminOrders
              onCheckCustomer={phone => handleNavigate('admin-checker', phone)}
            />
          )}
          {currentTab === 'admin-checker' && (
            <AdminCustomerChecker
              initialPhone={checkerPhoneParam}
              onNavigateToSettings={() => handleNavigate('admin-settings')}
            />
          )}
          {currentTab === 'admin-customers' && (
            <AdminCustomers
              onCheckCustomer={phone => handleNavigate('admin-checker', phone)}
            />
          )}
          {currentTab === 'admin-inventory' && <AdminInventory />}
          {currentTab === 'admin-coupons' && <AdminCoupons />}
          {currentTab === 'admin-banners' && <AdminBanners />}
          {currentTab === 'admin-reviews' && <AdminReviews />}
          {currentTab === 'admin-delivery' && <AdminDelivery />}
          {currentTab === 'admin-payments' && <AdminPayments />}
          {currentTab === 'admin-notifications' && <AdminNotifications />}
          {currentTab === 'admin-settings' && <AdminSettings />}
        </AdminLayout>
        <AiShoppingModal
          isOpen={isAiShoppingModalOpen}
          onClose={() => setIsAiShoppingModalOpen(false)}
          onNavigate={handleNavigate}
          onSelectProduct={handleProductSelect}
          initialQuery={aiSearchInitialQuery}
        />
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col font-sans antialiased text-[#111827]">
      {/* Customer Header */}
      <Header
        currentTab={currentTab}
        onNavigate={handleNavigate}
        onOpenAiShopping={handleOpenAiShopping}
        isAdminView={false}
        onToggleAdminView={() => handleNavigate(isAdmin ? 'admin-dashboard' : 'admin-login')}
      />

      {/* Main App Content Body */}
      <main className="flex-1 pb-20 md:pb-12">
        {currentTab === 'home' && (
          <HomePage
            onNavigate={handleNavigate}
            onSelectProduct={handleProductSelect}
          />
        )}

        {currentTab === 'categories' && (
          <CategoriesPage onNavigate={handleNavigate} />
        )}

        {currentTab === 'product-listing' && (
          <ProductListingPage
            initialCategory={selectedCategory || undefined}
            onNavigate={handleNavigate}
            onSelectProduct={handleProductSelect}
          />
        )}

        {currentTab === 'product-details' && (
          <ProductDetailsPage
            product={selectedProduct || products[0]}
            onBack={() => handleNavigate('product-listing')}
            onSelectProduct={handleProductSelect}
            onNavigate={handleNavigate}
          />
        )}

        {currentTab === 'search' && (
          <SearchPage
            onNavigate={handleNavigate}
            onSelectProduct={handleProductSelect}
            onOpenAiShopping={handleOpenAiShopping}
          />
        )}

        {currentTab === 'cart' && (
          <CartPage
            onNavigate={handleNavigate}
          />
        )}

        {currentTab === 'wishlist' && (
          <WishlistPage
            onNavigate={handleNavigate}
            onSelectProduct={handleProductSelect}
          />
        )}

        {currentTab === 'checkout' && (
          <CheckoutPage
            onNavigate={handleNavigate}
            onOrderPlaced={handleOrderPlaced}
          />
        )}

        {currentTab === 'login' && <LoginPage onNavigate={handleNavigate} />}

        {(currentTab === 'my-account' || currentTab === 'account') && (
          <AccountPage onNavigate={handleNavigate} />
        )}

        {currentTab === 'my-orders' && (
          <OrdersPage
            onNavigate={handleNavigate}
            onSelectOrder={order => {
              setSelectedOrder(order);
              setCurrentTab('order-details');
            }}
          />
        )}

        {currentTab === 'order-details' && (
          selectedOrder ? (
            <OrderDetailsPage
              order={selectedOrder}
              onBack={() => handleNavigate('my-orders')}
              onTrack={orderNum => handleNavigate('order-tracking', orderNum)}
            />
          ) : (
            <OrdersPage
              onNavigate={handleNavigate}
              onSelectOrder={order => {
                setSelectedOrder(order);
                setCurrentTab('order-details');
              }}
            />
          )
        )}

        {currentTab === 'order-tracking' && (
          <OrderTrackingPage
            initialOrderNumber={trackingNumberParam}
            onNavigate={handleNavigate}
          />
        )}

        {currentTab === 'saved-addresses' && (
          <SavedAddressesPage onNavigate={handleNavigate} />
        )}

        {currentTab === 'offers' && <OffersPage onNavigate={handleNavigate} />}

        {currentTab === 'new-arrivals' && (
          <NewArrivalsPage
            onNavigate={handleNavigate}
            onSelectProduct={handleProductSelect}
          />
        )}

        {currentTab === 'contact-us' && <ContactPage />}

        {currentTab === 'about-us' && <AboutPage />}

        {currentTab === 'live-catalog' && (
          <FacebookLiveCatalogPage
            onNavigate={handleNavigate}
            onSelectProduct={handleProductSelect}
          />
        )}

        {currentTab === 'inbox' && (
          <CustomerInboxPage
            onNavigate={handleNavigate}
            onSelectProduct={handleProductSelect}
          />
        )}
      </main>

      {/* Customer Footer */}
      <Footer onNavigate={handleNavigate} />

      {/* Mobile Bottom Navigation */}
      <BottomNav currentTab={currentTab} onNavigate={handleNavigate} />

      {/* Floating AI Shopping Assistant trigger button for customers (hidden on auth, checkout & inbox forms to prevent overlaying inputs) */}
      {!['login', 'account', 'my-account', 'admin-login', 'checkout', 'inbox'].includes(currentTab) && (
        <button
          onClick={() => handleOpenAiShopping()}
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-30 bg-gradient-to-r from-gray-950 via-purple-950 to-pink-950 hover:from-black hover:to-purple-900 text-white px-4 py-3 rounded-full shadow-xl hover:shadow-2xl transition-all duration-300 flex items-center gap-2.5 active:scale-95 group border border-pink-500/30 ring-4 ring-pink-500/10 cursor-pointer"
          title="Ibraat's Shopping AI"
        >
          <div className="w-7 h-7 rounded-full bg-pink-500/20 border border-pink-400/40 flex items-center justify-center text-pink-300 group-hover:rotate-12 transition-transform">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="flex flex-col text-left">
            <span className="text-[11px] font-black tracking-tight leading-none text-white">
              AI শপিং সহকারী
            </span>
            <span className="text-[9px] text-pink-200 leading-none mt-0.5">
              পণ্য খুঁজুন বা প্রশ্ন করুন
            </span>
          </div>
        </button>
      )}

      {/* Customer Shopping AI Modal */}
      <AiShoppingModal
        isOpen={isAiShoppingModalOpen}
        onClose={() => setIsAiShoppingModalOpen(false)}
        onNavigate={handleNavigate}
        onSelectProduct={handleProductSelect}
        initialQuery={aiSearchInitialQuery}
      />

      {/* Toast notifications */}
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <AppContent />
    </StoreProvider>
  );
}
