const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254
    },
    collegeName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ""
    },
    department: {
      type: String,
      trim: true,
      maxlength: 80,
      default: ""
    },
    academicYear: {
      type: String,
      trim: true,
      maxlength: 30,
      default: ""
    },
    availability: {
      type: String,
      trim: true,
      maxlength: 300,
      default: ""
    },
    preferredLearningMode: {
      type: String,
      trim: true,
      enum: ["", "Online", "In person", "Hybrid"],
      default: ""
    },
    profilePicture: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student",
      required: true
    },
    skillsKnown: {
      type: [Number],
      default: []
    },
    skillsWanted: {
      type: [Number],
      default: []
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
