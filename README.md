# Scalable E-commerce API

A modular, scalable e-commerce backend built with **Node.js**, **Express**, and **MongoDB**. This project integrates multiple core services into a cohesive, production-ready REST API.

## Features

- **User Service**: Registration, authentication (using Argon2 and JWT tokens), and profiles.
- **Product Catalog Service**: Product listings, categories, and inventory tracking.
- **Shopping Cart Service**: Manage user carts (add, update, and remove items with database persistence).
- **Order Service**: Process orders, keep status states (`pending`, `completed`, `cancelled`), and view purchase history.
- **Payment Service**: Secure Stripe payment processing via the `PaymentIntent` API.
- **Notification Service**: Email (SendGrid) and SMS (Twilio) transactional notifications with database history logging and local simulation fallback mode.

---

## Tech Stack

- **Runtime**: Node.js (ES Modules)
- **Database**: MongoDB (via Mongoose)
- **Security**: Argon2 (password hashing), JSON Web Tokens (authentication)
- **Payments**: Stripe SDK
- **Messaging**: SendGrid SDK, Twilio SDK

---

## Getting Started

### 1. Installation

Clone the repository and install the dependencies:

```bash
git clone <your-repo-url>
cd scalable-ecomerce-api
npm install
```

### 2. Environment Configuration

Create a `.env` file in the root directory (you can copy `.env.example` as a template):

```bash
cp .env.example .env
```

Configure your credentials:
```env
MONGODB_URI=mongodb://localhost:27017/ecommerce
PORT=3000
JWT_SECRET=your_jwt_secret_key

# Optional: Add keys to activate live notifications/payments
STRIPE_SECRET_KEY=sk_test_...
SENDGRID_API_KEY=SG....
SENDGRID_FROM_EMAIL=noreply@yourdomain.com
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=...
TWILIO_PHONE_NUMBER=+1XXXXXXXXXX
```

### 3. Running the Server

Start in development mode:
```bash
npm run dev
```

---

## API Endpoints

### Users
- `POST /api/users/register` - Register a new user
- `POST /api/users/login` - Login and receive JWT token

### Products
- `GET /api/products` - List all products
- `POST /api/products` - Add a new product (Admin)

### Shopping Cart
- `GET /api/cart?userId=<ID>` - Retrieve user's cart
- `POST /api/cart` - Add or increment an item in the cart
- `PATCH /api/cart/:productId` - Update specific item quantity
- `DELETE /api/cart/:productId` - Remove item from cart

### Orders
- `POST /api/orders` - Place a new order
- `GET /api/orders/:id` - Fetch order details by ID
- `GET /api/orders/user/:userId` - Fetch order history for a user
- `PATCH /api/orders/:id/status` - Update order status (triggers notification)

### Payments
- `POST /api/payments` - Initialize a Stripe `PaymentIntent`
- `GET /api/payments/:id` - Fetch payment details
- `PATCH /api/payments/:id/status` - Update status (triggers payment notification)


### Notifications
- `GET /api/notifications` - Retrieve all notification history logs
- `GET /api/notifications/user/:userId` - Fetch logs for a specific user
- `POST /api/notifications/test-email` - Force a test email dispatch
- `POST /api/notifications/test-sms` - Force a test SMS dispatch


### Project URL
https://roadmap.sh/projects/scalable-ecommerce-platform
