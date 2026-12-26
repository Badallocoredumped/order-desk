import { readFileSync } from 'node:fs';

const file = new URL('../data/orders.json', import.meta.url);

export function createStore(orders = JSON.parse(readFileSync(file, 'utf8'))) {
  const rows = orders.map((order) => ({ ...order }));

  return {
    all: () => rows,
    find: (id) => rows.find((order) => order.id === id),
    update(id, changes) {
      const order = rows.find((row) => row.id === id);
      return order && Object.assign(order, changes);
    },
  };
}
