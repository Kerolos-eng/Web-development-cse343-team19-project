const { validateEnv } = require("../config/env");

describe("Startup environment validation", () => {
  test("provides safe defaults in development", () => {
    const env = validateEnv({ NODE_ENV: "development" });
    expect(env.PORT).toBe(5000);
    expect(env.AI_MODEL).toBe("claude-haiku-5-5");
    expect(env.CLIENT_URL).toBe("http://localhost:5173");
  });

  test("rejects MONGO_URI without JWT_SECRET", () => {
    expect(() =>
      validateEnv({
        NODE_ENV: "development",
        MONGO_URI: "mongodb://localhost:27017/threadline",
      })
    ).toThrow(/JWT_SECRET/);
  });

  test("enforces HTTPS CLIENT_URL, MONGO_URI, and strong JWT_SECRET in production", () => {
    expect(() =>
      validateEnv({
        NODE_ENV: "production",
        MONGO_URI: "mongodb+srv://user:pass@cluster.mongodb.net/app",
        JWT_SECRET: "short",
        CLIENT_URL: "https://app.example.com",
      })
    ).toThrow(/16 characters/);

    expect(() =>
      validateEnv({
        NODE_ENV: "production",
        MONGO_URI: "mongodb+srv://user:pass@cluster.mongodb.net/app",
        JWT_SECRET: "a-very-long-production-secret-key",
        CLIENT_URL: "http://app.example.com",
      })
    ).toThrow(/https:\/\//);

    const validProd = validateEnv({
      NODE_ENV: "production",
      MONGO_URI: "mongodb+srv://user:pass@cluster.mongodb.net/app",
      JWT_SECRET: "a-very-long-production-secret-key",
      CLIENT_URL: "https://app.example.com",
    });
    expect(validProd.NODE_ENV).toBe("production");
  });
});
