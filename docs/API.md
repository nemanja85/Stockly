# Stockly API

The Stockly client talks to this REST API, served by the Express app in `server/`. All endpoints live under `/api`. Requests and responses use JSON.

In development the API runs at `http://localhost:3000/api`.

- [Conventions](#conventions)
- [Authentication](#authentication)
- [Roles and permissions](#roles-and-permissions)
- [Rate limits](#rate-limits)
- [Errors](#errors)
- [Endpoints](#endpoints)
  - [Health](#health)
  - [Auth](#auth)
  - [Users and account](#users-and-account)
  - [Products](#products)
  - [Stock](#stock)
  - [Inventory](#inventory)
- [Audit log](#audit-log)

## Conventions

- **Response envelope.** A successful response wraps its result in `data`. List endpoints add a `meta` object with pagination. Endpoints that return `204 No Content` have no body.
- **Dates** are ISO 8601 strings in UTC, for example `2026-12-24T10:15:00.000Z`.
- **Money.** `price` and `totalValue` are JSON numbers with up to two decimal places.
- **Input cleanup.** String fields are trimmed. Emails are lowercased before they are checked or stored.
- **Request size.** A body larger than 1 MB is rejected with `413 PAYLOAD_TOO_LARGE`.
- **Caching.** Responses for signed-in requests and auth endpoints send `Cache-Control: no-store`.

### Pagination

List endpoints take `page` (from 1) and `pageSize` query parameters and return:

```json
{
  "data": [],
  "meta": { "page": 1, "pageSize": 10, "total": 42, "totalPages": 5 }
}
```

## Authentication

The API uses a session cookie, not a bearer token.

1. `POST /api/auth/login` checks the email and password and sets an `httpOnly` session cookie. It holds a signed JWT.
2. The browser sends the cookie with every later request. The client must send credentials (`fetch(url, { credentials: 'include' })`).
3. `POST /api/auth/logout` clears the cookie.

|             | Development                      | Production               |
| ----------- | -------------------------------- | ------------------------ |
| Cookie name | `stockly-session`                | `__Host-stockly-session` |
| Flags       | `HttpOnly; SameSite=Lax; Path=/` | the same, plus `Secure`  |

**Lifetime.** A session lasts for `JWT_EXPIRES_IN` (default `15m`). It is not extended while in use. When it ends, protected endpoints return `401` and the user logs in again.

**Revoking sessions.** Every token carries the user's token version. Changing the password increments it, so every existing session for that user stops working. The request that changed the password gets a new cookie and stays signed in.

### Trusted origin (CSRF protection)

Every request that changes data (`POST`, `PATCH`, `PUT`, `DELETE`) must send an `Origin` header equal to `CLIENT_ORIGIN`. Other requests are rejected before anything else runs:

```http
HTTP/1.1 403 Forbidden

{ "error": { "code": "FORBIDDEN", "message": "Untrusted request origin." } }
```

Browsers add this header themselves. Scripts and API clients such as curl must set it by hand:

```bash
curl -i -c cookies.txt \
  -H 'Origin: http://localhost:5173' \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"secret-password"}' \
  http://localhost:3000/api/auth/login

curl -b cookies.txt http://localhost:3000/api/products
```

### CORS

Only the origins in `CORS_ALLOWED_ORIGINS` may call the API from a browser. Credentials are allowed, and the only allowed request headers are `Content-Type` and `Accept`.

## Roles and permissions

Every user has the role `USER` or `ADMIN`. Sign-up always creates a `USER`. `npm run db:seed` makes the e2e account an `ADMIN`.

| Permission        | What it allows         | USER | ADMIN |
| ----------------- | ---------------------- | :--: | :---: |
| `products:read`   | List and view products |  ✓   |   ✓   |
| `products:create` | Create products        |      |   ✓   |
| `products:update` | Edit products          |      |   ✓   |
| `products:delete` | Delete products        |      |   ✓   |
| `stock:read`      | Inventory summary      |  ✓   |   ✓   |
| `stock:adjust`    | Record stock movements |  ✓   |   ✓   |

Missing a permission returns `403 FORBIDDEN` with the message `You do not have permission to perform this action.`

## Rate limits

Limits are kept in the server's memory and reset when it restarts. A blocked request returns `429 RATE_LIMIT_EXCEEDED`. Responses include the standard `RateLimit` and `RateLimit-Policy` headers (IETF draft 8).

| Endpoint                           | Limit             | Counted per | Counts                                            |
| ---------------------------------- | ----------------- | ----------- | ------------------------------------------------- |
| `POST /api/auth/login`             | 5 per 15 minutes  | IP address  | failed attempts only                              |
| `POST /api/users`                  | 10 per hour       | IP address  | all requests                                      |
| `PATCH /api/users/me/password`     | 5 per 15 minutes  | user        | failed attempts only                              |
| `POST /api/users/me/email`         | 5 per 15 minutes  | user        | all requests, so it also caps confirmation emails |
| `POST /api/users/me/email/confirm` | 10 per 15 minutes | user        | failed attempts only                              |

Behind a reverse proxy, set `TRUST_PROXY` to the number of proxies. Otherwise every client is counted under the proxy's IP address.

## Errors

Every error has the same shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request body validation failed.",
    "details": [
      { "path": "email", "message": "A valid email address is required." }
    ]
  }
}
```

`details` is optional. For validation errors it is a list of `{ path, message }`, where `path` names the field (nested fields are joined with dots). A few errors put an object in `details` instead; they are noted at their endpoints.

| Status | `code`                  | When                                                                         |
| ------ | ----------------------- | ---------------------------------------------------------------------------- |
| 400    | `VALIDATION_ERROR`      | Invalid body, query or JSON, or a rule the request breaks                    |
| 401    | `UNAUTHORIZED`          | No session, an expired or revoked session, or wrong credentials              |
| 403    | `FORBIDDEN`             | Untrusted origin, or a missing permission                                    |
| 404    | `NOT_FOUND`             | Unknown resource or endpoint                                                 |
| 409    | `CONFLICT`              | A unique value is already taken (SKU, email)                                 |
| 413    | `PAYLOAD_TOO_LARGE`     | Body over 1 MB                                                               |
| 429    | `RATE_LIMIT_EXCEEDED`   | See [Rate limits](#rate-limits)                                              |
| 500    | `INTERNAL_SERVER_ERROR` | Unexpected error. In development, `details` holds the error name and message |

## Endpoints

| Method | Path                                                                                        | Auth   | Permission        |
| ------ | ------------------------------------------------------------------------------------------- | ------ | ----------------- |
| GET    | [`/api/health`](#get-apihealth)                                                             |        |                   |
| POST   | [`/api/auth/login`](#post-apiauthlogin)                                                     |        |                   |
| POST   | [`/api/auth/logout`](#post-apiauthlogout)                                                   |        |                   |
| GET    | [`/api/auth/session`](#get-apiauthsession)                                                  | cookie |                   |
| POST   | [`/api/users`](#post-apiusers)                                                              |        |                   |
| PATCH  | [`/api/users/me/password`](#patch-apiusersmepassword)                                       | ✓      |                   |
| POST   | [`/api/users/me/email`](#post-apiusersmeemail)                                              | ✓      |                   |
| POST   | [`/api/users/me/email/confirm`](#post-apiusersmeemailconfirm)                               | ✓      |                   |
| GET    | [`/api/products`](#get-apiproducts)                                                         | ✓      | `products:read`   |
| POST   | [`/api/products`](#post-apiproducts)                                                        | ✓      | `products:create` |
| GET    | [`/api/products/:productId`](#get-apiproductsproductid)                                     | ✓      | `products:read`   |
| PATCH  | [`/api/products/:productId`](#patch-apiproductsproductid)                                   | ✓      | `products:update` |
| DELETE | [`/api/products/:productId`](#delete-apiproductsproductid)                                  | ✓      | `products:delete` |
| POST   | [`/api/products/:productId/stock-adjustments`](#post-apiproductsproductidstock-adjustments) | ✓      | `stock:adjust`    |
| GET    | [`/api/products/:productId/stock-movements`](#get-apiproductsproductidstock-movements)      | ✓      |                   |
| GET    | [`/api/inventory/summary`](#get-apiinventorysummary)                                        | ✓      | `stock:read`      |

Every endpoint marked ✓ returns `401 UNAUTHORIZED` without a valid session. That error isn't repeated below.

### Health

#### `GET /api/health`

Checks that the API can reach the database (2-second timeout). It needs no session.

`200 OK`

```json
{ "status": "ok", "service": "stockly-api", "database": "connected" }
```

`503 Service Unavailable`

```json
{ "status": "unavailable", "service": "stockly-api", "database": "unavailable" }
```

### Auth

#### `POST /api/auth/login`

| Field      | Type   | Rules       |
| ---------- | ------ | ----------- |
| `email`    | string | Valid email |
| `password` | string | Required    |

`200 OK`: sets the session cookie.

```json
{
  "data": {
    "user": {
      "id": "cm5…",
      "name": "Ana",
      "email": "ana@example.com",
      "role": "USER"
    }
  }
}
```

| Status | When                                                                                    |
| ------ | --------------------------------------------------------------------------------------- |
| 400    | Invalid body                                                                            |
| 401    | `Invalid email or password.` The same message for an unknown email and a wrong password |
| 429    | Too many failed attempts                                                                |

#### `POST /api/auth/logout`

Clears the session cookie. It always succeeds, even without a session.

`204 No Content`

#### `GET /api/auth/session`

Returns the signed-in user. The client calls it on load to restore a session.

`200 OK`

```json
{
  "data": {
    "user": {
      "id": "cm5…",
      "name": "Ana",
      "email": "ana@example.com",
      "role": "USER"
    },
    "expiresAt": "2026-12-24T10:30:00.000Z"
  }
}
```

`expiresAt` is when the session cookie stops working. Without a cookie, or with an expired or revoked one, it returns `401`.

### Users and account

#### `POST /api/users`

Creates an account with the role `USER`. It does not log the new user in.

| Field      | Type   | Rules                                            |
| ---------- | ------ | ------------------------------------------------ |
| `name`     | string | 1–120 characters                                 |
| `email`    | string | Valid email, at most 255 characters              |
| `password` | string | At least 8 characters, at most 72 bytes in UTF-8 |

`201 Created`

```json
{
  "data": {
    "id": "cm5…",
    "name": "Ana",
    "email": "ana@example.com",
    "role": "USER",
    "createdAt": "2026-12-24T10:15:00.000Z",
    "updatedAt": "2026-12-24T10:15:00.000Z"
  }
}
```

| Status | When                                     |
| ------ | ---------------------------------------- |
| 400    | Invalid body                             |
| 409    | `A user with this email already exists.` |
| 429    | Too many sign-ups from this IP address   |

#### `PATCH /api/users/me/password`

Changes the signed-in user's password.

| Field             | Type   | Rules                                                       |
| ----------------- | ------ | ----------------------------------------------------------- |
| `currentPassword` | string | Required                                                    |
| `newPassword`     | string | Same rules as sign-up, and different from `currentPassword` |

`204 No Content`. After the change:

- every other session of this user is signed out
- this response sets a new session cookie, so the current session keeps working
- an email notice goes to the user (if it can't be sent, the change still succeeds)

| Status | When                                                               |
| ------ | ------------------------------------------------------------------ |
| 400    | Invalid body, or the new password equals the current one           |
| 401    | `Current password is incorrect.`, or `Invalid or expired session.` |
| 429    | Too many failed attempts                                           |

A client can tell a wrong password from an ended session by the message: only a wrong password returns `Current password is incorrect.`

#### `POST /api/users/me/email`

Starts an email change. The account email stays the same until the new address is confirmed.

| Field             | Type   | Rules                                                                 |
| ----------------- | ------ | --------------------------------------------------------------------- |
| `newEmail`        | string | Valid email, at most 255 characters, different from the current email |
| `currentPassword` | string | Required                                                              |

`202 Accepted`

```json
{
  "data": {
    "pendingEmail": "new@example.com",
    "expiresAt": "2026-12-24T11:15:00.000Z"
  }
}
```

The server emails a confirmation link, `{CLIENT_ORIGIN}/confirm-email?token=…`, to the new address. It also sends a notice to the current address. The link works for 1 hour and only once. A new request replaces the previous one, so older links stop working.

| Status | When                                                                                                  |
| ------ | ----------------------------------------------------------------------------------------------------- |
| 400    | Invalid body, or `New email must be different from the current email.`                                |
| 401    | `Current password is incorrect.`, or `Invalid or expired session.`                                    |
| 409    | `This email is already in use.` (by another account, or another account's change that hasn't expired) |
| 429    | Too many requests                                                                                     |
| 500    | The confirmation email could not be sent                                                              |

#### `POST /api/users/me/email/confirm`

Finishes an email change. The token must belong to the signed-in user.

| Field   | Type   | Rules                                                       |
| ------- | ------ | ----------------------------------------------------------- |
| `token` | string | The `token` query parameter from the link, 1–200 characters |

`200 OK`: returns the updated user, in the same shape as `POST /api/users`.

| Status | When                                                                                                                         |
| ------ | ---------------------------------------------------------------------------------------------------------------------------- |
| 400    | `This confirmation link is invalid or has expired.` (wrong, used, replaced or expired token, or a token for another account) |
| 401    | `Invalid or expired session.`                                                                                                |
| 409    | `This email is already in use.` (taken since the request was made)                                                           |
| 429    | Too many failed attempts                                                                                                     |

### Products

A product looks like this:

```json
{
  "id": "cm5…",
  "name": "Wireless Mouse",
  "sku": "MOU-001",
  "category": "Accessories",
  "price": 24.99,
  "quantity": 3,
  "lowStockThreshold": 5,
  "stockStatus": "LOW_STOCK",
  "createdAt": "2026-12-24T10:15:00.000Z",
  "updatedAt": "2026-12-24T10:15:00.000Z"
}
```

`stockStatus` is calculated on each request:

| Value          | Rule                                                  |
| -------------- | ----------------------------------------------------- |
| `OUT_OF_STOCK` | `quantity` is 0                                       |
| `LOW_STOCK`    | `quantity` is above 0 and at most `lowStockThreshold` |
| `IN_STOCK`     | `quantity` is above `lowStockThreshold`               |

#### `GET /api/products`

| Query parameter | Default     | Values                                                               |
| --------------- | ----------- | -------------------------------------------------------------------- |
| `search`        |             | At most 100 characters. Matches name, SKU or category, ignoring case |
| `stockStatus`   | all         | `LOW_STOCK` or `OUT_OF_STOCK`                                        |
| `sortBy`        | `createdAt` | `name`, `sku`, `category`, `quantity`, `price`, `createdAt`          |
| `sortDirection` | `desc`      | `asc`, `desc`                                                        |
| `page`          | 1           | 1 or more                                                            |
| `pageSize`      | 10          | 1–100                                                                |

`200 OK`: a [paginated](#pagination) list of products.

#### `POST /api/products`

| Field               | Type    | Rules                                                          |
| ------------------- | ------- | -------------------------------------------------------------- |
| `name`              | string  | 1–120 characters                                               |
| `sku`               | string  | 1–64 characters: uppercase letters, digits and hyphens. Unique |
| `category`          | string  | 1–80 characters                                                |
| `price`             | number  | 0 or more, at most 9,999,999,999.99                            |
| `quantity`          | integer | 0 or more                                                      |
| `lowStockThreshold` | integer | 0 or more                                                      |

`201 Created`: `{ "data": Product }`

A starting `quantity` above 0 is recorded as the product's first stock movement: a `RECEIVING` movement with the reason `Initial stock`.

| Status | When                                      |
| ------ | ----------------------------------------- |
| 400    | Invalid body                              |
| 403    | Missing `products:create`                 |
| 409    | `A product with this SKU already exists.` |

#### `GET /api/products/:productId`

`200 OK`: `{ "data": Product }`. Returns `404` if the product doesn't exist.

#### `PATCH /api/products/:productId`

Takes any subset of the fields from `POST /api/products`, with the same rules. Fields that are left out don't change.

`200 OK`: `{ "data": Product }`

| Status | When                      |
| ------ | ------------------------- |
| 400    | Invalid body              |
| 403    | Missing `products:update` |
| 404    | Product not found         |
| 409    | The new SKU is taken      |

Setting `quantity` here doesn't record a stock movement. Use [stock adjustments](#post-apiproductsproductidstock-adjustments) to keep a history.

#### `DELETE /api/products/:productId`

Deletes the product and its stock movements.

`204 No Content`. Returns `403` without `products:delete`, and `404` if the product doesn't exist.

### Stock

A stock movement looks like this:

```json
{
  "id": "cm5…",
  "type": "SHIPMENT",
  "quantityChange": -2,
  "quantityBefore": 5,
  "quantityAfter": 3,
  "reason": "Order #1042",
  "note": null,
  "createdAt": "2026-12-24T10:20:00.000Z"
}
```

#### `POST /api/products/:productId/stock-adjustments`

Changes a product's quantity and records the movement. Both happen in one transaction, and the product row is locked, so concurrent adjustments can't overwrite each other.

| Field            | Type    | Rules                                                                             |
| ---------------- | ------- | --------------------------------------------------------------------------------- |
| `type`           | string  | `RECEIVING`, `SHIPMENT` or `ADJUSTMENT`                                           |
| `quantityChange` | integer | Not 0. Positive for `RECEIVING`, negative for `SHIPMENT`, either for `ADJUSTMENT` |
| `reason`         | string  | 1–120 characters                                                                  |
| `note`           | string  | Optional, at most 500 characters. An empty note is stored as `null`               |

`200 OK`: `{ "data": Product }` with the new quantity.

| Status | When                                                                                                                                                                                 |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 400    | Invalid body, a sign that doesn't match the type, or `Stock adjustment would result in a negative quantity.` (here `details` is `{ quantityBefore, quantityChange, quantityAfter }`) |
| 403    | Missing `stock:adjust`                                                                                                                                                               |
| 404    | Product not found                                                                                                                                                                    |

#### `GET /api/products/:productId/stock-movements`

Lists a product's movements, newest first.

| Query parameter | Default | Values                                |
| --------------- | ------- | ------------------------------------- |
| `type`          | all     | `RECEIVING`, `SHIPMENT`, `ADJUSTMENT` |
| `page`          | 1       | 1 or more                             |
| `pageSize`      | 20      | 1–100                                 |

`200 OK`: a [paginated](#pagination) list of stock movements. Returns `404` if the product doesn't exist.

### Inventory

#### `GET /api/inventory/summary`

Totals across all products, for the dashboard.

`200 OK`

```json
{
  "data": {
    "totalProducts": 8,
    "totalQuantity": 412,
    "totalValue": 15873.5,
    "lowStockCount": 2,
    "outOfStockCount": 1
  }
}
```

`totalValue` is the sum of `price × quantity`, rounded to two decimals. `lowStockCount` and `outOfStockCount` use the same rules as `stockStatus`. Returns `403` without `stock:read`.

## Audit log

The server writes security events to the `audit_logs` table. Each entry stores the user (if known), the IP address, the user agent and extra details in `metadata`. No endpoint exposes the log; query the database to read it.

| Action                                                  | Recorded when                                                                                 |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `USER_REGISTERED`                                       | An account is created                                                                         |
| `LOGIN_SUCCEEDED`, `LOGIN_FAILED`                       | Someone logs in or fails to. A failure stores the email tried and the reason                  |
| `LOGOUT`                                                | A valid session logs out                                                                      |
| `PASSWORD_CHANGED`, `PASSWORD_CHANGE_FAILED`            | A password change succeeds or fails                                                           |
| `EMAIL_CHANGE_REQUESTED`, `EMAIL_CHANGE_REQUEST_FAILED` | An email change is requested, or the request fails                                            |
| `EMAIL_CHANGED`, `EMAIL_CHANGE_CONFIRM_FAILED`          | A confirmation succeeds or fails                                                              |
| `RATE_LIMITED`                                          | A client first goes over a rate limit in a window. Only the first blocked request is recorded |

Entries stay when their user is deleted; the user reference becomes empty.
