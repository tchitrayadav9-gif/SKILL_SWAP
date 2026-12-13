const dns = require("node:dns");
const mongoose = require("mongoose");

/**
 * Connects the backend to MongoDB Atlas using Mongoose.
 *
 * How Mongoose connection works:
 * 1. mongoose.connect(uri) opens a connection pool to MongoDB Atlas.
 * 2. It returns a Promise, so we use async/await inside try/catch.
 * 3. We call this before app.listen() so the API never accepts traffic
 *    without an active database connection.
 */
async function connectMongo() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing. Add it to server/.env.");
    }

    try {
      await mongoose.connect(process.env.MONGO_URI);
    } catch (firstError) {
      // On some Windows networks, Node's c-ares resolver fails SRV lookups against local DNS.
      // Fallback to public DNS resolvers and retry once for mongodb+srv:// connections.
      if (String(firstError.message).includes("querySrv")) {
        dns.setServers(["8.8.8.8", "1.1.1.1"]);
        await mongoose.connect(process.env.MONGO_URI);
      } else {
        throw firstError;
      }
    }

    // Never log process.env.MONGO_URI because it contains database credentials.
    console.log("Connected to MongoDB Atlas successfully.");
  } catch (error) {
    console.error("MongoDB Atlas connection failed:", error.message);
    throw error;
  }
}

module.exports = connectMongo;
