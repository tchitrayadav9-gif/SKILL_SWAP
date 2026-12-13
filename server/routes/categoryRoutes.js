const express = require("express");
const {
  createCategory,
  getCategories,
  removeCategory,
  updateCategoryById
} = require("../controllers/skillController");
const asyncHandler = require("../middleware/asyncHandler");
const { allowRoles, verifyToken } = require("../middleware/auth");

const router = express.Router();

router.get("/", asyncHandler(getCategories));
router.post("/", verifyToken, allowRoles("admin"), asyncHandler(createCategory));
router.put("/:id", verifyToken, allowRoles("admin"), asyncHandler(updateCategoryById));
router.delete("/:id", verifyToken, allowRoles("admin"), asyncHandler(removeCategory));

module.exports = router;
