const test = require("node:test");
const assert = require("node:assert/strict");
const { hashRefreshToken, rotateRefreshToken } = require("../src/utils/refreshTokens");
const { getAccessCookieOptions, getRefreshCookieOptions } = require("../src/utils/authCookies");
const { verifyRequestOrigin } = require("../src/middlewares/verifyRequestOrigin");
const User = require("../src/models/User");

test("refresh token rotation hashes stored values and rejects concurrent stale tokens", async () => {
  const presentedToken = "refresh-token-1";
  let storedHash = hashRefreshToken(presentedToken);
  let issued = 0;
  const compareAndSwap = async ({ previousHash, nextHash }) => {
    if (storedHash !== previousHash) return false;
    storedHash = nextHash;
    return true;
  };
  const issueTokens = () => ({
    accessToken: `access-${++issued}`,
    refreshToken: `refresh-${issued}`,
  });
  const rotate = () => rotateRefreshToken({
    userId: "user-id",
    token: presentedToken,
    issueTokens,
    compareAndSwap,
  });

  const results = await Promise.all([rotate(), rotate()]);
  assert.equal(results.filter(Boolean).length, 1);
  assert.notEqual(storedHash, presentedToken);

  const replay = await rotateRefreshToken({
    userId: "user-id",
    token: presentedToken,
    issueTokens,
    compareAndSwap,
  });
  assert.equal(replay, null);
});

test("refresh-token hash is one-way and excluded from normal user queries", () => {
  const rawToken = "sensitive-refresh-token";
  const hash = hashRefreshToken(rawToken);
  assert.notEqual(hash, rawToken);
  assert.equal(User.schema.path("refreshTokenHash").options.select, false);
  assert.equal(User.schema.path("refreshToken").options.select, false);
});

test("authentication cookies are HttpOnly, aligned for clearing, and configurable", () => {
  const previous = {
    NODE_ENV: process.env.NODE_ENV,
    COOKIE_SAME_SITE: process.env.COOKIE_SAME_SITE,
    COOKIE_DOMAIN: process.env.COOKIE_DOMAIN,
  };
  try {
    process.env.NODE_ENV = "production";
    process.env.COOKIE_SAME_SITE = "none";
    process.env.COOKIE_DOMAIN = ".example.com";
    const access = getAccessCookieOptions();
    const refresh = getRefreshCookieOptions();
    assert.equal(access.httpOnly, true);
    assert.equal(access.secure, true);
    assert.equal(access.sameSite, "none");
    assert.equal(access.domain, ".example.com");
    assert.equal(refresh.httpOnly, true);
    assert.equal(refresh.maxAge, 7 * 24 * 60 * 60 * 1000);
    assert.equal(access.maxAge, 15 * 60 * 1000);
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test("cookie-authenticated state changes require the configured frontend origin", () => {
  const previousOrigin = process.env.CLIENT_URL;
  process.env.CLIENT_URL = "https://app.example.com";
  let nextCalled = false;
  let forwardedError;
  const next = (error) => {
    if (error) forwardedError = error;
    else nextCalled = true;
  };
  try {
    verifyRequestOrigin({
      method: "POST",
      cookies: { accessToken: "cookie-token" },
      get: (name) => name === "origin" ? "https://evil.example" : "",
    }, {}, next);
    assert.equal(nextCalled, false);
    assert.equal(forwardedError.statusCode, 403);

    forwardedError = null;
    verifyRequestOrigin({
      method: "POST",
      cookies: { accessToken: "cookie-token" },
      get: () => "",
    }, {}, next);
    assert.equal(nextCalled, false);
    assert.equal(forwardedError.statusCode, 403);

    forwardedError = null;
    verifyRequestOrigin({
      method: "POST",
      cookies: { refreshToken: "cookie-token" },
      get: (name) => name === "authorization" ? "Bearer malformed-token" : "",
    }, {}, next);
    assert.equal(nextCalled, false);
    assert.equal(forwardedError.statusCode, 403);

    forwardedError = null;
    verifyRequestOrigin({
      method: "POST",
      cookies: { refreshToken: "cookie-token" },
      get: (name) => name === "origin" ? "https://app.example.com" : "",
    }, {}, next);
    assert.equal(nextCalled, true);
  } finally {
    if (previousOrigin === undefined) delete process.env.CLIENT_URL;
    else process.env.CLIENT_URL = previousOrigin;
  }
});
