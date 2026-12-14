const request = require("supertest");
const app = require("../app");

describe("Health check", () => {
  test("GET /api/health returns 200", async () => {
    const response = await request(app)
      .get("/api/health");

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("OK");
  });
});
