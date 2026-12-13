const mongoose = require("mongoose");
const User = require("../models/User");
const Review = require("../models/Review");
const SwapRequest = require("../models/SwapRequest");
const { getSkillsByIds, getSkillsWithCategories } = require("../config/sqlite");
const { calculateMatchScore } = require("../services/matchingService");

function invalidInput(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function validateSkillIds(ids, fieldName) {
  if (!Array.isArray(ids) || ids.length > 30 ||
      ids.some((id) => !Number.isInteger(id) || id < 1) ||
      new Set(ids).size !== ids.length) {
    throw invalidInput(`${fieldName} must be a list of up to 30 unique skill IDs.`);
  }
}

async function getRatingMap(userIds) {
  if (!userIds.length) {
    return new Map();
  }
  const rows = await Review.aggregate([
    { $match: { reviewee: { $in: userIds } } },
    { $group: { _id: "$reviewee", average: { $avg: "$rating" }, count: { $sum: 1 } } }
  ]);
  return new Map(
    rows.map((row) => [
      row._id.toString(),
      { average: Number(row.average.toFixed(1)), count: row.count }
    ])
  );
}

async function getCompletedExchangeMap(userIds) {
  if (!userIds.length) {
    return new Map();
  }
  const completedSwaps = await SwapRequest.find({
    status: "completed",
    $or: [{ fromUser: { $in: userIds } }, { toUser: { $in: userIds } }]
  }).select("fromUser toUser");

  const counts = new Map();
  for (const swap of completedSwaps) {
    const fromId = swap.fromUser.toString();
    const toId = swap.toUser.toString();
    counts.set(fromId, (counts.get(fromId) || 0) + 1);
    counts.set(toId, (counts.get(toId) || 0) + 1);
  }
  return counts;
}

function formatSkillList(skillIds, skillMap) {
  return (skillIds || []).map((id) => {
    const skill = skillMap.get(id);
    return skill || { id, skill_id: id, name: "Unknown skill", skill_name: "Unknown skill" };
  });
}

function profileResponse(user, skillMap, rating, completedExchanges, includeEmail = false) {
  const payload = {
    id: user.id,
    name: user.name,
    role: user.role,
    collegeName: user.collegeName || "",
    department: user.department || "",
    academicYear: user.academicYear || "",
    bio: user.bio || "",
    availability: user.availability || "",
    preferredLearningMode: user.preferredLearningMode || "",
    profilePicture: user.profilePicture || "",
    skillsKnown: formatSkillList(user.skillsKnown, skillMap),
    skillsWanted: formatSkillList(user.skillsWanted, skillMap),
    rating: rating || { average: null, count: 0 },
    averageRating: rating?.average ?? 0,
    totalReviews: rating?.count ?? 0,
    completedExchanges: completedExchanges || 0,
    createdAt: user.createdAt
  };

  if (includeEmail) {
    payload.email = user.email;
  }
  return payload;
}

// GET /api/profile (and /api/users/me)
async function getMyProfile(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, message: "User account was not found." });
  }

  const allSkillIds = [...new Set([...user.skillsKnown, ...user.skillsWanted])];
  const [skills, ratingMap, completedMap] = await Promise.all([
    getSkillsByIds(allSkillIds),
    getRatingMap([user._id]),
    getCompletedExchangeMap([user._id])
  ]);
  const skillMap = new Map(skills.map((skill) => [skill.skill_id, skill]));

  return res.status(200).json({
    success: true,
    message: "Profile loaded.",
    data: {
      user: profileResponse(
        user,
        skillMap,
        ratingMap.get(user.id),
        completedMap.get(user.id),
        true
      )
    }
  });
}

// PUT /api/profile (and /api/users/me)
// Users cannot change their role, active status, or email via profile updates.
async function updateMyProfile(req, res) {
  const body = req.body || {};
  const {
    name,
    bio = "",
    skillsKnown = [],
    skillsWanted = [],
    collegeName,
    department,
    academicYear,
    availability = "",
    preferredLearningMode = "",
    profilePicture = ""
  } = body;

  validateSkillIds(skillsKnown, "skillsKnown");
  validateSkillIds(skillsWanted, "skillsWanted");

  if (name !== undefined && (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 60)) {
    throw invalidInput("name must be between 2 and 60 characters.");
  }
  if (typeof bio !== "string" || bio.length > 500) {
    throw invalidInput("bio must be a string no longer than 500 characters.");
  }
  if (typeof collegeName !== "string" || collegeName.trim().length < 2 || collegeName.trim().length > 120) {
    throw invalidInput("collegeName must be between 2 and 120 characters.");
  }
  if (typeof department !== "string" || department.trim().length < 2 || department.trim().length > 80) {
    throw invalidInput("department must be between 2 and 80 characters.");
  }
  if (typeof academicYear !== "string" || academicYear.trim().length < 1 || academicYear.trim().length > 30) {
    throw invalidInput("academicYear is required.");
  }
  if (typeof availability !== "string" || availability.length > 300) {
    throw invalidInput("availability must be a string no longer than 300 characters.");
  }
  if (!["", "Online", "In person", "Hybrid"].includes(preferredLearningMode)) {
    throw invalidInput("preferredLearningMode must be Online, In person, Hybrid, or empty.");
  }
  if (typeof profilePicture !== "string" || profilePicture.length > 500) {
    throw invalidInput("profilePicture must be a string no longer than 500 characters.");
  }

  // Validate all submitted skill IDs against the SQLite skills table.
  const selectedIds = [...new Set([...skillsKnown, ...skillsWanted])];
  const selectedSkills = await getSkillsByIds(selectedIds);
  if (selectedSkills.length !== selectedIds.length) {
    throw invalidInput("One or more selected skills do not exist in the SQLite catalog.");
  }

  const updateFields = {
    bio: bio.trim(),
    skillsKnown,
    skillsWanted,
    collegeName: collegeName.trim(),
    department: department.trim(),
    academicYear: academicYear.trim(),
    availability: availability.trim(),
    preferredLearningMode,
    profilePicture: profilePicture.trim()
  };
  if (name !== undefined) {
    updateFields.name = name.trim();
  }

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: updateFields },
    { new: true, runValidators: true }
  );
  if (!user) {
    return res.status(404).json({ success: false, message: "User account was not found." });
  }

  const [ratingMap, completedMap] = await Promise.all([
    getRatingMap([user._id]),
    getCompletedExchangeMap([user._id])
  ]);
  const skillMap = new Map(selectedSkills.map((skill) => [skill.skill_id, skill]));

  return res.status(200).json({
    success: true,
    message: "Profile updated.",
    data: {
      user: profileResponse(
        user,
        skillMap,
        ratingMap.get(user.id),
        completedMap.get(user.id),
        true
      )
    }
  });
}

// Shared helper to filter, enrich, and paginate student discovery & match lists.
async function queryStudents(req, { onlyMatches = false } = {}) {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 10);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw invalidInput("page must be >= 1 and limit must be between 1 and 50.");
  }

  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;
  if (categoryId !== null && (!Number.isInteger(categoryId) || categoryId < 1)) {
    throw invalidInput("categoryId must be a positive integer.");
  }

  const skillId = req.query.skillId ? Number(req.query.skillId) : null;
  if (skillId !== null && (!Number.isInteger(skillId) || skillId < 1)) {
    throw invalidInput("skillId must be a positive integer.");
  }

  const minRating = req.query.minRating !== undefined && req.query.minRating !== ""
    ? Number(req.query.minRating)
    : null;
  if (minRating !== null && (Number.isNaN(minRating) || minRating < 0 || minRating > 5)) {
    throw invalidInput("minRating must be between 0 and 5.");
  }

  const allowedSorts = onlyMatches
    ? ["match", "rating", "recent", "newest", "name", "alpha"]
    : ["rating", "recent", "newest", "name", "alpha"];
  const sort = req.query.sort || (onlyMatches ? "match" : "rating");
  if (!allowedSorts.includes(sort)) {
    throw invalidInput(`sort must be one of: ${allowedSorts.join(", ")}.`);
  }

  const currentUser = await User.findById(req.user.id).select("skillsKnown skillsWanted");
  if (!currentUser) {
    return { notFound: true };
  }

  const allCatalogSkills = await getSkillsWithCategories();
  const skillMap = new Map(allCatalogSkills.map((skill) => [skill.skill_id, skill]));

  const searchRaw = req.query.search ?? req.query.q ?? "";
  const searchTerm = typeof searchRaw === "string" ? searchRaw.trim().slice(0, 80) : "";
  const searchPattern = searchTerm ? new RegExp(escapeRegex(searchTerm), "i") : null;

  const matchingCatalogSkillIds = searchPattern
    ? allCatalogSkills
      .filter((s) => searchPattern.test(s.skill_name) || searchPattern.test(s.category_name))
      .map((s) => s.skill_id)
    : [];

  const categorySkillIds = categoryId
    ? allCatalogSkills.filter((s) => s.category_id === categoryId).map((s) => s.skill_id)
    : null;

  const mongoFilter = {
    _id: { $ne: currentUser._id },
    role: "student",
    isActive: true
  };

  if (typeof req.query.department === "string" && req.query.department.trim()) {
    mongoFilter.department = new RegExp(escapeRegex(req.query.department.trim().slice(0, 80)), "i");
  }
  if (typeof req.query.academicYear === "string" && req.query.academicYear.trim()) {
    mongoFilter.academicYear = new RegExp(escapeRegex(req.query.academicYear.trim().slice(0, 30)), "i");
  }
  if (typeof req.query.availability === "string" && req.query.availability.trim()) {
    mongoFilter.availability = new RegExp(escapeRegex(req.query.availability.trim().slice(0, 80)), "i");
  }
  if (skillId) {
    mongoFilter.skillsKnown = skillId;
  }
  if (categorySkillIds) {
    mongoFilter.$or = [
      { skillsKnown: { $in: categorySkillIds } },
      { skillsWanted: { $in: categorySkillIds } }
    ];
  }
  if (searchPattern) {
    const searchClauses = [
      { name: searchPattern },
      { collegeName: searchPattern },
      { department: searchPattern },
      { bio: searchPattern }
    ];
    if (matchingCatalogSkillIds.length) {
      searchClauses.push(
        { skillsKnown: { $in: matchingCatalogSkillIds } },
        { skillsWanted: { $in: matchingCatalogSkillIds } }
      );
    }
    mongoFilter.$and = mongoFilter.$and || [];
    mongoFilter.$and.push({ $or: searchClauses });
  }

  const candidates = await User.find(mongoFilter)
    .select("name collegeName department academicYear bio availability preferredLearningMode profilePicture skillsKnown skillsWanted createdAt")
    .limit(250);

  const candidateIds = candidates.map((c) => c._id);
  const [ratingMap, completedMap] = await Promise.all([
    getRatingMap(candidateIds),
    getCompletedExchangeMap(candidateIds)
  ]);

  let items = candidates.map((candidate) => {
    const rating = ratingMap.get(candidate.id) || { average: null, count: 0 };
    const completedExchanges = completedMap.get(candidate.id) || 0;
    const matchInfo = calculateMatchScore(currentUser, candidate);

    return {
      ...profileResponse(candidate, skillMap, rating, completedExchanges, false),
      isMutual: matchInfo.isMutual,
      matchPercentage: matchInfo.matchPercentage,
      matchingSkills: {
        theyCanTeachMe: formatSkillList(matchInfo.theyCanTeachMe, skillMap),
        iCanTeachThem: formatSkillList(matchInfo.iCanTeachThem, skillMap)
      }
    };
  });

  if (onlyMatches) {
    items = items.filter((item) =>
      item.matchingSkills.theyCanTeachMe.length > 0 || item.matchingSkills.iCanTeachThem.length > 0
    );
  }

  if (minRating !== null) {
    items = items.filter((item) => item.averageRating >= minRating);
  }

  items.sort((a, b) => {
    if (sort === "match") {
      if (a.isMutual !== b.isMutual) {
        return a.isMutual ? -1 : 1;
      }
      if (b.matchPercentage !== a.matchPercentage) {
        return b.matchPercentage - a.matchPercentage;
      }
      return b.averageRating - a.averageRating;
    }
    if (sort === "rating") {
      return b.averageRating - a.averageRating || b.totalReviews - a.totalReviews;
    }
    if (sort === "recent" || sort === "newest") {
      return new Date(b.createdAt) - new Date(a.createdAt);
    }
    return a.name.localeCompare(b.name);
  });

  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / limit));
  const paginated = items.slice((page - 1) * limit, page * limit);

  return { items: paginated, total, page, limit, pages };
}

// GET /api/students
async function listStudents(req, res) {
  const result = await queryStudents(req, { onlyMatches: false });
  if (result.notFound) {
    return res.status(404).json({ success: false, message: "User account was not found." });
  }
  return res.status(200).json({
    success: true,
    message: "Students loaded.",
    data: {
      students: result.items,
      total: result.total,
      page: result.page,
      limit: result.limit,
      pages: result.pages
    }
  });
}

// GET /api/students/matches (and /api/skills/matches)
async function getMatches(req, res) {
  const result = await queryStudents(req, { onlyMatches: true });
  if (result.notFound) {
    return res.status(404).json({ success: false, message: "User account was not found." });
  }
  return res.status(200).json({
    success: true,
    message: result.items.length
      ? "Matching students loaded."
      : "Update your skills to discover matching partners.",
    data: {
      matches: result.items,
      total: result.total,
      page: result.page,
      limit: result.limit,
      pages: result.pages
    }
  });
}

// GET /api/students/:id (and /api/users/:id)
async function getPublicProfile(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid student ID." });
  }
  const user = await User.findOne({ _id: req.params.id, isActive: { $ne: false } })
    .select("name role bio collegeName department academicYear availability preferredLearningMode profilePicture skillsKnown skillsWanted createdAt");
  if (!user) {
    return res.status(404).json({ success: false, message: "Student profile was not found." });
  }

  const skillIds = [...new Set([...user.skillsKnown, ...user.skillsWanted])];
  const [skills, ratingMap, completedMap] = await Promise.all([
    getSkillsByIds(skillIds),
    getRatingMap([user._id]),
    getCompletedExchangeMap([user._id])
  ]);
  const skillMap = new Map(skills.map((skill) => [skill.skill_id, skill]));

  return res.status(200).json({
    success: true,
    message: "Student profile loaded.",
    data: {
      user: profileResponse(
        user,
        skillMap,
        ratingMap.get(user.id),
        completedMap.get(user.id),
        false
      )
    }
  });
}

// GET /api/users/:id/reviews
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

module.exports = {
  getMatches,
  getMyProfile,
  getPublicProfile,
  getUserReviews,
  listStudents,
  updateMyProfile
};
