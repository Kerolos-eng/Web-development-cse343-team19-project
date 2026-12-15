const User = require("../models/User");
const AppError = require("../errors/AppError");

const publicFields = "username avatarUrl bio createdAt";

function toPublicUser({ _id, username, avatarUrl, bio, createdAt }) {
  return {
    _id,
    username,
    avatarUrl: avatarUrl ?? "",
    bio: bio ?? "",
    createdAt,
  };
}

function toCurrentUser(user) {
  return { ...toPublicUser(user), email: user.email };
}

async function findPublicUser(username) {
  const user = await User.findOne({ username }).select(publicFields).lean();
  if (!user) throw new AppError("USER_NOT_FOUND", "User not found.", 404);
  return user;
}

async function updateProfile(id, { bio, avatarUrl }) {
  const fields = {};
  if (bio !== undefined) fields.bio = bio;
  if (avatarUrl !== undefined) fields.avatarUrl = avatarUrl;

  const user = await User.findByIdAndUpdate(
    id,
    { $set: fields },
    { new: true, runValidators: true }
  ).lean();
  if (!user)
    throw new AppError("UNAUTHORIZED", "Authentication is required.", 401);
  return toCurrentUser(user);
}

module.exports = { findPublicUser, updateProfile, toCurrentUser, toPublicUser };
