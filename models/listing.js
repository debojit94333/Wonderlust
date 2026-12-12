const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const Review = require("./review.js");
const Booking = require("./booking.js");

const listingSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    image: {
      filename: {
        type: String,
        default: "listingimage",
      },
      url: {
        type: String,
        default:
          "https://www.hostyapp.com/wp-content/uploads/2020/11/Not-so-Important-Airbnb-Amenities.jpeg",
        set: (v) =>
          v === ""
            ? "https://www.hostyapp.com/wp-content/uploads/2020/11/Not-so-Important-Airbnb-Amenities.jpeg"
            : v,
      },
    },
    price: {
      type: Number,
      min: [0, "Price cannot be negative"],
    },
    location: {
      type: String,
      trim: true,
    },
    country: {
      type: String,
      trim: true,
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    reviews: [
      {
        type: Schema.Types.ObjectId,
        ref: "Review",
      },
    ],
  },
  { timestamps: true }
);

// Cascade delete middleware - delete reviews and bookings when listing is deleted
listingSchema.post("findOneAndDelete", async function (doc) {
  if (doc) {
    await Promise.all([
      Review.deleteMany({ _id: { $in: doc.reviews } }),
      Booking.deleteMany({ listing: doc._id }),
    ]);
    console.log(
      `Deleted ${doc.reviews.length} reviews and associated bookings for listing: ${doc.title}`
    );
  }
});

const Listing = mongoose.model("Listing", listingSchema);
module.exports = Listing;
