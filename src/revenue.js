const day = (order) => order.createdAt.slice(0, 10);

export function revenueByDay(store, { from, to }) {
  const totals = new Map();

  for (const order of store.all()) {
    if (order.status === 'refunded' || order.status === 'cancelled') continue;
    if (day(order) < from || day(order) > to) continue;
    totals.set(day(order), (totals.get(day(order)) ?? 0) + order.total);
  }

  return [...totals]
    .map(([date, total]) => ({ date, total }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
