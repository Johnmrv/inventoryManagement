# StockFlow – Inventory Management System

A full-stack, database-driven **Inventory Management System** built with **Node.js, Express.js, MongoDB, Mongoose, EJS, and Bootstrap 5**. It demonstrates CRUD operations, Mongoose relationships with `populate()`, persistent session-based authentication, role-based access control (Admin and Staff), bcrypt password hashing, and AES-256-GCM field-level encryption.

## Deployed Application URL

- **Live URL:** `https://your-app-name.onrender.com` *(replace with your Render/Railway URL after deployment)*

## Key Features

- **Authentication & Sessions:** Login and logout with `express-session` stored persistently in MongoDB via `connect-mongo`, session regeneration on login, session destruction on logout, and hardened cookies (`httpOnly`, `sameSite: 'lax'`, `secure` in production).
- **Role-Based Access Control (RBAC):** Two roles (`admin` and `staff`) enforced by server-side middleware with a dedicated `403 Access Denied` page.
- **Password Protection:** Passwords hashed using `bcryptjs` with 12 salt rounds and verified via `bcrypt.compare()` (never stored in plain text).
- **AES-256-GCM Encryption:** Sensitive supplier fields (`contactPhone` and `accountReference`) are encrypted at rest with a 256-bit key, random 12-byte IV, and 16-byte authentication tag (`iv:authTag:ciphertext`).
- **Full CRUD Operations:** Manage Products, Categories, Suppliers, and User accounts with server-side validation, flash feedback alerts, and confirmation modals before deletion.
- **Search, Filter, Sort, Pagination & Stock Tracking:** Keyword search (by product name or SKU), filter by category or stock status, multi-option sorting, pagination, quick Stock In / Stock Out adjustments, and automatic status calculation (`In Stock`, `Low Stock`, `Out of Stock`).
- **Dashboard Analytics:** Displays total products, total units, total inventory valuation, low-stock and out-of-stock alerts, and recently updated items.

## Database Collections & Relationships

| Collection | Model | Key Fields & Relationships |
| --- | --- | --- |
| `users` | `User` | `fullName`, `username`, `email`, `passwordHash` (bcrypt), `role` (`admin`/`staff`), `isActive` |
| `categories` | `Category` | `name`, `code`, `description` |
| `suppliers` | `Supplier` | `name`, `companyCode`, `contactPerson`, `contactEmail`, `contactPhone` (**AES-256-GCM**), `accountReference` (**AES-256-GCM**), `address` |
| `products` | `Product` | `sku`, `name`, `category` (**ObjectId -> Category**), `supplier` (**ObjectId -> Supplier**), `quantity`, `reorderLevel`, `unitPrice`, `status`, `createdBy` (**ObjectId -> User**), `updatedBy` (**ObjectId -> User**) |
| `sessions` | *(connect-mongo)* | Persistent Express session documents with TTL expiration |

Mongoose `.populate()` is demonstrated on the Dashboard, Product Listing page, and Product Details page (showing related Category, Supplier, and User records).

## Tech Stack

- **Backend:** Node.js, Express.js
- **Database & ODM:** MongoDB (Local / MongoDB Atlas), Mongoose
- **Views & Styling:** EJS, Bootstrap 5, Bootstrap Icons
- **Security:** `express-session`, `connect-mongo`, `bcryptjs`, Node.js built-in `crypto` (AES-256-GCM), `dotenv`

## Local Setup & Installation

1. **Clone the repository:**
   ```bash
   git clone <your-github-repo-url>
   cd inventoryManagement
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your values:
   ```bash
   PORT=3000
   NODE_ENV=development
   MONGODB_URI=mongodb://127.0.0.1:27017/inventory_management
   SESSION_SECRET=<generate-with-crypto>
   ENCRYPTION_KEY=<64-hex-characters>
   ```
   Generate secure keys with Node.js:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

4. **Seed fictional sample data:**
   ```bash
   npm run seed
   ```

5. **Start the server:**
   ```bash
   npm start
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Test Accounts (Fictional Demo Data)

| Role | Username | Email | Password | Permissions |
| --- | --- | --- | --- | --- |
| **Admin** | `admin` | `admin@stockflow.example` | `Admin@1234` | Full CRUD on Products, Categories, Suppliers, and User/Role Management; can delete records and inspect encrypted ciphertext |
| **Staff** | `staff` | `staff@stockflow.example` | `Staff@1234` | View Dashboard, Categories, Suppliers; create/edit Products and perform Stock In/Out; cannot delete records or access User Management (`403 Forbidden`) |

## Deployment Notes (MongoDB Atlas + Render)

1. Create a free MongoDB Atlas cluster and copy your connection string (`MONGODB_URI`).
2. Push this repository to GitHub (`.env` and `node_modules/` are excluded via `.gitignore`).
3. Create a new **Web Service** on Render connected to your GitHub repo:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. Add environment variables in Render Dashboard:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-atlas-connection-string>`
   - `SESSION_SECRET=<64-char-random-hex>`
   - `ENCRYPTION_KEY=<64-char-random-hex>`
5. Run `npm run seed` once against your Atlas database (using Render Shell or temporarily pointing local `.env` to Atlas) so demo accounts and sample data are ready before presentation.
