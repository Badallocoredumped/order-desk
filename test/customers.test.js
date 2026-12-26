import assert from 'node:assert/strict';
import test from 'node:test';
import { withApp } from './helpers.js';

const orders = [
  { id: 1, customer: 'Maya', total: 4200, status: 'paid', createdAt: '2026-12-01T09:00:00Z' },
  { id: 2, customer: 'Jonas', total: 90000, status: 'refunded', createdAt: '2026-12-01T10:00:00Z' },
  { id: 3, customer: 'Maya', total: 1000, status: 'paid', createdAt: '2026-12-02T23:30:00Z' },
  { id: 4, customer: 'Tom', total: 5200, status: 'paid', createdAt: '2026-12-03T08:00:00Z' },
];

test('ranks customers by total spent, refunds left out', () =>
  withApp(orders, async (url) => {
    const body = await (await fetch(`${url}/reports/top-customers`)).json();
    assert.deepEqual(body, [
      { customer: 'Maya', total: 5200, orders: 2 },
      { customer: 'Tom', total: 5200, orders: 1 },
    ]);
  }));

test('returns at most 10 customers', () => {
  const many = Array.from({ length: 12 }, (_, i) => ({
    id: i + 1, customer: `C${i}`, total: 100 * (i + 1), status: 'paid', createdAt: '2026-12-01T09:00:00Z',
  }));
  return withApp(many, async (url) => {
    const body = await (await fetch(`${url}/reports/top-customers`)).json();
    assert.equal(body.length, 10);
    assert.equal(body[0].customer, 'C11');
    assert.equal(body[9].customer, 'C2');
  });
});
