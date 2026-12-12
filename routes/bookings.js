const express = require("express");
const Listing = require("../models/listing.js");
const Booking = require("../models/booking.js");
const asyncWrap = require("../utils/wrapAsync.js");
const ExpressError = require("../utils/ExpressError.js");
const { requireAuth } = require("../utils/auth.js");
const { validateObjectId, validateBooking } = require("../utils/validation.js");

const listingBookingsRouter = express.Router({ mergeParams: true });
const bookingsRouter = express.Router();

// Create Booking for a Listing
listingBookingsRouter.post(
  "/",
  requireAuth,
  validateObjectId("id"),
  validateBooking,
  asyncWrap(async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    if (!listing) {
      throw new ExpressError(404, "Listing not found!");
    }

    const { checkIn, checkOut, guests, nights } = req.body.booking;
    const totalPrice = nights * (listing.price || 0);

    const booking = new Booking({
      listing: listing._id,
      user: req.user._id,
      checkIn,
      checkOut,
      guests,
      totalPrice,
      status: "confirmed",
    });

    await booking.save();

    req.flash?.(
      "success",
      `Booking confirmed for "${listing.title}" (${nights} ${
        nights === 1 ? "night" : "nights"
      }, ₹${totalPrice.toLocaleString("en-IN")}).`
    );
    res.redirect("/bookings");
  })
);

// List Bookings (user's own bookings, or all bookings for admin)
bookingsRouter.get(
  "/",
  requireAuth,
  asyncWrap(async (req, res) => {
    const query = req.user.role === "admin" ? {} : { user: req.user._id };
    const bookings = await Booking.find(query)
      .populate("listing")
      .populate("user", "username email role")
      .sort({ createdAt: -1 });

    res.render("bookings/index.ejs", { bookings });
  })
);

// Cancel Booking
bookingsRouter.post(
  "/:bookingId/cancel",
  requireAuth,
  validateObjectId("bookingId"),
  asyncWrap(async (req, res) => {
    const { bookingId } = req.params;
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      throw new ExpressError(404, "Booking not found!");
    }

    const isOwner = booking.user.equals(req.user._id);
    if (!isOwner && req.user.role !== "admin") {
      throw new ExpressError(
        403,
        "Forbidden: You can only cancel your own bookings."
      );
    }

    booking.status = "cancelled";
    await booking.save();

    req.flash?.("success", "Booking cancelled.");
    res.redirect("/bookings");
  })
);

module.exports = { listingBookingsRouter, bookingsRouter };
