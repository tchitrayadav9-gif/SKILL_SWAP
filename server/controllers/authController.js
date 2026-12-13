const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Shape user data safely before sending to clients (never include passwordHash).
function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    collegeName: user.collegeName || "",
    department: user.department || "",
    academicYear: user.academicYear || "",
    isActive: user.isActive !== false
  };
}

// Create a signed JWT containing user ID (sub) and role.
// Note for viva: Storing JWTs in browser localStorage is simple for a student project,
// though production apps should use HTTPS and consider httpOnly cookies to reduce XSS risk.
function createToken(user) {
  if (!process.env.JWT_SECRET ||
      process.env.JWT_SECRET.length < 32 ||
      process.env.JWT_SECRET.startsWith("replace-")) {
    const error = new Error("JWT_SECRET must be set to a random value of at least 32 characters.");
    error.statusCode = 500;
    throw error;
  }

  return jwt.sign(
    { role: user.role },
    process.env.JWT_SECRET,
    {
      subject: user.id,
      expiresIn: process.env.JWT_EXPIRES_IN || "1d"
    }
  );
}

// POST /api/auth/register — public registration creates student accounts only.
async function register(req, res) {
  const email = req.body.email.trim().toLowerCase();
  const existingUser = await User.findOne({ email }).select("_id");

  if (existingUser) {
    return res.status(409).json({
      success: false,
      message: "An account with this email already exists."
    });
  }

  // Hash password with bcrypt (12 salt rounds) before saving to MongoDB.
  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const user = await User.create({
    name: req.body.name.trim(),
    email,
    collegeName: req.body.collegeName.trim(),
    department: req.body.department.trim(),
    academicYear: req.body.academicYear.trim(),
    passwordHash,
    role: "student"
  });

  return res.status(201).json({
    success: true,
    message: "Account created successfully.",
    data: { user: publicUser(user), token: createToken(user) }
  });
}

// POST /api/auth/login — verifies password and active status, then issues a JWT.
async function login(req, res) {
  const email = req.body.email.trim().toLowerCase();
  const user = await User.findOne({ email }).select("+passwordHash");

  if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) {
    return res.status(401).json({
      success: false,
      message: "Email or password is incorrect."
    });
  }

  if (user.isActive === false) {
    return res.status(403).json({
      success: false,
      message: "This account has been deactivated by an administrator."
    });
  }

  return res.status(200).json({
    success: true,
    message: "Login successful.",
    data: { user: publicUser(user), token: createToken(user) }
  });
}

// GET /api/auth/me — returns the currently authenticated user's profile summary.
async function getCurrentUser(req, res) {
  const user = await User.findById(req.user.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "User account was not found."
    });
  }

  return res.status(200).json({
    success: true,
    message: "Current user loaded.",
    data: { user: publicUser(user) }
  });
}

module.exports = { createToken, getCurrentUser, login, register };
