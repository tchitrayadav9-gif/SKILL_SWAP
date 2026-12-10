const cors = require("cors");

function createCorsMiddleware() {
  const allowedOrigins = process.env.CLIENT_ORIGIN
    ? process.env.CLIENT_ORIGIN.split(",").map((origin) => origin.trim())
    : ["http://localhost:5173", "http://127.0.0.1:5173"];

  return cors({ origin: allowedOrigins });
}

module.exports = createCorsMiddleware;
