# Stockly 📦

A modern, full-stack inventory management application designed to help you track products, monitor stock levels, and manage inventory value with ease.

## 📸 Aplication

|                                Products List                                |                                 Stock & Inventory                                 |
| :-------------------------------------------------------------------------: | :-------------------------------------------------------------------------------: |
| <img src="./src/assets/products-list.png" alt="Products List" width="400"/> | <img src="./src/assets/stock-inventory.png" alt="Stock & Inventory" width="400"/> |
|   _Manage your catalog, view prices, and see current stock at a glance._    |    _Track total inventory value, set low-stock thresholds, and refresh data._     |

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
- [pnpm](https://pnpm.io/) (recommended) or `npm`
- Database (e.g., PostgreSQL, SQLite) configured for Prisma

### Installation

1. **Clone the repository:**

```bash git clone https://github.com/your-username/stockly.git
cd stockly
```

2. **Install dependencies:**

```bash
pnpm install
```

3. **Environment Setup:** Copy the example environment files and configure your database URL.

```bash
 cp .env.server.example .env.server
```

# Open .env.server and add your database connection string

4. **Database Setup (Prisma):**
   Run the migrations and generate the Prisma client.

```bash
  pnpm prisma migrate dev
  pnpm prisma generate
```

5.**Start the Backend Server:**

```bash
  pnpm --filter server dev
```

#The app will be available at http://localhost:5173.

6.**Start the Frontend App:**
Open a new terminal window and run:

```bash
  pnpm run dev
```

## 📁 Project Structure

```bash
├── server/           # Backend Node.js + Prisma API
│   ├── src/
│   └── tsconfig.json
├── src/              # Frontend React application
│   ├── components/   # Reusable UI components
│   ├── features/     # Feature-specific logic (e.g., products)
│   ├── routes/       # TanStack Router pages
│   ├── stores/       # State management
│   ├── main.tsx      # App entry point
│   └── router.ts     # Router configuration
├── package.json      # Root workspace config
└── pnpm-workspace.yaml
```

## 📄 License

This project is licensed under the MIT License.
