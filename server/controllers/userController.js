const mongoose = require("mongoose");
const User = require("../models/User");
const Review = require("../models/Review");
const { getSkillsByIds } = require("../config/sqlite");

function invalidInput(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function validateSkillIds(ids, fieldName) {
  if (!Array.isArray(ids) || ids.length > 30 ||
      ids.some((id) => !Number.isInteger(id) || id < 1) ||
      new Set(ids).size !== ids.length) {
    throw invalidInput(`${fieldName} must be a list of up to 30 unique skill IDs.`);
  }
}

async function getRating(userId) {
  const [rating] = await Review.aggregate([
    { $match: { reviewee: userId } },
    { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } }
  ]);
  return { average: rating ? Number(rating.average.toFixed(1)) : null, count: rating?.count || 0 };
}

function profileResponse(user, knownSkills, wantedSkills, rating) {
  return {
    id: user.id,
    name: user.name,
    bio: user.bio,
    skillsKnown: knownSkills,
    skillsWanted: wantedSkills,
    rating
  };
}

async function getMyProfile(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, message: "User account was not found." });
  }

  const [knownSkills, wantedSkills] = [
    getSkillsByIds(user.skillsKnown),
    getSkillsByIds(user.skillsWanted)
  ];
  const rating = await getRating(user._id);
  return res.status(200).json({
    success: true,
    message: "Profile loaded.",
    data: { user: profileResponse(user, knownSkills, wantedSkills, rating) }
  });
}

async function updateMyProfile(req, res) {
  const { bio, skillsKnown, skillsWanted } = req.body || {};
  validateSkillIds(skillsKnown, "skillsKnown");
  validateSkillIds(skillsWanted, "skillsWanted");
  if (typeof bio !== "string" || bio.length > 500) {
    throw invalidInput("bio must be a string no longer than 500 characters.");
  }

  const selectedIds = [...new Set([...skillsKnown, ...skillsWanted])];
  const selectedSkills = getSkillsByIds(selectedIds);
  if (selectedSkills.length !== selectedIds.length) {
    throw invalidInput("One or more selected skills do not exist.");
  }

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: { bio: bio.trim(), skillsKnown, skillsWanted } },
    { new: true, runValidators: true }
  );
  if (!user) {
    return res.status(404).json({ success: false, message: "User account was not found." });
  }
  const rating = await getRating(user._id);

  return res.status(200).json({
    success: true,
    message: "Profile updated.",
    data: {
      user: profileResponse(
        user,
        selectedSkills.filter((skill) => skillsKnown.includes(skill.id)),
        selectedSkills.filter((skill) => skillsWanted.includes(skill.id)),
        rating
      )
    }
  });
}

async function getPublicProfile(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid user ID." });
  }
  const user = await User.findOne({ _id: req.params.id, isActive: { $ne: false } })
    .select("name bio skillsKnown skillsWanted");
  if (!user) {
    return res.status(404).json({ success: false, message: "User account was not found." });
  }
  const rating = await getRating(user._id);

  return res.status(200).json({
    success: true,
    message: "Student profile loaded.",
    data: {
      user: profileResponse(
        user,
        getSkillsByIds(user.skillsKnown),
        getSkillsByIds(user.skillsWanted),
        rating
      )
    }
  });
}

async function getUserReviews(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid user ID." });
  }
  const reviews = await Review.find({ reviewee: req.params.id })
    .populate("reviewer", "name")
    .select("rating comment createdAt reviewer")
    .sort({ createdAt: -1 })
    .limit(50);
  return res.status(200).json({
    success: true,
    message: "Student reviews loaded.",
    data: { reviews }
  });
}

module.exports = { getMyProfile, getPublicProfile, getUserReviews, updateMyProfile };
