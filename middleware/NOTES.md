# Middleware Module (`middleware/`) — Owner: M3 (Name3)

## Purpose
The `middleware/` folder provides reusable Express middleware for authentication, role-based access control (RBAC), request validation, rate limiting, async error catching, and centralized error formatting, plus the Postman test suite.

## Files
- `middleware/auth.middleware.js`: Verifies `Authorization: Bearer <token>` JWT, loads the user from MongoDB, and attaches `req.user`.
- `middleware/role.middleware.js`: `authorizeRoles(...roles)` middleware that returns `403` if `req.user.role` is not allowed.
- `middleware/validate.middleware.js`: Checks `express-validator` results and passes a `422` `ApiError` if validation fails.
- `middleware/error.middleware.js`: `notFoundHandler` (404) and `errorHandler` (handles `ValidationError`, duplicate key `11000` -> 409, `CastError`, JWT errors, Multer errors).
- `middleware/rateLimiter.js`: `loginLimiter` allowing max 10 requests per 15 minutes on `/auth/login`.
- `middleware/asyncHandler.js`: Wraps async controllers so rejected promises automatically go to `next(err)`.
- `middleware/ApiError.js`: Custom `Error` subclass carrying `statusCode` and `errors`.
- `middleware/postman/`: Contains `SupportIQ.postman_collection.json` and `SupportIQ.postman_environment.json`.

## How It Talks to Other Folders
- Imported by `auth/`, `customers/`, `tickets/`, `ai/`, and `core/app.js`.
- `auth.middleware.js` reads `core/env.js` and `auth/user.model.js`.
- `error.middleware.js` logs 500+ errors to `core/logger.js`.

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
