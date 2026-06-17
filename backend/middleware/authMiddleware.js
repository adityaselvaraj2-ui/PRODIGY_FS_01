const jwt = require("jsonwebtoken");

// ---------------------------------------------------------------------------
// Route protection middleware.
// - Parses the `Authorization: Bearer <token>` header.
// - Verifies the JWT signature and expiry.
// - Handles expired/invalid tokens gracefully with clear status codes.
// - Attaches the decoded payload to req.user for downstream handlers.
// ---------------------------------------------------------------------------
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || req.headers.Authorization;

  if (!authHeader || typeof authHeader !== "string") {
    return res
      .status(401)
      .json({ message: "Authorization header missing. Access denied." });
  }

  const parts = authHeader.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") {
    return res
      .status(401)
      .json({ message: "Malformed Authorization header. Expected 'Bearer <token>'." });
  }

  const token = parts[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name,
    };
    return next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res
        .status(401)
        .json({ message: "Session expired. Please log in again.", code: "TOKEN_EXPIRED" });
    }
    if (err.name === "JsonWebTokenError") {
      return res.status(401).json({ message: "Invalid token. Access denied." });
    }
    console.error("Auth middleware error:", err);
    return res.status(500).json({ message: "Failed to authenticate token." });
  }
}

module.exports = authMiddleware;
