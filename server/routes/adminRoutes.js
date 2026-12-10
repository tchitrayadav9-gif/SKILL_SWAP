const express = require("express");
const {
  deactivateUser,
  getStats,
  listAdminSwaps,
  listUsers,
  moderateSwap,
  updateUser
} = require("../controllers/adminController");
const asyncHandler = require("../middleware/asyncHandler");
const { allowRoles, verifyToken } = require("../middleware/auth");

const router = express.Router();

router.use(verifyToken, allowRoles("admin"));
router.get("/stats", asyncHandler(getStats));
router.get("/users", asyncHandler(listUsers));
router.patch("/users/:id", asyncHandler(updateUser));
router.delete("/users/:id", asyncHandler(deactivateUser));
router.get("/swaps", asyncHandler(listAdminSwaps));
router.patch("/swaps/:id", asyncHandler(moderateSwap));

module.exports = router;
