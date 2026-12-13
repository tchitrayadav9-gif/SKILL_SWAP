const jwt = require("jsonwebtoken");
const User = require("../models/User");

function unauthorized(res, message = "A valid authentication token is required.") {
  return res.status(401).json({
    success: false,
    message
  });
}

// Extracts Bearer token, verifies JWT signature & expiry, and checks that the account is active.
function verifyToken(req, res, next) {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match || !process.env.JWT_SECRET) {
    return unauthorized(res);
  }

  try {
    const payload = jwt.verify(match[1], process.env.JWT_SECRET);
    if (!payload.sub || !["student", "admin"].includes(payload.role)) {
      return unauthorized(res);
    }

    User.findById(payload.sub)
      .select("role isActive")
      .then((user) => {
        if (!user) {
          return unauthorized(res);
        }
        if (user.isActive === false) {
          return res.status(403).json({
            success: false,
            message: "Your account has been deactivated."
          });
        }
        req.user = { id: user.id, role: user.role };
        return next();
      })
      .catch(next);

    return undefined;
  } catch (error) {
    if (error.name === "TokenExpiredError" || error.name === "JsonWebTokenError") {
      return unauthorized(res, "Authentication token is invalid or expired.");
    }
    return next(error);
  }
}

// Role-based authorization middleware: call after verifyToken.
function allowRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return unauthorized(res);
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource."
      });
    }
    return next();
  };
}

module.exports = { allowRoles, verifyToken };
