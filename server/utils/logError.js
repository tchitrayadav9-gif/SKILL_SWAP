const fs = require("node:fs/promises");
const path = require("node:path");

const logDirectory = path.join(__dirname, "..", "logs");
const logFile = path.join(logDirectory, "errors.log");

async function logError(error) {
  await fs.mkdir(logDirectory, { recursive: true });
  const entry = `${new Date().toISOString()} ${error.stack || error.message}\n`;
  await fs.appendFile(logFile, entry, "utf8");
}

module.exports = logError;
