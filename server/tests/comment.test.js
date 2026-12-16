const request = require("supertest");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

jest.mock("../models/Comment");
const Comment = require("../models/Comment");
const app = require("../app");

process.env.JWT_SECRET = "test-jwt-secret";

const postId = new mongoose.Types.ObjectId().toString();
const userId = new mongoose.Types.ObjectId().toString();
const otherUserId = new mongoose.Types.ObjectId().toString();
const commentId = new mongoose.Types.ObjectId().toString();

const token = jwt.sign({ id: userId }, process.env.JWT_SECRET);
const otherToken = jwt.sign({ id: otherUserId }, process.env.JWT_SECRET);

beforeEach(() => {
  jest.clearAllMocks();
});

describe("Comments API", () => {
  test("GET /api/posts/:postId/comments returns 400 for invalid postId", async () => {
    const res = await request(app).get("/api/posts/not-an-id/comments");
    expect(res.statusCode).toBe(400);
    expect(res.body.error.code).toBe("INVALID_ID");
  });

  test("GET /api/posts/:postId/comments returns comments list", async () => {
    const mockComments = [
      { _id: commentId, postId, authorId: userId, parentId: null, body: "Hi" },
    ];
    Comment.find.mockReturnValue({
      sort: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(mockComments),
      }),
    });

    const res = await request(app).get(`/api/posts/${postId}/comments`);
    expect(res.statusCode).toBe(200);
    expect(res.body.comments).toEqual(mockComments);
  });

  test("POST /api/posts/:postId/comments requires auth", async () => {
    const res = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .send({ body: "Hello" });
    expect(res.statusCode).toBe(401);
  });

  test("POST /api/posts/:postId/comments validates non-empty body", async () => {
    const res = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set("Authorization", `Bearer ${token}`)
      .send({ body: "   " });
    expect(res.statusCode).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  test("POST /api/posts/:postId/comments creates a comment", async () => {
    const created = {
      _id: commentId,
      postId,
      authorId: userId,
      parentId: null,
      body: "First comment",
      status: "active",
    };
    Comment.create.mockResolvedValue(created);

    const res = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set("Authorization", `Bearer ${token}`)
      .send({ body: "First comment" });

    expect(res.statusCode).toBe(201);
    expect(res.body.comment.body).toBe("First comment");
  });

  test("PATCH /api/comments/:id blocks editing another user's comment", async () => {
    Comment.findById.mockResolvedValue({
      _id: commentId,
      authorId: userId,
      status: "active",
    });

    const res = await request(app)
      .patch(`/api/comments/${commentId}`)
      .set("Authorization", `Bearer ${otherToken}`)
      .send({ body: "Hacked" });

    expect(res.statusCode).toBe(403);
  });

  test("PATCH /api/comments/:id edits own comment", async () => {
    const mockDoc = {
      _id: commentId,
      authorId: userId,
      status: "active",
      body: "Old",
      isEdited: false,
      save: jest.fn().mockResolvedValue(true),
    };
    Comment.findById.mockResolvedValue(mockDoc);

    const res = await request(app)
      .patch(`/api/comments/${commentId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ body: "Updated" });

    expect(res.statusCode).toBe(200);
    expect(mockDoc.body).toBe("Updated");
    expect(mockDoc.isEdited).toBe(true);
  });

  test("DELETE /api/comments/:id soft-deletes when comment has replies", async () => {
    const mockDoc = {
      _id: commentId,
      postId,
      authorId: userId,
      status: "active",
      body: "Parent",
      save: jest.fn().mockResolvedValue(true),
    };
    Comment.findById.mockResolvedValue(mockDoc);
    Comment.exists.mockResolvedValue(true);

    const res = await request(app)
      .delete(`/api/comments/${commentId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(mockDoc.status).toBe("deleted");
    expect(mockDoc.body).toBe("[deleted]");
  });

  test("POST /api/comments/:id/vote updates voteScore", async () => {
    const mockDoc = {
      _id: commentId,
      status: "active",
      upvotes: [],
      downvotes: [],
      voteScore: 0,
      save: jest.fn().mockResolvedValue(true),
    };
    Comment.findById.mockResolvedValue(mockDoc);

    const res = await request(app)
      .post(`/api/comments/${commentId}/vote`)
      .set("Authorization", `Bearer ${token}`)
      .send({ value: 1 });

    expect(res.statusCode).toBe(200);
    expect(res.body.voteScore).toBe(1);
  });

  test("POST /api/comments/:id/report records a report and blocks duplicates", async () => {
    const mockDoc = {
      _id: commentId,
      status: "active",
      reports: [],
      save: jest.fn().mockResolvedValue(true),
    };
    Comment.findById.mockResolvedValue(mockDoc);

    const first = await request(app)
      .post(`/api/comments/${commentId}/report`)
      .set("Authorization", `Bearer ${token}`)
      .send({ reason: "Spam link" });
    expect(first.statusCode).toBe(201);

    const second = await request(app)
      .post(`/api/comments/${commentId}/report`)
      .set("Authorization", `Bearer ${token}`)
      .send({ reason: "Spam link" });
    expect(second.statusCode).toBe(409);
  });
});