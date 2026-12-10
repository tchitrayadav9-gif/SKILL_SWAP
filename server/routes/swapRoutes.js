const express = require("express");
const {
  createReview,
  createSwap,
  listReviews,
  listSwaps,
  updateSwap
} = require("../controllers/swapController");
const asyncHandler = require("../middleware/asyncHandler");
const { verifyToken } = require("../middleware/auth");

const router = express.Router();

router.use(verifyToken);
router.get("/", asyncHandler(listSwaps));
router.post("/", asyncHandler(createSwap));
router.patch("/:id", asyncHandler(updateSwap));
router.get("/:id/reviews", asyncHandler(listReviews));
router.post("/:id/reviews", asyncHandler(createReview));

module.exports = router;
