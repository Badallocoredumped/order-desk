export const DISCOUNT_THRESHOLD = 50000; // 500 euros, in cents
export const DISCOUNT_PERCENT = 10;

// Money a customer has spent, in cents. Refunded and cancelled orders never count (docs/RULES.md).
export function spentBy(store, customer) {
  return store
    .all()
    .filter((order) => order.customer === customer)
    .filter((order) => order.status !== 'refunded' && order.status !== 'cancelled')
    .reduce((sum, order) => sum + order.total, 0);
}

export function loyaltyFor(store, customer) {
  const spent = spentBy(store, customer);
  return {
    customer,
    spent,
    hasDiscount: spent >= DISCOUNT_THRESHOLD,
    remaining: Math.max(0, DISCOUNT_THRESHOLD - spent),
  };
}
