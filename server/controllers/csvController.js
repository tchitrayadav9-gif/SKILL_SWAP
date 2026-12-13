const fs = require("node:fs");
const fsPromises = require("node:fs/promises");
const { PassThrough, Transform, Writable } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const { parse } = require("csv-parse");
const {
  getQuery,
  runInTransaction,
  runQuery
} = require("../config/sqlite");

const maxCsvBytes = 2 * 1024 * 1024;
const maxCsvRows = 5000;
const VALID_DIFFICULTIES = new Set(["Beginner", "Intermediate", "Advanced"]);

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function normalizeTitleCase(value) {
  return String(value || "").trim().replace(/\s+/g, " ");
}

function normalizeDifficulty(value) {
  const clean = normalizeTitleCase(value).toLowerCase();
  if (!clean) return "Beginner";
  if (clean === "beginner") return "Beginner";
  if (clean === "intermediate") return "Intermediate";
  if (clean === "advanced") return "Advanced";
  return null;
}

// Custom Transform stream that trims fields, normalizes category names,
// validates required columns and difficulty levels, and outputs structured objects.
function createSkillCsvTransform() {
  let rowIndex = 0;

  return new Transform({
    objectMode: true,
    transform(rawRow, encoding, callback) {
      rowIndex += 1;
      if (rowIndex > maxCsvRows) {
        return callback(httpError(413, `CSV files can contain at most ${maxCsvRows} rows.`));
      }

      const categoryName = normalizeTitleCase(rawRow.category_name ?? rawRow.category);
      const skillName = normalizeTitleCase(rawRow.skill_name ?? rawRow.skill);
      const description = normalizeTitleCase(rawRow.description || "").slice(0, 300);
      const difficulty = normalizeDifficulty(rawRow.difficulty_level);

      if (!categoryName || !skillName || categoryName.length > 80 || skillName.length > 80) {
        this.push({
          valid: false,
          rowNumber: rowIndex,
          reason: "Missing or too-long category_name / skill_name."
        });
        return callback();
      }

      if (!difficulty || !VALID_DIFFICULTIES.has(difficulty)) {
        this.push({
          valid: false,
          rowNumber: rowIndex,
          reason: "difficulty_level must be Beginner, Intermediate, or Advanced."
        });
        return callback();
      }

      this.push({
        valid: true,
        rowNumber: rowIndex,
        category_name: categoryName,
        skill_name: skillName,
        description,
        difficulty_level: difficulty
      });
      return callback();
    }
  });
}

async function importSkillsCsv(req, res) {
  const isMultipart = Boolean(req.file);
  if (!isMultipart && !req.is("text/csv")) {
    throw httpError(415, "Upload a .csv file (multipart field 'file') or send raw text/csv.");
  }

  const validRows = [];
  const invalidRows = [];
  const byteCounter = new PassThrough();
  let totalBytes = 0;
  byteCounter.on("data", (chunk) => {
    totalBytes += chunk.length;
    if (totalBytes > maxCsvBytes) {
      byteCounter.destroy(httpError(413, "CSV files must be 2 MB or smaller."));
    }
  });

  const parser = parse({
    columns: (headers) => headers.map((h) => String(h).trim().toLowerCase()),
    bom: true,
    skip_empty_lines: true,
    trim: true,
    max_record_size: 2000
  });

  const transformer = createSkillCsvTransform();

  const rowWriter = new Writable({
    objectMode: true,
    write(record, encoding, callback) {
      if (record.valid) {
        validRows.push(record);
      } else {
        invalidRows.push({ row: record.rowNumber, reason: record.reason });
      }
      callback();
    }
  });

  let sourceStream;
  if (isMultipart) {
    sourceStream = fs.createReadStream(req.file.path);
  } else {
    sourceStream = new PassThrough();
    req.pipe(sourceStream);
  }

  try {
    await pipeline(sourceStream, byteCounter, parser, transformer, rowWriter);
  } catch (error) {
    if (!isMultipart) {
      req.unpipe(sourceStream);
      req.resume();
    }
    if (error.code === "CSV_INVALID_COLUMN_MAPPING" ||
        error.code === "CSV_RECORD_INCONSISTENT_COLUMNS" ||
        error.code === "CSV_QUOTE_NOT_CLOSED") {
      error.statusCode = 400;
      error.message = "CSV file format is invalid.";
    }
    throw error;
  } finally {
    if (isMultipart && req.file?.path) {
      await fsPromises.unlink(req.file.path).catch(() => {});
    }
  }

  if (!validRows.length && !invalidRows.length) {
    throw httpError(400, "CSV file contains no skill rows.");
  }

  const summary = await runInTransaction(async () => {
    let imported = 0;
    let skipped = 0;

    for (const row of validRows) {
      let category = await getQuery(
        "SELECT category_id FROM categories WHERE category_name = ? COLLATE NOCASE",
        [row.category_name]
      );
      if (!category) {
        const result = await runQuery(
          "INSERT INTO categories (category_name) VALUES (?)",
          [row.category_name]
        );
        category = { category_id: result.lastID };
      }

      const existingSkill = await getQuery(
        "SELECT skill_id FROM skills WHERE skill_name = ? COLLATE NOCASE",
        [row.skill_name]
      );
      if (existingSkill) {
        skipped += 1;
      } else {
        await runQuery(
          `INSERT INTO skills (category_id, skill_name, description, difficulty_level)
           VALUES (?, ?, ?, ?)`,
          [category.category_id, row.skill_name, row.description, row.difficulty_level]
        );
        imported += 1;
      }
    }

    return { imported, skipped };
  });

  return res.status(200).json({
    success: true,
    message: "Skill CSV processed.",
    data: {
      bytesProcessed: totalBytes,
      rowsRead: validRows.length + invalidRows.length,
      skillsAdded: summary.imported,
      imported: summary.imported,
      skipped: summary.skipped,
      invalid: invalidRows.length,
      invalidRows: invalidRows.slice(0, 20)
    }
  });
}

module.exports = { createSkillCsvTransform, importSkillsCsv };
