import assert from 'node:assert/strict';
import test from 'node:test';
import { withApp } from './helpers.js';

const orders = [
  { id: 1, customer: 'Maya', total: 4200, status: 'paid', createdAt: '2026-12-01T09:00:00Z' },
  { id: 2, customer: 'Jonas', total: 900, status: 'refunded', createdAt: '2026-12-02T09:00:00Z' },
];

test('lists orders, newest first', () =>
  withApp(orders, async (url) => {
    const body = await (await fetch(`${url}/orders`)).json();
    assert.deepEqual(body.map((order) => order.id), [2, 1]);
  }));

test('refunds a paid order once', () =>
  withApp(orders, async (url) => {
    const refund = () => fetch(`${url}/orders/1/refund`, { method: 'POST' });
    assert.equal((await refund()).status, 200);
    assert.equal((await refund()).status, 409);
  }));

test('returns 404 for an unknown order', () =>
  withApp(orders, async (url) => {
    assert.equal((await fetch(`${url}/orders/99`)).status, 404);
  }));

test('places a paid order and returns it with 201', () =>
  withApp(orders, async (url) => {
    const res = await fetch(`${url}/orders`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ customer: 'Tom', total: 2500 }),
    });
    assert.equal(res.status, 201);
    const order = await res.json();
    assert.equal(order.id, 3);
    assert.equal(order.status, 'paid');
    assert.equal(order.total, 2500);
    assert.equal(order.customer, 'Tom');
  }));
