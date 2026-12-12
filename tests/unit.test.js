const test = require("node:test");
const assert = require("node:assert/strict");

const ExpressError = require("../utils/ExpressError.js");
const sessionDetails = require("../utils/Session.js");
const User = require("../models/user.js");
const { requireAuth, requireAdmin } = require("../utils/auth.js");
const {
  DEFAULT_LISTING_IMAGE,
  validateObjectId,
  validateListing,
  validateReview,
  validateBooking,
} = require("../utils/validation.js");

function runMiddleware(mw, req) {
  return new Promise((resolve) => {
    mw(req, { redirect: () => resolve("redirected") }, (err) =>
      resolve(err || null)
    );
  });
}

test("Session cookie expires is a valid Date in the future", () => {
  assert.ok(sessionDetails.cookie.expires instanceof Date);
  assert.ok(sessionDetails.cookie.expires.getTime() > Date.now());
  assert.equal(sessionDetails.cookie.httpOnly, true);
});

test("User password hashing and verification works securely", () => {
  const hash = User.hashPassword("SecretPass123!");
  const user = new User({
    username: "tester",
    email: "tester@example.com",
    passwordHash: hash,
    role: "user",
  });
  assert.equal(user.checkPassword("SecretPass123!"), true);
  assert.equal(user.checkPassword("WrongPassword"), false);
});

test("requireAuth and requireAdmin enforce authentication and admin role", async () => {
  const unauthErr = await runMiddleware(requireAuth, {
    method: "POST",
    headers: {},
    user: null,
  });
  assert.ok(unauthErr instanceof ExpressError);
  assert.equal(unauthErr.statusCode, 401);

  const userErr = await runMiddleware(requireAdmin, {
    method: "PUT",
    headers: {},
    user: { role: "user" },
  });
  assert.ok(userErr instanceof ExpressError);
  assert.equal(userErr.statusCode, 403);

  const adminErr = await runMiddleware(requireAdmin, {
    method: "PUT",
    headers: {},
    user: { role: "admin" },
  });
  assert.equal(adminErr, null);
});

test("validateObjectId accepts valid ObjectId and rejects invalid IDs", async () => {
  const mw = validateObjectId("id");

  const okErr = await runMiddleware(mw, {
    params: { id: "507f1f77bcf86cd799439011" },
  });
  assert.equal(okErr, null);

  const badErr = await runMiddleware(mw, { params: { id: "not-an-id" } });
  assert.ok(badErr instanceof ExpressError);
  assert.equal(badErr.statusCode, 400);
});

test("validateListing normalizes valid payload and applies default image", async () => {
  const req = {
    body: {
      listing: {
        title: "  Seaside Villa  ",
        description: "  A quiet villa overlooking the ocean.  ",
        price: "2500",
        location: "Goa",
        country: "India",
        image: { url: "   " },
      },
    },
  };

  const err = await runMiddleware(validateListing, req);
  assert.equal(err, null);
  assert.equal(req.body.listing.title, "Seaside Villa");
  assert.equal(req.body.listing.price, 2500);
  assert.equal(req.body.listing.image.url, DEFAULT_LISTING_IMAGE);
});

test("validateReview accepts rating 1..5 with comment and rejects invalid rating", async () => {
  const okReq = { body: { review: { rating: "5", comment: "  Amazing stay! " } } };
  const okErr = await runMiddleware(validateReview, okReq);
  assert.equal(okErr, null);
  assert.equal(okReq.body.review.rating, 5);
  assert.equal(okReq.body.review.comment, "Amazing stay!");

  const badErr = await runMiddleware(validateReview, {
    body: { review: { rating: "9", comment: "Too high" } },
  });
  assert.ok(badErr instanceof ExpressError);
  assert.equal(badErr.statusCode, 400);
});

test("validateBooking computes nights and rejects invalid dates", async () => {
  const okReq = {
    body: {
      booking: {
        checkIn: "2026-12-20",
        checkOut: "2026-12-23",
        guests: "2",
      },
    },
  };
  const okErr = await runMiddleware(validateBooking, okReq);
  assert.equal(okErr, null);
  assert.equal(okReq.body.booking.nights, 3);
  assert.equal(okReq.body.booking.guests, 2);

  const badErr = await runMiddleware(validateBooking, {
    body: {
      booking: {
        checkIn: "2026-12-23",
        checkOut: "2026-12-20",
        guests: "2",
      },
    },
  });
  assert.ok(badErr instanceof ExpressError);
  assert.equal(badErr.statusCode, 400);
});
