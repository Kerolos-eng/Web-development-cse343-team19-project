const { z } = require("zod");

const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Must be a valid ObjectId.");

const conversationIdParamSchema = z.object({
  id: objectId,
});

const startConversationSchema = z.object({
  recipientUsername: z
    .string()
    .trim()
    .min(3)
    .max(20)
    .regex(/^[A-Za-z0-9_]+$/),
});

const listMessagesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(25),
  cursor: z.string().max(120).optional(),
});

const sendMessageSchema = z.object({
  body: z.string().trim().min(1, "Message cannot be empty.").max(2000),
});

module.exports = {
  conversationIdParamSchema,
  startConversationSchema,
  listMessagesQuerySchema,
  sendMessageSchema,
};
