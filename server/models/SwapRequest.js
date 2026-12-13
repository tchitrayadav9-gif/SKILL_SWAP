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
    message: { type: String, trim: true, maxlength: 500, default: "" },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "completed", "cancelled"],
      default: "pending"
    },
    sessionDate: { type: Date, default: null },
    sessionTime: { type: String, trim: true, maxlength: 20, default: "" },
    sessionDuration: { type: Number, min: 15, max: 240, default: 60 },
    meetLink: { type: String, trim: true, maxlength: 300, default: "" },
    senderCompleted: { type: Boolean, default: false },
    receiverCompleted: { type: Boolean, default: false },
    completedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

swapRequestSchema.index({ fromUser: 1, toUser: 1, status: 1 });

module.exports = mongoose.model("SwapRequest", swapRequestSchema);
