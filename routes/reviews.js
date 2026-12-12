const express = require("express");
const router = express.Router({ mergeParams: true });
const Listing = require("../models/listing.js");
const Review = require("../models/review.js");
const asyncWrap = require("../utils/wrapAsync.js");
const ExpressError = require("../utils/ExpressError.js");
const { requireAuth } = require("../utils/auth.js");
const { validateObjectId, validateReview } = require("../utils/validation.js");

router.use(validateObjectId("id"));

// Create Review Route (authenticated users & admins)
router.post(
  "/",
  requireAuth,
  validateReview,
  asyncWrap(async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    if (!listing) {
      throw new ExpressError(404, "Listing not found!");
    }

    const newReview = new Review({
      ...req.body.review,
      author: req.user._id,
    });
    listing.reviews.push(newReview);

    await newReview.save();
    await listing.save();

    req.flash?.("success", "Review added successfully!");
    res.redirect(`/listings/${id}`);
  })
);

// Delete Review Route (review author or admin)
router.delete(
  "/:reviewId",
  requireAuth,
  validateObjectId("reviewId"),
  asyncWrap(async (req, res) => {
    const { id, reviewId } = req.params;

    const review = await Review.findById(reviewId);
    if (!review) {
      throw new ExpressError(404, "Review not found!");
    }

    const isAuthor = review.author && review.author.equals(req.user._id);
    if (!isAuthor && req.user.role !== "admin") {
      throw new ExpressError(
        403,
        "Forbidden: You can only delete your own reviews."
      );
    }

    const listing = await Listing.findByIdAndUpdate(id, {
      $pull: { reviews: reviewId },
    });
    if (!listing) {
      throw new ExpressError(404, "Listing not found!");
    }

    await Review.findByIdAndDelete(reviewId);

    req.flash?.("success", "Review deleted.");
    res.redirect(`/listings/${id}`);
  })
);

module.exports = router;
