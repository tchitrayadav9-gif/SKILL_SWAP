const express = require("express");
const {
  createSkillRequest,
  listMySkillRequests
} = require("../controllers/skillRequestController");
const asyncHandler = require("../middleware/asyncHandler");
const { allowRoles, verifyToken } = require("../middleware/auth");

const router = express.Router();

router.use(verifyToken, allowRoles("student", "admin"));

router.post("/", asyncHandler(createSkillRequest));
router.get("/mine", asyncHandler(listMySkillRequests));

module.exports = router;
