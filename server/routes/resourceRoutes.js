const express = require("express");
const {
  createResource,
  deleteResource,
  downloadResource,
  getResourceById,
  listResources,
  updateResource
} = require("../controllers/resourceController");
const asyncHandler = require("../middleware/asyncHandler");
const { allowRoles, verifyToken } = require("../middleware/auth");
const { uploadResourcePdfMiddleware } = require("../middleware/upload");

const router = express.Router();

router.use(verifyToken);

router.get("/", asyncHandler(listResources));
router.get("/:id/download", asyncHandler(downloadResource));
router.get("/:id", asyncHandler(getResourceById));
router.post("/", allowRoles("admin"), uploadResourcePdfMiddleware.single("file"), asyncHandler(createResource));
router.put("/:id", allowRoles("admin"), uploadResourcePdfMiddleware.single("file"), asyncHandler(updateResource));
router.delete("/:id", allowRoles("admin"), asyncHandler(deleteResource));

module.exports = router;
