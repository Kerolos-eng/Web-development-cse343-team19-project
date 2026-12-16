const express = require("express");
const postController = require("../controllers/post.controller");
const { requireAuth, optionalAuth } = require("../middleware/auth");

const router = express.Router();

router.post("/communities/:name/posts", requireAuth, postController.createPost);
router.get("/communities/:name/posts", postController.getCommunityPosts);
router.get("/feed", optionalAuth, postController.getFeed);
router.get("/posts/:id", optionalAuth, postController.getPost);

module.exports = router;
