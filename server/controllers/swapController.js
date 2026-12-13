const mongoose = require("mongoose");
const SwapRequest = require("../models/SwapRequest");
const User = require("../models/User");
const { getSkillsByIds } = require("../config/sqlite");

const GOOGLE_MEET_PATTERN = /^https:\/\/meet\.google\.com\/[a-z0-9-]+(\?.*)?$/i;

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function validateMeetLink(meetLink) {
  if (typeof meetLink !== "string") {
    throw httpError(400, "Meet link must be a string.");
  }
  const trimmed = meetLink.trim();
  if (trimmed && !GOOGLE_MEET_PATTERN.test(trimmed)) {
    throw httpError(400, "Meet link must be a valid https://meet.google.com/ link.");
  }
  return trimmed;
}

function parseSessionInput({ sessionDate, sessionTime, sessionDuration }) {
  const updates = {};
  if (sessionDate !== undefined && sessionDate !== null && sessionDate !== "") {
    const parsedDate = new Date(sessionDate);
    if (Number.isNaN(parsedDate.getTime())) {
      throw httpError(400, "sessionDate must be a valid date.");
    }
    updates.sessionDate = parsedDate;
  }
  if (sessionTime !== undefined) {
    if (typeof sessionTime !== "string" || sessionTime.trim().length > 20) {
      throw httpError(400, "sessionTime must be 20 characters or fewer.");
    }
    updates.sessionTime = sessionTime.trim();
  }
  if (sessionDuration !== undefined && sessionDuration !== "") {
    const minutes = Number(sessionDuration);
    if (!Number.isInteger(minutes) || minutes < 15 || minutes > 240) {
      throw httpError(400, "sessionDuration must be an integer between 15 and 240 minutes.");
    }
    updates.sessionDuration = minutes;
  }
  return updates;
}

function formatSwap(swap, skillMap) {
  return {
    id: swap.id,
    fromUser: swap.fromUser,
    toUser: swap.toUser,
    offeredSkillId: swap.offeredSkillId,
    wantedSkillId: swap.wantedSkillId,
    offeredSkill: swap.offeredSkillName || skillMap.get(swap.offeredSkillId) || "Unknown skill",
    wantedSkill: swap.wantedSkillName || skillMap.get(swap.wantedSkillId) || "Unknown skill",
    message: swap.message || "",
    status: swap.status,
    sessionDate: swap.sessionDate,
    sessionTime: swap.sessionTime || "",
    sessionDuration: swap.sessionDuration || 60,
    meetLink: swap.meetLink || "",
    senderCompleted: Boolean(swap.senderCompleted),
    receiverCompleted: Boolean(swap.receiverCompleted),
    completedAt: swap.completedAt,
    createdAt: swap.createdAt,
    updatedAt: swap.updatedAt
  };
}

function isParticipant(swap, userId) {
  const fromId = swap.fromUser._id ? swap.fromUser._id.toString() : swap.fromUser.toString();
  const toId = swap.toUser._id ? swap.toUser._id.toString() : swap.toUser.toString();
  return fromId === userId || toId === userId;
}

// POST /api/swaps
async function createSwap(req, res) {
  const {
    toUserId,
    offeredSkillId,
    wantedSkillId,
    message = "",
    sessionDate,
    sessionTime = "",
    sessionDuration = 60,
    meetLink = ""
  } = req.body || {};

  if (!mongoose.Types.ObjectId.isValid(toUserId) || toUserId === req.user.id) {
    throw httpError(400, "Choose another valid student to send a swap request.");
  }
  const offeredId = Number(offeredSkillId);
  const wantedId = Number(wantedSkillId);
  if (!Number.isInteger(offeredId) || offeredId < 1 ||
      !Number.isInteger(wantedId) || wantedId < 1) {
    throw httpError(400, "Choose valid offeredSkillId and wantedSkillId.");
  }
  if (typeof message !== "string" || message.trim().length > 500) {
    throw httpError(400, "message must be 500 characters or fewer.");
  }

  const cleanMeetLink = validateMeetLink(meetLink);
  const sessionFields = parseSessionInput({ sessionDate, sessionTime, sessionDuration });

  const [sender, recipient] = await Promise.all([
    User.findById(req.user.id).select("skillsKnown skillsWanted"),
    User.findOne({ _id: toUserId, isActive: { $ne: false }, role: "student" }).select("skillsKnown skillsWanted")
  ]);

  if (!sender) {
    return res.status(404).json({ success: false, message: "Your user account was not found." });
  }
  if (!recipient) {
    return res.status(404).json({ success: false, message: "Recipient student was not found." });
  }
  if (!sender.skillsKnown.includes(offeredId) || !recipient.skillsKnown.includes(wantedId)) {
    throw httpError(400, "You must offer a skill you know and request a skill the partner knows.");
  }

  // Prevent duplicate active requests between the same pair of students for the same skills.
  const duplicate = await SwapRequest.exists({
    status: { $in: ["pending", "accepted"] },
    $or: [
      { fromUser: req.user.id, toUser: toUserId, offeredSkillId: offeredId, wantedSkillId: wantedId },
      { fromUser: toUserId, toUser: req.user.id, offeredSkillId: wantedId, wantedSkillId: offeredId }
    ]
  });
  if (duplicate) {
    return res.status(409).json({
      success: false,
      message: "An active swap request for these skills already exists with this student."
    });
  }

  const skills = await getSkillsByIds([offeredId, wantedId]);
  if (skills.length !== 2) {
    throw httpError(400, "One or more selected skills are no longer available.");
  }
  const skillNames = new Map(skills.map((skill) => [skill.skill_id, skill.skill_name]));

  const swap = await SwapRequest.create({
    fromUser: req.user.id,
    toUser: toUserId,
    offeredSkillId: offeredId,
    wantedSkillId: wantedId,
    offeredSkillName: skillNames.get(offeredId),
    wantedSkillName: skillNames.get(wantedId),
    message: message.trim(),
    meetLink: cleanMeetLink,
    ...sessionFields
  });

  return res.status(201).json({
    success: true,
    message: "Swap request sent.",
    data: { swap }
  });
}

// GET /api/swaps?direction=all|sent|received&status=
async function listSwaps(req, res) {
  const direction = req.query.direction || "all";
  if (!["all", "sent", "received"].includes(direction)) {
    throw httpError(400, "direction must be all, sent, or received.");
  }

  const filter = direction === "sent"
    ? { fromUser: req.user.id }
    : direction === "received"
      ? { toUser: req.user.id }
      : { $or: [{ fromUser: req.user.id }, { toUser: req.user.id }] };

  if (req.query.status) {
    if (!["pending", "accepted", "rejected", "completed", "cancelled"].includes(req.query.status)) {
      throw httpError(400, "Invalid swap status filter.");
    }
    filter.status = req.query.status;
  }

  const swaps = await SwapRequest.find(filter)
    .populate("fromUser", "name collegeName department")
    .populate("toUser", "name collegeName department")
    .sort({ createdAt: -1 })
    .limit(100);

  const skillIds = [...new Set(swaps.flatMap((s) => [s.offeredSkillId, s.wantedSkillId]))];
  const skillMap = new Map((await getSkillsByIds(skillIds)).map((s) => [s.skill_id, s.skill_name]));

  return res.status(200).json({
    success: true,
    message: "Swap requests loaded.",
    data: { swaps: swaps.map((swap) => formatSwap(swap, skillMap)) }
  });
}

// GET /api/swaps/:id
async function getSwapById(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw httpError(400, "Invalid swap request ID.");
  }
  const swap = await SwapRequest.findById(req.params.id)
    .populate("fromUser", "name collegeName department")
    .populate("toUser", "name collegeName department");
  if (!swap) {
    return res.status(404).json({ success: false, message: "Swap request was not found." });
  }
  if (!isParticipant(swap, req.user.id) && req.user.role !== "admin") {
    return res.status(403).json({ success: false, message: "Only swap participants can view this request." });
  }

  const skills = await getSkillsByIds([swap.offeredSkillId, swap.wantedSkillId]);
  const skillMap = new Map(skills.map((s) => [s.skill_id, s.skill_name]));
  return res.status(200).json({
    success: true,
    message: "Swap request loaded.",
    data: { swap: formatSwap(swap, skillMap) }
  });
}

async function loadParticipantSwap(swapId, userId) {
  if (!mongoose.Types.ObjectId.isValid(swapId)) {
    throw httpError(400, "Invalid swap request ID.");
  }
  const swap = await SwapRequest.findById(swapId)
    .populate("fromUser", "name")
    .populate("toUser", "name");
  if (!swap) {
    throw httpError(404, "Swap request was not found.");
  }
  if (!isParticipant(swap, userId)) {
    throw httpError(403, "Only swap participants can update this request.");
  }
  return swap;
}

// PATCH /api/swaps/:id/accept
async function acceptSwap(req, res) {
  const swap = await loadParticipantSwap(req.params.id, req.user.id);
  if (swap.toUser._id.toString() !== req.user.id || swap.status !== "pending") {
    return res.status(409).json({
      success: false,
      message: "Only the receiver can accept a pending swap request."
    });
  }
  swap.status = "accepted";
  await swap.save();
  return res.status(200).json({ success: true, message: "Swap request accepted.", data: { swap } });
}

// PATCH /api/swaps/:id/reject
async function rejectSwap(req, res) {
  const swap = await loadParticipantSwap(req.params.id, req.user.id);
  if (swap.toUser._id.toString() !== req.user.id || swap.status !== "pending") {
    return res.status(409).json({
      success: false,
      message: "Only the receiver can reject a pending swap request."
    });
  }
  swap.status = "rejected";
  await swap.save();
  return res.status(200).json({ success: true, message: "Swap request rejected.", data: { swap } });
}

// PATCH /api/swaps/:id/cancel
async function cancelSwap(req, res) {
  const swap = await loadParticipantSwap(req.params.id, req.user.id);
  if (swap.fromUser._id.toString() !== req.user.id || swap.status !== "pending") {
    return res.status(409).json({
      success: false,
      message: "Only the sender can cancel a pending swap request."
    });
  }
  swap.status = "cancelled";
  await swap.save();
  return res.status(200).json({ success: true, message: "Swap request cancelled.", data: { swap } });
}

// PATCH /api/swaps/:id/session
async function updateSwapSession(req, res) {
  const swap = await loadParticipantSwap(req.params.id, req.user.id);
  if (swap.status !== "accepted") {
    return res.status(409).json({
      success: false,
      message: "Session details can only be updated after the swap request is accepted."
    });
  }

  const { sessionDate, sessionTime, sessionDuration, meetLink } = req.body || {};
  const sessionFields = parseSessionInput({ sessionDate, sessionTime, sessionDuration });
  if (meetLink !== undefined) {
    sessionFields.meetLink = validateMeetLink(meetLink);
  }
  if (!Object.keys(sessionFields).length) {
    throw httpError(400, "Provide sessionDate, sessionTime, sessionDuration, or meetLink.");
  }

  Object.assign(swap, sessionFields);
  await swap.save();
  return res.status(200).json({
    success: true,
    message: "Learning session details updated.",
    data: { swap }
  });
}

// PATCH /api/swaps/:id/complete
// Both sender and receiver must confirm completion before status becomes "completed".
async function completeSwap(req, res) {
  const swap = await loadParticipantSwap(req.params.id, req.user.id);
  if (swap.status !== "accepted") {
    return res.status(409).json({
      success: false,
      message: "Only an accepted swap can be confirmed as completed."
    });
  }

  if (swap.fromUser._id.toString() === req.user.id) {
    swap.senderCompleted = true;
  } else if (swap.toUser._id.toString() === req.user.id) {
    swap.receiverCompleted = true;
  }

  if (swap.senderCompleted && swap.receiverCompleted) {
    swap.status = "completed";
    swap.completedAt = new Date();
  }

  await swap.save();
  return res.status(200).json({
    success: true,
    message: swap.status === "completed"
      ? "Both participants confirmed. Swap marked as completed!"
      : "Your completion confirmation has been recorded. Waiting for partner confirmation.",
    data: { swap }
  });
}

// Legacy PATCH /api/swaps/:id handler kept compatible alongside the dedicated routes.
async function updateSwap(req, res) {
  const { status, meetLink, sessionDate, sessionTime, sessionDuration } = req.body || {};
  if (status === "accepted") {
    return acceptSwap(req, res);
  }
  if (status === "rejected") {
    return rejectSwap(req, res);
  }
  if (status === "cancelled") {
    return cancelSwap(req, res);
  }
  if (status === "completed") {
    return completeSwap(req, res);
  }
  if (meetLink !== undefined || sessionDate !== undefined ||
      sessionTime !== undefined || sessionDuration !== undefined) {
    return updateSwapSession(req, res);
  }
  throw httpError(400, "Provide a valid status or session update.");
}

module.exports = {
  acceptSwap,
  cancelSwap,
  completeSwap,
  createSwap,
  getSwapById,
  listSwaps,
  parseSessionInput,
  rejectSwap,
  updateSwap,
  updateSwapSession,
  validateMeetLink
};
