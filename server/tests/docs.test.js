const fs = require("fs");
const path = require("path");
const request = require("supertest");
const app = require("../app");

describe("API Documentation (OpenAPI + Swagger UI + Postman)", () => {
  test("GET /api/docs.json returns OpenAPI 3 spec with all real routes", async () => {
    const res = await request(app).get("/api/docs.json");
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe("3.0.3");

    const expectedPaths = [
      "/health",
      "/auth/register",
      "/auth/login",
      "/auth/me",
      "/users/me",
      "/users/{username}",
      "/users/{username}/posts",
      "/users/{username}/comments",
      "/communities",
      "/communities/{name}",
      "/communities/{name}/join",
      "/posts/{id}/summary",
    ];

    for (const p of expectedPaths) {
      expect(res.body.paths).toHaveProperty(p);
    }
  });

  test("GET /api/docs/ serves Swagger UI HTML", async () => {
    const res = await request(app).get("/api/docs/");
    expect(res.status).toBe(200);
    expect(res.text).toContain("swagger-ui");
  });

  test("docs/postman_collection.json is valid and covers all endpoints", () => {
    const collectionPath = path.resolve(
      __dirname,
      "../../docs/postman_collection.json"
    );
    const collection = JSON.parse(fs.readFileSync(collectionPath, "utf8"));
    expect(collection.info.name).toBe("Threadline (Reddit Clone) API");

    const totalRequests = collection.item.reduce(
      (sum, folder) => sum + folder.item.length,
      0
    );
    expect(totalRequests).toBe(13);
  });
});
