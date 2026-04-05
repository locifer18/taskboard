# Task Board - Multi-Tenant Task Management System

A production-grade, multi-tenant task management system built with SvelteKit, Express, PostgreSQL, and Drizzle ORM.

## Architecture Overview

This is a **Turborepo monorepo** with:
- **apps/web**: SvelteKit frontend + BFF API routes
- **apps/api**: Express backend API (standalone)
- **packages/core**: Shared types, schemas, utilities, and API contracts

All packages share type definitions through `packages/core`, ensuring compile-time safety between frontend and backend.

## Quick Start

### Prerequisites

- Node.js 18+ 
- pnpm (or npm/yarn)
- PostgreSQL 14+

### Installation

```bash
# 1. Clone repository
git clone <repository-url>
cd taskboard

# 2. Install dependencies
pnpm install

# 3. Set up environment variables
cp .env.example .env.local
# Edit .env.local with your database URL and JWT secret

# 4. Set up database
psql -U postgres -d taskboard -f apps/api/src/database/migrations/001_init.sql

# 5. Build packages
pnpm run build

# 6. Start development
pnpm run dev
```

The frontend will be available at `http://localhost:5173` and the API at `http://localhost:3000`.

## Environment Variables

See `.env.example` for required variables:

```
DATABASE_URL=postgresql://user:password@localhost:5432/taskboard
JWT_SECRET=your-secret-key-change-in-production
API_PORT=3000
PUBLIC_API_BASE_URL=http://localhost:3000
```

## Project Structure

```
taskboard/
├── apps/
│   ├── web/              # SvelteKit frontend + API routes
│   └── api/              # Express backend API
├── packages/
│   └── core/             # Shared types, schemas, utilities
├── docs/
│   ├── HLD.md            # High-Level Design
│   └── LLD.md            # Low-Level Design
├── DECISIONS.md          # LLM disclosure and reasoning
└── README.md             # This file
```

## Features Implemented

### ✅ Authentication
- **Register**: New user registration with automatic tenant creation
- **Login**: JWT-based authentication
- **Protected Routes**: Frontend route guards and API middleware

### ✅ Task Management
- **CRUD Operations**: Create, read, update, delete tasks
- **Kanban Board**: Visual task board with three columns (todo, in_progress, done)
- **Drag-and-Drop**: Update task status by dragging between columns
- **Optimistic UI**: Immediate UI updates with error recovery

### ✅ Multi-Tenancy
- **Tenant Isolation**: Enforced at API middleware layer
- **Tenant Context**: Every request scoped to authenticated user's tenant
- **Database Constraints**: Foreign keys and indexes ensure multi-tenant integrity

## Technical Decisions

### Frontend: SvelteKit
- Server-side rendering without heavy framework overhead
- File-based routing simplifies navigation
- Built-in API routes reduce deployment complexity
- Svelte's reactivity model reduces state management boilerplate

### Backend: Node.js + Express
- Lightweight, unopinionated framework
- Mature ecosystem for common tasks
- Fast prototyping aligned with JavaScript/TypeScript
- Familiar to most Node developers

### Database: PostgreSQL + Drizzle ORM
- **PostgreSQL**: ACID compliance, MVCC for multi-tenancy, proven at scale
- **Drizzle**: Type-safe query building, compile-time SQL validation, explicit migrations

### Shared Types: Zod + TypeScript
- Single schema, dual validation (client + server)
- Type inference eliminates boilerplate
- Runtime safety on both ends

## API Contracts

All API contracts are defined as TypeScript interfaces in `packages/core/src/api-contracts/` and consumed by both frontend and backend.

### Authentication

```
POST /api/auth/register
POST /api/auth/login
```

### Tasks

```
GET    /api/tasks           # List all tasks
POST   /api/tasks           # Create task
GET    /api/tasks/:id       # Get task detail
PATCH  /api/tasks/:id       # Update task
DELETE /api/tasks/:id       # Delete task
```

## Deployment

### Local Development
```bash
pnpm run dev
```

### Production Build
```bash
pnpm run build
# Start with: node apps/web/build/index.js
```

### Database Migrations
```bash
pnpm run db:generate   # Generate schema changes
DATABASE_URL=... pnpm run db:migrate  # Apply migrations
```

## Code Quality

- **TypeScript**: `strict: true`, no `any`, no `@ts-ignore`
- **ESLint**: Enforced across all packages
- **Prettier**: Opinionated code formatting
- **Clean Architecture**: Services, controllers, UI components follow SOLID principles

## Known Limitations & Future Improvements

1. **Refresh Tokens**: Currently single JWT in localStorage
   - **Improvement**: Implement rotating refresh tokens with HTTP-only cookies

2. **Email Verification**: Not implemented
   - **Improvement**: Send verification email on registration

3. **Real-Time Updates**: No WebSocket support
   - **Improvement**: Add Socket.io for live task updates across users

4. **Observability**: No tracing/logging
   - **Improvement**: Implement OpenTelemetry for production monitoring

5. **Caching**: Database queries on every request
   - **Improvement**: Redis cache layer for task lists

6. **Testing**: No unit/integration tests
   - **Improvement**: Add Vitest + Cypress for coverage

## Support

For questions or issues, refer to the design documents:
- [HLD.md](./docs/HLD.md) - System architecture and design decisions
- [LLD.md](./docs/LLD.md) - Component-level design and API contracts
- [DECISIONS.md](./DECISIONS.md) - LLM usage disclosure and problem-solving approach

## License

MIT
