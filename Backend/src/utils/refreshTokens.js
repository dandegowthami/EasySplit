const crypto = require("crypto");

const hashRefreshToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const rotateRefreshToken = async ({ userId, token, issueTokens, compareAndSwap }) => {
  const tokens = issueTokens(userId);
  const rotated = await compareAndSwap({
    userId,
    previousHash: hashRefreshToken(token),
    nextHash: hashRefreshToken(tokens.refreshToken),
  });

  return rotated ? tokens : null;
};

module.exports = { hashRefreshToken, rotateRefreshToken };
