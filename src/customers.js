export function topCustomers(store, limit = 10) {
  const totals = new Map();

  for (const order of store.all()) {
    if (order.status === 'refunded' || order.status === 'cancelled') continue;
    const row = totals.get(order.customer) ?? { customer: order.customer, total: 0, orders: 0 };
    row.total += order.total;
    row.orders += 1;
    totals.set(order.customer, row);
  }

  return [...totals.values()]
    .sort((a, b) => b.total - a.total || a.customer.localeCompare(b.customer))
    .slice(0, limit);
}
