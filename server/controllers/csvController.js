const { Writable, PassThrough } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const { parse } = require("csv-parse");
const {
  addCategory,
  addSkill,
  findSkillByName,
  getDatabase
} = require("../config/sqlite");

const maxCsvBytes = 2 * 1024 * 1024;

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function importSkillsCsv(req, res) {
  if (!req.is("text/csv")) {
    throw httpError(415, "Send a CSV file with Content-Type: text/csv.");
  }

  const rows = [];
  const counter = new PassThrough();
  const input = new PassThrough();
  let totalBytes = 0;
  counter.on("data", (chunk) => {
    totalBytes += chunk.length;
    if (totalBytes > maxCsvBytes) {
      counter.destroy(httpError(413, "CSV files must be 2 MB or smaller."));
    }
  });

  const parser = parse({
    columns: true,
    bom: true,
    skip_empty_lines: true,
    trim: true,
    max_record_size: 1000
  });
  const rowWriter = new Writable({
    objectMode: true,
    write(row, encoding, callback) {
      if (!row.category || !row.skill ||
          row.category.length > 80 || row.skill.length > 80) {
        return callback(httpError(400, "CSV needs non-empty category and skill columns (80 characters max)."));
      }
      if (Object.keys(row).length !== 2 ||
          !Object.prototype.hasOwnProperty.call(row, "category") ||
          !Object.prototype.hasOwnProperty.call(row, "skill")) {
        return callback(httpError(400, "CSV header must contain exactly category,skill."));
      }
      if (rows.length >= 5000) {
        return callback(httpError(413, "CSV files can contain no more than 5,000 skill rows."));
      }
      rows.push({ category: row.category, skill: row.skill });
      return callback();
    }
  });

  req.pipe(input);
  try {
    await pipeline(input, counter, parser, rowWriter);
  } catch (error) {
    req.unpipe(input);
    req.resume();
    if (error.code === "CSV_INVALID_COLUMN_MAPPING" ||
        error.code === "CSV_RECORD_INCONSISTENT_COLUMNS" ||
        error.code === "CSV_QUOTE_NOT_CLOSED") {
      error.statusCode = 400;
      error.message = "CSV file format is invalid.";
    }
    throw error;
  }

  if (!rows.length) {
    throw httpError(400, "CSV file has no skill rows.");
  }

  const db = getDatabase();
  const importRows = db.transaction((records) => {
    const findCategory = db.prepare("SELECT id FROM categories WHERE name = ? COLLATE NOCASE");
    const insertCategory = db.prepare("INSERT INTO categories (name) VALUES (?)");
    const findSkill = db.prepare("SELECT id FROM skills WHERE category_id = ? AND name = ? COLLATE NOCASE");
    const insertSkill = db.prepare("INSERT INTO skills (category_id, name) VALUES (?, ?)");
    let added = 0;

    for (const row of records) {
      let category = findCategory.get(row.category);
      if (!category) {
        const result = insertCategory.run(row.category);
        category = { id: result.lastInsertRowid };
      }
      if (!findSkill.get(category.id, row.skill)) {
        insertSkill.run(category.id, row.skill);
        added += 1;
      }
    }
    return added;
  });

  try {
    const added = importRows(rows);
    return res.status(200).json({
      success: true,
      message: "Skill CSV imported.",
      data: { rowsRead: rows.length, skillsAdded: added }
    });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      throw httpError(409, "CSV contains duplicate category or skill values.");
    }
    throw error;
  }
}

module.exports = { importSkillsCsv };
