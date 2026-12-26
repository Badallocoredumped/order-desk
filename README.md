# order-desk

A small order backend for an online shop: list orders, refund them, and see how much was sold.

    npm start     # http://localhost:4000
    npm test

| route | what it returns |
|---|---|
| `GET /orders` | all orders, newest first |
| `GET /orders/:id` | one order |
| `POST /orders/:id/refund` | refunds a paid order |
| `GET /reports/revenue?from=2026-12-01&to=2026-12-31` | revenue per day |

Project rules are in [docs/RULES.md](docs/RULES.md).
