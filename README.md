# Wonderlust 🌏

## 🗂️ Description

Wonderlust is a full-stack travel stays and booking web application built with Express.js, EJS, and MongoDB. It features a curated landing page, destination search and sorting, role-based authentication (`admin` and `user`), listing management, guest reviews, and stay reservations—fully containerized with Docker and verified by automated unit and integration tests.

## ✨ Key Features

### **Landing Page & Discovery** 🧭
- Editorial landing page (`/`) with live database metrics, travel-style categories, featured stays, and destination search.
- Search listings by title, city, or country (`/listings?q=...`) and sort by newest or nightly price.

### **Authentication & Role-Based Access Control (RBAC)** 🔐
- Session-based authentication (`/signup`, `/login`, `/logout`) with `crypto.scryptSync` password hashing.
- **Admin (`role: "admin"`):** Can create, edit, update, and delete listings, and view all platform bookings.
- **Traveler (`role: "user"`):** Can browse stays, leave star ratings & reviews, delete their own reviews, and book or cancel reservations (receives `403 Forbidden` if attempting to modify listings).

### **Listings, Bookings & Reviews** 🏡
- Full CRUD for listings with schema/route validation and cascade deletion of associated reviews and bookings.
- Interactive stay booking with date validation, automatic total price calculation, and reservation management (`/bookings`).
- Star-rating reviews with average rating calculation per listing.

### **Health, Validation & Error Handling** ⚠️
- `GET /health` endpoint reporting Express and MongoDB readiness for Docker and CI health checks.
- Centralized `ExpressError` handling with proper HTTP status codes (`400`, `401`, `403`, `404`, `500`), ObjectId validation, and session flash banners.

## 🗂️ Folder Structure

```text
Wonderlust/
├── .github/workflows/
│   └── main.yml           # GitHub Actions CI pipeline (MongoDB + checks + tests)
├── init/
│   ├── data.js            # Sample listing dataset
│   └── init.js            # Idempotent database seeder (listings + admin & user accounts)
├── models/
│   ├── booking.js         # Reservation schema
│   ├── listing.js         # Property listing schema + cascade delete hook
│   ├── review.js          # Review schema with author reference
│   └── user.js            # User schema with scrypt password hashing & roles
├── public/css/
│   └── style.css          # Custom styling for landing page, cards, and UI
├── routes/
│   ├── auth.js            # /login, /signup, /logout
│   ├── bookings.js        # /bookings and /listings/:id/bookings
│   ├── listings.js        # /listings (index, search, sort, admin create)
│   ├── listingsId.js      # /listings/:id (show, admin edit/update/delete)
│   └── reviews.js         # /listings/:id/reviews
├── tests/
│   ├── integration.test.js # End-to-end HTTP + MongoDB RBAC, CRUD, review & booking tests
│   └── unit.test.js       # Middleware, hashing & validation unit tests
├── utils/
│   ├── auth.js            # attachCurrentUser, requireAuth, requireAdmin
│   ├── config.js          # Environment configuration (PORT, MONGODB_URI, SESSION_SECRET)
│   ├── ExpressError.js    # Custom HTTP error class
│   ├── Session.js         # express-session configuration
│   ├── validation.js      # Request validators & flash middleware
│   └── wrapAsync.js       # Async route error wrapper
├── views/
│   ├── auth/              # login.ejs, signup.ejs
│   ├── bookings/          # index.ejs
│   ├── includes/          # navbar.ejs, footer.ejs
│   ├── layouts/           # boilerplate.ejs
│   ├── listings/          # index.ejs, show.ejs, new.ejs, edit.ejs
│   ├── error.ejs
│   └── home.ejs           # Landing page
├── .dockerignore
├── .env.example
├── app.js                 # Express app & server entrypoint
├── docker-compose.yml     # MongoDB + full-stack app profile
├── Dockerfile             # Production Node 22 Alpine container
└── package.json
```

## 🛠️ Tech Stack

![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white&style=for-the-badge)
![Express.js](https://img.shields.io/badge/Express.js-000?logo=express&logoColor=white&style=for-the-badge)
![EJS](https://img.shields.io/badge/EJS-F0F0F0?logo=ejs&logoColor=black&style=for-the-badge)
![MongoDB](https://img.shields.io/badge/MongoDB-4ea94b?logo=mongodb&logoColor=white&style=for-the-badge)
![Mongoose](https://img.shields.io/badge/Mongoose-80B107?logo=mongoose&logoColor=white&style=for-the-badge)
![Bootstrap](https://img.shields.io/badge/Bootstrap-563D7C?logo=bootstrap&logoColor=white&style=for-the-badge)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white&style=for-the-badge)

## ⚙️ Local Setup Instructions

1. **Clone the Repository**
   ```bash
   git clone https://github.com/night-spring/Wonderlust.git
   cd Wonderlust
   ```
2. **Configure Environment (Optional)**
   Copy `.env.example` to `.env` and adjust `PORT`, `MONGODB_URI`, or `SESSION_SECRET` if needed.
3. **Install Dependencies**
   ```bash
   npm install
   ```
4. **Start MongoDB with Docker**
   ```bash
   docker compose up -d
   ```
5. **Seed Sample Listings & Default Accounts**
   ```bash
   npm run seed
   ```
   Use `npm run seed:reset` to wipe and re-seed all data.

   **Default Seeded Accounts:**
   | Role | Username | Email | Password | Permissions |
   | :--- | :--- | :--- | :--- | :--- |
   | `admin` | `admin` | `admin@wanderlust.com` | `Admin@123` | Create, edit & delete listings, view all bookings |
   | `user` | `traveler` | `user@wanderlust.com` | `User@123` | Browse stays, book stays, post & delete own reviews |

6. **Start the Application**
   ```bash
   npm start
   ```
   For development with auto-reload: `npm run dev`
7. **Access the Application**
   - Landing page: `http://localhost:8080/`
   - Listings explorer: `http://localhost:8080/listings`
   - Sign in: `http://localhost:8080/login`
   - Bookings: `http://localhost:8080/bookings`
   - Health check: `http://localhost:8080/health`

## 🐳 Full-Stack Docker Deployment

To build and run both `mongodb` and `wonderlust-app` together in containers:

```bash
docker compose --profile full up -d --build
docker compose exec app npm run seed
```

## 🧪 Testing & CI/CD

- **Syntax check:** `npm run check`
- **Unit & integration tests:** `npm test` (uses Node's built-in test runner against `wanderlust_test`)
- **GitHub Actions:** Configured in `.github/workflows/main.yml` to spin up MongoDB and run `npm run check` and `npm test` on pushes and pull requests to `main`/`master`.

<br><br>
<div align="center">
<img src="https://avatars.githubusercontent.com/u/139033817?v=4" width="120" />
<h3>Debojit Roy</h3>
<p>Full-stack Developer.</p>
</div>
<br>
<p align="right">
<img src="https://gitfull.vercel.app/appLogo.png" width="20"/>  <a href="https://gitfull.vercel.app">Made by GitFull</a>
</p>
