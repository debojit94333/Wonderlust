const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const session = require("express-session");

const config = require("./utils/config.js");
const ExpressError = require("./utils/ExpressError.js");
const sessionDetails = require("./utils/Session.js");
const asyncWrap = require("./utils/wrapAsync.js");
const { flashMiddleware } = require("./utils/validation.js");
const { attachCurrentUser } = require("./utils/auth.js");
const Listing = require("./models/listing.js");

const authRoutes = require("./routes/auth.js");
const listings = require("./routes/listings.js");
const listingsId = require("./routes/listingsId.js");
const reviews = require("./routes/reviews.js");
const {
  listingBookingsRouter,
  bookingsRouter,
} = require("./routes/bookings.js");

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.engine("ejs", ejsMate);

app.use(express.static(path.join(__dirname, "public")));
app.use(session(sessionDetails));
app.use(flashMiddleware);
app.use(attachCurrentUser);

// Health Check Route
app.get("/health", (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? "ok" : "degraded",
    db: dbReady ? "connected" : "disconnected",
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Landing Page Route
app.get(
  "/",
  asyncWrap(async (req, res) => {
    const [featuredListings, totalListings, countries] = await Promise.all([
      Listing.find({}).sort({ createdAt: -1, _id: -1 }).limit(6),
      Listing.countDocuments(),
      Listing.distinct("country"),
    ]);

    res.render("home.ejs", {
      featuredListings,
      totalListings,
      countriesCount: countries.filter(Boolean).length,
    });
  })
);

// Application Routes
app.use("/", authRoutes);
app.use("/bookings", bookingsRouter);
app.use("/listings", listings);
app.use("/listings/:id", listingsId);
app.use("/listings/:id/reviews", reviews);
app.use("/listings/:id/bookings", listingBookingsRouter);

// 404 Error Handler
app.use((req, res, next) => {
  next(new ExpressError(404, `Page not found: ${req.originalUrl}`));
});

// Global Error Handler
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || "Something went wrong!";
  res.status(statusCode).render("error.ejs", {
    err: { ...err, statusCode, message },
  });
});

async function connectDB(uri = config.mongoUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  await mongoose.connect(uri);
  return mongoose.connection;
}

async function startServer(port = config.port, mongoUri = config.mongoUri) {
  await connectDB(mongoUri);
  console.log("Connected to MongoDB");

  const server = app.listen(port, () => {
    console.log(`Server is listening on port ${port}`);
  });

  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down gracefully...`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));

  return server;
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
}

module.exports = { app, connectDB, startServer };
