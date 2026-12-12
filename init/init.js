const mongoose = require("mongoose");
const Data = require("./data.js");
const Listing = require("../models/listing.js");
const User = require("../models/user.js");
const Review = require("../models/review.js");
const Booking = require("../models/booking.js");
const config = require("../utils/config.js");

const DEFAULT_ACCOUNTS = [
  {
    username: "admin",
    email: "admin@wanderlust.com",
    password: process.env.ADMIN_PASSWORD || "Admin@123",
    role: "admin",
  },
  {
    username: "traveler",
    email: "user@wanderlust.com",
    password: process.env.USER_PASSWORD || "User@123",
    role: "user",
  },
];

async function ensureDefaultAccounts() {
  const results = {};
  for (const acct of DEFAULT_ACCOUNTS) {
    let user = await User.findOne({ username: acct.username });
    if (!user) {
      user = new User({
        username: acct.username,
        email: acct.email,
        passwordHash: User.hashPassword(acct.password),
        role: acct.role,
      });
      await user.save();
      console.log(`Created ${acct.role} account: ${acct.username}`);
    }
    results[acct.role] = user;
  }
  return results;
}

async function seedDB({ reset = false, uri = config.mongoUri } = {}) {
  await mongoose.connect(uri);

  if (reset) {
    await Promise.all([
      Listing.deleteMany({}),
      Review.deleteMany({}),
      Booking.deleteMany({}),
      User.deleteMany({}),
    ]);
    console.log("Cleared existing listings, reviews, bookings, and users.");
  }

  const accounts = await ensureDefaultAccounts();
  const existingCount = await Listing.countDocuments();

  if (existingCount > 0 && !reset) {
    console.log(
      `Database already has ${existingCount} listings. Accounts verified.`
    );
    return { inserted: 0, existing: existingCount, accounts };
  }

  const listingsWithOwner = Data.data.map((item) => ({
    ...item,
    owner: accounts.admin._id,
  }));

  const inserted = await Listing.insertMany(listingsWithOwner);
  console.log(`Seeded ${inserted.length} listings successfully.`);
  return { inserted: inserted.length, existing: 0, accounts };
}

if (require.main === module) {
  const reset = process.argv.includes("--reset");
  seedDB({ reset })
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await mongoose.connection.close();
    });
}

module.exports = { seedDB, ensureDefaultAccounts, DEFAULT_ACCOUNTS };
