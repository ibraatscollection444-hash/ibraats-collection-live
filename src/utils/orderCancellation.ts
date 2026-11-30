import { Order } from '../types';

export const CANCELLATION_WINDOW_MINUTES = 30;
export const CANCELLATION_WINDOW_MS = CANCELLATION_WINDOW_MINUTES * 60 * 1000; // 1,800,000 ms (30 minutes)

export interface CancellationStatus {
  canCancel: boolean;
  isExpired: boolean;
  isTerminal: boolean;
  minutesRemaining: number;
  secondsRemaining: number;
  remainingMs: number;
  badgeText: string;
  reasonDisabled?: string;
}

/**
 * Safely extracts timestamp in milliseconds from any valid representation:
 * - Direct createdAtMillis number
 * - Firestore Timestamp object (.toMillis(), .toDate(), or .seconds/.nanoseconds)
 * - ISO date string
 * - Order ID fallback (e.g. ord-1792341057824-135)
 */
export function extractOrderCreationMs(order: Order | any): number {
  if (!order) return 0;

  // 1. Direct createdAtMillis number
  if (typeof order.createdAtMillis === 'number' && !isNaN(order.createdAtMillis) && order.createdAtMillis > 0) {
    return order.createdAtMillis;
  }

  // 2. Inspect createdAt field
  const raw = order.createdAt;
  if (raw) {
    if (typeof raw === 'number' && !isNaN(raw) && raw > 0) {
      return raw;
    }
    // Firestore Timestamp instance with .toMillis()
    if (typeof raw.toMillis === 'function') {
      try {
        const ms = raw.toMillis();
        if (typeof ms === 'number' && !isNaN(ms) && ms > 0) return ms;
      } catch {}
    }
    // Firestore Timestamp with .toDate()
    if (typeof raw.toDate === 'function') {
      try {
        const ms = raw.toDate().getTime();
        if (typeof ms === 'number' && !isNaN(ms) && ms > 0) return ms;
      } catch {}
    }
    // Firestore Timestamp serialized representation { seconds, nanoseconds }
    if (typeof raw.seconds === 'number' && !isNaN(raw.seconds)) {
      return raw.seconds * 1000 + Math.floor((raw.nanoseconds || 0) / 1000000);
    }
    if (typeof raw._seconds === 'number' && !isNaN(raw._seconds)) {
      return raw._seconds * 1000 + Math.floor((raw._nanoseconds || 0) / 1000000);
    }
    // Date object
    if (raw instanceof Date) {
      const ms = raw.getTime();
      if (!isNaN(ms) && ms > 0) return ms;
    }
    // String (ISO or standard date string)
    if (typeof raw === 'string') {
      const parsed = new Date(raw).getTime();
      if (!isNaN(parsed) && parsed > 0) {
        return parsed;
      }
    }
  }

  // 3. Fallback: Parse timestamp embedded in order ID e.g. "ord-1792341057824-135"
  if (typeof order.id === 'string') {
    const match = order.id.match(/^ord-(\d{11,14})/);
    if (match) {
      const parsed = parseInt(match[1], 10);
      if (!isNaN(parsed) && parsed > 1600000000000) {
        return parsed;
      }
    }
  }

  return 0;
}

/**
 * Determines whether an order is eligible for customer cancellation.
 * Customers can cancel their own orders strictly within 30 minutes of order creation,
 * provided the order is not already Shipped, Delivered, Out for Delivery, or Cancelled.
 */
export function getOrderCancellationStatus(order: Order, now: number = Date.now()): CancellationStatus {
  const terminalStatuses = ['shipped', 'delivered', 'cancelled', 'returned'];
  const rawStatus = (order.orderStatus || 'Pending').toLowerCase();

  if (terminalStatuses.includes(rawStatus)) {
    const isCancelled = rawStatus === 'cancelled';
    return {
      canCancel: false,
      isExpired: false,
      isTerminal: true,
      minutesRemaining: 0,
      secondsRemaining: 0,
      remainingMs: 0,
      badgeText: isCancelled ? 'Order Cancelled' : `Order ${order.orderStatus}`,
      reasonDisabled: isCancelled ? 'This order has already been cancelled.' : `Order cannot be cancelled because it is already ${rawStatus}.`,
    };
  }

  const creationTimeMs = extractOrderCreationMs(order);

  if (!creationTimeMs || isNaN(creationTimeMs)) {
    return {
      canCancel: false,
      isExpired: true,
      isTerminal: false,
      minutesRemaining: 0,
      secondsRemaining: 0,
      remainingMs: 0,
      badgeText: 'Cancellation time has expired',
      reasonDisabled: 'Cancellation time has expired.',
    };
  }

  const elapsedMs = now - creationTimeMs;
  const remainingMs = CANCELLATION_WINDOW_MS - elapsedMs;

  if (remainingMs <= 0) {
    return {
      canCancel: false,
      isExpired: true,
      isTerminal: false,
      minutesRemaining: 0,
      secondsRemaining: 0,
      remainingMs: 0,
      badgeText: 'Cancellation time has expired',
      reasonDisabled: 'Cancellation time has expired.',
    };
  }

  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const minutesRemaining = Math.floor(totalSeconds / 60);
  const secondsRemaining = totalSeconds % 60;

  const formattedTime = minutesRemaining > 0 
    ? `${minutesRemaining}m ${secondsRemaining}s left` 
    : `${secondsRemaining}s left`;

  return {
    canCancel: true,
    isExpired: false,
    isTerminal: false,
    minutesRemaining,
    secondsRemaining,
    remainingMs,
    badgeText: `Cancel Order (${formattedTime})`,
  };
}
