# High-Level Design (HLD)
## Multi-Tenant Task Board System

**Version:** 1.0  
**Date:** April 5, 2026  
**Author:** Lead Full Stack Developer

---

## 1. System Overview

### What We Are Building
A production-grade, multi-tenant task management system that enables teams to organize and track work through a Kanban-style interface. The system prioritizes **tenant isolation**, **type safety**, and **clean architecture** over feature completeness.

### Why This Architecture

#### Multi-Tenancy First
- Every resource (task, user context) carries explicit tenant scope
- Tenant context is attached at the API middleware layer, making isolation enforcement **mandatory**, not optional
- This prevents the common mistake of filtering tenants only in queries (easily bypassed by a malicious client or bug)

#### Monorepo with Shared Contracts
- Frontend and backend share a single source of truth for types, schemas, and API contracts
- No serialization mismatches between client expectations and server responses
- Compile-time guarantees that API contract changes break both client and server simultaneously

#### SvelteKit + Node.js + Drizzle
- **SvelteKit**: Server-side rendering + API routes in a single codebase; simplifies deployment for the task board use case
- **Node.js + Express**: Lean, familiar foundation; Bun + Bun.serve rejected due to ecosystem maturity concerns (optional but risky for time-constrained delivery)
- **Drizzle**: Type-safe query building with compile-time SQL validation; Prisma rejected because its abstraction hides schema evolution details needed for production understanding

#### PostgreSQL
- ACID transactions guarantee consistency in multi-tenant scenarios
- Mature, stable, widely adopted in production systems

---

## 2. Application and Package Boundaries

### Root Structure
```
taskboard/
├── apps/
│   ├── web/          # SvelteKit frontend + API routes (some BFFs may live here)
│   └── api/          # Optional: Standalone Express API (if decoupling desired later)
├── packages/
│   └── core/         # Shared types, schemas, utilities, API contracts
├── docs/             # HLD, LLD, design rationale
└── package.json      # Turborepo root (workspace configuration)
```

### Why This Boundary?

**packages/core** is the **contract authority**:
- **Shared TypeScript Interfaces**: `ApiResponse<T>`, `ApiError`, pagination, auth tokens
- **Domain Models**: `User`, `Task`, `Tenant`, `TaskStatus`
- **Zod Schemas**: Request/response validation rules (consumed by both client and server)
- **API Contract Interfaces**: `POST /auth/register` expects `RegisterRequest`, returns `AuthResponse`
- **Utilities**: JWT encoding/decoding, ID generators, date formatters, error normalizers

Both `apps/web` and `apps/api` **import** from `packages/core` but **never** define their own duplicate types.

**apps/web** (SvelteKit):
- UI components and routing
- SvelteKit server routes for BFF-style business logic (e.g., token refresh, complex aggregations)
- Client-side state management (SvelteKit stores)
- Fetch layer that consumes API contracts from `packages/core`

**apps/api** (Express, if needed):
- RESTful endpoints for task CRUD, authentication
- Middleware for JWT verification, tenant context injection
- Service layer for business logic
- Database access via Drizzle

---

## 3. Data Flow

### Request Flow: Create a Task

```
Browser (SvelteKit)
  ↓
  POST /api/tasks (SvelteKit server route or direct to apps/api)
  {
    title: "Build auth",
    description: "Implement JWT",
    assigneeId: "user-456"
  }
  ↓
  [JWT Middleware]
  - Validates token
  - Attaches user context: { userId, tenantId }
  ↓
  [Tenant Isolation Middleware]
  - Verifies token.tenantId matches authenticated user's tenantId
  ↓
  TaskController/Handler
  ↓
  TaskService (business logic)
  - Validates title, description are not empty
  - Generates task ID
  - Ensures assigneeId belongs to same tenant
  ↓
  Drizzle ORM
  - INSERT INTO tasks (id, tenantId, title, description, status, createdAt, ...)
  ↓
  PostgreSQL
  ↓
  Response: { id, tenantId, title, description, status: "todo", createdAt, ... }
  ↓
  Browser (handle in store, update optimistic UI)
```

### Tenant Context Enforcement

```
API Middleware Chain:
1. AuthMiddleware: Validates JWT → extracts userId, tenantId
2. TenantMiddleware: Attaches { tenantId, userId } to request context
3. Route Handler: ALL queries are scoped to context.tenantId
   - SELECT * FROM tasks WHERE tenantId = $1 AND id = $2
   - Cannot modify tenantId in query (immutable in context)
```

A user from **Tenant A** cannot read **Tenant B**'s tasks because:
- The JWT contains Tenant A's ID
- TenantMiddleware enforces context.tenantId = Tenant A
- Every query is WHERE tenantId = context.tenantId
- Tenant B's tasks exist only in the database; the query will never return them

---

## 4. Technology Choices & Rationale

### Frontend: SvelteKit (Chosen)

**Why SvelteKit?**
- Server-side rendering without boilerplate (ships less JS to browser)
- API routes live in `src/routes/api/` — easier than separate backend repo for small teams
- Svelte's reactivity model requires less state management ceremony than React
- Built-in form handling and server-side validation

**Alternatives Considered:**
- **Next.js**: Rejected — adds unnecessary complexity for a task board; Vercel's paid tier required for scaling; Svelte's simplicity preferred
- **Plain HTML + Webpack**: Rejected — reinventing SPA framework; SvelteKit already exists

### Backend: Node.js + Express (Chosen)

**Why Node + Express?**
- Lightweight, unopinionated framework
- Mature middleware ecosystem
- Aligns with JavaScript/TypeScript across stack
- Fast to prototype

**Why NOT Bun + Bun.serve?**
- Bun runtime is still evolving (v1.0 released mid-2024, ecosystem volatility)
- Fewer third-party integrations (e.g., Drizzle, JWT libraries have less battle-hardening on Bun)
- Risk of hitting Bun-specific bugs under time pressure
- Would justify choice if we needed raw performance; task board doesn't

### ORM: Drizzle (Chosen)

**Why Drizzle?**
- SQL-first philosophy; generated types from schema
- No runtime queries are "magic" — we see the SQL
- Compile-time safety: misspelled column names caught during build, not production runtime
- Migrations are explicit SQL files (version control + code review friendly)
- Lightweight (no code generator daemon unlike some ORMs)

**Why NOT Prisma?**
- Prisma abstracts schema evolution; harder to reason about migration complexity
- Client bundling adds bloat if frontend needs it (Drizzle is backend-only, cleaner)
- Prisma migrations are opaque until runtime
- Rejected for this production-critical assignment

### Database: PostgreSQL (Chosen)

**Why PostgreSQL?**
- ACID + MVCC = reliable multi-tenant isolation
- Mature, proven at scale (proven at millions of transactions/sec)
- JSON support for future schema flexibility
- Migrations are version-controlled SQL files

**Alternatives:** MySQL (less feature-rich for multi-tenant), SQLite (not suitable for multi-user, multi-tenant workloads)

### Shared Contracts: Zod (Chosen)

**Why Zod?**
- Runtime + compile-time schema validation
- Infers TypeScript types from schemas (single source of truth)
- Lightweight (no build step like GraphQL Code Gen)
- Chains validation rules naturally

---

## 5. Trade-offs & Future Improvements

### Decisions & Their Costs

| Decision | Trade-off | Reasoning |
|----------|-----------|-----------|
| **Token in Header (JWT)** | No automatic refresh; requires explicit client handling | Simpler to reason about; multi-tab logout is intentional |
| **REST API** | No type-safe querying (unlike GraphQL); clients may request too much/too little | REST is stateless, easier to scale; GraphQL adds query complexity not needed for task board |
| **SvelteKit API routes only** | No separate backend service; if frontend scales separately, needs refactor | Task board use case: frontend and API scale together; can deploy as one unit |
| **Drizzle migrations as SQL** | Manual foreign key management; no auto-migration | More control, audit trail, easier to reason about schema state |
| **Optimistic UI** | Must handle revert on failure; adds client-side complexity | Better UX for drag-and-drop; cost is manageable within deadline |

### Known Limitations & Future Improvements

**Given More Time:**

1. **Observability**: Implement OpenTelemetry spans for request tracing
   - Trace: User registers → Email verification → First login
   - Span: Database query time, JWT encoding time
   - Export to Jaeger for visualization

2. **Refresh Token Rotation**: Implement rotating refresh tokens + secure HTTP-only cookies
   - Current design: Single JWT in localStorage (acceptable for internal tools, not ideal for banking)
   - Improvement: Refresh token with short-lived access token rotation

3. **Batch API Endpoints**: Allow updating multiple tasks in one request
   - Current: Each drag-and-drop = one API call
   - Improvement: Batch update task statuses to reduce network round trips

4. **Caching**: Redis for task list cache
   - Current: Every task view hits the database
   - Improvement: Cache task list per tenant; invalidate on create/update/delete

5. **Audit Logging**: Track all mutations (who, what, when)
   - Current: No audit trail
   - Improvement: Audit table + querying tenant activity history

6. **Email Notifications**: Notify assignees when tasks change
   - Out of scope for MVP

7. **Full-Text Search**: Search tasks by title/description
   - PostgreSQL full-text search or Elasticsearch

8. **Tests**: Unit + integration tests
   - Out of scope, noted in assignment

---

## 6. Conclusion

This architecture prioritizes:
1. **Type Safety**: Shared contracts prevent runtime surprises
2. **Tenant Isolation**: Enforced at middleware, not UI filter
3. **Clean Architecture**: Services, controllers, UI dumb components
4. **Production Readiness**: PostgreSQL, migrations, explicit error handling

The design can scale from a small team using the system to multiple tenants by changing connection pooling and database backup strategies, not the architecture.
