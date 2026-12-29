const fsPromises = require("node:fs/promises");
const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const connectMongo = require("../config/mongo");
const {
  closeSqlite,
  findCategoryByName,
  findSkillByName,
  initializeSqlite
} = require("../config/sqlite");
const User = require("../models/User");
const Resource = require("../models/Resource");
const { CURATED_EXTRA_RESOURCES, OFFICIAL_RESOURCES } = require("../data/officialResources");

const resourcesDir = path.join(__dirname, "..", "uploads", "resources");

async function hasPdfHeader(filePath) {
  const handle = await fsPromises.open(filePath, "r");
  try {
    const buf = Buffer.alloc(5);
    const { bytesRead } = await handle.read(buf, 0, 5, 0);
    return bytesRead === 5 && buf.equals(Buffer.from("%PDF-", "ascii"));
  } finally {
    await handle.close();
  }
}

async function findExistingAdmin() {
  const configuredEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  if (configuredEmail) {
    const preferred = await User.findOne({ email: configuredEmail, role: "admin" }).select("_id email");
    if (preferred) return preferred;
  }
  const fallbackAdmin = await User.findOne({ role: "admin" }).select("_id email");
  if (!fallbackAdmin) {
    throw new Error("No admin account exists yet. Run `npm run seed:admin` first.");
  }
  return fallbackAdmin;
}

async function seedResources({ manageConnections = true } = {}) {
  if (manageConnections) {
    await initializeSqlite();
    await connectMongo();
  }

  let created = 0;
  let skipped = 0;

  try {
    const adminUser = await findExistingAdmin();

    for (const item of OFFICIAL_RESOURCES) {
      const filePath = path.join(resourcesDir, item.filename);

      // Verify the actual PDF exists and has a valid %PDF- signature before registering it.
      let stat;
      try {
        stat = await fsPromises.stat(filePath);
      } catch {
        throw new Error(`Missing PDF file: ${filePath}`);
      }
      if (!(await hasPdfHeader(filePath))) {
        throw new Error(`Invalid PDF signature in ${item.filename}`);
      }

      // Skip creating duplicates, but keep fileSize synced if the PDF file was updated.
      const existing = await Resource.findOne({ storedFilename: item.filename }).select("_id fileSize");
      if (existing) {
        if (existing.fileSize !== stat.size) {
          existing.fileSize = stat.size;
          await existing.save();
        }
        skipped += 1;
        continue;
      }

      // Reuse existing SQLite category & skill without creating duplicates.
      const [categoryRow, skillRow] = await Promise.all([
        findCategoryByName(item.category),
        findSkillByName(item.subject)
      ]);

      const resourceId = new mongoose.Types.ObjectId();
      await Resource.create({
        _id: resourceId,
        title: item.title,
        description: item.description,
        category: categoryRow?.category_name || item.category,
        categoryId: categoryRow?.category_id || null,
        subject: skillRow?.skill_name || item.subject,
        skillId: skillRow?.skill_id || null,
        difficultyLevel: item.difficultyLevel,
        resourceFormat: "Course PDF",
        externalUrl: "",
        examOrSource: "SkillSwap Official Course",
        fileUrl: `/api/resources/${resourceId.toString()}/download`,
        storedFilename: item.filename,
        originalName: item.filename,
        fileType: "application/pdf",
        fileSize: stat.size,
        pageCount: 25,
        language: "English",
        uploadedBy: adminUser._id,
        resourceType: "Official Learning Material",
        isPublished: true,
        downloadCount: 0
      });
      created += 1;
    }

    // Backfill resourceFormat on older Course PDF records if missing
    await Resource.updateMany(
      { resourceFormat: { $exists: false } },
      { $set: { resourceFormat: "Course PDF", examOrSource: "SkillSwap Official Course" } }
    );

    // Seed curated YouTube videos, research papers, textbooks, and GATE / Govt exam resources
    for (const item of CURATED_EXTRA_RESOURCES) {
      const existing = await Resource.findOne({ storedFilename: item.storedFilename }).select("_id");
      if (existing) {
        skipped += 1;
        continue;
      }

      const [categoryRow, skillRow] = await Promise.all([
        findCategoryByName(item.category),
        findSkillByName(item.subject)
      ]);

      await Resource.create({
        title: item.title,
        description: item.description,
        category: categoryRow?.category_name || item.category,
        categoryId: categoryRow?.category_id || null,
        subject: skillRow?.skill_name || item.subject,
        skillId: skillRow?.skill_id || null,
        difficultyLevel: item.difficultyLevel,
        resourceFormat: item.resourceFormat,
        externalUrl: item.externalUrl,
        examOrSource: item.examOrSource || "",
        fileUrl: item.externalUrl,
        storedFilename: item.storedFilename,
        originalName: "",
        fileType: item.resourceFormat === "YouTube Video" ? "video/youtube" : "text/html",
        fileSize: 0,
        pageCount: item.pageCount || 0,
        language: "English",
        uploadedBy: adminUser._id,
        resourceType: item.resourceFormat,
        isPublished: true,
        downloadCount: 0
      });
      created += 1;
    }

    console.log(`Resources seed complete: ${created} created, ${skipped} already existed.`);
    return { created, skipped };
  } finally {
    if (manageConnections) {
      await closeSqlite().catch(() => {});
      await mongoose.disconnect().catch(() => {});
    }
  }
}

if (require.main === module) {
  seedResources({ manageConnections: true }).catch((error) => {
    console.error("Failed to seed resources:", error.message);
    process.exitCode = 1;
  });
}

module.exports = { seedResources };
