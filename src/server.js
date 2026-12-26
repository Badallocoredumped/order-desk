import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { cancelOrder, listOrders, placeOrder, refundOrder } from './orders.js';
import { revenueByDay } from './revenue.js';
import { topCustomers } from './customers.js';
import { loyaltyFor } from './loyalty.js';
import { createStore } from './store.js';

const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value ?? '');

async function readBody(req) {
  let data = '';
  for await (const chunk of req) data += chunk;
  return data;
}

export function createApp(store = createStore(), { now = () => Date.now() } = {}) {
  return createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const send = (status, body) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };

    if (req.method === 'GET' && url.pathname === '/orders') {
      return send(200, listOrders(store));
    }

    if (req.method === 'POST' && url.pathname === '/orders') {
      let body;
      try {
        body = JSON.parse(await readBody(req));
      } catch {
        return send(400, { error: 'Body must be JSON' });
      }
      const result = placeOrder(store, body ?? {});
      return result.error ? send(result.status, { error: result.error }) : send(201, result.order);
    }

    const loyalty = url.pathname.match(/^\/customers\/([^/]+)\/loyalty$/);
    if (req.method === 'GET' && loyalty) {
      let name;
      try {
        name = decodeURIComponent(loyalty[1]);
      } catch {
        return send(400, { error: 'Bad customer name' });
      }
      return send(200, loyaltyFor(store, name));
    }

    const one = url.pathname.match(/^\/orders\/(\d+)$/);
    if (req.method === 'GET' && one) {
      const order = store.find(Number(one[1]));
      return order ? send(200, order) : send(404, { error: 'Order not found' });
    }

    const refund = url.pathname.match(/^\/orders\/(\d+)\/refund$/);
    if (req.method === 'POST' && refund) {
      const result = refundOrder(store, Number(refund[1]));
      return result.error ? send(result.status, { error: result.error }) : send(200, result.order);
    }

    const cancel = url.pathname.match(/^\/orders\/(\d+)\/cancel$/);
    if (req.method === 'POST' && cancel) {
      const result = cancelOrder(store, Number(cancel[1]), now());
      return result.error ? send(result.status, { error: result.error }) : send(200, result.order);
    }

    if (req.method === 'GET' && url.pathname === '/reports/revenue') {
      const from = url.searchParams.get('from');
      const to = url.searchParams.get('to');
      if (!isDate(from) || !isDate(to)) return send(400, { error: 'from and to must be YYYY-MM-DD' });
      return send(200, revenueByDay(store, { from, to }));
    }

    if (req.method === 'GET' && url.pathname === '/reports/top-customers') {
      return send(200, topCustomers(store));
    }

    send(404, { error: 'Not found' });
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  createApp().listen(4000, () => console.log('order-desk on http://localhost:4000'));
}
