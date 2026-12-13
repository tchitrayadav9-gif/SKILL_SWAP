const fsPromises = require("node:fs/promises");
const path = require("node:path");
const mongoose = require("mongoose");
const User = require("../models/User");
const SwapRequest = require("../models/SwapRequest");
const Note = require("../models/Note");
const { getNativeDb } = require("../config/nativeMongo");
const { getSkillCount, getSkillsWithCategories } = require("../config/sqlite");
const { notesUploadDir } = require("../middleware/upload");

function invalidInput(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function validateObjectId(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw invalidInput("Invalid ID.");
  }
}

// GET /api/admin/stats
// Implemented with the NATIVE MongoDB driver (MongoClient) for raw aggregation & counts.
async function getStats(req, res) {
  const db = getNativeDb();

  const [
    totalStudents,
    activeStudents,
    usersByRole,
    totalSwaps,
    pendingSwaps,
    completedExchanges,
    swapsByStatus,
    totalNotes,
    ratingSummary,
    totalSkills
  ] = await Promise.all([
    db.collection("users").countDocuments({ role: "student" }),
    db.collection("users").countDocuments({ role: "student", isActive: true }),
    db.collection("users").aggregate([
      { $group: { _id: "$role", count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]).toArray(),
    db.collection("swaprequests").countDocuments(),
    db.collection("swaprequests").countDocuments({ status: "pending" }),
    db.collection("swaprequests").countDocuments({ status: "completed" }),
    db.collection("swaprequests").aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]).toArray(),
    db.collection("notes").countDocuments(),
    db.collection("reviews").aggregate([
      { $match: { rating: { $gte: 1 } } },
      { $group: { _id: null, averageRating: { $avg: "$rating" }, totalReviews: { $sum: 1 } } }
    ]).toArray(),
    getSkillCount()
  ]);

  const avgRating = ratingSummary[0]?.averageRating
    ? Number(ratingSummary[0].averageRating.toFixed(1))
    : 0;

  return res.status(200).json({
    success: true,
    message: "Admin statistics loaded via native MongoDB driver.",
    data: {
      totalStudents,
      activeStudents,
      totalSkills,
      totalSwaps,
      pendingSwaps,
      completedExchanges,
      totalNotes,
      averageRating: avgRating,
      totalReviews: ratingSummary[0]?.totalReviews || 0,
      usersByRole,
      swapsByStatus
    }
  });
}

// GET /api/admin/users
async function listUsers(req, res) {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 20);
  if (!Number.isInteger(page) || page < 1 ||
      !Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw invalidInput("page must be positive and limit must be between 1 and 50.");
  }

  const filter = {};
  if (req.query.role) {
    if (!["student", "admin"].includes(req.query.role)) {
      throw invalidInput("role must be student or admin.");
    }
    filter.role = req.query.role;
  }
  if (req.query.active !== undefined) {
    if (!["true", "false"].includes(req.query.active)) {
      throw invalidInput("active must be true or false.");
    }
    filter.isActive = req.query.active === "true";
  }
  const searchRaw = req.query.search ?? req.query.q ?? "";
  if (typeof searchRaw === "string" && searchRaw.trim()) {
    const query = searchRaw.trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { name: new RegExp(query, "i") },
      { email: new RegExp(query, "i") },
      { department: new RegExp(query, "i") }
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("name email role collegeName department academicYear isActive createdAt")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter)
  ]);

  return res.status(200).json({
    success: true,
    message: "Users loaded.",
    data: { users, total, page, pages: Math.max(1, Math.ceil(total / limit)) }
  });
}

// PATCH /api/admin/users/:id/status (and PATCH /api/admin/users/:id)
async function updateUser(req, res) {
  validateObjectId(req.params.id);
  req.body = req.body || {};
  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(404).json({ success: false, message: "User was not found." });
  }

  const hasRole = Object.prototype.hasOwnProperty.call(req.body, "role");
  const hasActive = Object.prototype.hasOwnProperty.call(req.body, "isActive");
  if (!hasRole && !hasActive) {
    throw invalidInput("Provide role and/or isActive.");
  }
  if (hasRole && !["student", "admin"].includes(req.body.role)) {
    throw invalidInput("role must be student or admin.");
  }
  if (hasActive && typeof req.body.isActive !== "boolean") {
    throw invalidInput("isActive must be true or false.");
  }
  if (user.id === req.user.id &&
      ((hasRole && req.body.role !== "admin") || (hasActive && !req.body.isActive))) {
    return res.status(409).json({
      success: false,
      message: "You cannot remove your own admin access or deactivate your account."
    });
  }

  const losesAdminAccess = user.role === "admin" &&
    ((hasRole && req.body.role !== "admin") || (hasActive && !req.body.isActive));
  if (losesAdminAccess && await User.countDocuments({ role: "admin", isActive: true }) <= 1) {
    return res.status(409).json({
      success: false,
      message: "The last active admin cannot be demoted or deactivated."
    });
  }
  if (hasRole) user.role = req.body.role;
  if (hasActive) user.isActive = req.body.isActive;
  await user.save();

  return res.status(200).json({
    success: true,
    message: "User updated.",
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive
      }
    }
  });
}

async function deactivateUser(req, res) {
  validateObjectId(req.params.id);
  if (req.params.id === req.user.id) {
    return res.status(409).json({
      success: false,
      message: "You cannot deactivate your own account."
    });
  }
  req.body = { isActive: false };
  return updateUser(req, res);
}

// GET /api/admin/swaps
async function listAdminSwaps(req, res) {
  const status = req.query.status;
  if (status && !["pending", "accepted", "rejected", "completed", "cancelled"].includes(status)) {
    throw invalidInput("Invalid swap status.");
  }
  const swaps = await SwapRequest.find(status ? { status } : {})
    .populate("fromUser", "name email")
    .populate("toUser", "name email")
    .sort({ createdAt: -1 })
    .limit(100);
  return res.status(200).json({
    success: true,
    message: "Swap requests loaded.",
    data: { swaps }
  });
}

// PATCH /api/admin/swaps/:id
async function moderateSwap(req, res) {
  validateObjectId(req.params.id);
  const swap = await SwapRequest.findById(req.params.id);
  if (!swap) {
    return res.status(404).json({ success: false, message: "Swap request was not found." });
  }
  if (!["rejected", "cancelled"].includes(req.body?.status)) {
    throw invalidInput("Admin moderation may mark a swap request as rejected or cancelled.");
  }
  if (!["pending", "accepted"].includes(swap.status)) {
    return res.status(409).json({
      success: false,
      message: "Only pending or accepted swap requests can be moderated."
    });
  }
  swap.status = req.body.status;
  await swap.save();
  return res.status(200).json({
    success: true,
    message: "Swap request moderated.",
    data: { swap }
  });
}

// GET /api/admin/notes
async function listAdminNotes(req, res) {
  const allSkills = await getSkillsWithCategories();
  const skillMap = new Map(allSkills.map((s) => [s.skill_id, s]));

  const notes = await Note.find({})
    .populate("uploadedBy", "name email department")
    .sort({ createdAt: -1 })
    .limit(100);

  return res.status(200).json({
    success: true,
    message: "Admin notes loaded.",
    data: {
      notes: notes.map((note) => {
        const skill = skillMap.get(note.skillId);
        return {
          id: note.id,
          title: note.title,
          description: note.description,
          skillId: note.skillId,
          skillName: skill?.skill_name || "Unknown skill",
          uploadedBy: note.uploadedBy,
          originalName: note.originalName,
          fileSize: note.fileSize,
          downloadCount: note.downloadCount,
          createdAt: note.createdAt
        };
      })
    }
  });
}

// DELETE /api/admin/notes/:id
async function removeAdminNote(req, res) {
  validateObjectId(req.params.id);
  const note = await Note.findById(req.params.id);
  if (!note) {
    return res.status(404).json({ success: false, message: "Note was not found." });
  }

  const filePath = path.join(notesUploadDir, path.basename(note.storedFilename));
  await fsPromises.unlink(filePath).catch((err) => {
    if (err.code !== "ENOENT") throw err;
  });
  await note.deleteOne();

  return res.status(200).json({
    success: true,
    message: "Note removed by administrator.",
    data: {}
  });
}

module.exports = {
  deactivateUser,
  getStats,
  listAdminNotes,
  listAdminSwaps,
  listUsers,
  moderateSwap,
  removeAdminNote,
  updateUser
};
