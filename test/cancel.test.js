import assert from 'node:assert/strict';
import test from 'node:test';
import { withApp } from './helpers.js';

const placed = Date.parse('2026-12-01T09:00:00Z');
const minutes = (m) => m * 60 * 1000;

const orders = [
  { id: 1, customer: 'Maya', total: 4200, status: 'paid', createdAt: '2026-12-01T09:00:00Z' },
  { id: 2, customer: 'Jonas', total: 900, status: 'refunded', createdAt: '2026-12-01T09:00:00Z' },
  { id: 3, customer: 'Tom', total: 2500, status: 'cancelled', createdAt: '2026-12-01T09:00:00Z' },
];

const cancel = (url, id) => fetch(`${url}/orders/${id}/cancel`, { method: 'POST' });

test('cancels a paid order within 30 minutes and keeps it in the list', () =>
  withApp(orders, async (url) => {
    const res = await cancel(url, 1);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).status, 'cancelled');

    const list = await (await fetch(`${url}/orders`)).json();
    assert.equal(list.find((order) => order.id === 1).status, 'cancelled');
    assert.equal(list.length, 3);
  }, { now: () => placed + minutes(10) }));

test('allows a cancel at exactly 30 minutes', () =>
  withApp(orders, async (url) => {
    assert.equal((await cancel(url, 1)).status, 200);
  }, { now: () => placed + minutes(30) }));

test('refuses a cancel after 30 minutes and leaves the order paid', () =>
  withApp(orders, async (url) => {
    const res = await cancel(url, 1);
    assert.equal(res.status, 409);
    assert.match((await res.json()).error, /30 minutes/);

    const order = await (await fetch(`${url}/orders/1`)).json();
    assert.equal(order.status, 'paid');
  }, { now: () => placed + minutes(30) + 1 }));

test('refuses a second cancel of the same order', () =>
  withApp(orders, async (url) => {
    assert.equal((await cancel(url, 1)).status, 200);
    assert.equal((await cancel(url, 1)).status, 409);
  }, { now: () => placed + minutes(1) }));

test('refuses to cancel a refunded order', () =>
  withApp(orders, async (url) => {
    assert.equal((await cancel(url, 2)).status, 409);
    assert.equal((await (await fetch(`${url}/orders/2`)).json()).status, 'refunded');
  }, { now: () => placed + minutes(1) }));

test('returns 404 when cancelling an unknown order', () =>
  withApp(orders, async (url) => {
    assert.equal((await cancel(url, 99)).status, 404);
  }, { now: () => placed + minutes(1) }));

test('cancelled orders are left out of revenue and top customers', () =>
  withApp(
    [
      { id: 1, customer: 'Maya', total: 4200, status: 'cancelled', createdAt: '2026-12-01T09:00:00Z' },
      { id: 2, customer: 'Maya', total: 1000, status: 'paid', createdAt: '2026-12-01T10:00:00Z' },
    ],
    async (url) => {
      const revenue = await (await fetch(`${url}/reports/revenue?from=2026-12-01&to=2026-12-01`)).json();
      assert.deepEqual(revenue, [{ date: '2026-12-01', total: 1000 }]);

      const top = await (await fetch(`${url}/reports/top-customers`)).json();
      assert.deepEqual(top, [{ customer: 'Maya', total: 1000, orders: 1 }]);
    },
  ));
