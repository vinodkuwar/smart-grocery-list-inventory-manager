# Gather Features

This document describes the features implemented and verified in the Gather codebase.

## 1. Authentication & User Profile
- **Registration (`/register`)**: Creates a `User` account with a `bcryptjs`-hashed password (12 salt rounds), automatically creates a default `Household` and `ADMIN` `HouseholdMember`, and issues a 7-day JWT.
- **Login (`/login`)**: Validates email/password against PostgreSQL and stores the JWT in `localStorage` (`gather-api-token`).
- **Profile Management (`/settings`)**: Loads the authenticated user's name and email from `GET /auth/profile` and persists name changes via `PATCH /users/me`.
- **Sign Out**: Available from both the sidebar profile menu and the Settings page; clears local session tokens and returns to `/login`.
- **Standalone Demo Fallback**: When `NEXT_PUBLIC_API_URL` is unset or no API token is present, the frontend runs in a clearly labeled local demo mode persisted in `localStorage`.

## 2. Dashboard (`/dashboard`)
- **Summary Cards**: Displays total pantry items, low-stock count, expiring-soon count (within 3 days), and active shopping list count.
- **Pantry Snapshot**: Quick preview table of upcoming items with quantity, best-before date, and status badge.
- **Needs Your Attention**: Highlights low-stock items (with one-click **Add to list**) and items expiring within 3 days.
- **Shopping List Preview & Kitchen at a Glance**: Interactive shopping checkboxes, estimated pantry value, estimated shopping trip total, recent activity feed, and a shortcut to `/recipes`.

## 3. Inventory Management (`/inventory`)
- **Full CRUD**: Create items (`POST /inventory`), edit existing items (`PATCH /inventory/:id`), and delete items with an in-app confirmation modal (`DELETE /inventory/:id`).
- **Validation**: Requires item name, unit, positive quantity (`>= 0.01`), non-negative minimum stock and price, and valid expiry date (defaulting to 7 days from today on new items).
- **Search & Filters**: Search across name, category, and storage location; filter by category and stock/expiry status (`All items`, `Low stock`, `Expiring soon`, `Expired`); reset active filters in one click.
- **Status Badges**: Automatically classifies items as `Expired`, `Expires today`, `Expires in Xd`, `Low stock`, or `In stock`.

## 4. Shopping List (`/shopping-list`)
- **Grouped View**: Organizes items by category (`Produce`, `Dairy & alternatives`, `Bakery`, `Pantry`, `Meat`, `Household`).
- **Quantity Steppers**: Inline `-` and `+` buttons adjust quantities and persist via `PATCH /shopping-list/:id`.
- **Price & Trip Summary**: Persists item unit price in PostgreSQL and calculates remaining items and estimated trip total.
- **Bulk Actions**: **Clear checked** removes all purchased items; **Mark trip complete** marks all remaining items as purchased.

## 5. Pantry-Aware Recipes (`/recipes`)
- **Database-Backed Recipes**: Loads seeded recipes and ingredients from `GET /recipes`.
- **Ingredient Matching**: Compares recipe ingredients against the household's current inventory and badges each recipe as `Ready to make` or `X missing`.
- **Recipe Details & Steps**: Supports inline step expansion (**View steps**) as well as a **Recipe details** modal displaying ingredient quantities, units, availability badges, and cooking instructions.
- **Shopping List Integration**: **Add missing ingredients** pushes missing recipe ingredients directly to the shopping list with their recipe quantities and units.

## 6. Household Management (`/household`)
- **Household Overview**: Displays household name, member list with roles (`Admin` / `Member`), and shared inventory/shopping summary stats.
- **Rename Household**: Modal-based editing persisted via `PATCH /households/:id`.
- **Add Member**: Links an existing registered Gather user to the household by email via `POST /households/:id/members`.

## 7. Navigation, Notifications & Appearance
- **Responsive Shell**: Fixed desktop sidebar and slide-over mobile drawer (`<= 760px`) with backdrop overlay and Escape/link-click dismissal.
- **Quick Add**: Topbar action opens the Shopping modal on `/shopping-list` or navigates to `/inventory` and opens the Inventory modal from any other page.
- **Notifications Popover**: Lists items expiring within 3 days or already expired with a direct link to `/inventory`.
- **Appearance Themes**: Supports `Light`, `Dark`, and `System` color themes via CSS variables in [globals.css](../apps/web/src/app/globals.css).
