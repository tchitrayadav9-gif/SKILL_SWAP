const express = require("express");
const {
  getMatches,
  getPublicProfile,
  listStudents
} = require("../controllers/userController");
const asyncHandler = require("../middleware/asyncHandler");
const { verifyToken } = require("../middleware/auth");

const router = express.Router();

// Register /matches before /:id so "matches" is never treated as a MongoDB ObjectId.
router.get("/", verifyToken, asyncHandler(listStudents));
router.get("/matches", verifyToken, asyncHandler(getMatches));
router.get("/:id", asyncHandler(getPublicProfile));

module.exports = router;
