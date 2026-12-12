const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const { app, connectDB } = require("../app.js");
const Listing = require("../models/listing.js");
const Review = require("../models/review.js");
const User = require("../models/user.js");
const Booking = require("../models/booking.js");
const { ensureDefaultAccounts } = require("../init/init.js");

const TEST_MONGO_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/wanderlust_test";

let server;
let baseUrl;

function extractCookie(res) {
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) return "";
  return setCookie.split(";")[0];
}

async function loginAs(identifier, password) {
  const res = await fetch(`${baseUrl}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    redirect: "manual",
    body: JSON.stringify({ identifier, password }),
  });
  assert.equal(res.status, 302);
  const cookie = extractCookie(res);
  assert.ok(cookie, "Expected session cookie after login");
  return cookie;
}

test.before(async () => {
  await connectDB(TEST_MONGO_URI);
  await Promise.all([
    Listing.deleteMany({}),
    Review.deleteMany({}),
    Booking.deleteMany({}),
    User.deleteMany({}),
  ]);
  await ensureDefaultAccounts();

  server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

test.after(async () => {
  await Promise.all([
    Listing.deleteMany({}),
    Review.deleteMany({}),
    Booking.deleteMany({}),
    User.deleteMany({}),
  ]);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.close();
});

test("GET /health and GET / landing page work without login", async () => {
  const healthRes = await fetch(`${baseUrl}/health`);
  assert.equal(healthRes.status, 200);
  const body = await healthRes.json();
  assert.equal(body.status, "ok");

  const homeRes = await fetch(`${baseUrl}/`);
  assert.equal(homeRes.status, 200);
  const html = await homeRes.text();
  assert.match(html, /Find places that feel like another world\./);
});

test("Auth & RBAC: admin can CRUD listings; user cannot edit listings; user can review and book", async () => {
  const adminCookie = await loginAs("admin", "Admin@123");
  const userCookie = await loginAs("traveler", "User@123");

  // 1. Unauthenticated POST /listings is rejected with 401
  const unauthCreate = await fetch(`${baseUrl}/listings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      listing: {
        title: "Blocked Stay",
        description: "Should fail without authentication.",
        price: 1000,
        location: "Goa",
        country: "India",
      },
    }),
  });
  assert.equal(unauthCreate.status, 401);

  // 2. Regular user attempting to create a listing gets 403 Forbidden
  const userCreate = await fetch(`${baseUrl}/listings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: userCookie,
    },
    body: JSON.stringify({
      listing: {
        title: "User Blocked Stay",
        description: "Regular users cannot create listings.",
        price: 1000,
        location: "Goa",
        country: "India",
      },
    }),
  });
  assert.equal(userCreate.status, 403);

  // 3. Admin creates a listing
  const adminCreate = await fetch(`${baseUrl}/listings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: adminCookie,
    },
    redirect: "manual",
    body: JSON.stringify({
      listing: {
        title: "Cliffside Cabin",
        description: "A tranquil wooden cabin perched above the ocean cliffs.",
        price: 3000,
        location: "Big Sur",
        country: "United States",
        image: { url: "" },
      },
    }),
  });
  assert.equal(adminCreate.status, 302);
  const created = await Listing.findOne({ title: "Cliffside Cabin" });
  assert.ok(created);
  const id = created._id.toString();

  // 4. Regular user attempting to edit or update listing gets 403 Forbidden
  const userEditPage = await fetch(`${baseUrl}/listings/${id}/edit`, {
    headers: { Cookie: userCookie },
  });
  assert.equal(userEditPage.status, 403);

  const userUpdate = await fetch(`${baseUrl}/listings/${id}?_method=PUT`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: userCookie,
    },
    body: JSON.stringify({
      listing: {
        title: "Hacked Title",
        description: "Should be blocked by admin check.",
        price: 1,
        location: "Big Sur",
        country: "United States",
      },
    }),
  });
  assert.equal(userUpdate.status, 403);

  // 5. Admin edits/updates the listing
  const adminEditPage = await fetch(`${baseUrl}/listings/${id}/edit`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(adminEditPage.status, 200);

  const adminUpdate = await fetch(`${baseUrl}/listings/${id}?_method=PUT`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: adminCookie,
    },
    redirect: "manual",
    body: JSON.stringify({
      listing: {
        title: "Cliffside Ocean Cabin",
        description: "Updated tranquil wooden cabin perched above the ocean cliffs.",
        price: 3500,
        location: "Big Sur",
        country: "United States",
        image: { url: "" },
      },
    }),
  });
  assert.equal(adminUpdate.status, 302);
  const updated = await Listing.findById(id);
  assert.equal(updated.title, "Cliffside Ocean Cabin");
  assert.equal(updated.price, 3500);

  // 6. Regular user submits a review
  const reviewRes = await fetch(`${baseUrl}/listings/${id}/reviews`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: userCookie,
    },
    redirect: "manual",
    body: JSON.stringify({
      review: { rating: 5, comment: "Unforgettable ocean sunset!" },
    }),
  });
  assert.equal(reviewRes.status, 302);
  const withReview = await Listing.findById(id).populate("reviews");
  assert.equal(withReview.reviews.length, 1);
  const reviewId = withReview.reviews[0]._id.toString();

  // 7. Regular user books the listing (3 nights * 3500 = 10500)
  const bookRes = await fetch(`${baseUrl}/listings/${id}/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: userCookie,
    },
    redirect: "manual",
    body: JSON.stringify({
      booking: {
        checkIn: "2026-12-20",
        checkOut: "2026-12-23",
        guests: 2,
      },
    }),
  });
  assert.equal(bookRes.status, 302);
  assert.equal(bookRes.headers.get("location"), "/bookings");

  const savedBooking = await Booking.findOne({ listing: id });
  assert.ok(savedBooking);
  assert.equal(savedBooking.totalPrice, 10500);
  assert.equal(savedBooking.status, "confirmed");

  // 8. User views their bookings page and cancels booking
  const bookingsPage = await fetch(`${baseUrl}/bookings`, {
    headers: { Cookie: userCookie },
  });
  assert.equal(bookingsPage.status, 200);
  const bookingsHtml = await bookingsPage.text();
  assert.match(bookingsHtml, /Cliffside Ocean Cabin/);

  const cancelRes = await fetch(
    `${baseUrl}/bookings/${savedBooking._id}/cancel`,
    {
      method: "POST",
      headers: { Cookie: userCookie },
      redirect: "manual",
    }
  );
  assert.equal(cancelRes.status, 302);
  const cancelledBooking = await Booking.findById(savedBooking._id);
  assert.equal(cancelledBooking.status, "cancelled");

  // 9. Regular user cannot delete listing (403); admin deletes listing and cascades reviews + bookings
  const userDelete = await fetch(`${baseUrl}/listings/${id}?_method=DELETE`, {
    method: "POST",
    headers: { Cookie: userCookie },
  });
  assert.equal(userDelete.status, 403);

  const adminDelete = await fetch(`${baseUrl}/listings/${id}?_method=DELETE`, {
    method: "POST",
    headers: { Cookie: adminCookie },
    redirect: "manual",
  });
  assert.equal(adminDelete.status, 302);
  assert.equal(await Listing.findById(id), null);
  assert.equal(await Review.findById(reviewId), null);
  assert.equal(await Booking.findById(savedBooking._id), null);
});

test("Invalid credentials return 401 and invalid IDs return 400", async () => {
  const badLogin = await fetch(`${baseUrl}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: "admin", password: "wrong-password" }),
  });
  assert.equal(badLogin.status, 401);

  const invalidIdRes = await fetch(`${baseUrl}/listings/invalid-object-id`);
  assert.equal(invalidIdRes.status, 400);
});
