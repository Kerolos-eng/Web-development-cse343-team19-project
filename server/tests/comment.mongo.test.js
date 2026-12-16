const { randomBytes, randomUUID } = require("node:crypto");
const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../app");
const User = require("../models/User");
const Community = require("../models/Community");
const Post = require("../models/Post");
const Comment = require("../models/Comment");

const uri = process.env.COMMENT_TEST_MONGO_URI || process.env.AUTH_TEST_MONGO_URI;
const describeMongo = uri ? describe : describe.skip;

describeMongo("comments integration against isolated MongoDB", () => {
  const dbName = `cse343_comment_test_${randomUUID().replaceAll("-", "")}`;
  const password = randomBytes(16).toString("hex");
  let modUser;
  let authorUser;
  let community;
  let post;

  beforeAll(async () => {
    if (!/^mongodb:\/\/(?:127\.0\.0\.1|localhost):[0-9]+\/?$/.test(uri)) {
      throw new Error(
        "Test Mongo URI must point to a loopback MongoDB instance with no database name."
      );
    }
    process.env.JWT_SECRET = randomBytes(32).toString("hex");
    process.env.JWT_EXPIRES_IN = "7d";
    await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 5000 });
    await Promise.all([
      User.init(),
      Community.init(),
      Post.init(),
      Comment.init(),
    ]);

    modUser = (
      await request(app)
        .post("/api/auth/register")
        .send({ username: "mod_user", email: "mod@example.test", password })
        .expect(201)
    ).body;

    authorUser = (
      await request(app)
        .post("/api/auth/register")
        .send({
          username: "comment_author",
          email: "author@example.test",
          password,
        })
        .expect(201)
    ).body;

    community = await Community.create({
      name: "test_comm",
      description: "Test community",
      creatorId: modUser.user._id,
    });

    post = await Post.create({
      communityId: community._id,
      authorId: modUser.user._id,
      title: "Active post",
      body: "Hello",
      status: "active",
    });
  }, 20000);

  afterAll(async () => {
    if (
      mongoose.connection.readyState === 1 &&
      mongoose.connection.name === dbName
    ) {
      await mongoose.connection.dropDatabase();
    }
    await mongoose.disconnect();
  });

  test("rejects comments on nonexistent or deleted posts", async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    await request(app)
      .post(`/api/posts/${missingId}/comments`)
      .set("Authorization", `Bearer ${authorUser.token}`)
      .send({ body: "Should fail" })
      .expect(404);

    const deletedPost = await Post.create({
      communityId: community._id,
      authorId: modUser.user._id,
      title: "Deleted post",
      status: "deleted",
    });

    await request(app)
      .post(`/api/posts/${deletedPost._id}/comments`)
      .set("Authorization", `Bearer ${authorUser.token}`)
      .send({ body: "Should fail" })
      .expect(404);
  });

  test("creates comments, excludes private reports, supports concurrent voting, and keeps commentCount consistent", async () => {
    const parentRes = await request(app)
      .post(`/api/posts/${post._id}/comments`)
      .set("Authorization", `Bearer ${authorUser.token}`)
      .send({ body: "Parent comment" })
      .expect(201);

    const parentId = parentRes.body.comment._id;
    expect(parentRes.body.comment.reports).toBeUndefined();

    await request(app)
      .post(`/api/posts/${post._id}/comments`)
      .set("Authorization", `Bearer ${modUser.token}`)
      .send({ body: "Reply comment", parentId })
      .expect(201);

    let updatedPost = await Post.findById(post._id).lean();
    expect(updatedPost.commentCount).toBe(2);

    await request(app)
      .post(`/api/comments/${parentId}/report`)
      .set("Authorization", `Bearer ${modUser.token}`)
      .send({ reason: "Test private report" })
      .expect(201);

    const listRes = await request(app)
      .get(`/api/posts/${post._id}/comments`)
      .expect(200);
    expect(listRes.body.comments[0].reports).toBeUndefined();

    await Promise.all([
      request(app)
        .post(`/api/comments/${parentId}/vote`)
        .set("Authorization", `Bearer ${authorUser.token}`)
        .send({ value: 1 }),
      request(app)
        .post(`/api/comments/${parentId}/vote`)
        .set("Authorization", `Bearer ${modUser.token}`)
        .send({ value: 1 }),
      request(app)
        .post(`/api/comments/${parentId}/vote`)
        .set("Authorization", `Bearer ${authorUser.token}`)
        .send({ value: 1 }),
    ]);

    const voted = await Comment.findById(parentId).lean();
    expect(voted.voteScore).toBe(2);

    await request(app)
      .delete(`/api/comments/${parentId}`)
      .set("Authorization", `Bearer ${modUser.token}`)
      .expect(200);

    const removedComment = await Comment.findById(parentId).lean();
    expect(removedComment.status).toBe("removed");
    expect(removedComment.body).toBe("[removed]");

    updatedPost = await Post.findById(post._id).lean();
    expect(updatedPost.commentCount).toBe(1);
  });
});