# Customers & Reports Module (`customers/`) — Owner: M4 (Name4)

## Purpose
The `customers/` folder manages customer records (CRUD with search, filter, sort, and pagination) for agents/admins, and provides admin-only reporting endpoints using Node.js streams and MongoDB aggregations.

## Files
- `customers/customer.model.js`: Mongoose schema for `Customer` (`name`, `email`, `phone`, `company`, `plan`, `tags`, `notes`, `createdBy`).
- `customers/customer.controller.js`: CRUD handlers plus case-insensitive regex search, plan filtering, sorting, and pagination.
- `customers/customer.routes.js`: Express routes for `/api/v1/customers` (admin/agent; DELETE is admin-only).
- `customers/report.controller.js`: Streams tickets as CSV via MongoDB cursor + `Transform` stream, computes `$group` aggregations, and streams `logs/app.log` tail.
- `customers/report.routes.js`: Admin-only routes for `/api/v1/reports/*`.
- `customers/index.js`: Exports `customer.routes.js` for mounting in `core/app.js`.

## How It Talks to Other Folders
- Uses `middleware/` (`authenticate`, `authorizeRoles`, `validate`, `asyncHandler`, `ApiError`) and `core/logger.js`.
- `customer.model.js` is imported by `tickets/ticket.controller.js` and `core/seed.js`.
- `report.controller.js` queries `tickets/ticket.model.js` and reads `logs/app.log`.

## 10 Viva Questions & Model Answers
1. **How does search work in `GET /api/v1/customers?search=...`?**
   We build a case-insensitive `RegExp(search, 'i')` and match it against `name`, `email`, or `company` using MongoDB's `$or` operator.
2. **How is pagination implemented?**
   Using `skip = (page - 1) * limit` and `.limit(limit)` alongside `countDocuments(filter)` to return `totalPages` in `meta`.
3. **Why do we use a MongoDB cursor and `Transform` stream for `/reports/tickets.csv`?**
   Loading 100,000 tickets into RAM at once could crash Node.js. Streaming processes one ticket at a time with constant low memory.
4. **What does `res.setHeader('Content-Disposition', 'attachment; filename="tickets-report.csv"')` do?**
   It tells the browser or Postman to download the response as a `.csv` file instead of displaying it as plain text.
5. **How does `GET /reports/summary` calculate counts?**
   It runs parallel `Ticket.aggregate([{ $group: { _id: '$field', count: { $sum: 1 } } }])` queries for `status`, `priority`, `category`, and `sentiment`.
6. **How does `GET /reports/logs` avoid reading a huge log file into memory?**
   It checks `fs.statSync(logPath).size` and uses `fs.createReadStream(logPath, { start })` to stream only the last 16KB.
7. **Who is allowed to delete a customer (`DELETE /customers/:id`)?**
   Only `admin` users, enforced by `authorizeRoles('admin')`. Agents can create, read, and update, but not delete.
8. **What happens if someone creates two customers with the same email?**
   `email` has `unique: true` in Mongoose, so MongoDB throws code `11000`, which `error.middleware.js` turns into `409 Conflict`.
9. **Why do we whitelist `allowedFields` in `updateCustomer`?**
   To prevent mass-assignment attacks where a user sends fields like `createdBy` or `__v` in the `PUT` body.
10. **What are the valid values for a customer's `plan`?**
    `'free'`, `'pro'`, or `'enterprise'` (default `'free'`), enforced by both `express-validator` and Mongoose `enum`.
