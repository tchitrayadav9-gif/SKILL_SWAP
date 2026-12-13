const cors = require("cors");

function createCorsMiddleware() {
  const configuredOrigins = process.env.CLIENT_URL || process.env.CLIENT_ORIGIN;
  const allowedOrigins = configuredOrigins
    ? configuredOrigins.split(",").map((origin) => origin.trim()).filter(Boolean)
    : ["http://localhost:5173", "http://127.0.0.1:5173"];

  return cors({
    origin(origin, callback) {
      // Allow tools without an Origin header (e.g., Postman, curl) and configured frontend URLs.
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const corsError = new Error("CORS policy does not allow requests from this origin.");
      corsError.statusCode = 403;
      return callback(corsError);
    },
    credentials: true
  });
}

module.exports = createCorsMiddleware;
