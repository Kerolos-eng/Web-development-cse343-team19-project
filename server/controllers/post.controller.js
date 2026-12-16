const postService = require("../services/post.service");
const { createPostSchema } = require("../validators/post.validator");

async function createPost(req, res, next) {
  try {
    const parsed = createPostSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0].message,
        },
      });
    }

    const post = await postService.createPost({
      user: req.user,
      communityName: req.params.name.trim(),
      title: parsed.data.title,
      body: parsed.data.body,
    });

    return res.status(201).json({ post });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createPost,
};
