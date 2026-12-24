# Stockly 📦

A modern, full-stack inventory management application designed to help you track products, monitor stock levels, and manage inventory value with ease.

## 📸 See Stockly in Action

|                                    Dashboard                                     |                                Products List                                |
| :------------------------------------------------------------------------------: | :-------------------------------------------------------------------------: |
|       <img src="./src/assets/dashboard.png" alt="Dashboard" width="400"/>        | <img src="./src/assets/products-list.png" alt="Products List" width="400"/> |
| _Get a quick overview of total products, inventory value, and low-stock alerts._ |   _Manage your catalog, view prices, and see current stock at a glance._    |

|                                 Stock & Inventory                                 |
| :-------------------------------------------------------------------------------: |
| <img src="./src/assets/stock-inventory.png" alt="Stock & Inventory" width="400"/> |
|    _Track total inventory value, set low-stock thresholds, and refresh data._     |

## ✨ Features

- **Product Management:** View a detailed list of all products, including SKU, category, and price.
- **Real-time Inventory Tracking:** Automatically calculates total units, stock value, low-stock alerts, and out-of-stock items.
- **Smart Filtering:** Search by name, SKU, or category, and filter by stock status (In stock, Low stock, Out of stock).
- **Modern UI/UX:** Clean, responsive interface built with Tailwind CSS, featuring dark mode support.
- **Type-Safe Routing:** Powered by TanStack Router for robust and scalable navigation.
- **Server-Side Data:** Integration with a Node.js/Prisma backend for reliable data persistence.

## 🛠️ Tech Stack

**Frontend:**

- [React](https://reactjs.org/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vitejs.dev/) (Build tool)
- [Tailwind CSS](https://tailwindcss.com/) (Styling)
- [TanStack Router](https://tanstack.com/router) (Routing)
- [TanStack Query](https://tanstack.com/query) (Data fetching)

**Backend:**

- [Node.js](https://nodejs.org/)
- [Prisma](https://www.prisma.io/) (ORM)
- REST API

### Prerequisites

- [Node.js](https://nodejs.org/) (v20 or higher)
- npm (comes with Node.js)
- Database (e.g., PostgreSQL, SQLite) configured for Prisma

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

3. **Environment setup:** copy the example environment file and add your database connection string.

   ```bash
   cp .env.server.example .env.server
   ```

   Then open `.env.server` and set your database URL.

4. **Database setup (Prisma):** generate the Prisma client and run the migrations.

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

   Optionally, fill the database with sample data:

   ```bash
   npm run db:seed
   ```

5. **Start the app (client and server together):**

   ```bash
   npm run dev:all
   ```

   The app will be available at [http://localhost:5173](http://localhost:5173).

6. **Email in development (optional):** start [Mailpit](https://mailpit.axllent.org/) to catch the emails the server sends, such as password change notifications.

   ```bash
   docker compose up -d mailpit
   ```

   Keep `SMTP_URL=smtp://localhost:1025` in `.env.server` and open [http://localhost:8025](http://localhost:8025) to read them. Without `SMTP_URL`, emails are printed to the server log instead. In production, set `SMTP_URL` to your provider's SMTP server (Resend, Postmark or any other).

### Running client and server separately

Use these in two terminals if you want separate logs:

```bash
npm run dev:server   # backend (tsx watch, reads .env.server)
npm run dev:client   # frontend (Vite)
```

## 🧪 Running Tests

### Unit and component tests (Vitest)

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

The tests create and delete products in the database from `.env.server`, so point it at a development database.

### Run everything

```bash
npm run test:run && npm run test:e2e
```

## 📁 Project Structure

```text
stockly/
├── prisma/                          # Database schema and seeding
│   ├── schema.prisma                # Prisma schema definition
│   └── seed.ts                      # Database seeding script
├── public/                          # Static assets (images, icons)
├── server/                          # Backend Node.js application
│   ├── dist/                        # Compiled backend code
│   └── src/
│       ├── config/                  # Server configuration (env, etc.)
│       ├── features/                # Feature-based modules
│       │   ├── auth/
│       │   ├── inventory/
│       │   ├── products/
│       │   └── users/
│       ├── generated/               # Prisma client output
│       ├── lib/                     # Shared utilities and helpers
│       │   ├── api-error.ts
│       │   ├── jwt.ts
│       │   ├── prisma.ts
│       │   └── validate.ts
│       ├── middleware/               # Express middlewares
│       │   ├── error-handler.ts
│       │   ├── login-rate-limit.ts
│       │   ├── require-auth.ts
│       │   ├── require-permission.ts
│       │   ├── require-trusted-origin.ts
│       │   └── validation.ts
│       ├── app.ts                    # Express app setup
│       └── index.ts                  # Server entry point
├── src/                              # Frontend React application (Vite)
│   ├── assets/                       # Static assets
│   ├── components/                   # Reusable UI components
│   │   ├── Button.tsx
│   │   ├── Button.test.tsx           # Button variants, disabled and loading tests
│   │   ├── Input.tsx
│   │   ├── Input.test.tsx            # Input accessibility and error tests
│   │   ├── FormField/
│   │   │   ├── FormField.tsx
│   │   │   └── FormField.test.tsx    # FormField label, description and error tests
│   │   └── ThemeToggle/
│   │       ├── ThemeToggle.tsx
│   │       └── ThemeToggle.test.tsx  # Theme toggle interaction tests
│   ├── features/                     # Feature-based modules
│   ├── lib/                          # Shared utilities
│   ├── routes/                       # TanStack Router pages
│   │   ├── _protected/               # Protected routes
│   │   ├── __root.tsx                # Root layout
│   │   ├── _protected.tsx            # Auth guard
│   │   ├── index.tsx                 # Dashboard
│   │   ├── login.tsx
│   │   └── register.tsx
│   ├── stores/                       # Global state (Zustand)
│   │   ├── auth-store.ts
│   │   ├── theme.ts
│   │   └── theme.test.ts             # Theme store and persistence tests
│   ├── test/                         # Test setup
│   │   └── setup.ts                  # jest-dom matchers and automatic cleanup
│   ├── main.tsx                      # App entry point
│   └── router.ts                     # Router configuration
├── package.json
└── vite.config.ts                    # Vite and Vitest configuration (jsdom, setupFiles)
```

## 📄 License

This project is licensed under the MIT License.
