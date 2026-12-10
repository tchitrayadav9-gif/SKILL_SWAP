const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const connectMongo = require("./config/mongo");
const {
  closeSqlite,
  initializeSqlite
} = require("./config/sqlite");
const errorHandler = require("./middleware/errorHandler");
const requestLogger = require("./middleware/logger");
const authRoutes = require("./routes/authRoutes");
const skillRoutes = require("./routes/skillRoutes");
const userRoutes = require("./routes/userRoutes");
const swapRoutes = require("./routes/swapRoutes");
const noteRoutes = require("./routes/noteRoutes");
const adminRoutes = require("./routes/adminRoutes");
const roadmapRoutes = require("./routes/roadmapRoutes");

const app = express();
const port = process.env.PORT || 5000;

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || "http://localhost:5173"
}));
app.use(express.json());
app.use(requestLogger);
app.use("/api/auth", authRoutes);
app.use("/api/skills", skillRoutes);
app.use("/api/users", userRoutes);
app.use("/api/swaps", swapRoutes);
app.use("/api/notes", noteRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/roadmaps", roadmapRoutes);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "SkillSwap API is ready.",
    data: { mongo: "connected", sqlite: "connected" }
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found."
  });
});

app.use(errorHandler);

async function startServer() {
  if (!process.env.JWT_SECRET ||
      process.env.JWT_SECRET.length < 32 ||
      process.env.JWT_SECRET.startsWith("replace-")) {
    throw new Error("JWT_SECRET must be set to a random value of at least 32 characters.");
  }

  try {
    await initializeSqlite();
    await connectMongo();
  } catch (error) {
    await closeSqlite();
    throw error;
  }

  const server = app.listen(port, () => {
    console.log(`SkillSwap API listening on port ${port}.`);
  });

  async function stopServer() {
    server.close(async () => {
      try {
        await closeSqlite();
        const mongoose = require("mongoose");
        await mongoose.disconnect();
        console.log("SkillSwap API shut down cleanly.");
      } catch (error) {
        console.error("Error during shutdown:", error.message);
        process.exitCode = 1;
      }
    });
  }

  process.once("SIGINT", stopServer);
  process.once("SIGTERM", stopServer);
}

startServer().catch((error) => {
  console.error("SkillSwap API did not start:", error.message);
  process.exitCode = 1;
});
