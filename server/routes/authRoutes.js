const express = require("express");
const {
  getCurrentUser,
  login,
  register
} = require("../controllers/authController");
const asyncHandler = require("../middleware/asyncHandler");
const { verifyToken } = require("../middleware/auth");
const { createRateLimiter } = require("../middleware/rateLimit");
const {
  validateLogin,
  validateRegister
} = require("../middleware/validateAuth");

const router = express.Router();

const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: "Too many login attempts. Please wait 15 minutes and try again."
});

router.post("/register", validateRegister, asyncHandler(register));
router.post("/login", loginRateLimiter, validateLogin, asyncHandler(login));
router.get("/me", verifyToken, asyncHandler(getCurrentUser));

module.exports = router;
