# Architecture Overview

Gather is structured as a TypeScript monorepo managed with npm workspaces (`apps/web` and `apps/api`).

## High-Level System Diagram

```text
┌────────────────────────────────────┐
│  Browser (Next.js 15 / React 19)   │
│  apps/web (http://localhost:3000)  │
│  - AppShell (context & API sync)   │
│  - Workspace views & modals        │
│  - apiRequest() + JWT localStorage │
└──────────────────┬─────────────────┘
                   │ HTTP/JSON + Bearer JWT
                   ▼
┌────────────────────────────────────┐
│  NestJS 10 API                     │
│  apps/api (http://localhost:4000)  │
│  - ValidationPipe (DTOs)           │
│  - Passport JWT AuthGuard          │
│  - HouseholdAccessService          │
│  - PrismaService                   │
└──────────────────┬─────────────────┘
                   │ Prisma Client
                   ▼
┌────────────────────────────────────┐
│  PostgreSQL 16                     │
│  Database: smart_grocery           │
│  - User, Household, HouseholdMember│
│  - InventoryItem, ShoppingListItem │
│  - Recipe, RecipeIngredient        │
│  - PriceHistory                    │
└────────────────────────────────────┘
```

## Frontend Architecture (`apps/web`)
- **App Router Pages**: Thin route entry points under `src/app/*/page.tsx` delegate to `Workspace` or `AuthForm`.
- **Shared Application Shell (`src/components/app-shell.tsx`)**:
  - Wraps the application in `DemoContext`, holding synchronized state for inventory, shopping list, recipes, household, members, dashboard summary, user profile, and theme.
  - Fetches `/auth/profile`, `/inventory`, `/shopping-list`, `/dashboard`, `/households`, and `/recipes` when an API URL and JWT token are configured.
  - Falls back to browser-local demo state when unauthenticated or when the API is unreachable; clears stale tokens and redirects to `/login` on HTTP `401`.
- **API Client (`src/lib/api-client.ts`)**: Attaches `Authorization: Bearer <token>` headers and distinguishes network/5xx failures (`ApiUnavailableError`) from validation/client errors (`ApiResponseError`).

## Backend Architecture (`apps/api`)
- **Bootstrap (`src/main.ts`)**: Enables CORS for `http://localhost:3000`, `http://127.0.0.1:3000`, and `WEB_ORIGIN`; applies global `ValidationPipe` (`whitelist: true`, `transform: true`, `forbidNonWhitelisted: true`).
- **Authentication (`src/auth/`)**: Uses `@nestjs/jwt` and `passport-jwt`. Passwords are hashed with `bcryptjs`.
- **Authorization (`src/common/household.service.ts`)**: `HouseholdAccessService` resolves a user's default household and enforces `HouseholdMember` ownership on household updates and member additions.
- **Persistence (`src/prisma/` & `prisma/schema.prisma`)**: Uses Prisma Client generated from `prisma/schema.prisma`, with migrations tracked in `prisma/migrations/`.

## Database Schema Summary
- **User** `1 ── *` **HouseholdMember** `* ── 1` **Household**
- **Household** `1 ── *` **InventoryItem** (indexed by `householdId`, `category`, `expiryDate`, `name`)
- **Household** `1 ── *` **ShoppingListItem** (indexed by `householdId`, `purchased`; includes `price`)
- **Recipe** `1 ── *` **RecipeIngredient**
- **Household** `1 ── *` **PriceHistory**
