const mongoose = require("mongoose");
const Comment = require("../models/Comment");

function createHttpError(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

async function adjustPostCommentCount(postId, delta) {
  if (!mongoose.models.Post) {
    return;
  }
  await mongoose.models.Post.findByIdAndUpdate(postId, {
    $inc: { commentCount: delta },
  });
}

async function isCommunityModerator(postId, userId) {
  if (!mongoose.models.Post || !mongoose.models.Community) {
    return false;
  }
  const post = await mongoose.models.Post.findById(postId).lean();
  if (!post || !post.communityId) {
    return false;
  }
  const community = await mongoose.models.Community.findById(
    post.communityId
  ).lean();
  return Boolean(
    community && community.creatorId?.toString() === userId
  );
}

async function getCommentsByPost(postId) {
  if (!mongoose.isValidObjectId(postId)) {
    throw createHttpError(400, "INVALID_ID", "Invalid post ID");
  }

  let query = Comment.find({ postId }).sort({ createdAt: 1 });

  if (mongoose.models.User) {
    query = query.populate("authorId", "username avatarUrl");
  }

  return query.lean();
}

async function createComment({ postId, authorId, body, parentId }) {
  if (!mongoose.isValidObjectId(postId)) {
    throw createHttpError(400, "INVALID_ID", "Invalid post ID");
  }

  if (parentId) {
    if (!mongoose.isValidObjectId(parentId)) {
      throw createHttpError(
        400,
        "INVALID_ID",
        "Invalid parent comment ID"
      );
    }

    const parent = await Comment.findById(parentId);
    if (!parent || parent.postId.toString() !== postId) {
      throw createHttpError(
        404,
        "NOT_FOUND",
        "Parent comment not found"
      );
    }
  }

  const comment = await Comment.create({
    postId,
    authorId,
    parentId: parentId || null,
    body,
    status: "active",
  });

  await adjustPostCommentCount(postId, 1);

  if (mongoose.models.User) {
    await comment.populate("authorId", "username avatarUrl");
  }

  return comment;
}

async function updateComment({ commentId, userId, body }) {
  if (!mongoose.isValidObjectId(commentId)) {
    throw createHttpError(400, "INVALID_ID", "Invalid comment ID");
  }

  const comment = await Comment.findById(commentId);
  if (!comment || comment.status !== "active") {
    throw createHttpError(404, "NOT_FOUND", "Comment not found");
  }

  if (comment.authorId.toString() !== userId) {
    throw createHttpError(
      403,
      "FORBIDDEN",
      "You can only edit your own comments"
    );
  }

  comment.body = body;
  comment.isEdited = true;
  await comment.save();

  return comment;
}

async function deleteComment({ commentId, userId }) {
  if (!mongoose.isValidObjectId(commentId)) {
    throw createHttpError(400, "INVALID_ID", "Invalid comment ID");
  }

  const comment = await Comment.findById(commentId);
  if (!comment || comment.status !== "active") {
    throw createHttpError(404, "NOT_FOUND", "Comment not found");
  }

  const isAuthor = comment.authorId.toString() === userId;
  const isMod = isAuthor
    ? false
    : await isCommunityModerator(comment.postId, userId);

  if (!isAuthor && !isMod) {
    throw createHttpError(
      403,
      "FORBIDDEN",
      "You are not allowed to delete this comment"
    );
  }

  if (isMod) {
    comment.status = "removed";
    comment.body = "[removed]";
    await comment.save();
    return { status: "removed" };
  }

  const hasReplies = await Comment.exists({ parentId: comment._id });
  if (hasReplies) {
    comment.status = "deleted";
    comment.body = "[deleted]";
    await comment.save();
    return { status: "deleted" };
  }

  await comment.deleteOne();
  await adjustPostCommentCount(comment.postId, -1);
  return { status: "deleted" };
}

async function voteComment({ commentId, userId, value }) {
  if (!mongoose.isValidObjectId(commentId)) {
    throw createHttpError(400, "INVALID_ID", "Invalid comment ID");
  }

  const comment = await Comment.findById(commentId);
  if (!comment || comment.status !== "active") {
    throw createHttpError(404, "NOT_FOUND", "Comment not found");
  }

  comment.upvotes = comment.upvotes.filter(
    (u) => u.toString() !== userId
  );
  comment.downvotes = comment.downvotes.filter(
    (u) => u.toString() !== userId
  );

  if (value === 1) {
    comment.upvotes.push(userId);
  } else if (value === -1) {
    comment.downvotes.push(userId);
  }

  comment.voteScore = comment.upvotes.length - comment.downvotes.length;
  await comment.save();

  return {
    voteScore: comment.voteScore,
    upvotesCount: comment.upvotes.length,
    downvotesCount: comment.downvotes.length,
  };
}

async function reportComment({ commentId, userId, reason }) {
  if (!mongoose.isValidObjectId(commentId)) {
    throw createHttpError(400, "INVALID_ID", "Invalid comment ID");
  }

  const comment = await Comment.findById(commentId);
  if (!comment || comment.status !== "active") {
    throw createHttpError(404, "NOT_FOUND", "Comment not found");
  }

  const alreadyReported = comment.reports.some(
    (r) => r.userId.toString() === userId
  );
  if (alreadyReported) {
    throw createHttpError(
      409,
      "ALREADY_REPORTED",
      "You have already reported this comment"
    );
  }

  comment.reports.push({ userId, reason });
  await comment.save();

  return { message: "Comment reported" };
}

module.exports = {
  getCommentsByPost,
  createComment,
  updateComment,
  deleteComment,
  voteComment,
  reportComment,
};