const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 500, default: "" },
    skillId: { type: Number, required: true, min: 1 },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    originalName: { type: String, required: true, trim: true, maxlength: 200 },
    storedFilename: { type: String, required: true, unique: true },
    fileSize: { type: Number, required: true, min: 1 },
    mimeType: { type: String, required: true, default: "application/pdf" },
    downloadCount: { type: Number, default: 0, min: 0 }
  },
  { timestamps: true }
);

noteSchema.index({ skillId: 1, createdAt: -1 });

module.exports = mongoose.model("Note", noteSchema);
