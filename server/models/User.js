const mongoose = require("mongoose");

const normalize = (value) => value.trim().toLowerCase();
const usernamePattern = /^[a-z0-9_]{3,20}$/;

const schema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      set: normalize,
      match: usernamePattern,
    },
    email: { type: String, required: true, unique: true, set: normalize },
    passwordHash: { type: String, required: true, select: false },
    avatarUrl: { type: String, default: "" },
    bio: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now, immutable: true },
  },
  { bufferCommands: false, versionKey: false }
);

const User = mongoose.model("User", schema);

module.exports = User;
