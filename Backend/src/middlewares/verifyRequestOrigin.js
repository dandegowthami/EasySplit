const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const verifyRequestOrigin = (req, res, next) => {
  const hasAuthCookie = Boolean(req.cookies?.accessToken || req.cookies?.refreshToken);
  if (SAFE_METHODS.has(req.method) || !hasAuthCookie) return next();

  const configuredOrigin = process.env.CLIENT_URL || "http://localhost:5174";
  let allowedOrigin;
  try {
    allowedOrigin = new URL(configuredOrigin).origin;
  } catch {
    const error = new Error("CLIENT_URL must be a valid origin");
    error.statusCode = 500;
    return next(error);
  }

  const requestOrigin = req.get("origin");
  if (!requestOrigin || requestOrigin !== allowedOrigin) {
    const error = new Error("Request origin is not allowed");
    error.statusCode = 403;
    return next(error);
  }
  next();
};

module.exports = { verifyRequestOrigin };
