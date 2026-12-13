const fs = require("node:fs/promises");
const path = require("node:path");
const sqlite3 = require("sqlite3");

// Store SQLite database inside server/database/skills.db by default.
const databasePath =
  process.env.SQLITE_PATH || path.join(__dirname, "..", "database", "skills.db");

let database = null;

// Starter categories and skills (Section 8) seeded on first run.
const starterCatalog = [
  {
    category_name: "Programming",
    description: "Core programming languages and problem-solving fundamentals.",
    skills: [
      { skill_name: "Python", description: "General-purpose programming, scripting, and automation.", difficulty_level: "Beginner" },
      { skill_name: "Java", description: "Object-oriented programming for backend and Android.", difficulty_level: "Intermediate" },
      { skill_name: "C++", description: "High-performance programming and data structures.", difficulty_level: "Intermediate" },
      { skill_name: "JavaScript", description: "The core programming language of the web.", difficulty_level: "Beginner" }
    ]
  },
  {
    category_name: "Web Development",
    description: "Frontend and backend technologies for building websites and APIs.",
    skills: [
      { skill_name: "HTML and CSS", description: "Semantic web structure and responsive styling.", difficulty_level: "Beginner" },
      { skill_name: "React.js", description: "Component-based library for interactive user interfaces.", difficulty_level: "Intermediate" },
      { skill_name: "Node.js", description: "Server-side JavaScript runtime environment.", difficulty_level: "Intermediate" }
    ]
  },
  {
    category_name: "Artificial Intelligence",
    description: "Machine learning, neural networks, and applied AI concepts.",
    skills: [
      { skill_name: "Machine Learning", description: "Supervised and unsupervised learning algorithms.", difficulty_level: "Intermediate" }
    ]
  },
  {
    category_name: "Data Science",
    description: "Data cleaning, exploration, and visual storytelling.",
    skills: [
      { skill_name: "Data Analysis", description: "Extracting insights from datasets using Python or spreadsheets.", difficulty_level: "Beginner" }
    ]
  },
  {
    category_name: "Database Management",
    description: "Relational and NoSQL data modeling and querying.",
    skills: [
      { skill_name: "SQL", description: "Structured query language for relational databases.", difficulty_level: "Beginner" },
      { skill_name: "MongoDB", description: "Document-oriented NoSQL database for modern apps.", difficulty_level: "Beginner" }
    ]
  },
  {
    category_name: "Communication",
    description: "Presentation, speaking, and interpersonal communication skills.",
    skills: [
      { skill_name: "Public Speaking", description: "Confident stage presence and technical presentations.", difficulty_level: "Beginner" }
    ]
  },
  {
    category_name: "Graphic Design",
    description: "Visual communication, branding, and media editing.",
    skills: [
      { skill_name: "Canva", description: "Quick posters, slide decks, and social graphics.", difficulty_level: "Beginner" },
      { skill_name: "Video Editing", description: "Cutting, transitions, and audio sync for videos.", difficulty_level: "Beginner" }
    ]
  },
  {
    category_name: "Academic Subjects",
    description: "College coursework, mathematics, and exam preparation.",
    skills: [
      { skill_name: "Aptitude", description: "Quantitative reasoning and logical puzzles for placements.", difficulty_level: "Beginner" }
    ]
  },
  {
    category_name: "Career Development",
    description: "Job readiness, resumes, and interview preparation.",
    skills: [
      { skill_name: "Resume Writing", description: "Crafting clear, ATS-friendly student resumes.", difficulty_level: "Beginner" }
    ]
  },
  {
    category_name: "Creative Skills",
    description: "Photography, sketching, music, and creative hobbies.",
    skills: [
      { skill_name: "Photography", description: "Framing, lighting, and mobile/DSLR basics.", difficulty_level: "Beginner" }
    ]
  }
];

function getDatabase() {
  if (!database) {
    throw new Error("SQLite is not initialized. Call initializeSqlite() first.");
  }
  return database;
}

// Wrap sqlite3 callback methods in simple Promises so controllers can use async/await.
function runQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    getDatabase().run(sql, params, function onRun(error) {
      if (error) {
        return reject(error);
      }
      resolve({ lastID: this.lastID, lastInsertRowid: this.lastID, changes: this.changes });
    });
  });
}

function getQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    getDatabase().get(sql, params, (error, row) => {
      if (error) {
        return reject(error);
      }
      resolve(row);
    });
  });
}

function allQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    getDatabase().all(sql, params, (error, rows) => {
      if (error) {
        return reject(error);
      }
      resolve(rows);
    });
  });
}

function execSql(sql) {
  return new Promise((resolve, reject) => {
    getDatabase().exec(sql, (error) => {
      if (error) {
        return reject(error);
      }
      resolve();
    });
  });
}

// Execute multiple SQL statements safely inside a single transaction.
async function runInTransaction(work) {
  await runQuery("BEGIN TRANSACTION");
  try {
    const result = await work();
    await runQuery("COMMIT");
    return result;
  } catch (error) {
    await runQuery("ROLLBACK").catch(() => {});
    throw error;
  }
}

async function seedDefaultSkills() {
  return runInTransaction(async () => {
    for (const category of starterCatalog) {
      await runQuery(
        "INSERT OR IGNORE INTO categories (category_name, description) VALUES (?, ?)",
        [category.category_name, category.description]
      );

      const categoryRow = await getQuery(
        "SELECT category_id FROM categories WHERE category_name = ? COLLATE NOCASE",
        [category.category_name]
      );

      for (const skill of category.skills) {
        await runQuery(
          `INSERT OR IGNORE INTO skills (category_id, skill_name, description, difficulty_level)
           VALUES (?, ?, ?, ?)`,
          [categoryRow.category_id, skill.skill_name, skill.description, skill.difficulty_level]
        );
      }
    }
  });
}

async function initializeSqlite() {
  if (database) {
    return database;
  }

  const resolvedPath = path.resolve(path.dirname(__dirname), databasePath);
  const targetPath = path.isAbsolute(databasePath) ? databasePath : resolvedPath;
  await fs.mkdir(path.dirname(targetPath), { recursive: true });

  database = await new Promise((resolve, reject) => {
    const connection = new sqlite3.Database(targetPath, (error) => {
      if (error) {
        return reject(error);
      }
      resolve(connection);
    });
  });

  try {
    // Enable foreign key enforcement so skills cannot point to missing categories.
    await execSql("PRAGMA foreign_keys = ON;");

    await execSql(`
      CREATE TABLE IF NOT EXISTS categories (
        category_id INTEGER PRIMARY KEY AUTOINCREMENT,
        category_name TEXT NOT NULL COLLATE NOCASE UNIQUE CHECK (length(trim(category_name)) > 0),
        description TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS skills (
        skill_id INTEGER PRIMARY KEY AUTOINCREMENT,
        category_id INTEGER NOT NULL,
        skill_name TEXT NOT NULL COLLATE NOCASE UNIQUE CHECK (length(trim(skill_name)) > 0),
        description TEXT NOT NULL DEFAULT '',
        difficulty_level TEXT NOT NULL DEFAULT 'Beginner'
          CHECK (difficulty_level IN ('Beginner', 'Intermediate', 'Advanced')),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE RESTRICT
      );
    `);

    await seedDefaultSkills();
    console.log("SQLite initialized and skill catalog ready.");
    return database;
  } catch (error) {
    await closeSqlite();
    throw error;
  }
}

async function checkSqliteHealth() {
  const row = await getQuery("SELECT 1 AS ok");
  return Boolean(row && row.ok === 1);
}

async function listCategories() {
  return allQuery(
    `SELECT category_id, category_id AS id, category_name, category_name AS name,
            description, created_at
     FROM categories
     ORDER BY category_name COLLATE NOCASE ASC`
  );
}

// INNER JOIN returns each skill together with its parent category name.
async function getSkillsWithCategories({ categoryId = null, q = "", difficulty = "", sort = "name" } = {}) {
  const sortOrder = sort === "newest"
    ? "skills.skill_id DESC"
    : "categories.category_name COLLATE NOCASE ASC, skills.skill_name COLLATE NOCASE ASC";

  return allQuery(
    `SELECT skills.skill_id, skills.skill_id AS id,
            skills.skill_name, skills.skill_name AS name,
            skills.description, skills.difficulty_level, skills.created_at,
            categories.category_id, categories.category_name
     FROM skills
     INNER JOIN categories ON categories.category_id = skills.category_id
     WHERE (? IS NULL OR categories.category_id = ?)
       AND (? = '' OR skills.difficulty_level = ?)
       AND skills.skill_name LIKE ? COLLATE NOCASE
     ORDER BY ${sortOrder}`,
    [categoryId, categoryId, difficulty, difficulty, `%${q}%`]
  );
}

async function countSkillsInCategory(categoryId) {
  const row = await getQuery(
    "SELECT COUNT(*) AS count FROM skills WHERE category_id = ?",
    [categoryId]
  );
  return row ? row.count : 0;
}

async function getSkillById(skillId) {
  return getQuery(
    `SELECT skills.skill_id, skills.skill_id AS id,
            skills.skill_name, skills.skill_name AS name,
            skills.description, skills.difficulty_level, skills.created_at,
            categories.category_id, categories.category_name
     FROM skills
     INNER JOIN categories ON categories.category_id = skills.category_id
     WHERE skills.skill_id = ?`,
    [skillId]
  );
}

async function getSkillsByIds(ids) {
  if (!ids || ids.length === 0) {
    return [];
  }
  const placeholders = ids.map(() => "?").join(",");
  return allQuery(
    `SELECT skills.skill_id, skills.skill_id AS id,
            skills.skill_name, skills.skill_name AS name,
            skills.description, skills.difficulty_level,
            categories.category_id, categories.category_name
     FROM skills
     INNER JOIN categories ON categories.category_id = skills.category_id
     WHERE skills.skill_id IN (${placeholders})`,
    ids
  );
}

async function getSkillCount() {
  const row = await getQuery("SELECT COUNT(*) AS count FROM skills");
  return row ? row.count : 0;
}

async function findCategoryByName(categoryName) {
  return getQuery(
    "SELECT category_id, category_name FROM categories WHERE category_name = ? COLLATE NOCASE",
    [categoryName]
  );
}

async function findSkillByName(name) {
  return getQuery(
    "SELECT skill_id, skill_id AS id, category_id, skill_name, skill_name AS name FROM skills WHERE skill_name = ? COLLATE NOCASE",
    [name]
  );
}

async function addCategory(name, description = "") {
  return runQuery(
    "INSERT INTO categories (category_name, description) VALUES (?, ?)",
    [name, description]
  );
}

async function updateCategory(id, name, description = "") {
  return runQuery(
    "UPDATE categories SET category_name = ?, description = ? WHERE category_id = ?",
    [name, description, id]
  );
}

async function deleteCategory(id) {
  return runQuery("DELETE FROM categories WHERE category_id = ?", [id]);
}

async function addSkill(categoryId, name, description = "", difficultyLevel = "Beginner") {
  return runQuery(
    "INSERT INTO skills (category_id, skill_name, description, difficulty_level) VALUES (?, ?, ?, ?)",
    [categoryId, name, description, difficultyLevel]
  );
}

async function updateSkill(id, categoryId, name, description = "", difficultyLevel = "Beginner") {
  return runQuery(
    `UPDATE skills
     SET category_id = ?, skill_name = ?, description = ?, difficulty_level = ?
     WHERE skill_id = ?`,
    [categoryId, name, description, difficultyLevel, id]
  );
}

async function deleteSkill(id) {
  return runQuery("DELETE FROM skills WHERE skill_id = ?", [id]);
}

async function closeSqlite() {
  if (!database) {
    return;
  }
  const connection = database;
  database = null;
  await new Promise((resolve, reject) => {
    connection.close((error) => {
      if (error) {
        return reject(error);
      }
      resolve();
    });
  });
}

module.exports = {
  addCategory,
  addSkill,
  allQuery,
  checkSqliteHealth,
  closeSqlite,
  countSkillsInCategory,
  deleteCategory,
  deleteSkill,
  execSql,
  findCategoryByName,
  findSkillByName,
  getDatabase,
  getQuery,
  getSkillById,
  getSkillCount,
  getSkillsByIds,
  getSkillsWithCategories,
  initializeSqlite,
  listCategories,
  runInTransaction,
  runQuery,
  seedDefaultSkills,
  updateCategory,
  updateSkill
};
