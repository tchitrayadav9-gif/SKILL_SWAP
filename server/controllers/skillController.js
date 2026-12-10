const User = require("../models/User");
const { Readable, Transform, PassThrough } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const {
  addCategory,
  addSkill,
  deleteCategory,
  deleteSkill,
  findSkillByName,
  getSkillsByIds,
  getSkillsWithCategories,
  listCategories,
  updateCategory,
  updateSkill
} = require("../config/sqlite");

function invalidInput(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function listSkills(req, res) {
  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;
  if (categoryId !== null && (!Number.isInteger(categoryId) || categoryId < 1)) {
    throw invalidInput("categoryId must be a positive integer.");
  }

  const sort = req.query.sort || "name";
  if (!["name", "newest"].includes(sort)) {
    throw invalidInput("sort must be name or newest.");
  }

  const skills = getSkillsWithCategories({
    categoryId,
    q: typeof req.query.q === "string" ? req.query.q.trim().slice(0, 80) : "",
    sort
  });
  return res.status(200).json({
    success: true,
    message: "Skills loaded.",
    data: { skills }
  });
}

function getCategories(req, res) {
  return res.status(200).json({
    success: true,
    message: "Skill categories loaded.",
    data: { categories: listCategories() }
  });
}

async function getMatches(req, res) {
  const currentUser = await User.findById(req.user.id).select("skillsKnown skillsWanted");
  if (!currentUser) {
    return res.status(404).json({ success: false, message: "User account was not found." });
  }

  if (!currentUser.skillsKnown.length || !currentUser.skillsWanted.length) {
    return res.status(200).json({
      success: true,
      message: "Add skills you know and want to learn to see matches.",
      data: { matches: [] }
    });
  }

  const conditions = [
    { skillsKnown: { $in: currentUser.skillsWanted } },
    { skillsWanted: { $in: currentUser.skillsKnown } }
  ];
  const candidates = await User.find({
    _id: { $ne: currentUser._id },
    isActive: { $ne: false },
    $and: conditions
  }).select("name bio skillsKnown skillsWanted createdAt").limit(200);

  const matched = candidates.filter((candidate) =>
    candidate.skillsKnown.some((id) => currentUser.skillsWanted.includes(id)) &&
    candidate.skillsWanted.some((id) => currentUser.skillsKnown.includes(id))
  );
  const requestedSkill = req.query.skillId ? Number(req.query.skillId) : null;
  if (requestedSkill !== null && (!Number.isInteger(requestedSkill) || requestedSkill < 1)) {
    throw invalidInput("skillId must be a positive integer.");
  }

  const search = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 80) : "";
  const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const namePattern = escapedSearch ? new RegExp(escapedSearch, "i") : null;
  const filtered = matched.filter((candidate) =>
    (!requestedSkill || candidate.skillsKnown.includes(requestedSkill)) &&
    (!namePattern || namePattern.test(candidate.name))
  );

  if (req.query.sort && !["name", "newest"].includes(req.query.sort)) {
    throw invalidInput("sort must be name or newest.");
  }
  filtered.sort((left, right) => req.query.sort === "newest"
    ? right.createdAt - left.createdAt
    : left.name.localeCompare(right.name));

  const skillIds = [...new Set(filtered.flatMap((candidate) => [
    ...candidate.skillsKnown,
    ...candidate.skillsWanted
  ]))];
  const skillMap = new Map(
    getSkillsWithCategories().filter((skill) => skillIds.includes(skill.id))
      .map((skill) => [skill.id, skill.name])
  );

  return res.status(200).json({
    success: true,
    message: "Matching students loaded.",
    data: {
      matches: filtered.map((candidate) => ({
        id: candidate.id,
        name: candidate.name,
        bio: candidate.bio,
        skillsKnown: candidate.skillsKnown.map((id) => ({ id, name: skillMap.get(id) || "Unknown skill" })),
        skillsWanted: candidate.skillsWanted.map((id) => ({ id, name: skillMap.get(id) || "Unknown skill" }))
      }))
    }
  });
}

function createCategory(req, res) {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!name) {
    throw invalidInput("Category name is required.");
  }
  try {
    const result = addCategory(name.slice(0, 80));
    return res.status(201).json({
      success: true,
      message: "Category created.",
      data: { id: result.lastInsertRowid }
    });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      error.statusCode = 409;
      error.message = "That category already exists.";
    }
    throw error;
  }
}

function createSkill(req, res) {
  const body = req.body || {};
  const categoryId = Number(body.categoryId);
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!Number.isInteger(categoryId) || categoryId < 1 || !name || name.length > 80) {
    throw invalidInput("Provide a valid categoryId and a skill name up to 80 characters.");
  }
  try {
    if (findSkillByName(name, categoryId)) {
      const error = new Error("That skill already exists.");
      error.statusCode = 409;
      throw error;
    }
    const result = addSkill(categoryId, name);
    return res.status(201).json({
      success: true,
      message: "Skill created.",
      data: { id: result.lastInsertRowid }
    });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_FOREIGNKEY") {
      error.statusCode = 400;
      error.message = "The selected category does not exist.";
    } else if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      error.statusCode = 409;
      error.message = "That skill already exists in this category.";
    }
    throw error;
  }
}

function parseId(id, label) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId < 1) {
    throw invalidInput(`${label} must be a positive integer.`);
  }
  return numericId;
}

function updateSkillById(req, res) {
  const id = parseId(req.params.id, "Skill ID");
  const body = req.body || {};
  const categoryId = Number(body.categoryId);
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!Number.isInteger(categoryId) || categoryId < 1 || !name || name.length > 80) {
    throw invalidInput("Provide a valid categoryId and a skill name up to 80 characters.");
  }
  const result = updateSkill(id, categoryId, name);
  if (!result.changes) {
    return res.status(404).json({ success: false, message: "Skill was not found." });
  }
  return res.status(200).json({ success: true, message: "Skill updated.", data: {} });
}

async function removeSkill(req, res) {
  const id = parseId(req.params.id, "Skill ID");
  if (!getSkillsByIds([id]).length) {
    return res.status(404).json({ success: false, message: "Skill was not found." });
  }
  await User.updateMany({}, {
    $pull: { skillsKnown: id, skillsWanted: id }
  });
  const result = deleteSkill(id);
  if (!result.changes) {
    return res.status(404).json({ success: false, message: "Skill was not found." });
  }
  return res.status(200).json({ success: true, message: "Skill deleted.", data: {} });
}

function updateCategoryById(req, res) {
  const id = parseId(req.params.id, "Category ID");
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!name || name.length > 80) {
    throw invalidInput("Category name must be between 1 and 80 characters.");
  }
  const result = updateCategory(id, name);
  if (!result.changes) {
    return res.status(404).json({ success: false, message: "Category was not found." });
  }
  return res.status(200).json({ success: true, message: "Category updated.", data: {} });
}

async function removeCategory(req, res) {
  const id = parseId(req.params.id, "Category ID");
  const skillIds = getSkillsWithCategories({ categoryId: id }).map((skill) => skill.id);
  if (skillIds.length) {
    await User.updateMany({}, {
      $pull: { skillsKnown: { $in: skillIds }, skillsWanted: { $in: skillIds } }
    });
  }
  const result = deleteCategory(id);
  if (!result.changes) {
    return res.status(404).json({ success: false, message: "Category was not found." });
  }
  return res.status(200).json({ success: true, message: "Category and its skills deleted.", data: {} });
}

async function exportSkillsCsv(req, res) {
  const skills = getSkillsWithCategories();
  const source = Readable.from([{ header: true }, ...skills]);
  const csvFormatter = new Transform({
    writableObjectMode: true,
    transform(row, encoding, callback) {
      if (row.header) {
        return callback(null, "category,skill\r\n");
      }
      const escapeCell = (value) => `"${String(value).replace(/"/g, '""')}"`;
      return callback(null, `${escapeCell(row.category_name)},${escapeCell(row.name)}\r\n`);
    }
  });
  const counter = new PassThrough();
  let bytes = 0;
  counter.on("data", (chunk) => { bytes += chunk.length; });

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="skillswap-skills.csv"');
  await pipeline(source, csvFormatter, counter, res);
  console.log(`Exported skills CSV (${bytes} bytes).`);
}

module.exports = {
  createCategory,
  createSkill,
  getCategories,
  getMatches,
  listSkills,
  removeCategory,
  removeSkill,
  exportSkillsCsv,
  updateCategoryById,
  updateSkillById
};
