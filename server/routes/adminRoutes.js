const express = require("express");
const {
  deactivateUser,
  getStats,
  listAdminNotes,
  listAdminSwaps,
  listUsers,
  moderateSwap,
  removeAdminNote,
  updateUser
} = require("../controllers/adminController");
const { importSkillsCsv } = require("../controllers/csvController");
const asyncHandler = require("../middleware/asyncHandler");
const { allowRoles, verifyToken } = require("../middleware/auth");
const { uploadCsvMiddleware } = require("../middleware/upload");

const router = express.Router();

router.use(verifyToken, allowRoles("admin"));

router.get("/stats", asyncHandler(getStats));
router.get("/users", asyncHandler(listUsers));
router.patch("/users/:id/status", asyncHandler(updateUser));
router.patch("/users/:id", asyncHandler(updateUser));
router.delete("/users/:id", asyncHandler(deactivateUser));
router.get("/swaps", asyncHandler(listAdminSwaps));
router.patch("/swaps/:id", asyncHandler(moderateSwap));
router.get("/notes", asyncHandler(listAdminNotes));
router.delete("/notes/:id", asyncHandler(removeAdminNote));
router.post("/skills/import", uploadCsvMiddleware.single("file"), asyncHandler(importSkillsCsv));

module.exports = router;
