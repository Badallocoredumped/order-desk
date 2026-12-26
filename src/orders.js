export function listOrders(store) {
  return [...store.all()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function refundOrder(store, id) {
  const order = store.find(id);
  if (!order) return { error: 'Order not found', status: 404 };
  if (order.status !== 'paid') return { error: 'Only paid orders can be refunded', status: 409 };
  return { order: store.update(id, { status: 'refunded' }) };
}
