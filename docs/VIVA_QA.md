# SupportIQ — Combined Viva Q&A (All 6 Members)

---

## Core Module (`core/`) — Owner: M1 (Name1)

## 10 Viva Questions & Model Answers
1. **Why do we validate environment variables in `core/env.js` at startup?**
   To fail fast! If `MONGO_URI` or `JWT_SECRET` is missing, the app exits immediately instead of crashing later during a user request.
2. **What is the difference between `core/app.js` and `core/server.js`?**
   `app.js` configures Express routes and middleware, while `server.js` connects to the database, loads the AI model, and starts listening on a port. Separating them makes testing easier.
3. **Why does `core/db.js` use `async/await` with `try/catch`?**
   `mongoose.connect()` returns a Promise. Using `async/await` with `try/catch` lets us catch connection errors cleanly and exit the process.
4. **Why do we use `fs.appendFile` in `core/logger.js` instead of `fs.writeFile`?**
   `fs.writeFile` overwrites the entire file every time, whereas `fs.appendFile` adds new log lines to the end without erasing previous logs.
5. **What does `express.json({ limit: '10kb' })` do in `core/app.js`?**
   It parses incoming JSON request bodies and rejects payloads larger than 10KB to protect against denial-of-service attacks.
6. **Why must `notFoundHandler` and `errorHandler` be mounted at the very end of `core/app.js`?**
   Express runs middleware in order. If they were mounted first, every request would hit 404 before reaching any route.
7. **What is `morgan('dev')` used for?**
   It logs every incoming HTTP request (method, URL, status code, response time) to the console during development.
8. **Why is `.env` in `.gitignore` while `.env.example` is committed?**
   `.env` contains real secrets like `MONGO_URI` and `JWT_SECRET`, which must never be pushed to GitHub. `.env.example` shows teammates what variables they need.
9. **What happens if `ai/model.json` is deleted before starting the server?**
   `core/server.js` calls `aiEngine.ensureModelLoaded()`, which automatically runs `trainModel()` and generates `ai/model.json` before the server starts listening.
10. **Why is the project split into 6 feature folders instead of putting everything in one file?**
    Each team member owns one self-contained folder, which prevents merge conflicts, improves readability, and makes each module easy to explain and test.

---

## Auth Module (`auth/`) — Owner: M2 (Name2)

## 10 Viva Questions & Model Answers
1. **Why do we set `select: false` on the `password` field in `User`?**
   So Mongoose never accidentally returns the hashed password in `GET` queries unless we explicitly ask for it with `.select('+password')` during login.
2. **How does `bcryptjs` protect passwords?**
   It hashes passwords with a random salt (10 rounds) before saving to MongoDB, making it computationally infeasible to reverse-engineer the original password.
3. **Why is `role` forced to `'customer'` in `POST /auth/register`?**
   To prevent privilege escalation—otherwise any user could send `"role": "admin"` in the signup body and gain full admin access.
4. **What is inside our JWT payload and why?**
   Only `{ id, role }`. We keep it small and never put sensitive data like passwords in the JWT because JWTs are base64-encoded, not encrypted.
5. **How does `comparePassword()` work during login?**
   It uses `bcrypt.compare(plainText, hashedPassword)`, which hashes the candidate password with the stored salt and compares them safely.
6. **What happens if an inactive user tries to log in or use a valid JWT?**
   Both `login` and `auth.middleware.js` check `user.isActive` and reject inactive accounts with a `403 Forbidden` error.
7. **Who can call `POST /api/v1/auth/create-agent`?**
   Only an authenticated user with `role === 'admin'`, enforced by `authenticate` and `authorizeRoles('admin')`.
8. **Why do we apply `loginLimiter` to `POST /auth/login`?**
   To block brute-force password guessing by limiting each IP to 10 login attempts per 15 minutes.
9. **How does `PUT /auth/change-password` verify the user?**
   It requires a valid JWT (`authenticate`) and checks that `currentPassword` matches the stored hash before saving `newPassword` (which triggers the `pre('save')` hash hook).
10. **Why did we build custom auth instead of using Passport or Firebase?**
    Custom JWT + bcrypt auth is lightweight, has zero external dependencies, works 100% offline, and lets us understand every line of the security flow.

---

## Middleware Module (`middleware/`) — Owner: M3 (Name3)

## 10 Viva Questions & Model Answers
1. **What is Express middleware?**
   A function with `(req, res, next)` that runs between receiving a request and sending a response, able to inspect/modify `req` or end the request early.
2. **Why do we use `asyncHandler` instead of writing `try/catch` in every controller?**
   It eliminates repetitive `try/catch` boilerplate and guarantees any `await` error is forwarded to `errorHandler`.
3. **What is the difference between `401 Unauthorized` and `403 Forbidden`?**
   `401` means the user is not authenticated (missing or invalid token). `403` means the user is authenticated, but their role lacks permission.
4. **How does `error.middleware.js` handle duplicate emails in MongoDB?**
   MongoDB throws error code `11000`. Our `errorHandler` catches `err.code === 11000` and returns `409 Conflict` with a clean message.
5. **What does `validate.middleware.js` return when input is invalid?**
   `422 Unprocessable Entity` with `{ success: false, message: 'Validation failed', errors: [...] }`.
6. **How does `CastError` happen and how do we handle it?**
   When someone passes an invalid MongoDB ObjectId in the URL (e.g., `/tickets/123`), Mongoose throws `CastError`, which we convert to `400 Bad Request`.
7. **Why do we use `ApiError` instead of `new Error()`?**
   Standard `Error` has no `statusCode` property. `ApiError` lets controllers throw `new ApiError(404, 'Not found')` cleanly.
8. **How does `rateLimiter.js` prevent brute-force login attacks?**
   It tracks requests per IP over a 15-minute window and blocks further attempts with `429 Too Many Requests` after 10 tries.
9. **What is the standard JSON response shape for errors in SupportIQ?**
   `{ success: false, message: "...", errors?: [...] }`.
10. **How do Postman Tests scripts automate API verification?**
    They run JavaScript assertions after each response (e.g., `pm.response.to.have.status(200)`) and save `token`, `customerId`, and `ticketId` into environment variables.

---

## Customers & Reports Module (`customers/`) — Owner: M4 (Name4)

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

---

## Tickets Module (`tickets/`) — Owner: M5 (Name5)

## 10 Viva Questions & Model Answers
1. **What happens automatically when `POST /api/v1/tickets` is called?**
   The controller calls `aiEngine.analyzeTicket()` and `aiEngine.findSimilarTickets()`, then saves the predicted category, priority, sentiment, summary, suggested reply, confidence, and similar ticket IDs.
2. **How does ticket creation work for a `customer` role vs an `agent`/`admin`?**
   An agent/admin passes `customer` ID in the body. A `customer` user is automatically linked to their own `Customer` record via `req.user.linkedCustomer`.
3. **How do we prevent customers from reading other customers' tickets?**
   In `getTicketById`, `addReply`, `getReplies`, and `uploadAttachment`, we check `ticket.customer.toString() === req.user.linkedCustomer.toString()` and throw `403` if it doesn't match.
4. **What are the valid ticket status transitions?**
   `open -> in_progress -> resolved -> closed`, plus reopening `resolved -> in_progress`. Any other transition returns `400 Bad Request`.
5. **How does `GET /tickets/my` work?**
   It filters `Ticket.find({ customer: req.user.linkedCustomer })` so customers only see their own tickets.
6. **What file types and size limits are enforced by `upload.middleware.js`?**
   Only `.jpg`, `.jpeg`, `.png`, `.pdf`, and `.txt` files up to `2MB` (`2 * 1024 * 1024` bytes) are allowed.
7. **Where are uploaded attachments stored?**
   In the `uploads/` folder on disk, and the relative path (e.g., `uploads/ticket-...png`) is saved in `ticket.attachment`.
8. **What does `POST /tickets/:id/reanalyze` do?**
   It re-runs `aiEngine.analyzeTicket()` on the ticket's subject and message and updates its AI fields in MongoDB.
9. **Who can assign a ticket to an agent (`PATCH /tickets/:id/assign`)?**
   Only `admin` users, enforced by `authorizeRoles('admin')`.
10. **What is `isAiDraft` in `reply.model.js`?**
    A boolean flag indicating whether the agent's reply was based on the AI-suggested reply template.

---

## Local AI Engine (`ai/`) — Owner: M6 (Name6)

## 10 Viva Questions & Model Answers
1. **Why did we build our own ML engine instead of calling ChatGPT or Gemini?**
   To guarantee 100% offline execution, zero API costs, zero rate limits, full data privacy, and sub-5ms response times.
2. **How does Multinomial Naive Bayes classify a ticket?**
   It calculates `log(P(category)) + sum(log(P(word | category)))` for each category and picks the highest score.
3. **What is Laplace smoothing (+1) and why do we need it?**
   If a word in a new ticket never appeared in training for a category, its probability would be 0, wiping out the whole product. Adding `+1` prevents zero probabilities.
4. **Why do we use log probabilities instead of multiplying probabilities directly?**
   Multiplying many small probabilities (like `0.001 * 0.002 * ...`) causes floating-point underflow to `0`. Adding logs avoids underflow.
5. **How is the confidence score (0 to 1) calculated?**
   We apply softmax normalization to the log scores across all 6 categories; the highest probability is returned as `confidence`.
6. **How does TF-IDF work?**
   TF measures how often a word appears in a document; IDF down-weights common words and boosts rare, informative words.
7. **How does `findSimilarTickets` find related past tickets?**
   It converts the new ticket and past tickets into TF-IDF vectors, computes Cosine Similarity, and returns the top 3 with similarity `> 0.3`.
8. **How does `sentiment.js` handle phrases like "not good"?**
   It checks the 1-2 words before a sentiment word; if a negation word (`not`, `never`) is found, it flips the score's sign.
9. **What happens if `ai/model.json` is missing when the server starts?**
   `aiEngine.ensureModelLoaded()` automatically runs `trainModel()` to generate `model.json` before the server accepts requests.
10. **What is our model's measured test accuracy?**
    **91.49%** (43/47) on a reproducible 80/20 split of 234 hand-written training examples across 6 categories.

