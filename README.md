# Stockly 📦

A modern, full-stack inventory management application designed to help you track products, monitor stock levels, and manage inventory value with ease.

## 📸 See Stockly in Action

<table>
  <tr>
    <th width="50%">Dashboard</th>
    <th width="50%">Products List</th>
  </tr>
  <tr>
    <td><img src="./src/assets/dashboard.png" alt="Dashboard" width="100%"/></td>
    <td><img src="./src/assets/products-list.png" alt="Products List" width="100%"/></td>
  </tr>
  <tr>
    <td align="center"><em>Get a quick overview of total products, inventory value, and low-stock alerts.</em></td>
    <td align="center"><em>Manage your catalog, view prices, and see current stock at a glance.</em></td>
  </tr>
  <tr>
    <th colspan="2">Stock &amp; Inventory</th>
  </tr>
  <tr>
    <td colspan="2"><img src="./src/assets/stock-inventory.png" alt="Stock &amp; Inventory" width="100%"/></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><em>Track total inventory value, filter by stock status, and refresh data.</em></td>
  </tr>
  <tr>
    <th width="50%">Add Product</th>
    <th width="50%">Settings</th>
  </tr>
  <tr>
    <td><img src="./src/assets/new-product.png" alt="Add Product" width="100%"/></td>
    <td><img src="./src/assets/settings.png" alt="Settings" width="100%"/></td>
  </tr>
  <tr>
    <td align="center"><em>Create a product with its SKU, price, starting quantity and low-stock threshold.</em></td>
    <td align="center"><em>Change your email through a confirmation link, or your password to sign out other devices.</em></td>
  </tr>
</table>

## ✨ Features

- **Dashboard:** total products, inventory value, and low-stock and out-of-stock alerts, with stock level charts.
- **Products:** list and search products by name, SKU or category, view details, and create and edit products. The API can also delete them.
- **Stock tracking:** each product's stock status (in stock, low stock, out of stock) comes from its quantity and low-stock threshold. The Stock page filters by status. Adjust stock from a product's edit page; every movement (receiving, shipments, adjustments) is recorded with a full history.
- **Accounts:** sign up, log in, change your password (which signs out your other devices) and change your email through a confirmation link.
- **Roles:** admins manage the product catalog. Users can view products and adjust stock.
- **Error handling:** every request goes through one API client. Errors show the server's message or a clear fallback (offline, timeout, rate limit, server error), an ended session returns you to login and back, and a page that breaks shows an error page instead of a blank screen.
- **Security:** `httpOnly` session cookies, origin checks on every change, rate limits on sign-in and account changes, and an audit log of security events.
- **Modern UI:** responsive Tailwind CSS interface with dark mode.

## 🛠️ Tech Stack

**Frontend:** [React](https://react.dev/) 19, [TypeScript](https://www.typescriptlang.org/), [Vite](https://vite.dev/), [Tailwind CSS](https://tailwindcss.com/), [TanStack Router](https://tanstack.com/router), [TanStack Query](https://tanstack.com/query), [Zustand](https://zustand.docs.pmnd.rs/), [React Hook Form](https://react-hook-form.com/)

**Backend:** [Node.js](https://nodejs.org/), [Express](https://expressjs.com/) 5, [Prisma](https://www.prisma.io/) 7, [PostgreSQL](https://www.postgresql.org/), [Zod](https://zod.dev/), JWT session cookies, [Nodemailer](https://nodemailer.com/)

**Testing:** [Vitest](https://vitest.dev/), [Testing Library](https://testing-library.com/), [Playwright](https://playwright.dev/)

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 20.19 or newer (or 22.12 or newer), with npm. This project uses npm only.
- [PostgreSQL](https://www.postgresql.org/)
- [Docker](https://www.docker.com/) (optional), to run Mailpit for development email

### Installation

1. **Clone the repository:**

   ```bash
   git clone git@github.com:nemanja85/Stockly.git
   cd Stockly
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Configure the server:** copy the example environment file, then fill it in. See [Environment variables](#environment-variables).

   ```bash
   cp .env.server.example .env.server
   ```

4. **Set up the database:** generate the Prisma client and run the migrations.

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

   Optionally, add sample products and the e2e admin account:

   ```bash
   npm run db:seed
   ```

5. **Start the app (client and server together):**

   ```bash
   npm run dev:all
   ```

   The app runs at [http://localhost:5173](http://localhost:5173) and the API at [http://localhost:3000/api](http://localhost:3000/api/health). Open the app and create an account; new accounts get the `USER` role.

6. **Email in development (optional):** start [Mailpit](https://mailpit.axllent.org/) to catch the emails the server sends, such as password change notices and email confirmation links.

   ```bash
   docker compose up -d mailpit
   ```

   Set `SMTP_URL=smtp://localhost:1025` in `.env.server` and open [http://localhost:8025](http://localhost:8025) to read them. Without `SMTP_URL`, emails are printed to the server log instead.

### Running client and server separately

Use these in two terminals if you want separate logs:

```bash
npm run dev:server   # backend (tsx watch, reads .env.server)
npm run dev:client   # frontend (Vite)
```

### Environment variables

The server reads `.env.server`. It checks the values on startup and stops with a list of the invalid ones.

| Variable                    | Required              | Description                                                                                                                                                               |
| --------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`              | Yes                   | PostgreSQL connection URL                                                                                                                                                 |
| `CLIENT_ORIGIN`             | Yes                   | The client's URL, e.g. `http://localhost:5173`. Used for the origin check and in email links                                                                              |
| `CORS_ALLOWED_ORIGINS`      | Yes                   | Comma-separated origins allowed to call the API from a browser                                                                                                            |
| `JWT_SECRET`                | Yes                   | Secret for signing session tokens. Use a long random value, e.g. `openssl rand -base64 32`                                                                                |
| `JWT_EXPIRES_IN`            | No                    | Session length, e.g. `15m` or `8h`. Default `15m`                                                                                                                         |
| `NODE_ENV`                  | No                    | `development`, `test` or `production`. Default `development`                                                                                                              |
| `PORT`                      | No                    | API port. Default `3000`                                                                                                                                                  |
| `SMTP_URL`                  | No                    | SMTP server for email, e.g. `smtp://localhost:1025` for Mailpit, or your provider's URL in production. Leave it out entirely when unused; an empty value fails validation |
| `MAIL_FROM`                 | No                    | Sender address. Default `Stockly <no-reply@stockly.local>`                                                                                                                |
| `TRUST_PROXY`               | No                    | Number of reverse proxies in front of the API. Set it behind a proxy so rate limits see real client IPs. Default `0`                                                      |
| `E2E_EMAIL`, `E2E_PASSWORD` | For e2e tests         | The admin account the e2e tests log in with. `npm run db:seed` creates it                                                                                                 |
| `TEST_DATABASE_URL`         | For integration tests | A separate database whose name ends in `_test`                                                                                                                            |

The client reads `VITE_API_URL` (default `http://localhost:3000/api`) and `VITE_API_BASE_URL` (default `http://localhost:3000`) at build time. You only need them when the API runs somewhere else.

### Scripts

| Script                 | What it does                                               |
| ---------------------- | ---------------------------------------------------------- |
| `npm run dev:all`      | Start the client and server with live reload               |
| `npm run build`        | Build the client (`dist/`) and the server (`server/dist/`) |
| `npm run start:server` | Run the built server                                       |
| `npm run db:migrate`   | Create and apply migrations in development                 |
| `npm run db:deploy`    | Apply existing migrations (production, CI)                 |
| `npm run db:seed`      | Add sample products and the e2e admin account              |
| `npm run db:studio`    | Browse the database in Prisma Studio                       |
| `npm run lint`         | Run ESLint                                                 |
| `npm run typecheck`    | Type-check the client and server                           |

## 📚 API

The REST API is documented in [docs/API.md](docs/API.md): authentication with session cookies, roles and permissions, rate limits, the error format, and every endpoint with its request and response.

## 🧪 Running Tests

### Unit and component tests (Vitest)

These cover React components and screens (with the API layer mocked) and the server's logic. They need no database.

```bash
# Watch mode (re-runs tests related to changed files)
npm test

# Single run, useful for CI and before committing
npm run test:run

# Run one test file
npm test -- src/components/Button.test.tsx

# Run tests whose name matches a pattern
npm test -- -t "loading"
```

### Backend integration tests (Vitest)

These run the real API against Postgres: auth, users, products, stock and the inventory summary. Unit tests for the client and server run with `npm run test:run` and need no database.

1. Create a separate database whose name ends in `_test`. The tests empty every table before each test, and refuse to run against any other name.

   ```bash
   createdb stockly_test
   ```

2. Run the tests. Migrations are applied automatically.

   ```bash
   TEST_DATABASE_URL="postgresql://user:password@localhost:5432/stockly_test?schema=public" npm run test:integration
   ```

### End-to-end tests (Playwright)

E2E tests live in `e2e/` and run only through Playwright. Playwright starts the client and server with `npm run dev:all` automatically, or reuses them if they are already running.

```bash
# Install browsers (first time only)
npx playwright install

# Run all e2e tests
npm run test:e2e

# Run one e2e file
npm run test:e2e -- e2e/products-create.spec.ts

# Run e2e tests whose name matches a pattern
npm run test:e2e -- -g "creates a product"

# Open the interactive UI mode
npm run test:e2e:ui

# Open the last HTML report
npx playwright show-report
```

The tests log in with `E2E_EMAIL` and `E2E_PASSWORD` from `.env.server`. That account must be an admin, because the tests create and delete products. `npm run db:seed` creates it, or makes an existing account with that email an admin and sets its password to `E2E_PASSWORD`:

```bash
npm run db:seed
```

The tests create and delete products, and temporary user accounts for the account settings tests, in the database from `.env.server`. Point it at a development database.

### Run everything

```bash
npm run test:run && npm run test:e2e
```

## 📁 Project Structure

```text
stockly/
├── docs/
│   └── API.md                  # REST API reference
├── e2e/                        # Playwright end-to-end tests
├── prisma/
│   ├── migrations/             # Database migrations
│   ├── schema.prisma           # Database schema
│   └── seed.ts                 # Sample products and the e2e admin account
├── server/
│   ├── src/
│   │   ├── config/             # Environment, CORS, session cookie and role permissions
│   │   ├── emails/             # Email layout and templates
│   │   ├── features/           # auth, users, products, inventory and audit modules
│   │   ├── generated/          # Prisma client (generated, not committed)
│   │   ├── lib/                # Errors, JWT, mailer, Prisma client and validation helpers
│   │   ├── middleware/         # Auth, permissions, origin check, rate limits and error handler
│   │   ├── app.ts              # Express app and routes
│   │   └── index.ts            # Server entry point
│   └── tests/
│       ├── unit/               # Server unit tests
│       └── integration/        # API tests against a real database
├── src/
│   ├── components/             # Shared UI components and the app layout
│   ├── features/               # account, auth, products and stock: API calls and components
│   ├── lib/                    # Shared client helpers
│   ├── routes/                 # TanStack Router pages (_protected/ needs a session)
│   ├── stores/                 # Zustand stores for auth and theme
│   ├── test/                   # Vitest setup and the renderWithProviders helper
│   ├── main.tsx                # Client entry point
│   └── router.ts               # Router configuration
├── compose.yaml                # Mailpit for development email
├── playwright.config.ts
└── vite.config.ts              # Vite and Vitest configuration
```

## 📄 License

This project is licensed under the MIT License.
