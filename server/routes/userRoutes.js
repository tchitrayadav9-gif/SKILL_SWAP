const express = require("express");
const {
  getMyProfile,
  getPublicProfile,
  getUserReviews,
  updateMyProfile
} = require("../controllers/userController");
const asyncHandler = require("../middleware/asyncHandler");
const { verifyToken } = require("../middleware/auth");

const router = express.Router();

router.get("/me", verifyToken, asyncHandler(getMyProfile));
router.put("/me", verifyToken, asyncHandler(updateMyProfile));
router.get("/:id/reviews", asyncHandler(getUserReviews));
router.get("/:id", asyncHandler(getPublicProfile));

module.exports = router;
