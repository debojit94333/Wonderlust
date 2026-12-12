const mongoose = require("mongoose");
const ExpressError = require("./ExpressError.js");

const DEFAULT_LISTING_IMAGE =
  "https://www.hostyapp.com/wp-content/uploads/2020/11/Not-so-Important-Airbnb-Amenities.jpeg";

/**
 * Validates that a route parameter is a valid MongoDB ObjectId.
 */
function validateObjectId(paramName = "id") {
  return (req, res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(new ExpressError(400, `Invalid ${paramName} format.`));
    }
    next();
  };
}

/**
 * Validates and normalizes incoming listing payload from forms or JSON requests.
 */
function validateListing(req, res, next) {
  const listing = req.body?.listing;
  if (!listing || typeof listing !== "object") {
    return next(new ExpressError(400, "Listing data is required."));
  }

  const title = typeof listing.title === "string" ? listing.title.trim() : "";
  const description =
    typeof listing.description === "string" ? listing.description.trim() : "";
  const location =
    typeof listing.location === "string" ? listing.location.trim() : "";
  const country =
    typeof listing.country === "string" ? listing.country.trim() : "";
  const price = Number(listing.price);

  if (!title || title.length < 3 || title.length > 100) {
    return next(
      new ExpressError(400, "Title must be between 3 and 100 characters.")
    );
  }
  if (!description || description.length < 10 || description.length > 1000) {
    return next(
      new ExpressError(400, "Description must be between 10 and 1000 characters.")
    );
  }
  if (!Number.isFinite(price) || price < 0 || price > 1000000) {
    return next(
      new ExpressError(400, "Price must be a valid number between 0 and 1,000,000.")
    );
  }
  if (!location || location.length < 2 || location.length > 100) {
    return next(
      new ExpressError(400, "Location must be between 2 and 100 characters.")
    );
  }
  if (!country || country.length < 2 || country.length > 50) {
    return next(
      new ExpressError(400, "Country must be between 2 and 50 characters.")
    );
  }

  const rawImageUrl =
    typeof listing.image === "object" && listing.image !== null
      ? listing.image.url
      : typeof listing.image === "string"
        ? listing.image
        : "";
  const imageUrl = typeof rawImageUrl === "string" ? rawImageUrl.trim() : "";

  if (imageUrl && !/^https?:\/\/.+/i.test(imageUrl)) {
    return next(
      new ExpressError(400, "Image URL must start with http:// or https://.")
    );
  }

  req.body.listing = {
    title,
    description,
    price,
    location,
    country,
    image: {
      filename: listing.image?.filename || "listingimage",
      url: imageUrl || DEFAULT_LISTING_IMAGE,
    },
  };

  next();
}

/**
 * Validates incoming review payload.
 */
function validateReview(req, res, next) {
  const review = req.body?.review;
  if (!review || typeof review !== "object") {
    return next(new ExpressError(400, "Review data is required."));
  }

  const rating = Number(review.rating);
  const comment =
    typeof review.comment === "string" ? review.comment.trim() : "";

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return next(new ExpressError(400, "Rating must be an integer from 1 to 5."));
  }
  if (!comment || comment.length > 500) {
    return next(
      new ExpressError(400, "Comment is required and must be at most 500 characters.")
    );
  }

  req.body.review = { rating, comment };
  next();
}

/**
 * Validates incoming booking payload and computes night count.
 */
function validateBooking(req, res, next) {
  const booking = req.body?.booking;
  if (!booking || typeof booking !== "object") {
    return next(new ExpressError(400, "Booking details are required."));
  }

  const checkIn = new Date(booking.checkIn);
  const checkOut = new Date(booking.checkOut);
  const guests = Number(booking.guests);

  if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime())) {
    return next(
      new ExpressError(400, "Valid check-in and check-out dates are required.")
    );
  }

  const msPerDay = 24 * 60 * 60 * 1000;
  const nights = Math.round((checkOut.getTime() - checkIn.getTime()) / msPerDay);
  if (nights < 1) {
    return next(
      new ExpressError(400, "Check-out date must be after check-in date.")
    );
  }

  if (!Number.isInteger(guests) || guests < 1 || guests > 20) {
    return next(
      new ExpressError(400, "Guests must be a whole number between 1 and 20.")
    );
  }

  req.body.booking = { checkIn, checkOut, guests, nights };
  next();
}

/**
 * Lightweight session flash middleware without external dependencies.
 */
function flashMiddleware(req, res, next) {
  res.locals.flash = req.session?.flash || null;
  if (req.session) {
    delete req.session.flash;
  }

  req.flash = (type, message) => {
    if (req.session) {
      req.session.flash = { type, message };
    }
  };

  res.locals.currentPath = req.path;
  next();
}

module.exports = {
  DEFAULT_LISTING_IMAGE,
  validateObjectId,
  validateListing,
  validateReview,
  validateBooking,
  flashMiddleware,
};
