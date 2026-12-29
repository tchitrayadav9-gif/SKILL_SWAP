const mongoose = require("mongoose");

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    categoryId: { type: Number, min: 1, default: null },
    subject: { type: String, required: true, trim: true, maxlength: 80 },
    skillId: { type: Number, min: 1, default: null },
    difficultyLevel: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      required: true,
      default: "Beginner"
    },
    resourceFormat: {
      type: String,
      enum: ["Course PDF", "YouTube Video", "Research Paper", "Textbook", "GATE & Govt Exam"],
      required: true,
      default: "Course PDF",
      index: true
    },
    externalUrl: { type: String, trim: true, maxlength: 600, default: "" },
    examOrSource: { type: String, trim: true, maxlength: 120, default: "" },
    fileUrl: { type: String, trim: true, default: "" },
    storedFilename: { type: String, required: true, unique: true, trim: true },
    originalName: { type: String, trim: true, maxlength: 200, default: "" },
    fileType: { type: String, required: true, default: "application/pdf" },
    fileSize: { type: Number, required: true, min: 0, default: 0 },
    pageCount: { type: Number, required: true, min: 0, default: 25 },
    language: { type: String, required: true, trim: true, default: "English" },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    resourceType: {
      type: String,
      required: true,
      trim: true,
      default: "Official Learning Material"
    },
    isPublished: { type: Boolean, default: true, index: true },
    downloadCount: { type: Number, default: 0, min: 0 }
  },
  { timestamps: true }
);

resourceSchema.index({ category: 1, subject: 1, difficultyLevel: 1 });

module.exports = mongoose.model("Resource", resourceSchema);
