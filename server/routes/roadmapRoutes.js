const express = require("express");
const { createRoadmap } = require("../controllers/roadmapController");
const asyncHandler = require("../middleware/asyncHandler");
const { verifyToken } = require("../middleware/auth");

const router = express.Router();

router.post("/", verifyToken, asyncHandler(createRoadmap));

module.exports = router;
