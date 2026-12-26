import assert from 'node:assert/strict';
import test from 'node:test';
import { withApp } from './helpers.js';

const post = (url, body) =>
  fetch(`${url}/orders`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

const orders = [
  { id: 1, customer: 'Maya', total: 30000, status: 'paid', createdAt: '2026-12-01T09:00:00Z' },
  { id: 2, customer: 'Jonas', total: 60000, status: 'refunded', createdAt: '2026-12-01T10:00:00Z' },
  { id: 3, customer: 'Jonas', total: 49999, status: 'paid', createdAt: '2026-12-02T10:00:00Z' },
  { id: 4, customer: 'Ada Moreau', total: 50000, status: 'paid', createdAt: '2026-12-03T10:00:00Z' },
];

test('loyalty: spent, discount and amount still needed, refunds left out', () =>
  withApp(orders, async (url) => {
    const body = await (await fetch(`${url}/customers/Maya/loyalty`)).json();
    assert.deepEqual(body, { customer: 'Maya', spent: 30000, hasDiscount: false, remaining: 20000 });
  }));

test('loyalty: a refunded order does not count toward the threshold', () =>
  withApp(orders, async (url) => {
    const body = await (await fetch(`${url}/customers/Jonas/loyalty`)).json();
    assert.deepEqual(body, { customer: 'Jonas', spent: 49999, hasDiscount: false, remaining: 1 });
  }));

test('loyalty: exactly 500 euros unlocks the discount', () =>
  withApp(orders, async (url) => {
    const body = await (await fetch(`${url}/customers/Ada%20Moreau/loyalty`)).json();
    assert.deepEqual(body, { customer: 'Ada Moreau', spent: 50000, hasDiscount: true, remaining: 0 });
  }));

test('loyalty: unknown customer has spent nothing', () =>
  withApp(orders, async (url) => {
    const body = await (await fetch(`${url}/customers/Nobody/loyalty`)).json();
    assert.deepEqual(body, { customer: 'Nobody', spent: 0, hasDiscount: false, remaining: 50000 });
  }));

test('loyalty: malformed name encoding gets 400', () =>
  withApp(orders, async (url) => {
    assert.equal((await fetch(`${url}/customers/%E0%A4%A/loyalty`)).status, 400);
  }));

test('orders: a new customer pays the list price', () =>
  withApp(orders, async (url) => {
    const res = await post(url, { customer: 'Tom', total: 2500 });
    assert.equal(res.status, 201);
    const order = await res.json();
    assert.equal(order.id, 5);
    assert.equal(order.total, 2500);
    assert.equal(order.discount, 0);
    assert.equal(order.status, 'paid');
  }));

test('orders: a customer at 500 euros or more gets 10% off', () =>
  withApp(orders, async (url) => {
    const order = await (await post(url, { customer: 'Ada Moreau', total: 12345 })).json();
    assert.equal(order.discount, 1235);
    assert.equal(order.total, 11110);
    assert.equal(order.status, 'paid');
    const loyalty = await (await fetch(`${url}/customers/Ada%20Moreau/loyalty`)).json();
    assert.equal(loyalty.spent, 50000 + 11110);
  }));

test('orders: discount is not applied below the threshold', () =>
  withApp(orders, async (url) => {
    const order = await (await post(url, { customer: 'Jonas', total: 1000 })).json();
    assert.equal(order.discount, 0);
    assert.equal(order.total, 1000);
  }));

test('orders: a refunded order does not earn the discount', () =>
  withApp([{ id: 1, customer: 'Ben', total: 60000, status: 'refunded', createdAt: '2026-12-01T10:00:00Z' }], async (url) => {
    const order = await (await post(url, { customer: 'Ben', total: 1000 })).json();
    assert.equal(order.discount, 0);
    assert.equal(order.total, 1000);
  }));

test('orders: a cancelled order does not earn the discount', () =>
  withApp([], async (url) => {
    const first = await (await post(url, { customer: 'Zoe', total: 50000 })).json();
    assert.equal((await fetch(`${url}/orders/${first.id}/cancel`, { method: 'POST' })).status, 200);

    const loyalty = await (await fetch(`${url}/customers/Zoe/loyalty`)).json();
    assert.deepEqual(loyalty, { customer: 'Zoe', spent: 0, hasDiscount: false, remaining: 50000 });

    const next = await (await post(url, { customer: 'Zoe', total: 10000 })).json();
    assert.equal(next.discount, 0);
    assert.equal(next.total, 10000);
  }));

test('orders: invalid bodies get 400', () =>
  withApp(orders, async (url) => {
    assert.equal((await post(url, { total: 100 })).status, 400);
    assert.equal((await post(url, { customer: '  ', total: 100 })).status, 400);
    assert.equal((await post(url, { customer: 'Tom', total: 12.5 })).status, 400);
    assert.equal((await post(url, { customer: 'Tom', total: '100' })).status, 400);
    assert.equal((await post(url, { customer: 'Tom', total: 0 })).status, 400);
    const bad = await fetch(`${url}/orders`, { method: 'POST', body: '{nope' });
    assert.equal(bad.status, 400);
  }));
