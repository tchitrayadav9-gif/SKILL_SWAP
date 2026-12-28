const mongoose = require("mongoose");

// Stores student requests for new programming languages, subjects, or skills
// that are not yet in the SQLite skill catalog. Admins can approve or reject them.
const skillRequestSchema = new mongoose.Schema(
  {
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    skillName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80
    },
    categoryName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80
    },
    difficultyLevel: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      default: "Beginner"
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 400,
      default: ""
    },
    sourceGoal: {
      type: String,
      trim: true,
      maxlength: 300,
      default: ""
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true
    },
    adminNote: {
      type: String,
      trim: true,
      maxlength: 300,
      default: ""
    },
    createdSkillId: {
      type: Number,
      default: null
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    reviewedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

skillRequestSchema.index({ requestedBy: 1, createdAt: -1 });
skillRequestSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("SkillRequest", skillRequestSchema);
