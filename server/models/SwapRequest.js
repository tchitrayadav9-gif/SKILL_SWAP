const mongoose = require("mongoose");

const swapRequestSchema = new mongoose.Schema(
  {
    fromUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    toUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    offeredSkillId: { type: Number, required: true, min: 1 },
    wantedSkillId: { type: Number, required: true, min: 1 },
    offeredSkillName: { type: String, required: true },
    wantedSkillName: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "completed"],
      default: "pending"
    },
    meetLink: { type: String, default: "" },
    completedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model("SwapRequest", swapRequestSchema);
