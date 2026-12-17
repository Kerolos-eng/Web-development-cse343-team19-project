const mongoose = require("mongoose");
const Community = require("../models/Community");
const Membership = require("../models/Membership");
const canModerate = require("../utils/canModerate");

function createHttpError(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

async function createCommunity({
  userId,
  name,
  description,
  iconUrl = "",
  bannerUrl = "",
}) {
  const session = await mongoose.startSession();

  try {
    let createdCommunity;

    await session.withTransaction(async () => {
      const [community] = await Community.create(
        [
          {
            name,
            description,
            iconUrl,
            bannerUrl,
            creatorId: userId,
            memberCount: 1,
          },
        ],
        { session }
      );

      await Membership.create(
        [
          {
            userId,
            communityId: community._id,
          },
        ],
        { session }
      );

      createdCommunity = community;
    });

    return {
      ...createdCommunity.toObject(),
      isMember: true,
      isModerator: true,
    };
  } catch (err) {
    if (err && err.code === 11000) {
      throw createHttpError(
        409,
        "COMMUNITY_EXISTS",
        "A community with this name already exists"
      );
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

async function getCommunityByName({ name, currentUserId }) {
  const community = await Community.findOne({ name });

  if (!community) {
    throw createHttpError(404, "COMMUNITY_NOT_FOUND", "Community not found");
  }

  let isMember = false;
  let isModerator = false;

  if (currentUserId) {
    const membership = await Membership.exists({
      userId: currentUserId,
      communityId: community._id,
    });
    isMember = Boolean(membership);
    isModerator = canModerate(currentUserId, community);
  }

  return {
    ...community.toObject(),
    isMember,
    isModerator,
  };
}

async function joinCommunity({ userId, name }) {
  const community = await Community.findOne({ name });

  if (!community) {
    throw createHttpError(404, "COMMUNITY_NOT_FOUND", "Community not found");
  }

  const session = await mongoose.startSession();

  try {
    let updatedCommunity;

    await session.withTransaction(async () => {
      await Membership.create(
        [
          {
            userId,
            communityId: community._id,
          },
        ],
        { session }
      );

      updatedCommunity = await Community.findByIdAndUpdate(
        community._id,
        { $inc: { memberCount: 1 } },
        { new: true, session }
      );
    });

    return {
      communityId: updatedCommunity._id,
      name: updatedCommunity.name,
      memberCount: updatedCommunity.memberCount,
      isMember: true,
    };
  } catch (err) {
    if (err && err.code === 11000) {
      throw createHttpError(
        409,
        "ALREADY_MEMBER",
        "You are already a member of this community"
      );
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

async function leaveCommunity({ userId, name }) {
  const community = await Community.findOne({ name });

  if (!community) {
    throw createHttpError(404, "COMMUNITY_NOT_FOUND", "Community not found");
  }

  const session = await mongoose.startSession();

  try {
    let updatedCommunity;

    await session.withTransaction(async () => {
      const deletedMembership = await Membership.findOneAndDelete(
        {
          userId,
          communityId: community._id,
        },
        { session }
      );

      if (!deletedMembership) {
        throw createHttpError(
          404,
          "NOT_A_MEMBER",
          "You are not a member of this community"
        );
      }

      updatedCommunity = await Community.findOneAndUpdate(
        { _id: community._id, memberCount: { $gt: 0 } },
        { $inc: { memberCount: -1 } },
        { new: true, session }
      );
    });

    return {
      communityId: updatedCommunity._id,
      name: updatedCommunity.name,
      memberCount: updatedCommunity.memberCount,
      isMember: false,
    };
  } finally {
    await session.endSession();
  }
}

async function listCommunities({ currentUserId }) {
  const communities = await Community.find()
    .sort({ memberCount: -1, createdAt: -1 })
    .limit(100);

  let joinedSet = new Set();
  if (currentUserId) {
    const memberships = await Membership.find({ userId: currentUserId }).select(
      "communityId"
    );
    joinedSet = new Set(memberships.map((m) => m.communityId.toString()));
  }

  return communities.map((community) => ({
    ...community.toObject(),
    isMember: joinedSet.has(community._id.toString()),
    isModerator: currentUserId ? canModerate(currentUserId, community) : false,
  }));
}

async function updateCommunity({ userId, name, updates }) {
  const community = await Community.findOne({ name });

  if (!community) {
    throw createHttpError(404, "COMMUNITY_NOT_FOUND", "Community not found");
  }

  if (!canModerate(userId, community)) {
    throw createHttpError(
      403,
      "FORBIDDEN",
      "Only the community moderator can update this community"
    );
  }

  const allowedUpdates = {};
  if (updates.description !== undefined) {
    allowedUpdates.description = updates.description;
  }
  if (updates.iconUrl !== undefined) {
    allowedUpdates.iconUrl = updates.iconUrl;
  }
  if (updates.bannerUrl !== undefined) {
    allowedUpdates.bannerUrl = updates.bannerUrl;
  }

  const updated = await Community.findByIdAndUpdate(
    community._id,
    { $set: allowedUpdates },
    { new: true, runValidators: true }
  );

  const membership = await Membership.exists({
    userId,
    communityId: community._id,
  });

  return {
    ...updated.toObject(),
    isMember: Boolean(membership),
    isModerator: true,
  };
}

module.exports = {
  createCommunity,
  listCommunities,
  getCommunityByName,
  updateCommunity,
  joinCommunity,
  leaveCommunity,
};
