# order-desk

A small order backend for an online shop: list orders, refund them, and see how much was sold.

    npm start     # http://localhost:4000
    npm test

| route | what it returns |
|---|---|
| `GET /orders` | all orders, newest first |
| `GET /orders/:id` | one order |
| `POST /orders/:id/refund` | refunds a paid order |
| `POST /orders/:id/cancel` | cancels a paid order placed within the last 30 minutes |
| `GET /reports/revenue?from=2026-12-01&to=2026-12-31` | revenue per day |
| `GET /reports/top-customers` | the 10 biggest customers by total spent, with order count |

