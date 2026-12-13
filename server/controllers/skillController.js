const { Readable, Transform, PassThrough } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const User = require("../models/User");
const SwapRequest = require("../models/SwapRequest");
const Note = require("../models/Note");
const {
  addCategory,
  addSkill,
  countSkillsInCategory,
  deleteCategory,
  deleteSkill,
  findSkillByName,
  getSkillById,
  getSkillsByIds,
  getSkillsWithCategories,
  listCategories,
  updateCategory,
  updateSkill
} = require("../config/sqlite");

const VALID_DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"];

function invalidInput(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function parseId(id, label) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId < 1) {
    throw invalidInput(`${label} must be a positive integer.`);
  }
  return numericId;
}

// GET /api/skills?search=&categoryId=&difficulty=&sort=name|newest
async function listSkills(req, res) {
  const categoryId = req.query.categoryId ? parseId(req.query.categoryId, "categoryId") : null;
  const searchRaw = req.query.search ?? req.query.q ?? "";
  const q = typeof searchRaw === "string" ? searchRaw.trim().slice(0, 80) : "";

  const difficulty = typeof req.query.difficulty === "string" ? req.query.difficulty.trim() : "";
  if (difficulty && !VALID_DIFFICULTIES.includes(difficulty)) {
    throw invalidInput("difficulty must be Beginner, Intermediate, or Advanced.");
  }

  const sort = req.query.sort || "name";
  if (!["name", "newest"].includes(sort)) {
    throw invalidInput("sort must be name or newest.");
  }

  const skills = await getSkillsWithCategories({ categoryId, q, difficulty, sort });
  return res.status(200).json({
    success: true,
    message: "Skills loaded.",
    data: { skills }
  });
}

// GET /api/skills/:id
async function getSkillDetails(req, res) {
  const id = parseId(req.params.id, "Skill ID");
  const skill = await getSkillById(id);
  if (!skill) {
    return res.status(404).json({ success: false, message: "Skill was not found." });
  }
  return res.status(200).json({
    success: true,
    message: "Skill loaded.",
    data: { skill }
  });
}

// GET /api/categories (and /api/skills/categories)
async function getCategories(req, res) {
  const categories = await listCategories();
  return res.status(200).json({
    success: true,
    message: "Skill categories loaded.",
    data: { categories }
  });
}

// POST /api/categories (admin only)
async function createCategory(req, res) {
  const body = req.body || {};
  const rawName = body.name ?? body.categoryName ?? "";
  const name = typeof rawName === "string" ? rawName.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim().slice(0, 250) : "";

  if (!name || name.length > 80) {
    throw invalidInput("Category name must be between 1 and 80 characters.");
  }

  try {
    const result = await addCategory(name, description);
    return res.status(201).json({
      success: true,
      message: "Category created.",
      data: { id: result.lastID, category_id: result.lastID }
    });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE" || String(error.message).includes("UNIQUE")) {
      error.statusCode = 409;
      error.message = "That category already exists.";
    }
    throw error;
  }
}

// PUT /api/categories/:id (admin only)
async function updateCategoryById(req, res) {
  const id = parseId(req.params.id, "Category ID");
  const body = req.body || {};
  const rawName = body.name ?? body.categoryName ?? "";
  const name = typeof rawName === "string" ? rawName.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim().slice(0, 250) : "";

  if (!name || name.length > 80) {
    throw invalidInput("Category name must be between 1 and 80 characters.");
  }

  const result = await updateCategory(id, name, description);
  if (!result.changes) {
    return res.status(404).json({ success: false, message: "Category was not found." });
  }
  return res.status(200).json({ success: true, message: "Category updated.", data: {} });
}

// DELETE /api/categories/:id (admin only)
async function removeCategory(req, res) {
  const id = parseId(req.params.id, "Category ID");
  const skillCount = await countSkillsInCategory(id);
  if (skillCount > 0) {
    return res.status(409).json({
      success: false,
      message: "Cannot delete a category that still contains skills. Delete its skills first."
    });
  }

  const result = await deleteCategory(id);
  if (!result.changes) {
    return res.status(404).json({ success: false, message: "Category was not found." });
  }
  return res.status(200).json({ success: true, message: "Category deleted.", data: {} });
}

// POST /api/skills (admin only)
async function createSkill(req, res) {
  const body = req.body || {};
  const categoryId = Number(body.categoryId);
  const rawName = body.name ?? body.skillName ?? "";
  const name = typeof rawName === "string" ? rawName.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim().slice(0, 300) : "";
  const difficultyLevel = typeof body.difficultyLevel === "string" && body.difficultyLevel.trim()
    ? body.difficultyLevel.trim()
    : "Beginner";

  if (!Number.isInteger(categoryId) || categoryId < 1 || !name || name.length > 80) {
    throw invalidInput("Provide a valid categoryId and a skill name up to 80 characters.");
  }
  if (!VALID_DIFFICULTIES.includes(difficultyLevel)) {
    throw invalidInput("difficultyLevel must be Beginner, Intermediate, or Advanced.");
  }

  try {
    if (await findSkillByName(name)) {
      const error = new Error("That skill already exists.");
      error.statusCode = 409;
      throw error;
    }
    const result = await addSkill(categoryId, name, description, difficultyLevel);
    return res.status(201).json({
      success: true,
      message: "Skill created.",
      data: { id: result.lastID, skill_id: result.lastID }
    });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_FOREIGNKEY" || String(error.message).includes("FOREIGN KEY")) {
      error.statusCode = 400;
      error.message = "The selected category does not exist.";
    } else if (error.code === "SQLITE_CONSTRAINT_UNIQUE" || String(error.message).includes("UNIQUE")) {
      error.statusCode = 409;
      error.message = "That skill already exists.";
    }
    throw error;
  }
}

// PUT /api/skills/:id (admin only)
async function updateSkillById(req, res) {
  const id = parseId(req.params.id, "Skill ID");
  const body = req.body || {};
  const categoryId = Number(body.categoryId);
  const rawName = body.name ?? body.skillName ?? "";
  const name = typeof rawName === "string" ? rawName.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim().slice(0, 300) : "";
  const difficultyLevel = typeof body.difficultyLevel === "string" && body.difficultyLevel.trim()
    ? body.difficultyLevel.trim()
    : "Beginner";

  if (!Number.isInteger(categoryId) || categoryId < 1 || !name || name.length > 80) {
    throw invalidInput("Provide a valid categoryId and a skill name up to 80 characters.");
  }
  if (!VALID_DIFFICULTIES.includes(difficultyLevel)) {
    throw invalidInput("difficultyLevel must be Beginner, Intermediate, or Advanced.");
  }

  const result = await updateSkill(id, categoryId, name, description, difficultyLevel);
  if (!result.changes) {
    return res.status(404).json({ success: false, message: "Skill was not found." });
  }
  return res.status(200).json({ success: true, message: "Skill updated.", data: {} });
}

// DELETE /api/skills/:id (admin only)
// IMPORTANT (Section 18): SQLite foreign keys cannot enforce references stored inside MongoDB.
// Therefore, application logic checks MongoDB (User profiles, SwapRequests, and Notes)
// before deleting a skill from SQLite.
async function removeSkill(req, res) {
  const id = parseId(req.params.id, "Skill ID");
  const existing = await getSkillsByIds([id]);
  if (!existing.length) {
    return res.status(404).json({ success: false, message: "Skill was not found." });
  }

  const [usedByUser, usedBySwap, usedByNote] = await Promise.all([
    User.exists({ $or: [{ skillsKnown: id }, { skillsWanted: id }] }),
    SwapRequest.exists({ $or: [{ offeredSkillId: id }, { wantedSkillId: id }] }),
    Note.exists({ skillId: id })
  ]);

  if (usedByUser || usedBySwap || usedByNote) {
    return res.status(409).json({
      success: false,
      message: "Cannot delete this skill because it is referenced by student profiles, swap requests, or notes."
    });
  }

  const result = await deleteSkill(id);
  if (!result.changes) {
    return res.status(404).json({ success: false, message: "Skill was not found." });
  }
  return res.status(200).json({ success: true, message: "Skill deleted.", data: {} });
}

// GET /api/skills/export/csv (admin only)
async function exportSkillsCsv(req, res) {
  const skills = await getSkillsWithCategories();
  const source = Readable.from([{ header: true }, ...skills]);
  const csvFormatter = new Transform({
    writableObjectMode: true,
    transform(row, encoding, callback) {
      if (row.header) {
        return callback(null, "category_name,skill_name,description,difficulty_level\r\n");
      }
      const escapeCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
      return callback(
        null,
        `${escapeCell(row.category_name)},${escapeCell(row.skill_name)},${escapeCell(row.description)},${escapeCell(row.difficulty_level)}\r\n`
      );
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
  exportSkillsCsv,
  getCategories,
  getSkillDetails,
  listSkills,
  removeCategory,
  removeSkill,
  updateCategoryById,
  updateSkillById
};
