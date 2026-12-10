const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}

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
    { subject: user.id, expiresIn: "7d" }
  );
}

async function register(req, res) {
  const email = req.body.email.trim().toLowerCase();
  const existingUser = await User.findOne({ email }).select("_id");

  if (existingUser) {
    return res.status(409).json({
      success: false,
      message: "An account with this email already exists."
    });
  }

  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const user = await User.create({
    name: req.body.name.trim(),
    email,
    passwordHash,
    role: "student"
  });

  return res.status(201).json({
    success: true,
    message: "Account created successfully.",
    data: { user: publicUser(user), token: createToken(user) }
  });
}

async function login(req, res) {
  const email = req.body.email.trim().toLowerCase();
  const user = await User.findOne({ email }).select("+passwordHash");

  if (!user || user.isActive === false ||
      !(await bcrypt.compare(req.body.password, user.passwordHash))) {
    return res.status(401).json({
      success: false,
      message: "Email or password is incorrect."
    });
  }

  return res.status(200).json({
    success: true,
    message: "Login successful.",
    data: { user: publicUser(user), token: createToken(user) }
  });
}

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

module.exports = { getCurrentUser, login, register };
