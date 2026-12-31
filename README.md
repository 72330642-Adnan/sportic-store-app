# 🏋️ Sportic Store – E-Commerce Web Application

## 🎓 Academic Project Information

- **Student Name:** Adnan Naji Deeb
- **Student ID:** 72330642
- **University:** Lebanese International University (LIU)
- **Course:** CSCI426 – Advanced Web Programming
- **Phase:** 2 – Full-Stack Development
- **Semester:** Fall 2026–2027
- **Project Type:** Individual Project

## 🔗 Project Links

- **Live Frontend (GitHub Pages):** [Sportic Store](https://72330642-adnan.github.io/sportic-store-app/)
- **Live Backend (Railway):** [Backend API](https://sportic-store-app-production.up.railway.app/)
- **GitHub Repository (Phase 2):** [Source Code](https://github.com/72330642-Adnan/sportic-store-app/tree/phase2)

## 📝 Project Overview

Sportic Store is a responsive e-commerce web application for sportswear and athletic gear. Phase 2 extends the React frontend from Phase 1 into a full-stack application using Node.js, Express.js and a relational MySQL database.

Customers can browse products, select sizes, manage a shopping cart, create orders and view their order history. Administrators can manage products, review customer orders, update order statuses and view store statistics.

## ✨ Key Features

### Customer Features

- Responsive home, shop, product details, about and contact pages.
- Dynamic product catalog loaded from the backend API.
- Shopping cart with size selection, quantity updates and item removal.
- Account registration, login and logout.
- Checkout and order creation with prices calculated by the server.
- Customer dashboard with order history, order details and status information.

### Admin Features

- Admin dashboard with store and order statistics.
- Product CRUD operations: create, read, update and delete.
- View customer orders and update their status.
- Role-based access to protected pages and API endpoints.

### Authentication and Validation

- JWT-based authentication with token expiration.
- Password hashing using bcryptjs.
- New accounts have the customer role by default.
- Admin access is assigned separately by an authorized database administrator.
- Input validation, rate limiting and backend error handling.
- Environment variables for database credentials and other secrets.

### Email Notifications

- Order confirmation and order status notifications using EmailJS.
- Notifications are sent only when email is enabled and the recipient is on the configured allowlist.

## 🛠️ Tech Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, React Router DOM, Bootstrap 5, CSS, Axios |
| Backend | Node.js, Express.js |
| Database | MySQL, mysql2 |
| Authentication | JSON Web Tokens (JWT), bcryptjs |
| Email | EmailJS |
| Version Control | Git and GitHub |
| Frontend Deployment | GitHub Pages, GitHub Actions |
| Backend and Database Deployment | Railway |

## 📂 Project Structure

```text
sportic-store-app/
├── Frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/
│   └── package.json
├── Backend/
│   ├── routes/
│   ├── middleware/
│   ├── services/
│   ├── db.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── database/
│   ├── sportic_store_db.sql
│   └── sportic_store_products_seed.sql
├── .github/workflows/
└── README.md
```

## 🗄️ Database Design

The MySQL database contains four related tables:

| Table | Purpose |
|---|---|
| users | Stores user accounts, unique emails, hashed passwords and roles |
| products | Stores product information, prices, sizes and images |
| orders | Stores customer orders, totals, dates and statuses |
| order_items | Stores the products, selected sizes, prices and quantities in each order |

**Relationships:**

- One user can have many orders.
- One order can have many order items.
- One product can appear in many order items.

Primary keys and foreign keys establish relationships between the tables. The original catalog is populated with 72 products using the provided seed file.

## 🚀 Local Installation & Setup

### 1. Prerequisites

Install Node.js (with npm), Git and MySQL. A local MySQL installation such as WampServer with phpMyAdmin can also be used.

### 2. Clone the Phase 2 repository

```bash
git clone -b phase2 https://github.com/72330642-Adnan/sportic-store-app.git
cd sportic-store-app
```

### 3. Set up the MySQL database

1. Start your local MySQL server.
2. Create an empty database named `sportic_store_db`.
3. Import `database/sportic_store_db.sql` into that database.
4. Import `database/sportic_store_products_seed.sql` once to load the original catalog.
5. Configure a MySQL account with access to the application database.

**Important:** Use the schema file only for a fresh database. It contains DROP TABLE statements. Do not import it over an existing database containing user accounts or orders.

### 4. Configure and run the backend

From the project root, open a terminal:

```bash
cd Backend
npm ci
```

Copy `.env.example` to a new file named `.env` inside the Backend folder. Fill in the correct MySQL credentials and a strong, unique JWT secret. Example local settings:

```dotenv
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=sportic_app
DB_PASSWORD=YOUR_DATABASE_PASSWORD
DB_NAME=sportic_store_db
PORT=5001
JWT_SECRET=YOUR_UNIQUE_JWT_SECRET
EMAIL_ENABLED=false
FRONTEND_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

Replace the example database username and password with your actual local credentials. Configure the remaining EmailJS variables in `.env.example` only if email notifications are required. Never commit the real `.env` file to GitHub.

Start the backend:

```bash
npm start
```

Backend URL: http://127.0.0.1:5001/

### 5. Run the frontend

Open a second terminal from the project root:

```bash
cd Frontend
npm ci
npm start
```

Frontend URL: http://localhost:3000/

The frontend uses the local backend by default. The `REACT_APP_API_URL` variable can be configured to point to a different backend.

### 6. Create test accounts

Register a customer using the application. All registrations receive the customer role by default. To prepare a local admin account, an authorized database administrator can assign the admin role to a designated, securely registered account in the users table.

## 🔌 API Overview

| Method | Endpoint | Access |
|---|---|---|
| POST | /auth/register | Public |
| POST | /auth/login | Public |
| GET | /products | Public |
| GET | /products/:id | Public |
| POST | /products | Admin |
| PUT | /products/:id | Admin |
| DELETE | /products/:id | Admin |
| POST | /orders | Customer |
| GET | /orders | Authenticated (role-based) |
| GET | /orders/:id | Authenticated (role-based) |
| PUT | /orders/:id/status | Admin |
| GET | /dashboard/admin | Admin |
| GET | /dashboard/customer | Customer |

Customers can access their own orders; administrators can review all orders.

## ☁️ Deployment

- The React frontend is built and deployed to GitHub Pages through a GitHub Actions workflow on the `phase2` branch.
- The Express backend and MySQL database are hosted on Railway.
- The production frontend uses the deployed backend API.
- Deployment credentials and sensitive configuration are stored in environment variables, not in the repository.
## 📸 Screenshots

### Website Pages

#### Home Page
![Home Page](./screenshots/home.png)

#### Shop Page
![Shop Page](./screenshots/shop.png)

#### Product Details
![Product Details](./screenshots/product-details.png)

#### Shopping Cart
![Shopping Cart](./screenshots/cart.png)

#### About Us
![About Us](./screenshots/about.png)

#### Contact Us
![Contact Us](./screenshots/contact.png)

### Authentication

#### Login
![Login](./screenshots/login.png)

#### Registration
![Registration](./screenshots/register.png)

### Customer Dashboard

![Customer Dashboard](./screenshots/customer-dashboard.png)

### Admin Dashboard

![Admin Dashboard](./screenshots/admin-dashboard.png)

#### Add Product
![Add Product](./screenshots/add-product.png)

#### Manage Products
![Manage Products](./screenshots/manage-products.png)

#### Manage Orders
![Manage Orders](./screenshots/manage-orders.png)

#### Completed Order
![Completed Order](./screenshots/order-completed.png)

### Responsive Design

#### Mobile Home Page
![Mobile Home](./screenshots/mobile-home.png)

#### Mobile Shop Page
![Mobile Shop](./screenshots/mobile-shop.png)

### Database Design

![Database ERD](./screenshots/database-tables.png)

### Deployment

#### Frontend - GitHub Pages
![GitHub Pages](./screenshots/github-pages.png)

#### Backend and MySQL - Railway
![Railway Deployment](./screenshots/railway-deployment.png)

### Email Notifications

#### Order Confirmation Email
![Order Confirmation](./screenshots/email-confirmation.png)

#### Order Status Update Email
![Order Status Update](./screenshots/email-status-update.png)


## 📜 Individual Contribution Statement

This is an individual academic project for CSCI426 at Lebanese International University (LIU). Adnan Naji Deeb (72330642) is responsible for the implementation, database design, testing, deployment and documentation of the application.

