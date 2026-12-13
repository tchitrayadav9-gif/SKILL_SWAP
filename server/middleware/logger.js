// Logs method, URL, timestamp, HTTP status, and duration for every request.
// Never log passwords, Authorization headers, or sensitive request bodies.
function requestLogger(req, res, next) {
  const startedAt = Date.now();

  res.on("finish", () => {
    const elapsedMs = Date.now() - startedAt;
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${elapsedMs}ms)`
    );
  });

  next();
}

module.exports = requestLogger;
