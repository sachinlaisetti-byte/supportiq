# Tickets Module (`tickets/`) — Owner: M5 (Name5)

## Purpose
The `tickets/` folder manages the core support ticket lifecycle: creating tickets (automatically calling the local AI engine), filtering/searching, enforcing status transitions, assigning agents, handling replies, and uploading file attachments.

## Files
- `tickets/ticket.model.js`: Mongoose schema for `Ticket` including AI fields (`category`, `priority`, `sentiment`, `aiSummary`, `aiSuggestedReply`, `aiConfidence`, `aiSource`, `similarTickets`).
- `tickets/reply.model.js`: Mongoose schema for `Reply` (`ticket`, `author`, `message`, `isAiDraft`).
- `tickets/ticket.controller.js`: Ticket CRUD, customer auto-linking, AI analysis on create, status transition state machine, assignment, and re-analysis.
- `tickets/reply.controller.js`: `addReply` and `getReplies` with customer ownership checks.
- `tickets/upload.middleware.js`: `multer` disk storage config allowing `jpg`, `png`, `pdf`, `txt` up to `2MB`.
- `tickets/upload.controller.js`: Saves uploaded file path to `ticket.attachment`.
- `tickets/ticket.routes.js`: Defines all `/api/v1/tickets/*` routes including replies and attachments.
- `tickets/index.js`: Exports `ticket.routes.js` for mounting in `core/app.js`.

## How It Talks to Other Folders
- Calls `ai/aiEngine.js` (`analyzeTicket` and `findSimilarTickets`) on ticket creation and re-analysis.
- Imports `customers/customer.model.js` and `auth/user.model.js` for linking/assignment.
- Uses `middleware/` and `core/logger.js`.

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
