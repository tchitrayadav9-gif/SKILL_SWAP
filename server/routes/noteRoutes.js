const express = require("express");
const { downloadNote, listNotes, uploadNote } = require("../controllers/noteController");
const asyncHandler = require("../middleware/asyncHandler");
const { verifyToken } = require("../middleware/auth");

const router = express.Router();

router.use(verifyToken);
router.get("/", asyncHandler(listNotes));
router.post("/", asyncHandler(uploadNote));
router.get("/:id/download", asyncHandler(downloadNote));

module.exports = router;
