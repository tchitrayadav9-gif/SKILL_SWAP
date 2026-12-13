const express = require("express");
const {
  createCategory,
  createSkill,
  exportSkillsCsv,
  getCategories,
  getSkillDetails,
  listSkills,
  removeCategory,
  removeSkill,
  updateCategoryById,
  updateSkillById
} = require("../controllers/skillController");
const { getMatches } = require("../controllers/userController");
const asyncHandler = require("../middleware/asyncHandler");
const { allowRoles, verifyToken } = require("../middleware/auth");
const { importSkillsCsv } = require("../controllers/csvController");
const { uploadCsvMiddleware } = require("../middleware/upload");

const router = express.Router();

// Register specific static routes before dynamic /:id routes to avoid conflicts.
router.get("/", asyncHandler(listSkills));
router.get("/categories", asyncHandler(getCategories));
router.get("/matches", verifyToken, asyncHandler(getMatches));
router.get("/export/csv", verifyToken, allowRoles("admin"), asyncHandler(exportSkillsCsv));
router.post("/categories", verifyToken, allowRoles("admin"), asyncHandler(createCategory));
router.put("/categories/:id", verifyToken, allowRoles("admin"), asyncHandler(updateCategoryById));
router.delete("/categories/:id", verifyToken, allowRoles("admin"), asyncHandler(removeCategory));
router.post("/import/csv", verifyToken, allowRoles("admin"), uploadCsvMiddleware.single("file"), asyncHandler(importSkillsCsv));

router.get("/:id", asyncHandler(getSkillDetails));
router.post("/", verifyToken, allowRoles("admin"), asyncHandler(createSkill));
router.put("/:id", verifyToken, allowRoles("admin"), asyncHandler(updateSkillById));
router.delete("/:id", verifyToken, allowRoles("admin"), asyncHandler(removeSkill));

module.exports = router;
