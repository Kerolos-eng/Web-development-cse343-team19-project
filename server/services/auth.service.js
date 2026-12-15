const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const AppError = require("../errors/AppError");
const { toCurrentUser } = require("./user.service");

const algorithm = "HS256";
const bcryptCost = 12;
// A comparison for unknown accounts keeps both login outcomes on the bcrypt path.
const dummyHash =
  "$2b$12$AAAAAAAAAAAAAAAAAAAAA.Om9p9aN04Q6cPRsuUVhGDiU0lIN8qG.";

function unauthorized() {
  return new AppError("UNAUTHORIZED", "Authentication is required.", 401);
}

function signToken(id) {
  const { JWT_SECRET, JWT_EXPIRES_IN } = process.env;
  return jwt.sign({}, JWT_SECRET, {
    algorithm,
    subject: id,
    expiresIn: JWT_EXPIRES_IN || "7d",
  });
}

function getTokenSubject(token) {
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: [algorithm],
    });
    if (typeof payload.sub === "string" && Number.isInteger(payload.exp)) {
      return payload.sub;
    }
  } catch {
    throw unauthorized();
  }
  throw unauthorized();
}

function duplicateAccount(field) {
  const message =
    {
      username: "That username is already taken.",
      email: "That email address is already registered.",
    }[field] || "That username or email address is already registered.";
  return new AppError("ACCOUNT_EXISTS", message, 409);
}

async function register({ username, email, password }) {
  const existing = await User.findOne({ $or: [{ username }, { email }] })
    .select("username")
    .lean();
  if (existing)
    throw duplicateAccount(
      existing.username === username ? "username" : "email"
    );

  const user = new User({
    username,
    email,
    passwordHash: await bcrypt.hash(password, bcryptCost),
  });
  const token = signToken(user.id);

  try {
    await user.save();
  } catch (error) {
    if (error.code === 11000) {
      throw duplicateAccount(Object.keys(error.keyPattern || {})[0]);
    }
    throw error;
  }

  return { token, user: toCurrentUser(user) };
}

async function login({ identifier, password }) {
  const filter = identifier.includes("@")
    ? { email: identifier }
    : { username: identifier };
  const user = await User.findOne(filter).select("+passwordHash");
  const matches = await bcrypt.compare(
    password,
    user?.passwordHash ?? dummyHash
  );

  if (!user || !matches) {
    throw new AppError(
      "INVALID_CREDENTIALS",
      "Incorrect username, email, or password.",
      401
    );
  }

  return { token: signToken(user.id), user: toCurrentUser(user) };
}

module.exports = { register, login, getTokenSubject, unauthorized };
