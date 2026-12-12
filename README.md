# SupportIQ — AI-Powered Customer Support Ticket System (Backend)

SupportIQ is a Node.js + Express + MongoDB Atlas backend with a **100% offline local Machine Learning engine** (Naive Bayes + TF-IDF + Sentiment Lexicon) — **no API keys, no internet calls, and no external AI/ML packages**.

## Team & Folder Ownership
| Member | Folder | Owns |
|---|---|---|
| M1 (Name1) | `core/` | Server, Express app, MongoDB connection, env validation, file logger, seed |
| M2 (Name2) | `auth/` | Custom JWT + bcrypt auth, register, login, agent creation, password change |
| M3 (Name3) | `middleware/` | Auth, RBAC, validation, rate limiter, error handler, Postman collection |
| M4 (Name4) | `customers/` | Customer CRUD (search/sort/pagination) + admin CSV/summary/log streams |
| M5 (Name5) | `tickets/` | Ticket lifecycle, status transitions, replies, Multer file uploads |
| M6 (Name6) | `ai/` | Offline ML engine (Naive Bayes, TF-IDF, sentiment, priority, summarizer, replies) |

## Quick Setup
1. Install dependencies: `npm install`
2. Configure `.env` (see `.env.example` for required keys: `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `NODE_ENV`)
3. Train the local ML model: `npm run train` (achieves **91.49%** test accuracy)
4. Seed demo data: `npm run seed`
5. Start server: `npm start` (or `npm run dev` with nodemon)

## Seed Logins
- **Admin**: `admin@supportiq.com` / `Admin@123`
- **Agent**: `agent@supportiq.com` / `Agent@123`
- **Customer**: `user@supportiq.com` / `User@123`

## API Endpoints (`/api/v1`)
| Module | Method & Path | Access |
|---|---|---|
| Auth | `POST /auth/register`, `POST /auth/login` | Public |
| Auth | `GET /auth/me`, `PUT /auth/change-password` | Authenticated |
| Auth | `POST /auth/create-agent` | Admin |
| Customers | `POST /customers`, `GET /customers`, `GET /customers/:id`, `PUT /customers/:id` | Admin, Agent |
| Customers | `DELETE /customers/:id` | Admin |
| Tickets | `POST /tickets`, `GET /tickets/:id` | Authenticated (ownership checked) |
| Tickets | `GET /tickets`, `PUT /tickets/:id`, `PATCH /tickets/:id/status`, `POST /tickets/:id/reanalyze` | Admin, Agent |
| Tickets | `GET /tickets/my` | Customer |
| Tickets | `PATCH /tickets/:id/assign`, `DELETE /tickets/:id` | Admin |
| Replies | `POST /tickets/:id/replies`, `GET /tickets/:id/replies` | Admin, Agent, or Ticket Owner |
| Uploads | `POST /tickets/:id/attachment` | Admin, Agent, or Ticket Owner |
| AI | `POST /ai/analyze`, `GET /ai/similar/:ticketId`, `GET /ai/model-info` | Admin, Agent |
| AI | `POST /ai/retrain` | Admin |
| Reports | `GET /reports/tickets.csv`, `GET /reports/summary`, `GET /reports/logs` | Admin |
