const fs = require("node:fs/promises");
const path = require("node:path");

const logDirectory = path.join(__dirname, "..", "logs");
const logFile = path.join(logDirectory, "error.log");

// Append server errors asynchronously to server/logs/error.log using fs/promises.
async function logError(error, req = null) {
  await fs.mkdir(logDirectory, { recursive: true });
  const requestInfo = req ? `${req.method} ${req.originalUrl} - ` : "";
  const entry = `${new Date().toISOString()} ${requestInfo}${error.stack || error.message}\n`;
  await fs.appendFile(logFile, entry, "utf8");
}

module.exports = logError;
