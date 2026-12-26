import assert from 'node:assert/strict';
import test from 'node:test';
import { withApp } from './helpers.js';

const orders = [
  { id: 1, customer: 'Maya', total: 4200, status: 'paid', createdAt: '2026-12-01T09:00:00Z' },
  { id: 2, customer: 'Jonas', total: 900, status: 'refunded', createdAt: '2026-12-01T10:00:00Z' },
  { id: 3, customer: 'Maya', total: 1000, status: 'paid', createdAt: '2026-12-02T23:30:00Z' },
];

test('adds up revenue per day, last day included, refunds left out', () =>
  withApp(orders, async (url) => {
    const body = await (await fetch(`${url}/reports/revenue?from=2026-12-01&to=2026-12-02`)).json();
    assert.deepEqual(body, [
      { date: '2026-12-01', total: 4200 },
      { date: '2026-12-02', total: 1000 },
    ]);
  }));
