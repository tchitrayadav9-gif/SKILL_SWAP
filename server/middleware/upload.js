const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const multer = require("multer");

const notesUploadDir = path.join(__dirname, "..", "uploads", "notes");
const csvUploadDir = path.join(__dirname, "..", "uploads", "csv");
const resourcesUploadDir = path.join(__dirname, "..", "uploads", "resources");

for (const dir of [notesUploadDir, csvUploadDir, resourcesUploadDir]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// Multer configuration for PDF study notes (5 MB max, PDF extension & MIME type only).
const pdfStorage = multer.diskStorage({
  destination(req, file, callback) {
    callback(null, notesUploadDir);
  },
  filename(req, file, callback) {
    // Never trust client filenames; generate a safe UUID filename on the server.
    callback(null, `${randomUUID()}.pdf`);
  }
});

const uploadPdfMiddleware = multer({
  storage: pdfStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, callback) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const mimeOk = file.mimetype === "application/pdf";
    if (ext !== ".pdf" || !mimeOk) {
      return callback(httpError(415, "Only valid PDF files (.pdf) are allowed."));
    }
    return callback(null, true);
  }
});

// Multer configuration for Admin CSV skill imports (2 MB max, .csv only).
const csvStorage = multer.diskStorage({
  destination(req, file, callback) {
    callback(null, csvUploadDir);
  },
  filename(req, file, callback) {
    callback(null, `${randomUUID()}.csv`);
  }
});

const uploadCsvMiddleware = multer({
  storage: csvStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter(req, file, callback) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const allowedMime = ["text/csv", "application/vnd.ms-excel", "text/plain"].includes(file.mimetype);
    if (ext !== ".csv" || !allowedMime) {
      return callback(httpError(415, "Only CSV files (.csv) are allowed."));
    }
    return callback(null, true);
  }
});

// Multer configuration for official Admin Learning Resources (20 MB max, PDF only).
const resourcePdfStorage = multer.diskStorage({
  destination(req, file, callback) {
    callback(null, resourcesUploadDir);
  },
  filename(req, file, callback) {
    const safeBase = path.basename(file.originalname || "resource.pdf", ".pdf")
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 40) || "resource";
    callback(null, `${safeBase}_${randomUUID().slice(0, 8)}.pdf`);
  }
});

const uploadResourcePdfMiddleware = multer({
  storage: resourcePdfStorage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter(req, file, callback) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const mimeOk = file.mimetype === "application/pdf";
    if (ext !== ".pdf" || !mimeOk) {
      return callback(httpError(415, "Only valid PDF files (.pdf) are allowed."));
    }
    return callback(null, true);
  }
});

module.exports = {
  csvUploadDir,
  notesUploadDir,
  resourcesUploadDir,
  uploadCsvMiddleware,
  uploadPdfMiddleware,
  uploadResourcePdfMiddleware
};
