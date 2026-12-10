const mongoose = require("mongoose");
const User = require("../models/User");
const SwapRequest = require("../models/SwapRequest");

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

async function getStats(req, res) {
  const database = mongoose.connection.db;
  const [userCount, usersByRole, swapsByStatus, reviewCount, noteCount] = await Promise.all([
    database.collection("users").countDocuments(),
    database.collection("users").aggregate([
      { $group: { _id: "$role", count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]).toArray(),
    database.collection("swaprequests").aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]).toArray(),
    database.collection("reviews").countDocuments(),
    database.collection("notes").countDocuments()
  ]);
  return res.status(200).json({
    success: true,
    message: "Admin statistics loaded.",
    data: {
      userCount,
      usersByRole,
      swapsByStatus,
      reviewCount,
      noteCount
    }
  });
}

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
  if (typeof req.query.q === "string" && req.query.q.trim()) {
    const query = req.query.q.trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { name: new RegExp(query, "i") },
      { email: new RegExp(query, "i") }
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("name email role isActive createdAt")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter)
  ]);
  return res.status(200).json({
    success: true,
    message: "Users loaded.",
    data: { users, total, page, pages: Math.ceil(total / limit) }
  });
}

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

async function listAdminSwaps(req, res) {
  const status = req.query.status;
  if (status && !["pending", "accepted", "rejected", "completed"].includes(status)) {
    throw invalidInput("Invalid swap status.");
  }
  const swaps = await SwapRequest.find(status ? { status } : {})
    .populate("fromUser", "name email")
    .populate("toUser", "name email")
    .sort({ createdAt: -1 })
    .limit(100);
  return res.status(200).json({
    success: true,
    message: "Swap posts loaded.",
    data: { swaps }
  });
}

async function moderateSwap(req, res) {
  validateObjectId(req.params.id);
  const swap = await SwapRequest.findById(req.params.id);
  if (!swap) {
    return res.status(404).json({ success: false, message: "Swap post was not found." });
  }
  if (req.body.status !== "rejected") {
    throw invalidInput("Admin moderation may mark a swap request as rejected.");
  }
  if (!["pending", "accepted"].includes(swap.status)) {
    return res.status(409).json({
      success: false,
      message: "Only pending or accepted swap posts can be moderated."
    });
  }
  swap.status = "rejected";
  await swap.save();
  return res.status(200).json({
    success: true,
    message: "Swap post moderated.",
    data: { swap }
  });
}

module.exports = {
  deactivateUser,
  getStats,
  listAdminSwaps,
  listUsers,
  moderateSwap,
  updateUser
};
