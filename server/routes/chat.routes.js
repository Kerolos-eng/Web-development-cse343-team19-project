const express = require("express");
const { requireAuth } = require("../middleware/auth");
const validate = require("../middleware/validate");
const {
  conversationIdParamSchema,
  startConversationSchema,
  listMessagesQuerySchema,
} = require("../validators/chat.validator");
const chatController = require("../controllers/chat.controller");

const router = express.Router();

router.use(requireAuth);

router.get("/conversations", chatController.listConversations);
router.post(
  "/conversations",
  validate(startConversationSchema),
  chatController.startConversation
);
router.get(
  "/conversations/:id/messages",
  validate(conversationIdParamSchema, "params"),
  validate(listMessagesQuerySchema, "query"),
  chatController.listMessages
);
router.post(
  "/conversations/:id/read",
  validate(conversationIdParamSchema, "params"),
  chatController.markRead
);

module.exports = router;
