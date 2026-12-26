import { createApp } from '../src/server.js';
import { createStore } from '../src/store.js';

export async function withApp(orders, run) {
  const app = createApp(createStore(orders)).listen(0);
  try {
    await run(`http://localhost:${app.address().port}`);
  } finally {
    app.close();
  }
}
