const { z } = require("zod");

const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,20}$/, "Use 3–20 letters, numbers, or underscores.");

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email({ error: "Enter a valid email address." }));

const bcryptPassword = z
  .string()
  .refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72,
    "Password must be at most 72 UTF-8 bytes."
  );

const register = z.strictObject({
  username,
  email,
  password: z
    .string()
    .min(8, "Password must have at least 8 characters.")
    .pipe(bcryptPassword),
});

const login = z.strictObject({
  identifier: z.union([username, email], {
    error: "Enter a valid username or email address.",
  }),
  password: z.string().min(1, "Enter your password.").pipe(bcryptPassword),
});

module.exports = { register, login, username };
