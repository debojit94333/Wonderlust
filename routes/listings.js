const express = require("express");
const router = express.Router();
const Listing = require("../models/listing.js");
const asyncWrap = require("../utils/wrapAsync.js");
const { requireAuth, requireAdmin } = require("../utils/auth.js");
const { validateListing } = require("../utils/validation.js");

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const SORT_OPTIONS = {
  newest: { createdAt: -1, _id: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
};

// Index Route (public, with search & sort)
router.get(
  "/",
  asyncWrap(async (req, res) => {
    const searchQuery =
      typeof req.query.q === "string" ? req.query.q.trim() : "";
    const sortBy = SORT_OPTIONS[req.query.sort] ? req.query.sort : "newest";

    const filter = {};
    if (searchQuery) {
      const regex = new RegExp(escapeRegex(searchQuery), "i");
      filter.$or = [{ title: regex }, { location: regex }, { country: regex }];
    }

    const data = await Listing.find(filter).sort(SORT_OPTIONS[sortBy]);
    res.render("./listings/index.ejs", { data, searchQuery, sortBy });
  })
);

// New Route (admin only)
router.get("/new", requireAuth, requireAdmin, (req, res) => {
  res.render("./listings/new.ejs");
});

// Create Route (admin only)
router.post(
  "/",
  requireAuth,
  requireAdmin,
  validateListing,
  asyncWrap(async (req, res) => {
    const newListing = new Listing({
      ...req.body.listing,
      owner: req.user._id,
    });
    await newListing.save();
    req.flash?.("success", `Created "${newListing.title}" successfully!`);
    res.redirect("/listings");
  })
);

module.exports = router;
