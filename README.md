# Gather — Smart Grocery List & Inventory Manager

A calm, household-friendly full-stack web application for tracking pantry inventory, monitoring expiry dates, coordinating shared shopping lists, and matching recipes against what is already in your kitchen.

**Author:** Vinod Kuwar  
**Repository:** [vinodkuwar/smart-grocery-list-inventory-manager](https://github.com/vinodkuwar/smart-grocery-list-inventory-manager)

![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss)
![NestJS](https://img.shields.io/badge/NestJS-10-E0234E?style=flat-square&logo=nestjs)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?style=flat-square&logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql)

---

## Purpose & Problem Solved

Households routinely waste groceries because expiry dates are forgotten, buy duplicate items because pantry stock isn't visible while shopping, and struggle to decide what to cook from ingredients already on hand.

**Gather** solves this in one place by connecting:
- **Pantry Inventory** with quantity, minimum stock thresholds, storage location, purchase price, and best-before alerts.
- **Shared Shopping Lists** grouped by aisle/category with live quantity steppers, purchase toggles, and trip cost estimates.
- **Pantry-Aware Recipes** that highlight which ingredients are already in stock and add missing ingredients to the shopping list.
- **Household Sync** backed by a JWT-authenticated NestJS API and PostgreSQL database (with an optional browser-local demo mode when running the frontend standalone).

---

## Key Features

- **Kitchen Dashboard:** Live pantry item counts, low-stock alerts, expiring-soon notifications (within 3 days), shopping list count, estimated pantry value, and recent activity.
- **Inventory Management:** Full CRUD (`Add`, `Edit`, `Delete`), real-time search across item names/categories/locations, category & status filters (`All items`, `Low stock`, `Expiring soon`, `Expired`), and quick-add access from the top bar.
- **Shopping List Management:** Grouped by category, `-` / `+` quantity steppers, purchase checkboxes, estimated unit/trip totals, **Clear checked**, and **Mark trip complete**.
- **Pantry-Matched Recipes:** Displays prep time, servings, ingredient availability badges, expandable instructions, a Recipe Details modal, and one-click addition of missing ingredients to the shopping list.
- **Household & Profile Management:** View household members and overview stats, rename your household, add registered Gather members by email, update your display name, and switch between `Light`, `Dark`, and `System` themes.
- **Authentication & Security:** User registration, login, `bcryptjs` password hashing, JWT Bearer authentication, DTO validation (`class-validator`), and household-scoped access checks on all mutations.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons |
| **Backend** | NestJS 10, TypeScript, Passport JWT, `class-validator`, `class-transformer`, `bcryptjs` |
| **Database & ORM** | PostgreSQL, Prisma ORM 6 with committed SQL migrations & seed script |
| **Workspace Tooling** | npm workspaces (`apps/web`, `apps/api`), Docker Compose (optional Postgres) |

---

## Screenshot Gallery

### Dashboard
A central overview of pantry items, low-stock and expiry alerts, shopping list items, and estimated pantry value.

![Gather Dashboard](docs/screenshots/dashboard.png)

### Inventory Management
View and manage grocery items, storage locations, unit prices, expiry badges, search, and status filters.

![Gather Inventory](docs/screenshots/inventory.png)

### Add Inventory Item
Create or edit pantry items with category, storage location, quantity, minimum stock threshold, price, and best-before date.

![Add Inventory Item Modal](docs/screenshots/add-inventory.png)

### Shopping List
Organize grocery purchases by category with live quantity steppers, purchase checkboxes, and trip cost estimates.

![Gather Shopping List](docs/screenshots/shopping-list.png)

### Recipes
Match seeded recipes against your current pantry inventory and add missing ingredients straight to your shopping list.

![Gather Recipes](docs/screenshots/recipes.png)

### Household Management
Manage your shared home name, view household members, and inspect shared pantry totals.

![Gather Household](docs/screenshots/household.png)

### Settings
Update your profile name, choose Light/Dark/System appearance, and inspect PostgreSQL sync status.

![Gather Settings](docs/screenshots/settings.png)

### Login
Clean JWT-authenticated sign-in screen with demo credential guidance when connected to the API.

![Gather Login](docs/screenshots/login.png)

### Mobile Dashboard
Responsive mobile navigation drawer and compact card layout.

![Gather Mobile Dashboard](docs/screenshots/mobile-dashboard.png)

---

## Architecture Overview

Gather uses an npm workspace monorepo separating the Next.js App Router client (`apps/web`) from the NestJS REST API (`apps/api`) and PostgreSQL database:

1. **Frontend (`apps/web`)**: Client state and navigation shell (`AppShell`) synchronize with the NestJS API using a Bearer JWT token stored in `localStorage` (`gather-api-token`). If `NEXT_PUBLIC_API_URL` is omitted or no token is present, it operates in browser-local demo mode.
2. **Backend (`apps/api`)**: Modular NestJS services (`Auth`, `Users`, `Dashboard`, `Inventory`, `ShoppingList`, `Recipes`, `Households`, `PriceHistory`) validate requests with `ValidationPipe` DTOs, verify JWTs with `PassportStrategy`, enforce household membership via `HouseholdAccessService`, and query PostgreSQL through Prisma.
3. **Database**: PostgreSQL tables for `User`, `Household`, `HouseholdMember`, `InventoryItem`, `ShoppingListItem`, `Recipe`, `RecipeIngredient`, and `PriceHistory`.

For deeper details, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/FEATURES.md](docs/FEATURES.md), [docs/API.md](docs/API.md), and [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md).

---

## Project Folder Structure

```text
smart-grocery-manager/
├── apps/
│   ├── api/                        # NestJS REST API & Prisma ORM
│   │   ├── prisma/
│   │   │   ├── migrations/         # Committed PostgreSQL migrations
│   │   │   ├── schema.prisma       # Database schema
│   │   │   └── seed.ts             # Demo user, household, inventory, shopping & recipes seed
│   │   ├── src/
│   │   │   ├── auth/               # Register, login, profile & JWT strategy
│   │   │   ├── common/             # CurrentUser decorator & HouseholdAccessService
│   │   │   ├── dashboard/          # Aggregated kitchen summary & recent activity
│   │   │   ├── households/         # Household CRUD & member addition
│   │   │   ├── inventory/          # Pantry inventory CRUD & filtering
│   │   │   ├── price-history/      # Recorded item price history endpoint
│   │   │   ├── prisma/             # PrismaService lifecycle module
│   │   │   ├── recipes/            # Recipes & inventory ingredient matching
│   │   │   ├── shopping-list/      # Shopping list CRUD, quantities & prices
│   │   │   ├── users/              # Authenticated user profile endpoints
│   │   │   ├── app.module.ts
│   │   │   └── main.ts             # CORS & global ValidationPipe bootstrap
│   │   ├── .env.example
│   │   └── package.json
│   └── web/                        # Next.js 15 App Router frontend
│       ├── src/
│       │   ├── app/                # Routes: dashboard, inventory, shopping-list, recipes, household, settings, about, login, register
│       │   ├── components/         # AppShell, AuthForm & Workspace UI
│       │   └── lib/                # Fetch wrapper (apiRequest)
│       ├── .env.example
│       └── package.json
├── docs/
│   ├── screenshots/                # Genuine desktop & mobile screenshots
│   ├── API.md
│   ├── ARCHITECTURE.md
│   ├── FEATURES.md
│   └── SCREENSHOTS.md
├── docker-compose.yml              # Optional PostgreSQL 16 service
├── package.json                    # Root npm workspace scripts
└── README.md
```

---

## Prerequisites

- **Node.js** 20.9+ and **npm**
- **PostgreSQL** 14+ (local installation or Docker Desktop via `docker-compose.yml`)

---

## Installation & Setup (Windows & PowerShell)

### 1. Clone and install dependencies

```powershell
git clone https://github.com/vinodkuwar/smart-grocery-list-inventory-manager.git
cd smart-grocery-list-inventory-manager
npm install
```

### 2. Configure environment variables

Copy the example environment templates and update placeholder values with your local settings:

```powershell
Copy-Item apps\api\.env.example apps\api\.env
Copy-Item apps\web\.env.example apps\web\.env.local
```

**`apps/api/.env`** (never commit this file):

```env
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/smart_grocery?schema=public"
JWT_SECRET="replace-this-with-a-long-random-secret"
PORT=4000
WEB_ORIGIN="http://localhost:3000"
```

**`apps/web/.env.local`** (never commit this file):

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

### 3. Database setup, Prisma migrations, and seed

If you do not already have PostgreSQL running locally, you can start the optional Docker service (configured in `docker-compose.yml` with user `postgres`, password `postgres`, and database `smart_grocery`):

```powershell
docker compose up -d postgres
```

Generate the Prisma client, apply committed migrations, and seed demo data:

```powershell
npm run db:generate
npm run db:migrate
npm run db:seed
```

---

## Running the Application

### Development mode (both frontend and backend)

```powershell
npm run dev
```

Or run them in separate PowerShell terminals:

```powershell
# Terminal 1 — NestJS API (http://localhost:4000)
npm run dev:api

# Terminal 2 — Next.js Frontend (http://localhost:3000)
npm run dev:web
```

### Production mode

```powershell
npm run build
```

Then start each service in separate terminals:

```powershell
# Terminal 1 — Backend
cd apps\api
node dist/main.js

# Terminal 2 — Frontend
cd apps\web
npm run start
```

---

## Demo Login Credentials

After running `npm run db:seed`, you can sign in at `http://localhost:3000/login` using the seeded demo account:

- **Email:** `demo@gather.app`
- **Password:** `Pantry123!`

> Note: These credentials are for local demo and evaluation only. Change or remove the demo user before any public deployment.

---

## API Overview

All routes except `POST /auth/register` and `POST /auth/login` require `Authorization: Bearer <jwt_token>`.

| Domain | Endpoints |
| --- | --- |
| **Auth** | `POST /auth/register`, `POST /auth/login`, `GET /auth/profile` |
| **Users** | `GET /users/me`, `PATCH /users/me` |
| **Dashboard** | `GET /dashboard` |
| **Inventory** | `GET /inventory`, `POST /inventory`, `GET /inventory/:id`, `PATCH /inventory/:id`, `DELETE /inventory/:id` |
| **Shopping List** | `GET /shopping-list`, `POST /shopping-list`, `PATCH /shopping-list/:id`, `DELETE /shopping-list/:id` |
| **Recipes** | `GET /recipes`, `GET /recipes/:id` |
| **Households** | `GET /households`, `POST /households`, `PATCH /households/:id`, `POST /households/:id/members` |
| **Price History** | `GET /price-history` |

See [docs/API.md](docs/API.md) for payloads and response details.

---

## Build & Typecheck Commands

```powershell
# TypeScript checks
npm run typecheck --workspace @smart-grocery/api
npm run typecheck --workspace @smart-grocery/web

# Production builds
npm run build:api
npm run build:web

# Both production builds
npm run build
```

---

## Current Limitations & Future Improvements

- **Theme persistence:** Theme selection (`Light`, `Dark`, `System`) is saved in browser `localStorage` rather than a user database field.
- **Household invitations:** Adding members to a household currently links existing registered Gather accounts by email; outbound email invitation links for new users are not yet implemented.
- **Recipe authoring & price charts:** Recipes are currently seeded via Prisma; custom recipe creation and visual price-history charts using `GET /price-history` are planned future enhancements.
- **Automated test suite:** Verification currently relies on TypeScript checks, production builds, and API/browser checks rather than a committed Jest/Playwright test suite inside the repository.

---

## Author & Contact

**Vinod Kuwar**  
- GitHub: [@vinodkuwar](https://github.com/vinodkuwar)  
- Email: vinodkuwar510@gmail.com  

Copyright © 2026 Vinod Kuwar.
