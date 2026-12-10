const jwt = require("jsonwebtoken");
const User = require("../models/User");

function unauthorized(res) {
  return res.status(401).json({
    success: false,
    message: "A valid authentication token is required."
  });
}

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
        if (!user || user.isActive === false) {
          return unauthorized(res);
        }
        req.user = { id: user.id, role: user.role };
        return next();
      })
      .catch(next);
    return undefined;
  } catch (error) {
    if (error.name === "TokenExpiredError" || error.name === "JsonWebTokenError") {
      return unauthorized(res);
    }
    return next(error);
  }
}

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
