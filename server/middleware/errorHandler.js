const logError = require("../utils/logError");

// Central error handler: formats all Mongoose, SQLite, JWT, Multer, and custom errors
// into a consistent JSON response without leaking stack traces to clients.
function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  // Persist server error details asynchronously to server/logs/error.log.
  logError(error, req).catch((loggingError) => {
    console.error("Could not write the error log:", loggingError.message);
  });

  const errorText = String(error.message || "");
  const isSqliteConstraint =
    typeof error.code === "string" && error.code.startsWith("SQLITE_CONSTRAINT");
  const isSqliteUnique =
    error.code === "SQLITE_CONSTRAINT_UNIQUE" ||
    (isSqliteConstraint && errorText.includes("UNIQUE constraint failed"));
  const isSqliteForeignKey =
    error.code === "SQLITE_CONSTRAINT_FOREIGNKEY" ||
    (isSqliteConstraint && errorText.includes("FOREIGN KEY constraint failed"));

  let inferredStatus = 0;
  let customMessage = null;

  if (error.code === 11000 || isSqliteUnique) {
    inferredStatus = 409;
    if (error.keyPattern?.email || error.keyValue?.email) {
      customMessage = "An account with this email already exists.";
    } else {
      customMessage = "This record already exists.";
    }
  } else if (isSqliteForeignKey) {
    inferredStatus = 400;
    customMessage = "Referenced category or skill does not exist.";
  } else if (isSqliteConstraint || error.name === "ValidationError" || error.name === "CastError") {
    inferredStatus = 400;
  } else if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
    inferredStatus = 401;
    customMessage = "Authentication token is invalid or expired.";
  } else if (error.name === "MulterError") {
    inferredStatus = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    customMessage = error.code === "LIMIT_FILE_SIZE"
      ? "Uploaded file exceeds the maximum allowed size."
      : error.message;
  }

  const requestedStatus = Number(error.statusCode || error.status || inferredStatus);
  const statusCode =
    requestedStatus >= 400 && requestedStatus <= 599 ? requestedStatus : 500;

  const message =
    customMessage ||
    (statusCode === 500
      ? "An unexpected server error occurred."
      : error.message || "Request failed.");

  res.status(statusCode).json({
    success: false,
    message
  });
}

module.exports = errorHandler;
