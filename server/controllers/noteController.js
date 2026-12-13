const fs = require("node:fs");
const fsPromises = require("node:fs/promises");
const path = require("node:path");
const mongoose = require("mongoose");
const { PassThrough, Transform } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const Note = require("../models/Note");
const { getSkillsByIds, getSkillsWithCategories } = require("../config/sqlite");
const { notesUploadDir } = require("../middleware/upload");

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Transform stream that inspects the first 5 bytes of a stream using Buffers
// to verify the "%PDF-" magic signature before forwarding bytes.
function createPdfValidator() {
  let firstBytes = Buffer.alloc(0);
  let checked = false;
  const pdfMagic = Buffer.from("%PDF-", "ascii");

  return new Transform({
    transform(chunk, encoding, callback) {
      if (!checked) {
        firstBytes = Buffer.concat([firstBytes, chunk]);
        if (Buffer.byteLength(firstBytes) < 5) {
          return callback();
        }
        checked = true;
        if (!Buffer.isBuffer(firstBytes) || !firstBytes.subarray(0, 5).equals(pdfMagic)) {
          return callback(httpError(415, "The uploaded file does not have a valid PDF signature."));
        }
        this.push(firstBytes);
        firstBytes = Buffer.alloc(0);
        return callback();
      }
      this.push(chunk);
      return callback();
    },
    flush(callback) {
      if (!checked) {
        return callback(httpError(415, "The uploaded file is empty or not a valid PDF."));
      }
      return callback();
    }
  });
}

// Verify an uploaded file on disk starts with "%PDF-" using fsPromises.open and Buffer.
async function verifyPdfSignatureOnDisk(filePath) {
  const handle = await fsPromises.open(filePath, "r");
  try {
    const headerBuffer = Buffer.alloc(5);
    const { bytesRead } = await handle.read(headerBuffer, 0, 5, 0);
    const expected = Buffer.from("%PDF-", "ascii");
    return bytesRead === 5 && Buffer.isBuffer(headerBuffer) && headerBuffer.equals(expected);
  } finally {
    await handle.close();
  }
}

async function safeUnlink(filePath) {
  if (!filePath) return;
  try {
    await fsPromises.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }
}

// POST /api/notes/upload (and POST /api/notes)
async function uploadNote(req, res) {
  const uploadedFile = req.file;
  if (!uploadedFile) {
    throw httpError(400, "Please attach a PDF file in the 'file' field.");
  }

  try {
    const { title = "", description = "", skillId } = req.body || {};
    const cleanTitle = typeof title === "string" ? title.trim() : "";
    const cleanDesc = typeof description === "string" ? description.trim() : "";
    const numericSkillId = Number(skillId);

    if (!cleanTitle || cleanTitle.length > 100) {
      throw httpError(400, "Title is required and must be 100 characters or fewer.");
    }
    if (cleanDesc.length > 500) {
      throw httpError(400, "Description must be 500 characters or fewer.");
    }
    if (!Number.isInteger(numericSkillId) || numericSkillId < 1) {
      throw httpError(400, "Please select a valid skillId.");
    }

    const skills = await getSkillsByIds([numericSkillId]);
    if (!skills.length) {
      throw httpError(400, "Selected skill does not exist in SQLite.");
    }

    const isPdfSignatureValid = await verifyPdfSignatureOnDisk(uploadedFile.path);
    if (!isPdfSignatureValid) {
      throw httpError(415, "Invalid PDF file signature. Only real PDF files are allowed.");
    }

    const note = await Note.create({
      title: cleanTitle,
      description: cleanDesc,
      skillId: numericSkillId,
      uploadedBy: req.user.id,
      originalName: path.basename(uploadedFile.originalname || "study-note.pdf"),
      storedFilename: uploadedFile.filename,
      fileSize: uploadedFile.size,
      mimeType: uploadedFile.mimetype || "application/pdf"
    });

    return res.status(201).json({
      success: true,
      message: "PDF note uploaded successfully.",
      data: {
        note: {
          id: note.id,
          title: note.title,
          description: note.description,
          skillId: note.skillId,
          skillName: skills[0].skill_name,
          originalName: note.originalName,
          fileSize: note.fileSize,
          downloadCount: note.downloadCount,
          createdAt: note.createdAt
        }
      }
    });
  } catch (error) {
    // Always remove invalid or failed uploads so no orphan files remain on disk.
    await safeUnlink(uploadedFile.path).catch(() => {});
    throw error;
  }
}

// GET /api/notes?search=&skillId=&categoryId=&mine=true&sort=recent|downloads|title&page=1&limit=12
async function listNotes(req, res) {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 12);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw httpError(400, "page must be >= 1 and limit must be between 1 and 50.");
  }

  const skillId = req.query.skillId ? Number(req.query.skillId) : null;
  if (skillId !== null && (!Number.isInteger(skillId) || skillId < 1)) {
    throw httpError(400, "skillId must be a positive integer.");
  }

  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;
  if (categoryId !== null && (!Number.isInteger(categoryId) || categoryId < 1)) {
    throw httpError(400, "categoryId must be a positive integer.");
  }

  const sortKey = req.query.sort || "recent";
  if (!["recent", "downloads", "title"].includes(sortKey)) {
    throw httpError(400, "sort must be recent, downloads, or title.");
  }

  const allSkills = await getSkillsWithCategories();
  const skillMap = new Map(allSkills.map((s) => [s.skill_id, s]));

  const filter = {};
  if (req.query.mine === "true") {
    filter.uploadedBy = req.user.id;
  }
  if (skillId) {
    filter.skillId = skillId;
  } else if (categoryId) {
    const categorySkillIds = allSkills
      .filter((s) => s.category_id === categoryId)
      .map((s) => s.skill_id);
    filter.skillId = { $in: categorySkillIds };
  }

  const searchRaw = req.query.search ?? req.query.q ?? "";
  const search = typeof searchRaw === "string" ? searchRaw.trim().slice(0, 80) : "";
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    const matchingSkillIds = allSkills
      .filter((s) => pattern.test(s.skill_name) || pattern.test(s.category_name))
      .map((s) => s.skill_id);

    const orClauses = [{ title: pattern }, { description: pattern }];
    if (matchingSkillIds.length) {
      orClauses.push({ skillId: { $in: matchingSkillIds } });
    }
    filter.$or = orClauses;
  }

  const sortSpec = sortKey === "downloads"
    ? { downloadCount: -1, createdAt: -1 }
    : sortKey === "title"
      ? { title: 1 }
      : { createdAt: -1 };

  const [notes, total] = await Promise.all([
    Note.find(filter)
      .populate("uploadedBy", "name department collegeName")
      .sort(sortSpec)
      .skip((page - 1) * limit)
      .limit(limit),
    Note.countDocuments(filter)
  ]);

  return res.status(200).json({
    success: true,
    message: "Notes loaded.",
    data: {
      notes: notes.map((note) => {
        const skill = skillMap.get(note.skillId);
        return {
          id: note.id,
          title: note.title,
          description: note.description,
          skillId: note.skillId,
          skillName: skill?.skill_name || "Unknown skill",
          categoryName: skill?.category_name || "",
          uploadedBy: note.uploadedBy,
          originalName: note.originalName,
          fileSize: note.fileSize,
          downloadCount: note.downloadCount,
          createdAt: note.createdAt
        };
      }),
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit))
    }
  });
}

// GET /api/notes/:id/download
// Uses Readable stream + PassThrough byte counter + pipeline() to stream PDFs without loading them into memory.
async function downloadNote(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw httpError(400, "Invalid note ID.");
  }

  const note = await Note.findById(req.params.id);
  if (!note) {
    return res.status(404).json({ success: false, message: "Note was not found." });
  }

  // Prevent path traversal by resolving safely inside notesUploadDir.
  const safeName = path.basename(note.storedFilename);
  const filePath = path.join(notesUploadDir, safeName);

  try {
    await fsPromises.access(filePath);
  } catch {
    return res.status(404).json({ success: false, message: "The PDF file is missing from storage." });
  }

  await Note.findByIdAndUpdate(note._id, { $inc: { downloadCount: 1 } });

  const safeDownloadName = (note.originalName || `note-${note.id}.pdf`).replace(/[^a-zA-Z0-9._-]/g, "_");
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${safeDownloadName}"`);

  // PassThrough is a Duplex/Transform stream that forwards chunks unchanged
  // while letting us count the exact bytes transferred.
  const byteCounter = new PassThrough();
  let bytesTransferred = 0;
  byteCounter.on("data", (chunk) => {
    bytesTransferred += chunk.length;
  });

  await pipeline(fs.createReadStream(filePath), byteCounter, res);
  console.log(`Streamed note ${note.id} (${bytesTransferred} bytes).`);
}

// DELETE /api/notes/:id (owner or admin)
async function deleteNote(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw httpError(400, "Invalid note ID.");
  }

  const note = await Note.findById(req.params.id);
  if (!note) {
    return res.status(404).json({ success: false, message: "Note was not found." });
  }

  if (note.uploadedBy.toString() !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ success: false, message: "You can only delete your own notes." });
  }

  const filePath = path.join(notesUploadDir, path.basename(note.storedFilename));
  await safeUnlink(filePath);
  await note.deleteOne();

  return res.status(200).json({
    success: true,
    message: "Note deleted successfully.",
    data: {}
  });
}

module.exports = {
  createPdfValidator,
  deleteNote,
  downloadNote,
  listNotes,
  uploadNote
};
