const express = require("express");
const { createRoadmap } = require("../controllers/roadmapController");
const asyncHandler = require("../middleware/asyncHandler");
const { verifyToken } = require("../middleware/auth");
const { createRateLimiter } = require("../middleware/rateLimit");

const router = express.Router();

const aiRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: "Too many AI roadmap requests. Please wait a few minutes before trying again."
});

router.post("/roadmap", verifyToken, aiRateLimiter, asyncHandler(createRoadmap));
router.post("/", verifyToken, aiRateLimiter, asyncHandler(createRoadmap));

module.exports = router;
