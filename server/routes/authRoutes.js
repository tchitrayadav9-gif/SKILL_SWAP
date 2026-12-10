const express = require("express");
const {
  getCurrentUser,
  login,
  register
} = require("../controllers/authController");
const asyncHandler = require("../middleware/asyncHandler");
const { verifyToken } = require("../middleware/auth");
const {
  validateLogin,
  validateRegister
} = require("../middleware/validateAuth");

const router = express.Router();

router.post("/register", validateRegister, asyncHandler(register));
router.post("/login", validateLogin, asyncHandler(login));
router.get("/me", verifyToken, asyncHandler(getCurrentUser));

module.exports = router;
