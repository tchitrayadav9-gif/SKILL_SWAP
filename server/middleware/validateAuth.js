const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function validateRegister(req, res, next) {
  const { name, email, password, confirmPassword, collegeName, department, academicYear } = req.body || {};

  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 60) {
    return next(badRequest("Name must be between 2 and 60 characters."));
  }
  if (typeof email !== "string" || !emailPattern.test(email.trim())) {
    return next(badRequest("Enter a valid email address."));
  }
  if (typeof password !== "string" || password.length < 8 || password.length > 72) {
    return next(badRequest("Password must be between 8 and 72 characters."));
  }
  if (Buffer.byteLength(password, "utf8") > 72) {
    return next(badRequest("Password must be no more than 72 bytes."));
  }
  if (typeof confirmPassword !== "string" || confirmPassword !== password) {
    return next(badRequest("Password confirmation does not match."));
  }
  if (typeof collegeName !== "string" || collegeName.trim().length < 2 || collegeName.trim().length > 120) {
    return next(badRequest("College name must be between 2 and 120 characters."));
  }
  if (typeof department !== "string" || department.trim().length < 2 || department.trim().length > 80) {
    return next(badRequest("Department must be between 2 and 80 characters."));
  }
  if (typeof academicYear !== "string" || academicYear.trim().length < 1 || academicYear.trim().length > 30) {
    return next(badRequest("Academic year is required."));
  }

  next();
}

function validateLogin(req, res, next) {
  const { email, password } = req.body || {};

  if (typeof email !== "string" || !emailPattern.test(email.trim())) {
    return next(badRequest("Enter a valid email address."));
  }
  if (typeof password !== "string" || password.length === 0 || password.length > 72) {
    return next(badRequest("Enter your password."));
  }

  next();
}

module.exports = { validateLogin, validateRegister };
