const fs = require("node:fs/promises");
const path = require("node:path");
const Database = require("better-sqlite3");

const databasePath =
  process.env.SQLITE_PATH || path.join(__dirname, "..", "data", "skillswap.sqlite");
let database;
const starterSkills = {
  "Technology": ["JavaScript", "Python", "HTML & CSS", "Git", "SQL"],
  "Creative": ["Graphic Design", "Photography", "Video Editing", "Drawing"],
  "Academic": ["English Writing", "Public Speaking", "Mathematics", "Research"],
  "Life Skills": ["Cooking", "Budgeting", "Time Management", "Study Skills"]
};

async function initializeSqlite() {
  if (database) {
    return database;
  }

  await fs.mkdir(path.dirname(databasePath), { recursive: true });
  database = new Database(databasePath);

  try {
    database.pragma("foreign_keys = ON");
    database.exec(`
      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL COLLATE NOCASE UNIQUE CHECK (length(trim(name)) > 0)
      );

      CREATE TABLE IF NOT EXISTS skills (
        id INTEGER PRIMARY KEY,
        category_id INTEGER NOT NULL,
        name TEXT NOT NULL COLLATE NOCASE CHECK (length(trim(name)) > 0),
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
        UNIQUE (category_id, name)
      );
    `);
    const insertCategory = database.prepare(
      "INSERT OR IGNORE INTO categories (name) VALUES (?)"
    );
    const findCategory = database.prepare(
      "SELECT id FROM categories WHERE name = ? COLLATE NOCASE"
    );
    const insertSkill = database.prepare(
      "INSERT OR IGNORE INTO skills (category_id, name) VALUES (?, ?)"
    );
    const seedSkills = database.transaction(() => {
      for (const [categoryName, skills] of Object.entries(starterSkills)) {
        insertCategory.run(categoryName);
        const category = findCategory.get(categoryName);
        for (const skillName of skills) {
          insertSkill.run(category.id, skillName);
        }
      }
    });
    seedSkills();
    return database;
  } catch (error) {
    await database.close();
    database = undefined;
    throw error;
  }
}

function getDatabase() {
  if (!database) {
    throw new Error("SQLite is not initialized. Call initializeSqlite() first.");
  }
  return database;
}

function listCategories() {
  return getDatabase()
    .prepare("SELECT id, name FROM categories ORDER BY name COLLATE NOCASE")
    .all();
}

// This JOIN returns each skill with the category it belongs to.
function getSkillsWithCategories({ categoryId = null, q = "", sort = "name" } = {}) {
  const sortOrder = sort === "newest"
    ? "skills.id DESC"
    : "categories.name COLLATE NOCASE, skills.name COLLATE NOCASE";
  return getDatabase().prepare(
    `SELECT skills.id, skills.name, categories.id AS category_id,
            categories.name AS category_name
     FROM skills
     JOIN categories ON categories.id = skills.category_id
     WHERE (? IS NULL OR categories.id = ?)
       AND skills.name LIKE ? COLLATE NOCASE
     ORDER BY ${sortOrder}`,
  ).all(categoryId, categoryId, `%${q}%`);
}

function getSkillsByIds(ids) {
  if (ids.length === 0) {
    return [];
  }
  const placeholders = ids.map(() => "?").join(",");
  return getDatabase().prepare(
    `SELECT skills.id, skills.name, categories.id AS category_id,
            categories.name AS category_name
     FROM skills
     JOIN categories ON categories.id = skills.category_id
     WHERE skills.id IN (${placeholders})`
  ).all(...ids);
}

function findSkillByName(name, categoryId = null) {
  return getDatabase()
    .prepare(
      "SELECT id, category_id, name FROM skills WHERE name = ? COLLATE NOCASE " +
      "AND (? IS NULL OR category_id = ?)"
    )
    .get(name, categoryId, categoryId);
}

function addCategory(name) {
  return getDatabase().prepare("INSERT INTO categories (name) VALUES (?)").run(name);
}

function addSkill(categoryId, name) {
  return getDatabase()
    .prepare("INSERT INTO skills (category_id, name) VALUES (?, ?)")
    .run(categoryId, name);
}

function updateSkill(id, categoryId, name) {
  return getDatabase()
    .prepare("UPDATE skills SET category_id = ?, name = ? WHERE id = ?")
    .run(categoryId, name, id);
}

function deleteSkill(id) {
  return getDatabase().prepare("DELETE FROM skills WHERE id = ?").run(id);
}

function deleteCategory(id) {
  return getDatabase().prepare("DELETE FROM categories WHERE id = ?").run(id);
}

function updateCategory(id, name) {
  return getDatabase().prepare("UPDATE categories SET name = ? WHERE id = ?").run(name, id);
}

function closeSqlite() {
  if (database) {
    const connection = database;
    database = undefined;
    connection.close();
  }
}

module.exports = {
  closeSqlite,
  addCategory,
  addSkill,
  deleteCategory,
  deleteSkill,
  findSkillByName,
  getDatabase,
  getSkillsByIds,
  getSkillsWithCategories,
  listCategories,
  updateSkill,
  updateCategory,
  initializeSqlite
};
