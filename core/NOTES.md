# Core Module (`core/`) — Owner: M1 (Name1)

## Purpose
The `core/` folder is the backbone of SupportIQ. It loads and validates environment variables, connects to MongoDB Atlas, configures the Express app with security middleware and all API routers, logs events to disk, and seeds initial demo data.

## Files
- `core/server.js`: Entry point that connects to MongoDB, ensures the local ML model is trained (`ai/model.json`), and starts the HTTP server.
- `core/app.js`: Creates the Express app, applies global middleware (`helmet`, `cors`, `morgan`, `express.json`), mounts all `/api/v1` routers, and attaches 404/error handlers.
- `core/db.js`: Connects to MongoDB Atlas via Mongoose with `try/catch` and exits on failure.
- `core/env.js`: Loads `.env` using `dotenv` and fails fast if any required variable (`PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `NODE_ENV`) is missing.
- `core/logger.js`: Writes timestamped `INFO`, `WARN`, and `ERROR` logs to `logs/app.log` and `logs/error.log` using `fs.appendFile`.
- `core/seed.js`: Populates MongoDB with 3 demo users (admin, agent, customer), 5 customers, and 8 AI-analyzed tickets.

## How It Talks to Other Folders
- `core/app.js` imports routers from `auth/`, `customers/`, `tickets/`, and `ai/`, plus error handlers from `middleware/`.
- `core/server.js` calls `ai/aiEngine.js` to auto-train `ai/model.json` if missing.
- `core/logger.js` and `core/env.js` are imported by `auth/`, `middleware/`, `customers/`, `tickets/`, and `ai/`.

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
