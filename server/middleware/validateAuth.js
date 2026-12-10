const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function validateRegister(req, res, next) {
  const { name, email, password } = req.body || {};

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
