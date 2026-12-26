import { DISCOUNT_PERCENT, DISCOUNT_THRESHOLD, spentBy } from './loyalty.js';

export function listOrders(store) {
  return [...store.all()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function refundOrder(store, id) {
  const order = store.find(id);
  if (!order) return { error: 'Order not found', status: 404 };
  if (order.status !== 'paid') return { error: 'Only paid orders can be refunded', status: 409 };
  return { order: store.update(id, { status: 'refunded' }) };
}

export const CANCEL_WINDOW_MS = 30 * 60 * 1000;

export function cancelOrder(store, id, now = Date.now()) {
  const order = store.find(id);
  if (!order) return { error: 'Order not found', status: 404 };
  if (order.status !== 'paid') return { error: 'Only paid orders can be cancelled', status: 409 };
  if (now - Date.parse(order.createdAt) > CANCEL_WINDOW_MS) {
    return { error: 'Orders can only be cancelled within 30 minutes of being placed', status: 409 };
  }
  return { order: store.update(id, { status: 'cancelled' }) };
}

// total is the list price in cents. Customers who already spent 500 euros or more get 10% off.
export function placeOrder(store, { customer, total } = {}) {
  if (typeof customer !== 'string' || !customer.trim()) return { error: 'customer is required', status: 400 };
  if (!Number.isInteger(total) || total <= 0) {
    return { error: 'total must be a positive whole number of cents', status: 400 };
  }

  const name = customer.trim();
  const discount = spentBy(store, name) >= DISCOUNT_THRESHOLD ? Math.round((total * DISCOUNT_PERCENT) / 100) : 0;
  const order = store.add({
    customer: name,
    total: total - discount,
    discount,
    status: 'paid',
    createdAt: new Date().toISOString(),
  });
  return { order };
}
