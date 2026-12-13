const fs = require("node:fs");
const path = require("node:path");

const appInfoPath = path.join(__dirname, "..", "data", "app-info.txt");

// Synchronous example: blocks the event loop until finished.
// Acceptable only once during startup or tiny CLI scripts — never inside request handlers.
function readSmallTextFileSync(filePath = appInfoPath) {
  return fs.readFileSync(filePath, "utf8");
}

// Callback example: classic Node.js asynchronous pattern (error-first callback).
function readTextFileWithCallback(filePath = appInfoPath, callback) {
  fs.readFile(filePath, "utf8", callback);
}

module.exports = {
  appInfoPath,
  readSmallTextFileSync,
  readTextFileWithCallback
};
