const { z } = require("zod");

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGO_URI: z.string().trim().optional().default(""),
  JWT_SECRET: z.string().trim().optional().default(""),
  JWT_EXPIRES_IN: z.string().trim().min(1).default("7d"),
  CLIENT_URL: z.string().trim().default("http://localhost:5173"),
  AI_API_KEY: z.string().trim().optional().default(""),
  AI_MODEL: z.string().trim().min(1).default("claude-haiku-5-5"),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(15000),
});

function validateEnv(rawEnv = process.env) {
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(
      `Invalid environment variable ${issue.path.join(".")}: ${issue.message}`
    );
  }

  const env = parsed.data;

  if (
    env.MONGO_URI &&
    !/^mongodb(\+srv)?:\/\//.test(env.MONGO_URI)
  ) {
    throw new Error("MONGO_URI must start with mongodb:// or mongodb+srv://");
  }

  if (env.MONGO_URI && !env.JWT_SECRET) {
    throw new Error("JWT_SECRET is required when MONGO_URI is set");
  }

  if (env.NODE_ENV === "production") {
    if (!env.MONGO_URI) {
      throw new Error("MONGO_URI is required in production");
    }
    if (env.JWT_SECRET.length < 16) {
      throw new Error("JWT_SECRET must be at least 16 characters in production");
    }
    if (!env.CLIENT_URL || env.CLIENT_URL === "*") {
      throw new Error(
        "CLIENT_URL must be a specific origin (not '*') in production"
      );
    }
    if (!env.CLIENT_URL.startsWith("https://")) {
      throw new Error("CLIENT_URL must use https:// in production");
    }
  }

  return env;
}

module.exports = { validateEnv };
