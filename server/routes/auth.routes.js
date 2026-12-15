const express = require("express");
const { rateLimit } = require("express-rate-limit");
const controller = require("../controllers/auth.controller");
const { requireAuth } = require("../middleware/auth");
const validate = require("../middleware/validate");
const schema = require("../validators/auth.validator");

function credentialLimiter(limit) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      error: {
        code: "RATE_LIMITED",
        message: "Too many attempts. Try again later.",
      },
    },
  });
}

const router = express.Router();
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
router.post(
  "/register",
  credentialLimiter(10),
  validate(schema.register),
  controller.register
);
router.post(
  "/login",
  credentialLimiter(20),
  validate(schema.login),
  controller.login
);
router.get("/me", requireAuth, controller.me);

module.exports = router;
