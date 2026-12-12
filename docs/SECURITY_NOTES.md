# Security Notes — SupportIQ

1. **Password Hashing**: `bcryptjs` with 10 salt rounds in `User.pre('save')`. `password` has `select: false` so it is never leaked in API responses.
2. **Custom JWT Auth**: Signed with `JWT_SECRET` from `.env`, expires in `1d`. Verified in `middleware/auth.middleware.js`, which also rejects deactivated (`isActive: false`) users.
3. **Role-Based Access Control (RBAC)**:
   - `POST /auth/register` forces `role: 'customer'` (prevents privilege escalation).
   - `authorizeRoles(...roles)` enforces `admin`, `agent`, and `customer` permissions.
   - Customers can only view/reply/attach files to their own tickets.
4. **HTTP & Input Hardening**:
   - `helmet()` sets secure HTTP headers.
   - `cors()` controls cross-origin access.
   - `express.json({ limit: '10kb' })` prevents large-payload DoS.
   - `loginLimiter` restricts `/auth/login` to 10 attempts per 15 minutes per IP.
   - `express-validator` validates all inputs and returns `422` on failure.
5. **File Upload Safety**: `multer` restricts attachments to `.jpg`, `.jpeg`, `.png`, `.pdf`, `.txt` and max `2MB`.
