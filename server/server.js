const fs = require("node:fs");
const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const mongoose = require("mongoose");
const connectMongo = require("./config/mongo");
const {
  closeNativeMongo,
  connectNativeMongo
} = require("./config/nativeMongo");
const {
  checkSqliteHealth,
  closeSqlite,
  initializeSqlite
} = require("./config/sqlite");
const { readTextFileWithCallback } = require("./utils/fsExamples");
const errorHandler = require("./middleware/errorHandler");
const requestLogger = require("./middleware/logger");
const createCorsMiddleware = require("./middleware/cors");

const authRoutes = require("./routes/authRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const skillRoutes = require("./routes/skillRoutes");
const studentRoutes = require("./routes/studentRoutes");
const profileRoutes = require("./routes/profileRoutes");
const userRoutes = require("./routes/userRoutes");
const swapRoutes = require("./routes/swapRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const noteRoutes = require("./routes/noteRoutes");
const resourceRoutes = require("./routes/resourceRoutes");
const adminRoutes = require("./routes/adminRoutes");
const { seedResources } = require("./scripts/seedResources");
const roadmapRoutes = require("./routes/roadmapRoutes");
const skillRequestRoutes = require("./routes/skillRequestRoutes");

const app = express();
const port = process.env.PORT || 5000;

// Synchronous fs example (runs ONCE during startup, never inside request handlers
// because sync operations block Node's event loop).
for (const folder of ["logs", "uploads", "database"]) {
  const dirPath = path.join(__dirname, folder);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

// Built-in and third-party middleware
app.use(createCorsMiddleware());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// Friendly root status route when opening the backend URL directly in a browser
app.get("/", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "SkillSwap Backend API is running.",
    data: {
      health: "/api/health",
      categories: "/api/categories",
      skills: "/api/skills"
    }
  });
});

// Health-check endpoint verifying both MongoDB Atlas and SQLite connections
app.get("/api/health", async (req, res, next) => {
  try {
    const mongoConnected = mongoose.connection.readyState === 1;
    const sqliteConnected = await checkSqliteHealth();
    const statusCode = mongoConnected && sqliteConnected ? 200 : 503;

    return res.status(statusCode).json({
      success: mongoConnected && sqliteConnected,
      message: mongoConnected && sqliteConnected
        ? "SkillSwap API and databases are healthy."
        : "One or more databases are disconnected.",
      data: {
        mongo: mongoConnected ? "connected" : "disconnected",
        sqlite: sqliteConnected ? "connected" : "disconnected",
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    return next(error);
  }
});

// Callback fs example: reads server/data/app-info.txt via fs.readFile callback.
app.get("/api/app-info", (req, res, next) => {
  readTextFileWithCallback(undefined, (error, content) => {
    if (error) {
      return next(error);
    }
    return res.status(200).json({
      success: true,
      message: "Application info loaded.",
      data: { info: content.trim() }
    });
  });
});

// Modular API routers
app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/skills", skillRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/users", userRoutes);
app.use("/api/swaps", swapRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/notes", noteRoutes);
app.use("/api/resources", resourceRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/ai", roadmapRoutes);
app.use("/api/roadmaps", roadmapRoutes);
app.use("/api/skill-requests", skillRequestRoutes);

// 404 fallback for unmatched routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found."
  });
});

// Central error handler (must be registered last)
app.use(errorHandler);

async function startServer() {
  if (!process.env.JWT_SECRET ||
      process.env.JWT_SECRET.length < 32 ||
      process.env.JWT_SECRET.startsWith("replace-")) {
    throw new Error("JWT_SECRET must be set to a random value of at least 32 characters.");
  }

  // Initialize SQLite, Mongoose, and Native MongoDB client before opening the HTTP port.
  try {
    await initializeSqlite();
    await connectMongo();
    await connectNativeMongo();
    await seedResources({ manageConnections: false }).catch((seedErr) => {
      console.warn("Official resources auto-seed skipped:", seedErr.message);
    });
  } catch (error) {
    await closeNativeMongo().catch(() => {});
    await closeSqlite().catch(() => {});
    throw error;
  }

  const server = app.listen(port, () => {
    console.log(`SkillSwap API listening on http://localhost:${port}`);
  });

  async function stopServer() {
    server.close(async () => {
      try {
        await closeSqlite();
        await closeNativeMongo();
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
