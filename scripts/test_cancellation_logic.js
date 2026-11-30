// Verification test script for 30-minute order cancellation rules and logic
import { getOrderCancellationStatus, CANCELLATION_WINDOW_MINUTES, CANCELLATION_WINDOW_MS } from '../src/utils/orderCancellation.ts';

console.log('--- RUNNING 30-MINUTE CANCELLATION VALIDATION TESTS ---');

const now = Date.now();

// Test 1: Order created 5 minutes ago (within 30 minutes)
const freshOrder = {
  id: 'ord-fresh-1',
  orderNumber: 'IC-2026-1001',
  customerId: 'cust-123',
  customerName: 'Customer Test',
  phone: '01700000000',
  deliveryAddress: 'House 1, Road 2, Gulshan, Dhaka',
  city: 'Dhaka',
  area: 'Gulshan',
  postalCode: '1212',
  orderStatus: 'Pending',
  createdAt: new Date(now - 5 * 60 * 1000).toISOString(),
  createdAtMillis: now - 5 * 60 * 1000,
  totalAmount: 2500,
  subtotal: 2440,
  deliveryCharge: 60,
  discount: 0,
  quantity: 1,
  trackingCode: 'TRK-1001',
  paymentMethod: 'Cash on Delivery',
  paymentStatus: 'Pending',
  products: [{ productId: 'prod-1', name: 'Jamdani Saree', image: '', price: 2440, quantity: 1, sku: 'SKU-1' }],
  timeline: [],
};

const freshStatus = getOrderCancellationStatus(freshOrder, now);
console.log('Test 1 (5 mins ago): canCancel =', freshStatus.canCancel, '| mins remaining =', freshStatus.minutesRemaining);
if (!freshStatus.canCancel || freshStatus.minutesRemaining !== 25) {
  throw new Error(`Test 1 Failed: Expected canCancel true and 25 mins remaining, got ${freshStatus.canCancel}, ${freshStatus.minutesRemaining}`);
}

// Test 2: Order created 29.5 minutes ago (just before 30 mins)
const edgeOrder = {
  ...freshOrder,
  id: 'ord-edge-1',
  createdAtMillis: now - (29 * 60 + 30) * 1000,
  createdAt: new Date(now - (29 * 60 + 30) * 1000).toISOString(),
};
const edgeStatus = getOrderCancellationStatus(edgeOrder, now);
console.log('Test 2 (29.5 mins ago): canCancel =', edgeStatus.canCancel, '| secs remaining =', edgeStatus.secondsRemaining);
if (!edgeStatus.canCancel || edgeStatus.secondsRemaining < 25) {
  throw new Error(`Test 2 Failed: Expected canCancel true near boundary, got ${edgeStatus.canCancel}`);
}

// Test 3: Order created 31 minutes ago (exceeded 30 minutes)
const expiredOrder = {
  ...freshOrder,
  id: 'ord-expired-1',
  createdAtMillis: now - 31 * 60 * 1000,
  createdAt: new Date(now - 31 * 60 * 1000).toISOString(),
};
const expiredStatus = getOrderCancellationStatus(expiredOrder, now);
console.log('Test 3 (31 mins ago): canCancel =', expiredStatus.canCancel, '| isExpired =', expiredStatus.isExpired, '| reason =', expiredStatus.reasonDisabled);
if (expiredStatus.canCancel || !expiredStatus.isExpired || expiredStatus.reasonDisabled !== 'Cancellation time has expired.') {
  throw new Error(`Test 3 Failed: Expected isExpired true and rejection after 30 mins, got ${JSON.stringify(expiredStatus)}`);
}

// Test 4: Order created 2 hours ago (well past 30 minutes)
const oldOrder = {
  ...freshOrder,
  id: 'ord-old-1',
  createdAtMillis: now - 120 * 60 * 1000,
  createdAt: new Date(now - 120 * 60 * 1000).toISOString(),
};
const oldStatus = getOrderCancellationStatus(oldOrder, now);
console.log('Test 4 (120 mins ago): canCancel =', oldStatus.canCancel, '| isExpired =', oldStatus.isExpired);
if (oldStatus.canCancel || !oldStatus.isExpired) {
  throw new Error(`Test 4 Failed: Expected isExpired true for 2-hour old order`);
}

// Test 5: Order within 30 minutes but already Shipped
const shippedOrder = {
  ...freshOrder,
  id: 'ord-shipped-1',
  orderStatus: 'Shipped',
  createdAtMillis: now - 10 * 60 * 1000,
};
const shippedStatus = getOrderCancellationStatus(shippedOrder, now);
console.log('Test 5 (Shipped): canCancel =', shippedStatus.canCancel, '| reason =', shippedStatus.reasonDisabled);
if (shippedStatus.canCancel || !shippedStatus.reasonDisabled?.includes('shipped')) {
  throw new Error(`Test 5 Failed: Shipped orders must not be cancellable`);
}

// Test 6: Order within 30 minutes but already Delivered
const deliveredOrder = {
  ...freshOrder,
  id: 'ord-delivered-1',
  orderStatus: 'Delivered',
  createdAtMillis: now - 10 * 60 * 1000,
};
const deliveredStatus = getOrderCancellationStatus(deliveredOrder, now);
console.log('Test 6 (Delivered): canCancel =', deliveredStatus.canCancel, '| reason =', deliveredStatus.reasonDisabled);
if (deliveredStatus.canCancel || !deliveredStatus.reasonDisabled?.includes('delivered')) {
  throw new Error(`Test 6 Failed: Delivered orders must not be cancellable`);
}

// Test 7: Order already Cancelled
const cancelledOrder = {
  ...freshOrder,
  id: 'ord-cancelled-1',
  orderStatus: 'Cancelled',
  createdAtMillis: now - 5 * 60 * 1000,
};
const cancelledStatus = getOrderCancellationStatus(cancelledOrder, now);
console.log('Test 7 (Already Cancelled): canCancel =', cancelledStatus.canCancel, '| reason =', cancelledStatus.reasonDisabled);
if (cancelledStatus.canCancel) {
  throw new Error(`Test 7 Failed: Already cancelled orders must not allow re-cancelling`);
}

console.log('✅ ALL 7 CANCELLATION LOGIC TESTS PASSED WITH 100% ACCURACY!');
