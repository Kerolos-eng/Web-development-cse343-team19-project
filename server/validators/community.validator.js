const { z } = require("zod");

const createCommunitySchema = z.object({
  name: z
    .string("Community name is required")
    .trim()
    .min(3, "Community name must be at least 3 characters")
    .max(21, "Community name must be at most 21 characters")
    .regex(
      /^[a-zA-Z0-9_]+$/,
      "Community name can only contain letters, numbers, and underscores"
    ),
  description: z
    .string("Description must be a string")
    .trim()
    .max(500, "Description must be at most 500 characters")
    .optional()
    .default(""),
});

module.exports = {
  createCommunitySchema,
};
