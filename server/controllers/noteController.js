const fs = require("node:fs");
const fsPromises = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { PassThrough, Transform } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const Note = require("../models/Note");

const maxNoteBytes = 5 * 1024 * 1024;
const uploadDirectory = path.join(__dirname, "..", "uploads", "notes");

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function createPdfValidator() {
  let firstBytes = Buffer.alloc(0);
  let checked = false;

  return new Transform({
    transform(chunk, encoding, callback) {
      if (!checked) {
        firstBytes = Buffer.concat([firstBytes, chunk]);
        if (firstBytes.length < 5) {
          return callback();
        }
        checked = true;
        if (firstBytes.subarray(0, 5).toString("ascii") !== "%PDF-") {
          return callback(httpError(415, "The uploaded file is not a PDF."));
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
        return callback(httpError(415, "The uploaded file is not a valid PDF."));
      }
      return callback();
    }
  });
}

async function uploadNote(req, res) {
  if (!req.is("application/pdf")) {
    throw httpError(415, "Send the PDF as application/pdf.");
  }
  const title = typeof req.query.title === "string" ? req.query.title.trim() : "";
  if (!title || title.length > 100) {
    throw httpError(400, "Provide a title up to 100 characters in the title query parameter.");
  }

  await fsPromises.mkdir(uploadDirectory, { recursive: true });
  const storageName = `${randomUUID()}.pdf`;
  const filePath = path.join(uploadDirectory, storageName);
  const counter = new PassThrough();
  const input = new PassThrough();
  let totalBytes = 0;
  counter.on("data", (chunk) => {
    totalBytes += chunk.length;
    if (totalBytes > maxNoteBytes) {
      const error = httpError(413, "PDF files must be 5 MB or smaller.");
      counter.destroy(error);
    }
  });

  req.pipe(input);
  try {
    await pipeline(
      input,
      createPdfValidator(),
      counter,
      fs.createWriteStream(filePath, { flags: "wx" })
    );
    const note = await Note.create({
      owner: req.user.id,
      title,
      storageName,
      size: totalBytes
    });
    return res.status(201).json({
      success: true,
      message: "PDF note uploaded.",
      data: { note: { id: note.id, title: note.title, size: note.size, createdAt: note.createdAt } }
    });
  } catch (error) {
    req.unpipe(input);
    req.resume();
    try {
      await fsPromises.unlink(filePath);
    } catch (cleanupError) {
      if (cleanupError.code !== "ENOENT") {
        throw cleanupError;
      }
    }
    throw error;
  }
}

async function listNotes(req, res) {
  const notes = await Note.find({ owner: req.user.id })
    .select("title size createdAt")
    .sort({ createdAt: -1 })
    .limit(100);
  return res.status(200).json({
    success: true,
    message: "Your notes loaded.",
    data: { notes: notes.map((note) => ({ id: note.id, title: note.title, size: note.size, createdAt: note.createdAt })) }
  });
}

async function downloadNote(req, res) {
  const note = await Note.findById(req.params.id);
  if (!note) {
    return res.status(404).json({ success: false, message: "Note was not found." });
  }
  if (note.owner.toString() !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ success: false, message: "You cannot download this note." });
  }

  const filePath = path.join(uploadDirectory, note.storageName);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="note-${note.id}.pdf"`);
  try {
    await pipeline(fs.createReadStream(filePath), new PassThrough(), res);
  } catch (error) {
    if (error.code === "ENOENT" && !res.headersSent) {
      res.removeHeader("Content-Disposition");
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      return res.status(404).json({ success: false, message: "The PDF file is missing from storage." });
    }
    throw error;
  }
}

module.exports = { createPdfValidator, downloadNote, listNotes, uploadNote };
