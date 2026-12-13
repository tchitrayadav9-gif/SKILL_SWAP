const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const {
  closeSqlite,
  getSkillCount,
  initializeSqlite,
  listCategories
} = require("../config/sqlite");

async function runSeed() {
  try {
    await initializeSqlite();
    const categories = await listCategories();
    const skillCount = await getSkillCount();
    console.log(`Seed complete: ${categories.length} categories, ${skillCount} skills.`);
  } finally {
    await closeSqlite();
  }
}

runSeed().catch((error) => {
  console.error("Failed to seed SQLite skills:", error.message);
  process.exitCode = 1;
});
