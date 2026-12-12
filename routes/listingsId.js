const express = require("express");
const router = express.Router({ mergeParams: true });
const Listing = require("../models/listing.js");
const asyncWrap = require("../utils/wrapAsync.js");
const ExpressError = require("../utils/ExpressError.js");
const { requireAuth, requireAdmin } = require("../utils/auth.js");
const { validateObjectId, validateListing } = require("../utils/validation.js");

router.use(validateObjectId("id"));

// Edit Route (admin only)
router.get(
  "/edit",
  requireAuth,
  requireAdmin,
  asyncWrap(async (req, res) => {
    const { id } = req.params;
    const listingData = await Listing.findById(id);
    if (!listingData) {
      throw new ExpressError(404, "Listing not found!");
    }
    res.render("./listings/edit.ejs", { listingData });
  })
);

// Show Route (public)
router.get(
  "/",
  asyncWrap(async (req, res) => {
    const { id } = req.params;
    const listingData = await Listing.findById(id)
      .populate("owner", "username role")
      .populate({
        path: "reviews",
        populate: { path: "author", select: "username role" },
      });

    if (!listingData) {
      throw new ExpressError(404, "Listing not found!");
    }
    const reviews = listingData.reviews || [];
    const avgRating =
      reviews.length > 0
        ? (
            reviews.reduce((sum, r) => sum + (r.rating || 0), 0) /
            reviews.length
          ).toFixed(1)
        : null;

    res.render("./listings/show.ejs", { listingData, avgRating });
  })
);

// Update Route (admin only)
router.put(
  "/",
  requireAuth,
  requireAdmin,
  validateListing,
  asyncWrap(async (req, res) => {
    const { id } = req.params;
    const updatedListing = await Listing.findByIdAndUpdate(
      id,
      req.body.listing,
      { new: true, runValidators: true }
    );
    if (!updatedListing) {
      throw new ExpressError(404, "Listing not found!");
    }
    req.flash?.("success", `Updated "${updatedListing.title}" successfully!`);
    res.redirect(`/listings/${id}`);
  })
);

// Delete Route (admin only)
router.delete(
  "/",
  requireAuth,
  requireAdmin,
  asyncWrap(async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findByIdAndDelete(id);
    if (!listing) {
      throw new ExpressError(404, "Listing not found!");
    }
    req.flash?.("success", `Deleted "${listing.title}".`);
    res.redirect("/listings");
  })
);

module.exports = router;
