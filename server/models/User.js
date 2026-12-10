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
