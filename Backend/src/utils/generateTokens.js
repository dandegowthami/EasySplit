const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const generateAccessToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRY,
  });
};

const generateRefreshToken = (userId) => {
  // jti ensures every rotated token is unique even if issued within the same
  // second as the previous one, so stored-token comparison for reuse
  // detection can never be fooled by two identical-looking tokens.
  return jwt.sign({ id: userId, jti: crypto.randomUUID() }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRY,
  });
};

module.exports = { generateAccessToken, generateRefreshToken };
