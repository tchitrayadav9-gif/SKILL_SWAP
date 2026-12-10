const logError = require("../utils/logError");

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  // Keep the API response available even if writing the log file fails.
  logError(error).catch((loggingError) => {
    console.error("Could not write the error log:", loggingError.message);
  });

  const isSqliteConstraint =
    typeof error.code === "string" && error.code.startsWith("SQLITE_CONSTRAINT");
  const inferredStatus =
    error.code === 11000 || error.code === "SQLITE_CONSTRAINT_UNIQUE"
      ? 409
      : isSqliteConstraint || error.name === "ValidationError" || error.name === "CastError"
        ? 400
        : 0;
  const requestedStatus = Number(error.statusCode || error.status || inferredStatus);
  const statusCode =
    requestedStatus >= 400 && requestedStatus <= 599 ? requestedStatus : 500;
  const duplicateEmail =
    error.code === 11000 && Boolean(error.keyPattern?.email || error.keyValue?.email);
  const message =
    duplicateEmail
      ? "An account with this email already exists."
      : statusCode === 500
        ? "An unexpected server error occurred."
        : error.code === 11000
          ? "This record already exists."
        : error.message;

  res.status(statusCode).json({
    success: false,
    message
  });
}

module.exports = errorHandler;
