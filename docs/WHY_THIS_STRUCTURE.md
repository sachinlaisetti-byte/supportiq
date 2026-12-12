# Why This Structure? (6-Folder Feature Architecture)

SupportIQ is organized into **6 self-contained feature folders**, one per team member:

| Member | Folder | Responsibility |
|---|---|---|
| M1 (Name1) | `core/` | Server startup, Express app, MongoDB connection, env validation, file logger, seed |
| M2 (Name2) | `auth/` | Custom JWT + bcrypt authentication, registration, login, agent creation |
| M3 (Name3) | `middleware/` | Auth, RBAC, validation, rate limiting, central error handling, Postman suite |
| M4 (Name4) | `customers/` | Customer CRUD (search/sort/pagination) + admin CSV/summary/log streams |
| M5 (Name5) | `tickets/` | Ticket lifecycle, status state machine, replies, Multer file uploads |
| M6 (Name6) | `ai/` | 100% offline ML engine (Naive Bayes, TF-IDF, sentiment, priority, summarizer, replies) |

## Benefits
1. **Zero Merge Conflicts**: Each member works in their own folder.
2. **Clear Ownership**: Every folder has an `index.js` entry point and a `NOTES.md` guide.
3. **Easy Viva Defense**: Any member can explain their folder's files, inputs, and outputs independently.
4. **Clean Dependency Rules**: Shared utilities live in `middleware/` and `core/logger.js`; business modules stay decoupled.
