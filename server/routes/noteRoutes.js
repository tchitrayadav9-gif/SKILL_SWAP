const express = require("express");
const {
  deleteNote,
  downloadNote,
  listNotes,
  uploadNote
} = require("../controllers/noteController");
const asyncHandler = require("../middleware/asyncHandler");
const { verifyToken } = require("../middleware/auth");
const { uploadPdfMiddleware } = require("../middleware/upload");

const router = express.Router();

router.use(verifyToken);

router.get("/", asyncHandler(listNotes));
router.post("/upload", uploadPdfMiddleware.single("file"), asyncHandler(uploadNote));
router.post("/", uploadPdfMiddleware.single("file"), asyncHandler(uploadNote));
router.get("/:id/download", asyncHandler(downloadNote));
router.delete("/:id", asyncHandler(deleteNote));

module.exports = router;
