import { createApp } from '../src/server.js';
import { createStore } from '../src/store.js';

export async function withApp(orders, run, options = {}) {
  const app = createApp(createStore(orders), options).listen(0);
  try {
    await run(`http://localhost:${app.address().port}`);
  } finally {
    app.close();
  }
}
