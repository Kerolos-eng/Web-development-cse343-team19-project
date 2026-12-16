const { z } = require("zod");

const createPostSchema = z.object({
  title: z
    .string("Title is required")
    .trim()
    .min(1, "Title is required")
    .max(300, "Title must be at most 300 characters"),
  body: z
    .string("Body must be a string")
    .trim()
    .max(40000, "Body must be at most 40000 characters")
    .optional()
    .default(""),
});

module.exports = {
  createPostSchema,
};
