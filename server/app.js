
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  })
);

app.use(express.json());

app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
  })
);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "Reddit Clone API is running",
  });
});

const commentRoutes = require("./routes/commentRoutes");
app.use("/api", commentRoutes);

app.use((req, res) => {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "Route not found",
    },
  });
});

app.use((err, req, res, next) => {
  console.error(err);

  const status = err.status || 500;

  res.status(status).json({
    error: {
      code: err.code || "SERVER_ERROR",
      message:
        status >= 500
          ? "Internal server error"
          : err.message,
    },
  });
});

module.exports = app;
