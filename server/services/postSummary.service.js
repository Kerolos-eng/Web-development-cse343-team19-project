const getPostModel = require("./postModel");
const AppError = require("../errors/AppError");
const { summarizePost } = require("./aiSummary.service");

// Deduplicates concurrent summary requests for the same postId
const inFlightSummaries = new Map();

async function getOrGeneratePostSummary(postId, provider = null) {
  const Post = getPostModel();
  const post = await Post.findById(postId);
  if (!post) {
    throw new AppError("POST_NOT_FOUND", "Post not found.", 404);
  }
  if (post.status === "deleted") {
    throw new AppError("POST_DELETED", "This post has been deleted.", 404);
  }
  if (post.status === "removed") {
    throw new AppError(
      "POST_REMOVED",
      "This post was removed by a moderator.",
      404
    );
  }

  const hasBody = Boolean(post.body && post.body.trim().length > 0);
  if (!hasBody) {
    throw new AppError(
      "EMPTY_POST",
      "This post has no body text to summarize.",
      400
    );
  }

  if (post.summary?.text && post.summary?.generatedAt) {
    return {
      summary: {
        text: post.summary.text,
        generatedAt: post.summary.generatedAt,
      },
      cached: true,
    };
  }

  const key = String(post._id);
  if (inFlightSummaries.has(key)) {
    const sharedSummary = await inFlightSummaries.get(key);
    return { summary: sharedSummary, cached: true };
  }

  const generationPromise = (async () => {
    const text = await summarizePost(
      { title: post.title, body: post.body },
      provider
    );
    const generatedAt = new Date();

    const updated = await Post.findByIdAndUpdate(
      post._id,
      { $set: { summary: { text, generatedAt } } },
      { new: true }
    );

    return {
      text: updated?.summary?.text || text,
      generatedAt: updated?.summary?.generatedAt || generatedAt,
    };
  })();

  inFlightSummaries.set(key, generationPromise);

  try {
    const summary = await generationPromise;
    return { summary, cached: false };
  } finally {
    inFlightSummaries.delete(key);
  }
}

/**
 * INTEGRATION HOOK FOR MEMBER 4 (Posts):
 * Call clearPostSummary(postId) inside PATCH /api/posts/:id whenever title or body is edited.
 */
async function clearPostSummary(postId) {
  const Post = getPostModel();
  const update = Post.findByIdAndUpdate || Post.findOneAndUpdate;
  return update.call(
    Post,
    postId,
    { $set: { summary: { text: null, generatedAt: null } } },
    { new: true }
  );
}

module.exports = {
  getOrGeneratePostSummary,
  clearPostSummary,
};
