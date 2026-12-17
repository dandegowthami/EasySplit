const getCookieOptions = (maxAge) => {
  const sameSite = (process.env.COOKIE_SAME_SITE || "strict").toLowerCase();
  if (!["strict", "lax", "none"].includes(sameSite)) {
    throw new Error("COOKIE_SAME_SITE must be strict, lax, or none");
  }

  const secure = process.env.NODE_ENV === "production" || sameSite === "none";
  const options = {
    httpOnly: true,
    secure,
    sameSite,
    maxAge,
    path: "/",
  };
  if (process.env.COOKIE_DOMAIN) options.domain = process.env.COOKIE_DOMAIN;
  return options;
};

const getRefreshCookieOptions = () => getCookieOptions(7 * 24 * 60 * 60 * 1000);
const getAccessCookieOptions = () => getCookieOptions(15 * 60 * 1000);

module.exports = { getRefreshCookieOptions, getAccessCookieOptions };
