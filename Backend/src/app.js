const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const { getErrorStatus } = require("./utils/errorStatus");
const { verifyRequestOrigin } = require("./middlewares/verifyRequestOrigin");

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5174",
    credentials: true,
  })
);
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
app.use(express.json());
app.use(cookieParser());
app.use(verifyRequestOrigin);

app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});

// --- Routes ---

app.use("/api/auth", require("./routes/authroute"));
app.use("/api/groups",require("./routes/grouproute"));
app.use("/api/expenses",require("./routes/expenseroute"));
app.use("/api/settlements", require("./routes/settlementroute"));




// --- 404 handler ---
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// --- Centralized error handler ---
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  const statusCode = getErrorStatus(err);
  if (statusCode >= 500) console.error(err.stack || err);
  res.status(statusCode).json({
    message:
      err.code === 11000
        ? "A record with that value already exists"
        : err.message || "Internal Server Error",
  });
});

module.exports = app;

