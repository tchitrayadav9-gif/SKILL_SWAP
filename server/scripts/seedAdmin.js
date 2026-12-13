const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const connectMongo = require("../config/mongo");
const User = require("../models/User");

async function seedAdmin() {
  const name = (process.env.ADMIN_NAME || "Platform Administrator").trim();
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("ADMIN_EMAIL must be a valid email address.");
  }
  if (password.length < 12 || password.length > 72 ||
      Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("ADMIN_PASSWORD must be 12 to 72 bytes.");
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 ||
      process.env.JWT_SECRET.startsWith("replace-")) {
    throw new Error("JWT_SECRET must be a random value of at least 32 characters.");
  }

  await connectMongo();
  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const existing = await User.findOne({ email }).select("_id role +passwordHash");

    if (existing) {
      existing.passwordHash = passwordHash;
      existing.name = name;
      existing.isActive = true;
      if (existing.role !== "admin") {
        existing.role = "admin";
        await existing.save();
        console.log(`Promoted ${email} to administrator.`);
      } else {
        await existing.save();
        console.log(`Administrator ${email} updated and active.`);
      }
    } else {
      await User.create({
        name,
        email,
        collegeName: "SkillSwap",
        department: "Administration",
        academicYear: "Staff",
        passwordHash,
        role: "admin",
        isActive: true
      });
      console.log(`Created administrator ${email}.`);
    }
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin().catch((error) => {
  console.error("Admin seed failed:", error.message);
  process.exitCode = 1;
});
