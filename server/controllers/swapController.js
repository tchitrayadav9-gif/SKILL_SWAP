const mongoose = require("mongoose");
const Review = require("../models/Review");
const SwapRequest = require("../models/SwapRequest");
const User = require("../models/User");
const { getSkillsByIds } = require("../config/sqlite");

function invalidInput(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

async function createSwap(req, res) {
  const { toUserId, offeredSkillId, wantedSkillId, meetLink = "" } = req.body || {};
  if (!mongoose.Types.ObjectId.isValid(toUserId) || toUserId === req.user.id) {
    throw invalidInput("Choose another valid student.");
  }
  if (!Number.isInteger(offeredSkillId) || offeredSkillId < 1 ||
      !Number.isInteger(wantedSkillId) || wantedSkillId < 1) {
    throw invalidInput("Choose valid skills for the exchange.");
  }
  if (typeof meetLink !== "string" || (meetLink && !/^https:\/\/meet\.google\.com\//i.test(meetLink))) {
    throw invalidInput("Meet link must be a valid Google Meet HTTPS link.");
  }

  const [sender, recipient] = await Promise.all([
    User.findById(req.user.id).select("skillsKnown skillsWanted"),
    User.findOne({ _id: toUserId, isActive: { $ne: false } }).select("skillsKnown skillsWanted")
  ]);
  if (!recipient) {
    return res.status(404).json({ success: false, message: "Student was not found." });
  }
  if (!sender) {
    return res.status(404).json({ success: false, message: "Your user account was not found." });
  }
  if (!sender.skillsKnown.includes(offeredSkillId) ||
      !recipient.skillsWanted.includes(offeredSkillId) ||
      !recipient.skillsKnown.includes(wantedSkillId) ||
      !sender.skillsWanted.includes(wantedSkillId)) {
    throw invalidInput("The selected skills do not form a matching exchange.");
  }

  const skills = await getSkillsByIds([offeredSkillId, wantedSkillId]);
  if (skills.length !== 2) {
    throw invalidInput("One or more selected skills are no longer available.");
  }
  const skillNames = new Map(skills.map((skill) => [skill.id, skill.name]));
  const swap = await SwapRequest.create({
    fromUser: req.user.id,
    toUser: toUserId,
    offeredSkillId,
    wantedSkillId,
    offeredSkillName: skillNames.get(offeredSkillId),
    wantedSkillName: skillNames.get(wantedSkillId),
    meetLink
  });
  return res.status(201).json({
    success: true,
    message: "Swap request sent.",
    data: { swap }
  });
}

async function listSwaps(req, res) {
  const direction = req.query.direction || "all";
  if (!["all", "sent", "received"].includes(direction)) {
    throw invalidInput("direction must be all, sent, or received.");
  }
  const filter = direction === "sent"
    ? { fromUser: req.user.id }
    : direction === "received"
      ? { toUser: req.user.id }
      : { $or: [{ fromUser: req.user.id }, { toUser: req.user.id }] };

  const swaps = await SwapRequest.find(filter)
    .populate("fromUser", "name")
    .populate("toUser", "name")
    .sort({ createdAt: -1 })
    .limit(100);
  const skillIds = [...new Set(swaps.flatMap((swap) => [
    swap.offeredSkillId,
    swap.wantedSkillId
  ]))];
  const skillMap = new Map((await getSkillsByIds(skillIds)).map((skill) => [skill.id, skill.name]));

  return res.status(200).json({
    success: true,
    message: "Swap requests loaded.",
    data: {
      swaps: swaps.map((swap) => ({
        id: swap.id,
        fromUser: swap.fromUser,
        toUser: swap.toUser,
        offeredSkill: swap.offeredSkillName || skillMap.get(swap.offeredSkillId) || "Unknown skill",
        wantedSkill: swap.wantedSkillName || skillMap.get(swap.wantedSkillId) || "Unknown skill",
        status: swap.status,
        meetLink: swap.meetLink,
        completedAt: swap.completedAt,
        createdAt: swap.createdAt
      }))
    }
  });
}

async function updateSwap(req, res) {
  const swap = await SwapRequest.findById(req.params.id)
    .populate("fromUser", "name")
    .populate("toUser", "name");
  if (!swap) {
    return res.status(404).json({ success: false, message: "Swap request was not found." });
  }
  if (swap.fromUser.id !== req.user.id && swap.toUser.id !== req.user.id) {
    return res.status(403).json({ success: false, message: "Only swap participants can update it." });
  }

  const { status, meetLink } = req.body || {};
  if (meetLink !== undefined) {
    if (typeof meetLink !== "string" || !/^https:\/\/meet\.google\.com\//i.test(meetLink)) {
      throw invalidInput("Meet link must be a valid Google Meet HTTPS link.");
    }
    if (swap.status !== "accepted") {
      throw invalidInput("Add the meeting link after the request is accepted.");
    }
    swap.meetLink = meetLink;
  }

  if (status !== undefined) {
    if (!["accepted", "rejected", "completed"].includes(status)) {
      throw invalidInput("status must be accepted, rejected, or completed.");
    }
    const isRecipient = swap.toUser.id === req.user.id;
    if (["accepted", "rejected"].includes(status)) {
      if (!isRecipient || swap.status !== "pending") {
        return res.status(409).json({
          success: false,
          message: "Only the recipient can accept or reject a pending request."
        });
      }
    } else if (!["fromUser", "toUser"].some((key) => swap[key].id === req.user.id) ||
               swap.status !== "accepted") {
      return res.status(409).json({
        success: false,
        message: "Only participants can complete an accepted request."
      });
    }
    swap.status = status;
    if (status === "completed") {
      swap.completedAt = new Date();
    }
  }

  if (status === undefined && meetLink === undefined) {
    throw invalidInput("Provide a status or a Meet link to update.");
  }
  await swap.save();
  return res.status(200).json({
    success: true,
    message: "Swap request updated.",
    data: { swap }
  });
}

async function createReview(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw invalidInput("Invalid swap request ID.");
  }
  const swap = await SwapRequest.findById(req.params.id);
  if (!swap) {
    return res.status(404).json({ success: false, message: "Swap request was not found." });
  }
  if (swap.status !== "completed") {
    return res.status(409).json({
      success: false,
      message: "Reviews can only be added after a swap is completed."
    });
  }
  const otherParticipant = swap.fromUser.toString() === req.user.id
    ? swap.toUser.toString()
    : swap.toUser.toString() === req.user.id
      ? swap.fromUser.toString()
      : null;
  if (!otherParticipant) {
    return res.status(403).json({ success: false, message: "Only swap participants can leave a review." });
  }

  const { rating, comment } = req.body || {};
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 ||
      typeof comment !== "string" || comment.trim().length < 2 || comment.trim().length > 1000) {
    throw invalidInput("Provide a rating from 1 to 5 and a comment of 2 to 1000 characters.");
  }
  const review = await Review.create({
    swapRequest: swap.id,
    reviewer: req.user.id,
    reviewee: otherParticipant,
    rating,
    comment: comment.trim()
  });
  return res.status(201).json({
    success: true,
    message: "Review submitted.",
    data: { review }
  });
}

async function listReviews(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw invalidInput("Invalid swap request ID.");
  }
  const swap = await SwapRequest.findById(req.params.id);
  if (!swap) {
    return res.status(404).json({ success: false, message: "Swap request was not found." });
  }
  const reviews = await Review.find({ swapRequest: swap.id })
    .populate("reviewer", "name")
    .sort({ createdAt: -1 });
  return res.status(200).json({
    success: true,
    message: "Reviews loaded.",
    data: { reviews }
  });
}

module.exports = { createReview, createSwap, listReviews, listSwaps, updateSwap };
