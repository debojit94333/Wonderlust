# Wonderlust 🌏

## 🗂️ Description

Wonderlust is a full-stack web application built with Express.js, EJS, and MongoDB. It's designed to allow users to create, view, and manage listings, which can include details like title, description, image, price, location, and country. The application also supports user reviews for each listing. This project is ideal for developers looking to understand how to build a robust web application with data modeling, routing, and user interaction.

## ✨ Key Features

### **Listings Management** 📝
- Create new listings with details like title, description, image URL, price, location, and country.
- View a list of all listings with essential details.
- Show detailed information about individual listings, including reviews.
- Edit and update existing listings.

### **Reviews Management** 💬
- Create new reviews for listings with a comment and rating.
- View all reviews for a listing.

### **User Interface** 🌐
- Navigation bar with links to home, listings, and actions like adding new listings, signing up, and logging in.
- Responsive design with Bootstrap.

### **Error Handling** ⚠️
- Custom error handling with Express error handling middleware.
- Display error messages to users.

## 🗂️ Folder Structure

```mermaid
graph TD;
  src-->app.js;
  src-->init;
  src-->models;
  src-->routes;
  src-->utils;
  src-->views;
  init-->data.js;
  init-->init.js;
  models-->listing.js;
  models-->review.js;
  routes-->listings.js;
  routes-->listingsId.js;
  routes-->reviews.js;
  utils-->ExpressError.js;
  utils-->Session.js;
  utils-->wrapAsync.js;
  views-->layouts;
  views-->listings;
  views-->includes;
```

## 🛠️ Tech Stack

![Express.js](https://img.shields.io/badge/Express.js-000?logo=express&logoColor=white&style=for-the-badge)
![EJS](https://img.shields.io/badge/EJS-F0F0F0?logo=ejs&logoColor=black&style=for-the-badge)
![MongoDB](https://img.shields.io/badge/MongoDB-4ea94b?logo=mongodb&logoColor=white&style=for-the-badge)
![Mongoose](https://img.shields.io/badge/Mongoose-80B107?logo=mongoose&logoColor=white&style=for-the-badge)
![Bootstrap](https://img.shields.io/badge/Bootstrap-563D7C?logo=bootstrap&logoColor=white&style=for-the-badge)

## ⚙️ Setup Instructions

1. **Clone the Repository**
   ```bash
    git clone https://github.com/night-spring/Wonderlust.git
    ```
2. **Install Dependencies**
   ```bash
    cd Wonderlust
    npm install
    ```
4. **Start MongoDB (Docker)**
   ```bash
   docker compose up -d
   ```
5. **Seed Sample Listings (Optional)**
   ```bash
   npm run seed
   ```
6. **Start the Application**
   ```bash
   npm start
   ```
7. **Access the Application**
   Open your browser and navigate to `http://localhost:8080`.
   - Landing page: `http://localhost:8080/`
   - Listings explorer: `http://localhost:8080/listings`
   - Health check: `http://localhost:8080/health`

## 🧪 Testing & CI/CD

- Run syntax checks: `npm run check`
- Run unit and integration tests: `npm test`
- Full containerized stack (App + MongoDB): `docker compose --profile full up -d --build`
- GitHub Actions workflow is configured in `.github/workflows/main.yml`.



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
    
