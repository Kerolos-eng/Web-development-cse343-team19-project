const Community = require("../models/Community");
const Post = require("../models/Post");
const AppError = require("../errors/AppError");

async function createPost({ user, communityName, title, body }) {
  const community = await Community.findOne({ name: communityName });

  if (!community) {
    throw new AppError("COMMUNITY_NOT_FOUND", "Community not found", 404);
  }

  const post = await Post.create({
    communityId: community._id,
    authorId: user._id,
    title,
    body,
  });

  return {
    ...post.toObject(),
    community: { _id: community._id, name: community.name },
    author: {
      _id: user._id,
      username: user.username,
      avatarUrl: user.avatarUrl,
    },
  };
}

module.exports = {
  createPost,
};
