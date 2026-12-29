const fs = require("node:fs");
const fsPromises = require("node:fs/promises");
const path = require("node:path");
const mongoose = require("mongoose");
const { PassThrough } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const Resource = require("../models/Resource");
const { findCategoryByName, findSkillByName } = require("../config/sqlite");
const { resourcesUploadDir } = require("../middleware/upload");

const VALID_DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"];
const VALID_FORMATS = ["Course PDF", "YouTube Video", "Research Paper", "Textbook", "GATE & Govt Exam"];

function isValidHttpUrl(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function hasLocalPdfFile(doc) {
  return Boolean(
    doc.storedFilename &&
    !String(doc.storedFilename).startsWith("link-") &&
    !String(doc.storedFilename).startsWith("curated-")
  );
}

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function verifyPdfSignatureOnDisk(filePath) {
  const handle = await fsPromises.open(filePath, "r");
  try {
    const headerBuffer = Buffer.alloc(5);
    const { bytesRead } = await handle.read(headerBuffer, 0, 5, 0);
    return bytesRead === 5 && headerBuffer.equals(Buffer.from("%PDF-", "ascii"));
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

function formatResource(doc) {
  const hasPdf = hasLocalPdfFile(doc);
  return {
    id: doc.id,
    title: doc.title,
    description: doc.description,
    category: doc.category,
    categoryId: doc.categoryId,
    subject: doc.subject,
    skillId: doc.skillId,
    difficultyLevel: doc.difficultyLevel,
    resourceFormat: doc.resourceFormat || "Course PDF",
    externalUrl: doc.externalUrl || "",
    examOrSource: doc.examOrSource || "",
    hasPdf,
    fileUrl: hasPdf ? (doc.fileUrl || `/api/resources/${doc.id}/download`) : (doc.externalUrl || ""),
    storedFilename: doc.storedFilename,
    originalName: doc.originalName,
    fileType: doc.fileType,
    fileSize: doc.fileSize,
    pageCount: doc.pageCount,
    language: doc.language,
    uploadedBy: doc.uploadedBy,
    resourceType: doc.resourceType,
    isPublished: doc.isPublished,
    downloadCount: doc.downloadCount,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
  };
}

// GET /api/resources
async function listResources(req, res) {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 50);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw httpError(400, "page must be >= 1 and limit must be between 1 and 100.");
  }

  const filter = {};
  const includeUnpublished = req.query.includeUnpublished === "true" && req.user?.role === "admin";
  if (!includeUnpublished) {
    filter.isPublished = true;
  }

  if (typeof req.query.category === "string" && req.query.category.trim()) {
    filter.category = new RegExp(`^${escapeRegex(req.query.category.trim())}$`, "i");
  }
  if (typeof req.query.subject === "string" && req.query.subject.trim()) {
    filter.subject = new RegExp(`^${escapeRegex(req.query.subject.trim())}$`, "i");
  }
  if (typeof req.query.resourceFormat === "string" && req.query.resourceFormat.trim()) {
    const cleanFmt = req.query.resourceFormat.trim();
    if (!VALID_FORMATS.includes(cleanFmt)) {
      throw httpError(400, `resourceFormat must be one of: ${VALID_FORMATS.join(", ")}.`);
    }
    if (cleanFmt === "Course PDF") {
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ resourceFormat: "Course PDF" }, { resourceFormat: { $exists: false } }] }
      ];
    } else {
      filter.resourceFormat = cleanFmt;
    }
  }
  const difficulty = req.query.difficulty || req.query.difficultyLevel || "";
  if (typeof difficulty === "string" && difficulty.trim()) {
    const cleanDiff = difficulty.trim();
    if (!VALID_DIFFICULTIES.includes(cleanDiff)) {
      throw httpError(400, "difficulty must be Beginner, Intermediate, or Advanced.");
    }
    filter.difficultyLevel = cleanDiff;
  }

  const searchRaw = req.query.search ?? req.query.q ?? "";
  const search = typeof searchRaw === "string" ? searchRaw.trim().slice(0, 80) : "";
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$and = [
      ...(filter.$and || []),
      {
        $or: [
          { title: pattern },
          { description: pattern },
          { subject: pattern },
          { category: pattern },
          { examOrSource: pattern },
          { resourceFormat: pattern }
        ]
      }
    ];
  }

  const sortKey = req.query.sort || "subject";
  const sortSpec = sortKey === "downloads"
    ? { downloadCount: -1, subject: 1 }
    : sortKey === "recent"
      ? { createdAt: -1 }
      : sortKey === "title"
        ? { title: 1 }
        : { category: 1, subject: 1 };

  const [items, total] = await Promise.all([
    Resource.find(filter)
      .populate("uploadedBy", "name email")
      .sort(sortSpec)
      .skip((page - 1) * limit)
      .limit(limit),
    Resource.countDocuments(filter)
  ]);

  return res.status(200).json({
    success: true,
    message: "Learning resources loaded.",
    data: {
      resources: items.map(formatResource),
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit))
    }
  });
}

// GET /api/resources/:id
async function getResourceById(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw httpError(400, "Invalid resource ID.");
  }

  const resource = await Resource.findById(req.params.id).populate("uploadedBy", "name email");
  if (!resource) {
    return res.status(404).json({ success: false, message: "Learning resource was not found." });
  }
  if (!resource.isPublished && req.user?.role !== "admin") {
    return res.status(403).json({ success: false, message: "This learning resource is not published." });
  }

  return res.status(200).json({
    success: true,
    message: "Learning resource loaded.",
    data: { resource: formatResource(resource) }
  });
}

// GET /api/resources/:id/download (?preview=true for inline browser preview)
async function downloadResource(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw httpError(400, "Invalid resource ID.");
  }

  const resource = await Resource.findById(req.params.id);
  if (!resource) {
    return res.status(404).json({ success: false, message: "Learning resource was not found." });
  }
  if (!resource.isPublished && req.user?.role !== "admin") {
    return res.status(403).json({ success: false, message: "Unauthorized access to unpublished resource." });
  }
  if (!hasLocalPdfFile(resource)) {
    return res.status(400).json({
      success: false,
      message: "This resource is an external link (video/paper/exam portal) and has no downloadable PDF file."
    });
  }

  const safeFilename = path.basename(resource.storedFilename);
  const filePath = path.join(resourcesUploadDir, safeFilename);
  try {
    await fsPromises.access(filePath);
  } catch {
    return res.status(404).json({ success: false, message: "PDF file is missing from server storage." });
  }

  const isPreview = req.query.preview === "true";
  if (!isPreview) {
    await Resource.findByIdAndUpdate(resource._id, { $inc: { downloadCount: 1 } });
  }

  const cleanDownloadName = (resource.originalName || safeFilename).replace(/[^a-zA-Z0-9._-]/g, "_");
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `${isPreview ? "inline" : "attachment"}; filename="${cleanDownloadName}"`
  );

  const counter = new PassThrough();
  await pipeline(fs.createReadStream(filePath), counter, res);
}

// POST /api/resources (admin only; accepts PDF upload and/or external URL for videos, papers, textbooks, GATE/govt exams)
async function createResource(req, res) {
  const uploadedFile = req.file;

  try {
    const body = req.body || {};
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const category = typeof body.category === "string" ? body.category.trim() : "";
    const subject = typeof body.subject === "string" ? body.subject.trim() : "";
    const difficultyLevel = typeof body.difficultyLevel === "string" && body.difficultyLevel.trim()
      ? body.difficultyLevel.trim()
      : "Beginner";
    const resourceFormat = typeof body.resourceFormat === "string" && body.resourceFormat.trim()
      ? body.resourceFormat.trim()
      : "Course PDF";
    const externalUrl = typeof body.externalUrl === "string" ? body.externalUrl.trim() : "";
    const examOrSource = typeof body.examOrSource === "string" ? body.examOrSource.trim().slice(0, 120) : "";
    const pageCount = body.pageCount !== undefined && body.pageCount !== "" ? Number(body.pageCount) : (uploadedFile ? 25 : 0);
    const language = typeof body.language === "string" && body.language.trim()
      ? body.language.trim().slice(0, 40)
      : "English";
    const isPublished = body.isPublished === undefined
      ? true
      : body.isPublished === true || body.isPublished === "true";

    if (!uploadedFile && !externalUrl) {
      throw httpError(400, "Please attach a PDF file or provide a valid Resource URL.");
    }
    if (uploadedFile && !(await verifyPdfSignatureOnDisk(uploadedFile.path))) {
      throw httpError(415, "Invalid PDF file signature. Only real PDF files are allowed.");
    }
    if (externalUrl && !isValidHttpUrl(externalUrl)) {
      throw httpError(400, "externalUrl must be a valid http:// or https:// URL.");
    }
    if (!VALID_FORMATS.includes(resourceFormat)) {
      throw httpError(400, `resourceFormat must be one of: ${VALID_FORMATS.join(", ")}.`);
    }
    if (!title || title.length > 150) {
      throw httpError(400, "Title is required and must be 150 characters or fewer.");
    }
    if (!description || description.length > 1000) {
      throw httpError(400, "Description is required and must be 1000 characters or fewer.");
    }
    if (!category || !subject) {
      throw httpError(400, "Category and subject are required.");
    }
    if (!VALID_DIFFICULTIES.includes(difficultyLevel)) {
      throw httpError(400, "difficultyLevel must be Beginner, Intermediate, or Advanced.");
    }
    if (!Number.isInteger(pageCount) || pageCount < 0) {
      throw httpError(400, "pageCount must be a non-negative integer.");
    }

    const [catRow, skillRow] = await Promise.all([
      findCategoryByName(category),
      findSkillByName(subject)
    ]);

    const resourceId = new mongoose.Types.ObjectId();
    const resource = await Resource.create({
      _id: resourceId,
      title,
      description,
      category: catRow?.category_name || category,
      categoryId: catRow?.category_id || null,
      subject: skillRow?.skill_name || subject,
      skillId: skillRow?.skill_id || null,
      difficultyLevel,
      resourceFormat,
      externalUrl,
      examOrSource,
      fileUrl: uploadedFile ? `/api/resources/${resourceId.toString()}/download` : externalUrl,
      storedFilename: uploadedFile ? uploadedFile.filename : `link-${resourceId.toString()}`,
      originalName: uploadedFile
        ? path.basename(uploadedFile.originalname || uploadedFile.filename)
        : "",
      fileType: uploadedFile
        ? "application/pdf"
        : (resourceFormat === "YouTube Video" ? "video/youtube" : "text/html"),
      fileSize: uploadedFile ? uploadedFile.size : 0,
      pageCount,
      language,
      uploadedBy: req.user.id,
      resourceType: resourceFormat === "Course PDF" ? "Official Learning Material" : resourceFormat,
      isPublished
    });

    return res.status(201).json({
      success: true,
      message: "Learning resource added.",
      data: { resource: formatResource(resource) }
    });
  } catch (error) {
    if (uploadedFile) {
      await safeUnlink(uploadedFile.path).catch(() => {});
    }
    throw error;
  }
}

// PUT /api/resources/:id (admin only; supports metadata update and optional PDF replacement)
async function updateResource(req, res) {
  const uploadedFile = req.file;

  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw httpError(400, "Invalid resource ID.");
    }
    const resource = await Resource.findById(req.params.id);
    if (!resource) {
      throw httpError(404, "Learning resource was not found.");
    }

    const body = req.body || {};
    if (body.title !== undefined) {
      const clean = String(body.title).trim();
      if (!clean || clean.length > 150) {
        throw httpError(400, "Title must be between 1 and 150 characters.");
      }
      resource.title = clean;
    }
    if (body.description !== undefined) {
      const clean = String(body.description).trim();
      if (!clean || clean.length > 1000) {
        throw httpError(400, "Description must be between 1 and 1000 characters.");
      }
      resource.description = clean;
    }
    if (body.category !== undefined) {
      const cleanCat = String(body.category).trim();
      if (!cleanCat) throw httpError(400, "Category cannot be empty.");
      const catRow = await findCategoryByName(cleanCat);
      resource.category = catRow?.category_name || cleanCat;
      resource.categoryId = catRow?.category_id || null;
    }
    if (body.subject !== undefined) {
      const cleanSub = String(body.subject).trim();
      if (!cleanSub) throw httpError(400, "Subject cannot be empty.");
      const skillRow = await findSkillByName(cleanSub);
      resource.subject = skillRow?.skill_name || cleanSub;
      resource.skillId = skillRow?.skill_id || null;
    }
    if (body.difficultyLevel !== undefined) {
      const cleanDiff = String(body.difficultyLevel).trim();
      if (!VALID_DIFFICULTIES.includes(cleanDiff)) {
        throw httpError(400, "difficultyLevel must be Beginner, Intermediate, or Advanced.");
      }
      resource.difficultyLevel = cleanDiff;
    }
    if (body.resourceFormat !== undefined) {
      const cleanFmt = String(body.resourceFormat).trim();
      if (!VALID_FORMATS.includes(cleanFmt)) {
        throw httpError(400, `resourceFormat must be one of: ${VALID_FORMATS.join(", ")}.`);
      }
      resource.resourceFormat = cleanFmt;
      resource.resourceType = cleanFmt === "Course PDF" ? "Official Learning Material" : cleanFmt;
    }
    if (body.externalUrl !== undefined) {
      const cleanUrl = String(body.externalUrl).trim();
      if (cleanUrl && !isValidHttpUrl(cleanUrl)) {
        throw httpError(400, "externalUrl must be a valid http:// or https:// URL.");
      }
      resource.externalUrl = cleanUrl;
      if (!hasLocalPdfFile(resource) && cleanUrl) {
        resource.fileUrl = cleanUrl;
      }
    }
    if (body.examOrSource !== undefined) {
      resource.examOrSource = String(body.examOrSource).trim().slice(0, 120);
    }
    if (body.pageCount !== undefined) {
      const pages = Number(body.pageCount);
      if (!Number.isInteger(pages) || pages < 0) {
        throw httpError(400, "pageCount must be a non-negative integer.");
      }
      resource.pageCount = pages;
    }
    if (body.language !== undefined) {
      const lang = String(body.language).trim();
      if (!lang || lang.length > 40) throw httpError(400, "Invalid language.");
      resource.language = lang;
    }
    if (body.isPublished !== undefined) {
      if (typeof body.isPublished === "boolean") {
        resource.isPublished = body.isPublished;
      } else if (body.isPublished === "true" || body.isPublished === "false") {
        resource.isPublished = body.isPublished === "true";
      } else {
        throw httpError(400, "isPublished must be true or false.");
      }
    }

    let previousFilename = null;
    if (uploadedFile) {
      if (!(await verifyPdfSignatureOnDisk(uploadedFile.path))) {
        throw httpError(415, "Invalid PDF file signature. Replacement file rejected.");
      }
      previousFilename = resource.storedFilename;
      resource.storedFilename = uploadedFile.filename;
      resource.originalName = path.basename(uploadedFile.originalname || uploadedFile.filename);
      resource.fileSize = uploadedFile.size;
      resource.fileType = "application/pdf";
      resource.fileUrl = `/api/resources/${resource.id}/download`;
    }

    await resource.save();

    if (previousFilename && previousFilename !== resource.storedFilename &&
        !String(previousFilename).startsWith("link-") && !String(previousFilename).startsWith("curated-")) {
      await safeUnlink(path.join(resourcesUploadDir, path.basename(previousFilename))).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: "Learning resource updated.",
      data: { resource: formatResource(resource) }
    });
  } catch (error) {
    if (uploadedFile) {
      await safeUnlink(uploadedFile.path).catch(() => {});
    }
    throw error;
  }
}

// DELETE /api/resources/:id (admin only)
async function deleteResource(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw httpError(400, "Invalid resource ID.");
  }

  const resource = await Resource.findById(req.params.id);
  if (!resource) {
    return res.status(404).json({ success: false, message: "Learning resource was not found." });
  }

  if (hasLocalPdfFile(resource)) {
    const filePath = path.join(resourcesUploadDir, path.basename(resource.storedFilename));
    await safeUnlink(filePath);
  }
  await resource.deleteOne();

  return res.status(200).json({
    success: true,
    message: "Learning resource deleted.",
    data: {}
  });
}

module.exports = {
  createResource,
  deleteResource,
  downloadResource,
  getResourceById,
  listResources,
  updateResource
};
