# Auth Module (`auth/`) — Owner: M2 (Name2)

## Purpose
The `auth/` folder handles 100% custom authentication using `bcryptjs` and `jsonwebtoken` (no Passport, Auth0, or Firebase). It manages user registration, login, profile fetching, admin-only agent creation, and password changes.

## Files
- `auth/user.model.js`: Mongoose User schema with `name`, `email`, `password` (`select: false`), `role`, `linkedCustomer`, `isActive`, `pre('save')` bcrypt hashing, and `comparePassword()`.
- `auth/generateToken.js`: Signs a JWT containing `{ id, role }` using `JWT_SECRET` and `JWT_EXPIRES_IN` from `core/env.js`.
- `auth/auth.controller.js`: Implements `register`, `login`, `getMe`, `createAgent`, and `changePassword`.
- `auth/auth.routes.js`: Defines `/api/v1/auth/*` routes with `express-validator` rules, `loginLimiter`, `authenticate`, and `authorizeRoles('admin')`.
- `auth/index.js`: Exports `auth.routes.js` for mounting in `core/app.js`.

## How It Talks to Other Folders
- Uses `core/env.js` for JWT secrets and `core/logger.js` for audit logs.
- Uses `middleware/` (`asyncHandler`, `ApiError`, `authenticate`, `authorizeRoles`, `validate`, `loginLimiter`).
- `auth/user.model.js` is imported by `middleware/auth.middleware.js` and `tickets/ticket.controller.js`.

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
