const express = require("express");
const {
  createReviewFromBody,
  getStudentReviews
} = require("../controllers/reviewController");
const asyncHandler = require("../middleware/asyncHandler");
const { verifyToken } = require("../middleware/auth");

const router = express.Router();

router.post("/", verifyToken, asyncHandler(createReviewFromBody));
router.get("/student/:id", asyncHandler(getStudentReviews));

module.exports = router;
