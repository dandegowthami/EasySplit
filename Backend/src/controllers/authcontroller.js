const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { generateAccessToken, generateRefreshToken } = require("../utils/generateTokens");
const { getAccessCookieOptions, getRefreshCookieOptions } = require("../utils/authCookies");
const { hashRefreshToken, rotateRefreshToken } = require("../utils/refreshTokens");

const storeRefreshTokenHash = (userId, refreshToken) =>
  User.updateOne(
    { _id: userId },
    {
      $set: { refreshTokenHash: hashRefreshToken(refreshToken) },
      $unset: { refreshToken: 1 },
    }
  );

const register = async (req, res, next) => {
  try {
    const { name, password } = req.body;
    const email = req.body.email?.trim().toLowerCase();

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      const err = new Error("User already exists");
      err.statusCode = 409;
      throw err;
    }

    const user = await User.create({ name, email, password });

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    await storeRefreshTokenHash(user._id, refreshToken);

    res.cookie("refreshToken", refreshToken, getRefreshCookieOptions());
    res.cookie("accessToken", accessToken, getAccessCookieOptions());
    res.status(201).json({
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { password } = req.body;
    const email = req.body.email?.trim().toLowerCase();

    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.comparePassword(password))) {
      const err = new Error("Invalid email or password");
      err.statusCode = 401;
      throw err;
    }

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    await storeRefreshTokenHash(user._id, refreshToken);

    res.cookie("refreshToken", refreshToken, getRefreshCookieOptions());
    res.cookie("accessToken", accessToken, getAccessCookieOptions());
    res.status(200).json({
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    next(err);
  }
};

const refresh = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) {
      const err = new Error("No refresh token provided");
      err.statusCode = 401;
      throw err;
    }

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);

    const tokens = await rotateRefreshToken({
      userId: decoded.id,
      token,
      issueTokens: (userId) => ({
        accessToken: generateAccessToken(userId),
        refreshToken: generateRefreshToken(userId),
      }),
      compareAndSwap: async ({ userId, previousHash, nextHash }) => {
        const user = await User.findOneAndUpdate(
          { _id: userId, refreshTokenHash: previousHash },
          {
            $set: { refreshTokenHash: nextHash },
            $unset: { refreshToken: 1 },
          },
          { new: true, runValidators: true }
        ).select("_id");
        return Boolean(user);
      },
    });

    if (!tokens) {
      const err = new Error("Refresh token has already been rotated");
      err.statusCode = 409;
      throw err;
    }

    res.cookie("refreshToken", tokens.refreshToken, getRefreshCookieOptions());
    res.cookie("accessToken", tokens.accessToken, getAccessCookieOptions());
    res.status(200).json({ message: "Session refreshed" });
  } catch (err) {
    err.statusCode = err.statusCode || 403;
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (token) {
      await User.findOneAndUpdate(
        { refreshTokenHash: hashRefreshToken(token) },
        { $unset: { refreshTokenHash: 1, refreshToken: 1 } }
      );
    }
    res.clearCookie("refreshToken", getRefreshCookieOptions());
    res.clearCookie("accessToken", getAccessCookieOptions());
    res.status(200).json({ message: "Logged out successfully" });
  } catch (err) {
    next(err);
  }
};

const me = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select("name email");
    if (!user) {
      const err = new Error("User not found");
      err.statusCode = 404;
      throw err;
    }
    res.status(200).json({ user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, refresh, logout, me };