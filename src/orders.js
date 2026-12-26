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
