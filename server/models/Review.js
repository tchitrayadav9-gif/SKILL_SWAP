const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    swapRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SwapRequest",
      required: true
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    reviewee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, minlength: 2, maxlength: 1000 }
  },
  { timestamps: true }
);

reviewSchema.index({ swapRequest: 1, reviewer: 1 }, { unique: true });

module.exports = mongoose.model("Review", reviewSchema);
