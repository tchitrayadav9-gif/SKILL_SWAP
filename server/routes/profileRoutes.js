const express = require("express");
const {
  getMyProfile,
  updateMyProfile
} = require("../controllers/userController");
const asyncHandler = require("../middleware/asyncHandler");
const { verifyToken } = require("../middleware/auth");

const router = express.Router();

router.get("/", verifyToken, asyncHandler(getMyProfile));
router.put("/", verifyToken, asyncHandler(updateMyProfile));

module.exports = router;
