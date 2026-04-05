# Low-Level Design (LLD)
## Multi-Tenant Task Board System

**Version:** 1.0  
**Date:** April 5, 2026

---

## 1. Monorepo Workspace Structure

```
taskboard/
├── apps/
│   ├── web/                          # SvelteKit frontend + BFF routes
│   │   ├── src/
│   │   │   ├── routes/
│   │   │   │   ├── +page.svelte      # Landing page
│   │   │   │   ├── (auth)/
│   │   │   │   │   ├── register/
│   │   │   │   │   │   ├── +page.svelte
│   │   │   │   │   │   └── +page.server.ts (form handler)
│   │   │   │   │   └── login/
│   │   │   │   │       ├── +page.svelte
│   │   │   │   │       └── +page.server.ts (form handler)
│   │   │   │   ├── (app)/
│   │   │   │   │   ├── +layout.svelte (auth guard)
│   │   │   │   │   ├── dashboard/
│   │   │   │   │   │   ├── +page.svelte (task board)
│   │   │   │   │   │   └── +page.server.ts (fetch tasks)
│   │   │   │   │   └── tasks/
│   │   │   │   │       └── [id]/
│   │   │   │   │           ├── +page.svelte (detail/edit)
│   │   │   │   │           └── +page.server.ts
│   │   │   │   └── api/
│   │   │   │       ├── auth/
│   │   │   │       │   ├── register/
│   │   │   │       │   │   └── +server.ts (POST /api/auth/register)
│   │   │   │       │   └── login/
│   │   │   │       │       └── +server.ts (POST /api/auth/login)
│   │   │   │       ├── tasks/
│   │   │   │       │   └── +server.ts
│   │   │   │       │       (GET /api/tasks, POST /api/tasks, etc.)
│   │   │   │       └── middleware.ts (auth guard for API routes)
│   │   │   ├── lib/
│   │   │   │   ├── stores/
│   │   │   │   │   ├── auth.ts (user, token, login/logout)
│   │   │   │   │   └── tasks.ts (task list, selected task)
│   │   │   │   ├── api/
│   │   │   │   │   ├── client.ts (fetch wrapper with auth header + error handling)
│   │   │   │   │   ├── auth.ts (register, login methods)
│   │   │   │   │   └── tasks.ts (CRUD methods)
│   │   │   │   └── components/
│   │   │   │       ├── TaskBoard.svelte (Kanban board)
│   │   │   │       ├── TaskColumn.svelte (single column)
│   │   │   │       ├── TaskCard.svelte (draggable card)
│   │   │   │       └── TaskDetailModal.svelte (detail + edit)
│   │   │   ├── app.html
│   │   │   └── app.css
│   │   ├── package.json (depends on: packages/core)
│   │   ├── svelte.config.js
│   │   └── tsconfig.json
│   │
│   └── api/                          # Optional: Standalone Express API (future)
│       ├── src/
│       │   ├── index.ts (Express app setup)
│       │   ├── middleware/
│       │   │   ├── auth.ts (JWT verify)
│       │   │   └── tenant.ts (tenant context)
│       │   ├── features/
│       │   │   ├── auth/
│       │   │   │   ├── auth.routes.ts
│       │   │   │   ├── auth.controller.ts
│       │   │   │   └── auth.service.ts
│       │   │   └── tasks/
│       │   │       ├── tasks.routes.ts
│       │   │       ├── tasks.controller.ts
│       │   │       └── tasks.service.ts
│       │   └── database/
│       │       ├── db.ts (Drizzle connection)
│       │       ├── schema.ts (table definitions)
│       │       └── migrations/
│       │           └── 001_init.sql
│       ├── package.json (depends on: packages/core)
│       ├── .env (database URL, JWT secret)
│       └── tsconfig.json
│
├── packages/
│   └── core/
│       ├── src/
│       │   ├── index.ts (main export)
│       │   ├── types/
│       │   │   ├── index.ts
│       │   │   ├── api.ts (ApiResponse, ApiError)
│       │   │   ├── auth.ts (User, Tenant, AuthToken)
│       │   │   └── tasks.ts (Task, TaskStatus)
│       │   ├── schemas/
│       │   │   ├── index.ts
│       │   │   ├── auth.ts (RegisterRequest, LoginRequest, etc.)
│       │   │   └── tasks.ts (CreateTaskRequest, UpdateTaskRequest, etc.)
│       │   ├── api-contracts/
│       │   │   ├── index.ts
│       │   │   ├── auth.ts (interface AuthApi { register: (req) => Promise<AuthResponse> })
│       │   │   └── tasks.ts (interface TasksApi { ... })
│       │   └── utils/
│       │       ├── index.ts
│       │       ├── jwt.ts (signToken, verifyToken)
│       │       ├── id-generator.ts (nanoid wrapper)
│       │       ├── date.ts (formatDate, parseDate)
│       │       └── error.ts (error normalization)
│       ├── package.json
│       ├── tsconfig.json
│       └── dist/ (compiled output)
│
├── docs/
│   ├── HLD.md (this file's counterpart)
│   └── LLD.md (this file)
│
├── package.json (root workspace)
├── pnpm-workspace.yaml (or .npmrc for workspace setup)
├── tsconfig.json (root, extended by all packages)
├── eslintrc.json (root, enforced across workspace)
├── .prettierrc (root)
├── .env.example
├── README.md
├── DECISIONS.md (LLM disclosure, architectural reasoning, error examples)
└── .gitignore
```

### Directory Rationale

- **apps/web**: SvelteKit frontend as primary delivery; API routes serve this app + any mobile clients later
- **apps/api**: Stubbed but not fully implemented; can extract if scaling requires separate backend service
- **packages/core**: Every export is **vetted** before use; prevents package sprawl
- **features**: Auth and Tasks are self-contained; easy to locate, test, refactor, or deprecate
- **middleware**: Centralized tenant/auth logic; applied to every request

---

## 2. Database Schema

### Entity-Relationship Diagram

```
┌─────────────┐         ┌──────────┐         ┌─────────────┐
│   Tenant    │         │  User    │         │   Task      │
├─────────────┤         ├──────────┤         ├─────────────┤
│ id (PK)     │◄────┐   │ id (PK)  │◄────┐   │ id (PK)     │
│ name        │     └───│tenantId  │     └───│tenantId(FK) │
│ createdAt   │         │email     │         │title        │
│             │         │password  │         │description  │
│             │         │createdAt │         │status       │
│             │         │          │         │assigneeId   │
│             │         │          │         │createdAt    │
│             │         │          │         │updatedAt    │
└─────────────┘         └──────────┘         └─────────────┘
(1:N)                    (1:N)                 (1:N)
```

### SQL Schema Definition

```sql
-- Tenant: Organization/workspace isolation
CREATE TABLE tenants (
    id TEXT PRIMARY KEY,                   -- nanoid
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT tenants_name_unique UNIQUE(name)
);

-- User: Account with tenant scope
CREATE TABLE users (
    id TEXT PRIMARY KEY,                   -- nanoid
    tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    password_hash TEXT NOT NULL,           -- bcrypt hash, never stored plaintext
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT users_email_tenant_unique UNIQUE(tenant_id, email)
);

-- Task: Tenant-scoped work item
CREATE TABLE tasks (
    id TEXT PRIMARY KEY,                   -- nanoid
    tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'todo',  -- todo | in_progress | done
    assignee_id TEXT REFERENCES users(id) ON DELETE SET NULL,  -- can be null
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT tasks_tenant_status CHECK (status IN ('todo', 'in_progress', 'done')),
    CONSTRAINT tasks_assignee_same_tenant FOREIGN KEY (assignee_id, tenant_id)
        REFERENCES users(id, tenant_id)  -- Ensures assignee belongs to task's tenant
);

-- Indexes for query performance
CREATE INDEX idx_users_tenant_id ON users(tenant_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_tasks_tenant_id ON tasks(tenant_id);
CREATE INDEX idx_tasks_assignee_id ON tasks(assignee_id);
CREATE INDEX idx_tasks_status ON tasks(status, tenant_id);
```

### Schema Reasoning

- **Tenant ID everywhere**: Every table includes `tenant_id` (even though users FK to tenant). This allows direct WHERE constraints without JOIN on multi-tenant queries.
- **Surrogate Keys (nanoid)**: String PKs (not integers) allow generation on client before sending API request (useful for optimistic UI).
- **CASCADE DELETE**: Deleting a tenant deletes all users and tasks (isolation guarantee).
- **Unique Constraints**: Email unique per tenant (can reuse emails across tenants).
- **Foreign Key Constraint Composite**: `tasks_assignee_same_tenant` ensures an assignee cannot be from a different tenant (database-level enforcement).
- **Timestamps**: `created_at` immutable, `updated_at` updated on every modification (helps with conflict detection, though not used here).

---

## 3. API Contract Design

### Shared Interface Definitions (packages/core/src/api-contracts/)

```typescript
// AuthApi contract
export interface AuthApi {
  register(req: RegisterRequest): Promise<AuthResponse>;
  login(req: LoginRequest): Promise<AuthResponse>;
  logout(): Promise<void>;
}

export interface RegisterRequest {
  email: string;
  password: string;
  tenantName?: string;  // Create tenant on reg
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: {
    id: string;
    email: string;
    tenantId: string;
  };
  token: string;  // JWT
}

// TasksApi contract
export interface TasksApi {
  createTask(req: CreateTaskRequest): Promise<TaskResponse>;
  getTask(id: string): Promise<TaskResponse>;
  listTasks(query?: ListTasksQuery): Promise<ListTasksResponse>;
  updateTask(id: string, req: UpdateTaskRequest): Promise<TaskResponse>;
  deleteTask(id: string): Promise<void>;
}

export interface CreateTaskRequest {
  id?: string;  // Client-generated for optimistic UI
  title: string;
  description?: string;
  assigneeId?: string;
}

export interface UpdateTaskRequest {
  title?: string;
  description?: string;
  status?: TaskStatus;
  assigneeId?: string | null;
}

export interface TaskResponse {
  id: string;
  tenantId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  assigneeId: string | null;
  createdAt: string;  // ISO 8601
  updatedAt: string;
}

export interface ListTasksQuery {
  status?: TaskStatus;
  assigneeId?: string;
  limit?: number;
  offset?: number;
}

export interface ListTasksResponse {
  items: TaskResponse[];
  total: number;
}
```

### API Endpoints

#### Authentication

| Method | Path | Request | Response | Status |
|--------|------|---------|----------|--------|
| POST | `/api/auth/register` | RegisterRequest | AuthResponse | 201 or 400 (email taken) |
| POST | `/api/auth/login` | LoginRequest | AuthResponse | 200 or 401 (invalid) |
| POST | `/api/auth/logout` | — | `{ ok: true }` | 200 |

#### Tasks

| Method | Path | Query/Body | Response | Auth | Status |
|--------|------|-----------|----------|------|--------|
| GET | `/api/tasks` | ListTasksQuery | ListTasksResponse | Required | 200 |
| POST | `/api/tasks` | CreateTaskRequest | TaskResponse | Required | 201 |
| GET | `/api/tasks/:id` | — | TaskResponse | Required | 200, 404 |
| PATCH | `/api/tasks/:id` | UpdateTaskRequest | TaskResponse | Required | 200, 404 |
| DELETE | `/api/tasks/:id` | — | `{ ok: true }` | Required | 204, 404 |

### HTTP Error Responses

All endpoints return errors in this shape:

```typescript
export interface ApiErrorResponse {
  error: {
    code: string;           // e.g., "TENANT_MISMATCH", "INVALID_TOKEN"
    message: string;        // Human-readable
    details?: Record<string, unknown>;  // Field validation errors, etc.
  };
}
```

**Example:**

```json
POST /api/auth/register
{
  "email": "existing@example.com",
  "password": "secret"
}

Response (400):
{
  "error": {
    "code": "EMAIL_TAKEN",
    "message": "Email already registered in this tenant",
    "details": { "field": "email" }
  }
}
```

---

## 4. Shared Package Design (packages/core)

### Exports & Rationale

```typescript
// types/index.ts
export type { User, Tenant, TaskStatus, Task } from './domain';
export type { ApiResponse, ApiError } from './api';

// schemas/index.ts
export { registerSchema, loginSchema, createTaskSchema, updateTaskSchema } from './auth';
export { taskSchema, taskListSchema } from './tasks';

// api-contracts/index.ts
export type { AuthApi, TasksApi } from './contracts';
export type { RegisterRequest, LoginRequest, AuthResponse } from './auth';
export type { CreateTaskRequest, UpdateTaskRequest, TaskResponse } from './tasks';

// utils/index.ts
export { signJWT, verifyJWT } from './jwt';
export { generateId } from './id-generator';
export { formatDate, parseISODate } from './date';
export { normalizeError, ApiErrorClass } from './error';
```

### Each Export Belongs Here Because

| Export | Reason |
|--------|--------|
| `Task` type | Single source of truth; referenced by frontend (display) and backend (storage) |
| `TaskStatus` type | Enum constraint; both client and server must agree on valid values |
| `createTaskSchema` (Zod) | Validates POST /api/tasks on both client (before send) and server (before INSERT) |
| `signJWT`, `verifyJWT` | Both apps use: backend encodes, frontend decodes to extract userId |
| `ApiErrorResponse` type | Frontend fetch layer catches and normalizes; backend returns |
| `AuthApi` interface | Typed API contract; frontend `apiClient.auth.login()` is checked against backend implementation |

### How Both Apps Consume

**Frontend (apps/web/src/lib/api/tasks.ts)**
```typescript
import { createTaskSchema, type CreateTaskRequest, type TaskResponse } from '@taskboard/core';

export async function createTask(req: CreateTaskRequest): Promise<TaskResponse> {
  const validated = createTaskSchema.parse(req);  // Zod validation before send
  const res = await fetch('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(validated),
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const data = await res.json(); // Type is TaskResponse (inferred from Zod)
  return data;
}
```

**Backend (apps/api/src/features/tasks/tasks.controller.ts)**
```typescript
import { createTaskSchema, type CreateTaskRequest, type TaskResponse } from '@taskboard/core';
import { TenantContext } from '../middleware/tenant';

export async function createTask(
  req: CreateTaskRequest,
  tenantContext: TenantContext
): Promise<TaskResponse> {
  const validated = createTaskSchema.parse(req);  // Server-side Zod validation
  const task = await TaskService.create(validated, tenantContext.tenantId);
  return task;  // Type guaranteed to be TaskResponse
}
```

If backend adds a new required field to `Task`, TypeScript will error on both frontend and backend simultaneously when used.

---

## 5. Feature Module Design: Authentication

### Folder Structure

```
Frontend (apps/web/src/):

routes/(auth)/
├── register/
│   ├── +page.svelte          # UI form component
│   └── +page.server.ts       # Form action (POST handler)
└── login/
    ├── +page.svelte
    └── +page.server.ts

lib/
├── stores/
│   └── auth.ts               # SvelteKit store (user, token state)
└── api/
    └── auth.ts               # Fetch methods (register, login)

Backend (apps/api/src/features/auth/):

├── auth.routes.ts            # Route definitions (POST /auth/register, etc.)
├── auth.controller.ts        # Request dispatcher
├── auth.service.ts           # Business logic (validate email, hash password, generate token)
└── auth.types.ts             # Local types (if any) — mostly imports from packages/core
```

### Data Flow: Register

1. **User action**: Form submit in `register/+page.svelte`
2. **Validation**: Zod schema validates email, password
3. **Server action** (`register/+page.server.ts`):
   - Calls `authApi.register(email, password, tenantName)`
   - Sets HTTP-only cookie with token (if implemented)
4. **API** (`/api/auth/register`):
   - Zod validates request body
   - Controller dispatches to AuthService
5. **Service** (`auth.service.ts`):
   - Query DB: does email exist in tenant?
   - Hash password with bcrypt
   - Generate tenant ID (if creating)
   - INSERT user record
   - Sign JWT token
6. **Response**: Return `{ user, token }`
7. **Frontend**: Store token in SvelteKit store, redirect to `/dashboard`

### Error Handling

```typescript
// auth.service.ts
async function register(email: string, password: string): Promise<AuthResponse> {
  try {
    const existing = await db.query.users.findFirst({
      where: eq(schema.users.email, email)
    });
    
    if (existing) {
      throw new ApiErrorClass('EMAIL_TAKEN', 'Email already registered', { field: 'email' });
    }
    
    const passwordHash = await bcrypt.hash(password, 10);
    // ... INSERT user, sign token
  } catch (err) {
    if (err instanceof ApiErrorClass) {
      throw err;  // Already normalized
    }
    if (err.code === 'ER_DUP_ENTRY') {
      throw new ApiErrorClass('EMAIL_TAKEN', 'Email already registered');
    }
    throw new ApiErrorClass('INTERNAL_ERROR', 'Registration failed', { debug: err.message });
  }
}
```

---

## 6. Feature Module Design: Task Board

### Folder Structure

```
Frontend (apps/web/src/):

routes/(app)/
├── dashboard/
│   ├── +page.svelte          # Task board layout
│   └── +page.server.ts       # Fetch initial tasks
└── tasks/
    └── [id]/
        ├── +page.svelte      # Task detail modal/panel
        └── +page.server.ts

lib/
├── stores/
│   └── tasks.ts              # Task list state, selected task
└── api/
    └── tasks.ts              # CRUD methods (create, update, delete, list)

lib/components/
├── TaskBoard.svelte          # Main Kanban board container
├── TaskColumn.svelte         # Single column (todo/in-progress/done)
├── TaskCard.svelte           # Draggable task card
└── TaskDetailModal.svelte    # Edit panel

Backend (apps/api/src/features/tasks/):

├── tasks.routes.ts           # Route definitions (POST /tasks, PATCH /tasks/:id)
├── tasks.controller.ts       # Request dispatcher
├── tasks.service.ts          # Business logic (validation, auth checks)
└── tasks.repository.ts       # Data access (Drizzle queries)
```

### Data Flow: Drag Task to "In Progress"

1. **User drags** TaskCard from "todo" to "in-progress"
2. **Optimistic update** (immediate, no wait):
   - SvelteKit store updates task.status = "in_progress"
   - UI re-renders immediately
3. **API request**:
   - PATCH `/api/tasks/:id` with `{ status: "in_progress" }`
4. **Backend** (tasks.service.ts):
   - Verify user is authenticated
   - TenantMiddleware ensures task.tenantId matches user.tenantId
   - Validate new status in enum
   - UPDATE tasks SET status = $1, updated_at = NOW() WHERE id = $2 AND tenant_id = $3
5. **Response**: `{ ...task, status: "in_progress", updatedAt: "2026-04-05T10:20:00Z" }`
6. **Frontend**:
   - If 200: Transaction complete; store already updated optimistically
   - If error (409 conflict, 403 forbidden, 500 server): Revert store to previous state, show error toast

### Optimistic Update Implementation

```typescript
// stores/tasks.ts
export const taskStore = writable<Task[]>([]);

export async function updateTaskStatus(taskId: string, newStatus: TaskStatus) {
  const tasks = get(taskStore);
  const taskIndex = tasks.findIndex(t => t.id === taskId);
  if (taskIndex === -1) return;

  const previousTask = tasks[taskIndex];
  
  // Optimistic: Update immediately
  taskStore.update(t => [
    ...t.slice(0, taskIndex),
    { ...t[taskIndex], status: newStatus },
    ...t.slice(taskIndex + 1)
  ]);

  try {
    const response = await fetch(`/api/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus }),
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const updated = await response.json();
    // Server response confirms update; update store again
    taskStore.update(t => [...t.slice(0, taskIndex), updated, ...t.slice(taskIndex + 1)]);
  } catch (err) {
    // Revert optimistic update
    taskStore.update(t => [
      ...t.slice(0, taskIndex),
      previousTask,
      ...t.slice(taskIndex + 1)
    ]);
    showErrorToast('Failed to update task');
  }
}
```

---

## 7. State Management Strategy

### Frontend State

**Global SvelteKit Stores** (`lib/stores/`):

```typescript
// stores/auth.ts
export const auth = writable<AuthState | null>(null);
export async function logout() {
  auth.set(null);
  localStorage.removeItem('token');
  goto('/login');
}

// stores/tasks.ts
export const tasks = writable<Task[]>([]);
export const selectedTaskId = writable<string | null>(null);
```

**Page-level Data** (via `+page.server.ts`):
- Initial task list loaded server-side in `/dashboard/+page.server.ts`
- Passed to page component via `export let data`

**Component Local State** (via Svelte reactivity):
- Form inputs (title, description) in `TaskCard.svelte`
- Drag state, hover state in `TaskColumn.svelte`
- Modal open/closed state in `TaskDetailModal.svelte`

### Why This Distribution?

- **Auth**: Global, needed everywhere (layout, protected routes)
- **Task List**: Global, needed by board and detail panel simultaneously
- **Form Input**: Local, only relevant during editing (no shared state bloat)
- **Drag State**: Local, only relevant during drag (no persistence needed)

### Server-Side Data Loading

```typescript
// routes/(app)/dashboard/+page.server.ts
import type { PageServerLoad } from './$types';
import { TasksApi } from '$lib/api/tasks';

export const load: PageServerLoad = async ({ locals }) => {
  const token = locals.token;  // From middleware
  if (!token) {
    throw redirect(303, '/login');
  }

  const tasks = await TasksApi.listTasks();
  return { tasks };  // Passed to +page.svelte via `export let data`
};
```

### State Persistence

- **Auth token**: Stored in localStorage (with caveat: single-tab logout)
- **Task list**: Fetched fresh on page load; optimistic updates in store
- **UI state** (modal open, selected task): Memory-only; lost on refresh (acceptable for MVP)

---

## 8. Middleware & Guards

### Authentication Middleware (Backend)

```typescript
// apps/api/src/middleware/auth.ts
import { verifyJWT } from '@taskboard/core';

export async function authMiddleware(req: Request): Promise<{ userId: string; tenantId: string }> {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiErrorClass('UNAUTHORIZED', 'Missing or invalid Bearer token');
  }

  const token = authHeader.slice(7);
  const payload = verifyJWT(token);  // Throws if invalid
  
  return { userId: payload.userId, tenantId: payload.tenantId };
}
```

### Tenant Isolation Middleware (Backend)

```typescript
// apps/api/src/middleware/tenant.ts
export async function tenantMiddleware(req: Request, auth: AuthContext) {
  // Extract tenant from token
  const { tenantId } = auth;

  // Attach to request context
  req.tenantContext = { tenantId, userId: auth.userId };
}

// Usage in controller:
export async function getTask(id: string, tenantContext: TenantContext) {
  const task = await db.query.tasks.findFirst({
    where: and(
      eq(schema.tasks.id, id),
      eq(schema.tasks.tenantId, tenantContext.tenantId)  // Always enforced
    )
  });

  if (!task) {
    throw new ApiErrorClass('NOT_FOUND', 'Task not found');
  }

  return task;
}
```

**Why This Works:**
- No code path can bypass tenant check (it's in middleware, applied before every route)
- Every query includes `WHERE tenant_id = $1` (set from tenantContext)
- UI filtering is irrelevant; database enforces isolation

### Protected Route Guard (Frontend/SvelteKit)

```typescript
// src/routes/(app)/+layout.ts
import { redirect } from '@sveltejs/kit';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = async ({ parent }) => {
  const { auth } = await parent();
  
  if (!auth?.token) {
    throw redirect(303, '/login');
  }

  return { auth };
};
```

If unauthenticated user visits `/dashboard`, automatically redirected to `/login`.

---

## 9. Deployment Considerations

### Configuration via Environment Variables

```dotenv
# .env.example

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/taskboard

# JWT
JWT_SECRET=your-secret-key-here

# API
API_PORT=3000

# Frontend
PUBLIC_API_BASE_URL=http://localhost:3000
```

### Build & Runtime

```bash
# Install dependencies (workspace root)
pnpm install

# Build all packages
pnpm run build

# Start frontend (SvelteKit auto-serves API routes)
pnpm -C apps/web run dev

# Or production
pnpm run build && node build/index.js
```

### Database Migrations

```bash
# Generate migration from Drizzle schema
pnpm -C apps/api run db:generate

# Apply migrations to local database
pnpm -C apps/api run db:migrate

# In CI/CD: apply during deployment
DATABASE_URL=... pnpm -C apps/api run db:migrate
```

---

## 10. Testing Strategy (Not Implemented, But Planned)

**Unit Tests**: Service layer (auth, task validation)
**Integration Tests**: API endpoints with real DB
**E2E Tests**: Cypress/Playwright for drag-and-drop flow

```typescript
// Example: tasks.service.test.ts
describe('TaskService', () => {
  it('should update task status only if tenant matches', async () => {
    const tenantA_task = await createTask('Tenant A', 'Task 1');
    const tenantB_context = { tenantId: 'tenant-b', userId: 'user-b' };
    
    expect(() => 
      TaskService.updateStatus(tenantA_task.id, 'in_progress', tenantB_context)
    ).toThrow('NOT_FOUND');
  });
});
```

---

## Summary Table

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Frontend | SvelteKit | Server-side rendering, file-based routing, built-in API routes |
| Backend API | Express | Lightweight, mature, familiar |
| ORM | Drizzle | Type-safe, migration-friendly, Bun co-maintainer |
| Database | PostgreSQL | ACID, MVCC, mature |
| Validation | Zod | Single schema, runtime + compile-time |
| Auth | JWT + cookies | Stateless, scalable |
| Deployment | Single SvelteKit instance | Monorepo, single process, scales to millions |
