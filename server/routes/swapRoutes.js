const express = require("express");
const {
  acceptSwap,
  cancelSwap,
  completeSwap,
  createSwap,
  getSwapById,
  listSwaps,
  rejectSwap,
  updateSwap,
  updateSwapSession
} = require("../controllers/swapController");
const {
  createReviewForSwap,
  listSwapReviews
} = require("../controllers/reviewController");
const asyncHandler = require("../middleware/asyncHandler");
const { verifyToken } = require("../middleware/auth");

const router = express.Router();

router.use(verifyToken);

router.get("/", asyncHandler(listSwaps));
router.post("/", asyncHandler(createSwap));
router.get("/:id", asyncHandler(getSwapById));
router.patch("/:id/accept", asyncHandler(acceptSwap));
router.patch("/:id/reject", asyncHandler(rejectSwap));
router.patch("/:id/cancel", asyncHandler(cancelSwap));
router.patch("/:id/session", asyncHandler(updateSwapSession));
router.patch("/:id/complete", asyncHandler(completeSwap));
router.patch("/:id", asyncHandler(updateSwap));
router.get("/:id/reviews", asyncHandler(listSwapReviews));
router.post("/:id/reviews", asyncHandler(createReviewForSwap));

module.exports = router;
