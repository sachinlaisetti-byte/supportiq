# Request Flow in SupportIQ

## 1. Authentication & Protected Route Flow
```mermaid
sequenceDiagram
    participant Client as Postman / Client
    participant App as core/app.js
    participant Auth as auth/auth.routes.js
    participant MW as middleware/auth & role
    participant Ctrl as Controller
    participant DB as MongoDB Atlas

    Client->>App: POST /api/v1/auth/login
    App->>Auth: loginLimiter -> validate
    Auth->>DB: User.findOne().select('+password')
    DB-->>Auth: User doc
    Auth-->>Client: 200 OK { token, user }

    Client->>App: GET /api/v1/tickets (Bearer token)
    App->>MW: authenticate (jwt.verify -> req.user)
    MW->>MW: authorizeRoles('admin', 'agent')
    MW->>Ctrl: getTickets(req, res)
    Ctrl->>DB: Ticket.find(filter)
    DB-->>Ctrl: Tickets[]
    Ctrl-->>Client: 200 OK { success: true, data, meta }
```

## 2. Ticket Creation + Local ML Pipeline Flow
```mermaid
flowchart TD
    A[POST /api/v1/tickets] --> B[authenticate -> req.user]
    B --> C{Role?}
    C -->|customer| D[Auto-link req.user.linkedCustomer]
    C -->|admin/agent| E[Validate body.customer ID]
    D --> F[aiEngine.analyzeTicket]
    E --> F
    F --> G[tokenizer.js: clean + stop words + stem]
    G --> H[naiveBayes.js: category + confidence]
    G --> I[sentiment.js: lexicon + negation + intensifiers]
    H & I --> J[priority.js: urgent/high/medium/low]
    G --> K[summarizer.js: top TF-IDF sentence <= 150 chars]
    H --> L[replyEngine.js: cosine similarity template + name]
    F --> M[findSimilarTickets: top 3 with similarity > 0.3]
    M --> N[Save Ticket to MongoDB]
    N --> O[201 Created with AI fields]
```
