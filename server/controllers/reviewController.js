const mongoose = require("mongoose");
const Review = require("../models/Review");
const SwapRequest = require("../models/SwapRequest");

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// Shared review creation logic used by both POST /api/reviews and POST /api/swaps/:id/reviews.
async function saveReview({ swapRequestId, reviewerId, rating, comment }) {
  if (!mongoose.Types.ObjectId.isValid(swapRequestId)) {
    throw httpError(400, "Invalid swapRequestId.");
  }
  const swap = await SwapRequest.findById(swapRequestId);
  if (!swap) {
    throw httpError(404, "Swap request was not found.");
  }
  if (swap.status !== "completed") {
    throw httpError(409, "Reviews can only be submitted after both participants complete the swap.");
  }

  const fromId = swap.fromUser.toString();
  const toId = swap.toUser.toString();
  const revieweeId = fromId === reviewerId ? toId : toId === reviewerId ? fromId : null;
  if (!revieweeId) {
    throw httpError(403, "Only participants of this swap can submit a review.");
  }
  if (revieweeId === reviewerId) {
    throw httpError(400, "You cannot review yourself.");
  }

  const numericRating = Number(rating);
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5 ||
      typeof comment !== "string" || comment.trim().length < 2 || comment.trim().length > 1000) {
    throw httpError(400, "Provide an integer rating (1 to 5) and feedback (2 to 1000 characters).");
  }

  const existing = await Review.exists({ swapRequest: swap.id, reviewer: reviewerId });
  if (existing) {
    throw httpError(409, "You have already reviewed this swap exchange.");
  }

  return Review.create({
    swapRequest: swap.id,
    reviewer: reviewerId,
    reviewee: revieweeId,
    rating: numericRating,
    comment: comment.trim()
  });
}

// POST /api/reviews
async function createReviewFromBody(req, res) {
  const { swapRequestId, rating, comment } = req.body || {};
  const review = await saveReview({
    swapRequestId,
    reviewerId: req.user.id,
    rating,
    comment
  });
  return res.status(201).json({
    success: true,
    message: "Review submitted.",
    data: { review }
  });
}

// POST /api/swaps/:id/reviews
async function createReviewForSwap(req, res) {
  const { rating, comment } = req.body || {};
  const review = await saveReview({
    swapRequestId: req.params.id,
    reviewerId: req.user.id,
    rating,
    comment
  });
  return res.status(201).json({
    success: true,
    message: "Review submitted.",
    data: { review }
  });
}

// GET /api/swaps/:id/reviews
async function listSwapReviews(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw httpError(400, "Invalid swap request ID.");
  }
  const swap = await SwapRequest.findById(req.params.id);
  if (!swap) {
    return res.status(404).json({ success: false, message: "Swap request was not found." });
  }
  const reviews = await Review.find({ swapRequest: swap.id })
    .populate("reviewer", "name")
    .populate("reviewee", "name")
    .sort({ createdAt: -1 });
  return res.status(200).json({
    success: true,
    message: "Swap reviews loaded.",
    data: { reviews }
  });
}

// GET /api/reviews/student/:id
async function getStudentReviews(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw httpError(400, "Invalid student ID.");
  }
  const studentObjectId = new mongoose.Types.ObjectId(req.params.id);
  const [reviews, summaryRows] = await Promise.all([
    Review.find({ reviewee: studentObjectId })
      .populate("reviewer", "name department")
      .select("rating comment createdAt reviewer swapRequest")
      .sort({ createdAt: -1 })
      .limit(50),
    Review.aggregate([
      { $match: { reviewee: studentObjectId } },
      { $group: { _id: null, averageRating: { $avg: "$rating" }, totalReviews: { $sum: 1 } } }
    ])
  ]);

  const summary = summaryRows[0]
    ? { averageRating: Number(summaryRows[0].averageRating.toFixed(1)), totalReviews: summaryRows[0].totalReviews }
    : { averageRating: 0, totalReviews: 0 };

  return res.status(200).json({
    success: true,
    message: "Student reviews loaded.",
    data: {
      averageRating: summary.averageRating,
      totalReviews: summary.totalReviews,
      reviews
    }
  });
}

module.exports = {
  createReviewForSwap,
  createReviewFromBody,
  getStudentReviews,
  listSwapReviews
};
