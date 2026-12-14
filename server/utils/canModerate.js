function canModerate(user, community) {
  if (!user || !community) {
    return false;
  }

  const userId = user._id || user.id || user;
  const creatorId =
    community.creatorId && community.creatorId._id
      ? community.creatorId._id
      : community.creatorId;

  if (!userId || !creatorId) {
    return false;
  }

  return userId.toString() === creatorId.toString();
}

module.exports = canModerate;
