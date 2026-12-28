const mongoose = require("mongoose");
const SkillRequest = require("../models/SkillRequest");
const {
  addCategory,
  addSkill,
  findCategoryByName,
  findSkillByName,
  runInTransaction
} = require("../config/sqlite");

const ALLOWED_DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"];

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function formatSkillRequest(doc) {
  return {
    id: doc.id || String(doc._id),
    skillName: doc.skillName,
    categoryName: doc.categoryName,
    difficultyLevel: doc.difficultyLevel,
    reason: doc.reason || "",
    sourceGoal: doc.sourceGoal || "",
    status: doc.status,
    adminNote: doc.adminNote || "",
    createdSkillId: doc.createdSkillId || null,
    requestedBy: doc.requestedBy,
    reviewedBy: doc.reviewedBy,
    reviewedAt: doc.reviewedAt,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
  };
}

// POST /api/skill-requests (Student)
async function createSkillRequest(req, res) {
  const body = req.body || {};
  const skillName = typeof body.skillName === "string" ? body.skillName.trim() : "";
  const categoryName = typeof body.categoryName === "string" && body.categoryName.trim()
    ? body.categoryName.trim()
    : "Programming";
  const difficultyLevel = typeof body.difficultyLevel === "string" && body.difficultyLevel.trim()
    ? body.difficultyLevel.trim()
    : "Beginner";
  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 400) : "";
  const sourceGoal = typeof body.sourceGoal === "string" ? body.sourceGoal.trim().slice(0, 300) : "";

  if (skillName.length < 2 || skillName.length > 80) {
    throw httpError(400, "Skill or language name must be between 2 and 80 characters.");
  }
  if (categoryName.length < 2 || categoryName.length > 80) {
    throw httpError(400, "Category name must be between 2 and 80 characters.");
  }
  if (!ALLOWED_DIFFICULTIES.includes(difficultyLevel)) {
    throw httpError(400, "difficultyLevel must be Beginner, Intermediate, or Advanced.");
  }

  // Check if this skill is already present in the SQLite catalog
  const existingSkill = await findSkillByName(skillName);
  if (existingSkill) {
    throw httpError(409, `"${existingSkill.skill_name}" is already in the SkillSwap catalog.`);
  }

  // Prevent duplicate pending requests for the same skill name (case-insensitive)
  const existingPending = await SkillRequest.findOne({
    skillName: new RegExp(`^${escapeRegex(skillName)}$`, "i"),
    status: "pending"
  });
  if (existingPending) {
    throw httpError(409, `A request for "${skillName}" is already pending admin review.`);
  }

  const created = await SkillRequest.create({
    requestedBy: req.user.id,
    skillName,
    categoryName,
    difficultyLevel,
    reason,
    sourceGoal
  });

  return res.status(201).json({
    success: true,
    message: "Skill request sent to the admin for review.",
    data: { request: formatSkillRequest(created) }
  });
}

// GET /api/skill-requests/mine (Student)
async function listMySkillRequests(req, res) {
  const requests = await SkillRequest.find({ requestedBy: req.user.id })
    .sort({ createdAt: -1 })
    .limit(50);

  return res.status(200).json({
    success: true,
    message: "Your skill requests retrieved successfully.",
    data: {
      requests: requests.map(formatSkillRequest)
    }
  });
}

// GET /api/admin/skill-requests (Admin)
async function listAdminSkillRequests(req, res) {
  const filter = {};
  if (typeof req.query.status === "string" && ["pending", "approved", "rejected"].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const requests = await SkillRequest.find(filter)
    .populate("requestedBy", "name email collegeName department academicYear")
    .populate("reviewedBy", "name email")
    .sort({ createdAt: -1 })
    .limit(100);

  return res.status(200).json({
    success: true,
    message: "Skill requests retrieved successfully.",
    data: {
      requests: requests.map(formatSkillRequest)
    }
  });
}

// PATCH /api/admin/skill-requests/:id/approve (Admin)
async function approveSkillRequest(req, res) {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw httpError(400, "Invalid skill request ID.");
  }

  const requestDoc = await SkillRequest.findById(id);
  if (!requestDoc) {
    throw httpError(404, "Skill request not found.");
  }
  if (requestDoc.status === "approved") {
    throw httpError(409, "This skill request has already been approved.");
  }

  const body = req.body || {};
  const skillName = typeof body.skillName === "string" && body.skillName.trim()
    ? body.skillName.trim().slice(0, 80)
    : requestDoc.skillName;
  const categoryName = typeof body.categoryName === "string" && body.categoryName.trim()
    ? body.categoryName.trim().slice(0, 80)
    : requestDoc.categoryName;
  const difficultyLevel = typeof body.difficultyLevel === "string" && ALLOWED_DIFFICULTIES.includes(body.difficultyLevel.trim())
    ? body.difficultyLevel.trim()
    : requestDoc.difficultyLevel;
  const description = typeof body.description === "string" && body.description.trim()
    ? body.description.trim().slice(0, 300)
    : requestDoc.reason || `Added from student learning request: ${skillName}`;
  const adminNote = typeof body.adminNote === "string" ? body.adminNote.trim().slice(0, 300) : "";

  let createdSkillId = null;

  await runInTransaction(async () => {
    let category = await findCategoryByName(categoryName);
    let categoryId = category?.category_id;

    if (!categoryId) {
      const catRes = await addCategory(categoryName, `${categoryName} skills`);
      categoryId = catRes.lastID;
    }

    const existingSkill = await findSkillByName(skillName);
    if (existingSkill) {
      createdSkillId = existingSkill.skill_id;
    } else {
      const skillRes = await addSkill(categoryId, skillName, description, difficultyLevel);
      createdSkillId = skillRes.lastID;
    }
  });

  requestDoc.skillName = skillName;
  requestDoc.categoryName = categoryName;
  requestDoc.difficultyLevel = difficultyLevel;
  requestDoc.status = "approved";
  requestDoc.createdSkillId = createdSkillId;
  requestDoc.adminNote = adminNote || "Added to the SkillSwap skill catalog.";
  requestDoc.reviewedBy = req.user.id;
  requestDoc.reviewedAt = new Date();
  await requestDoc.save();

  const populated = await SkillRequest.findById(requestDoc.id)
    .populate("requestedBy", "name email collegeName department academicYear")
    .populate("reviewedBy", "name email");

  return res.status(200).json({
    success: true,
    message: `"${skillName}" approved and added to the SkillSwap catalog.`,
    data: { request: formatSkillRequest(populated) }
  });
}

// PATCH /api/admin/skill-requests/:id/reject (Admin)
async function rejectSkillRequest(req, res) {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw httpError(400, "Invalid skill request ID.");
  }

  const requestDoc = await SkillRequest.findById(id);
  if (!requestDoc) {
    throw httpError(404, "Skill request not found.");
  }
  if (requestDoc.status !== "pending") {
    throw httpError(409, `Cannot reject a request that is already ${requestDoc.status}.`);
  }

  const body = req.body || {};
  const adminNote = typeof body.adminNote === "string" && body.adminNote.trim()
    ? body.adminNote.trim().slice(0, 300)
    : "Reviewed by admin; not added at this time.";

  requestDoc.status = "rejected";
  requestDoc.adminNote = adminNote;
  requestDoc.reviewedBy = req.user.id;
  requestDoc.reviewedAt = new Date();
  await requestDoc.save();

  const populated = await SkillRequest.findById(requestDoc.id)
    .populate("requestedBy", "name email collegeName department academicYear")
    .populate("reviewedBy", "name email");

  return res.status(200).json({
    success: true,
    message: "Skill request marked as rejected.",
    data: { request: formatSkillRequest(populated) }
  });
}

module.exports = {
  approveSkillRequest,
  createSkillRequest,
  listAdminSkillRequests,
  listMySkillRequests,
  rejectSkillRequest
};
