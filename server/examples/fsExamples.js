const fs = require("node:fs");

// Synchronous reads block while the file is read; use for tiny startup examples only.
function readSmallTextFileSync(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

// Callback-style reads are useful when following older Node.js examples.
function readTextFileWithCallback(filePath, callback) {
  fs.readFile(filePath, "utf8", callback);
}

module.exports = { readSmallTextFileSync, readTextFileWithCallback };
