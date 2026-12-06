# Gather REST API Reference

Base URL (local development): `http://localhost:4000`

All endpoints except `POST /auth/register` and `POST /auth/login` require:

```http
Authorization: Bearer <accessToken>
```

---

## Authentication

### `POST /auth/register`
Creates a new user and an initial `ADMIN` household.
- **Body**: `{ name, email, password, householdName }` (`password >= 8` chars)
- **Response (`201`)**: `{ accessToken, user: { id, name, email, createdAt } }`

### `POST /auth/login`
Authenticates an existing user.
- **Body**: `{ email, password }`
- **Response (`200`)**: `{ accessToken, user: { id, name, email, createdAt } }`

### `GET /auth/profile`
Returns the authenticated user and household memberships.
- **Response (`200`)**: User record including `members[].household`

---

## Users

### `GET /users/me`
Returns the authenticated user's profile and household memberships.

### `PATCH /users/me`
Updates the authenticated user's display name.
- **Body**: `{ name }` (2–80 characters)

---

## Dashboard

### `GET /dashboard`
Returns kitchen summary metrics for the user's primary household:
- `totalItems`, `lowStockCount`, `expiringSoonCount`, `shoppingListCount`, `inventoryValue`, `recentActivity[]`

---

## Inventory

### `GET /inventory`
Lists inventory items ordered by `expiryDate ASC`, `name ASC`.
- **Optional Query Params**: `search`, `category`

### `POST /inventory`
Creates an inventory item.
- **Body**:
  ```json
  {
    "name": "Rolled oats",
    "category": "Pantry",
    "quantity": 2,
    "unit": "packs",
    "minimumStock": 1,
    "purchasePrice": 4.25,
    "expiryDate": "2026-12-28",
    "location": "Pantry"
  }
  ```

### `GET /inventory/:id`
Returns a single inventory item owned by the user's household.

### `PATCH /inventory/:id`
Partially updates an inventory item.

### `DELETE /inventory/:id`
Deletes an inventory item from the user's household.

---

## Shopping List

### `GET /shopping-list`
Lists shopping items ordered by `purchased ASC`, `createdAt DESC`.

### `POST /shopping-list`
Creates a shopping list item.
- **Body**: `{ name, quantity?, unit?, category?, price?, purchased? }`

### `PATCH /shopping-list/:id`
Updates item fields (such as `quantity` or `purchased`).

### `DELETE /shopping-list/:id`
Removes a shopping list item.

---

## Recipes

### `GET /recipes`
Lists all recipes with `ingredients[]`, `missingIngredients[]`, and `availableCount` calculated against the household's inventory.

### `GET /recipes/:id`
Returns a single recipe and its ingredients.

---

## Households

### `GET /households`
Lists households the authenticated user belongs to, including `members[].user`.

### `POST /households`
Creates a new household with the current user as `ADMIN`.
- **Body**: `{ name }`

### `PATCH /households/:id`
Renames a household (requires membership).
- **Body**: `{ name }`

### `POST /households/:id/members`
Adds an existing registered Gather user to the household by email (requires membership).
- **Body**: `{ email }`

---

## Price History

### `GET /price-history`
Returns up to 100 most recent `PriceHistory` entries for the user's household.
