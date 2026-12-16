const chatService = require("../services/chat.service");

async function listConversations(req, res) {
  const conversations = await chatService.listUserConversations(req.user._id);
  res.status(200).json({ conversations });
}

async function startConversation(req, res) {
  const { recipientUsername } = req.validated.body;
  const conversation = await chatService.startOrGetConversation(
    req.user._id,
    recipientUsername
  );
  res.status(200).json({ conversation });
}

async function listMessages(req, res) {
  const { id } = req.validated.params;
  const { limit, cursor } = req.validated.query;
  const page = await chatService.listMessages(id, req.user._id, {
    limit,
    cursor,
  });
  res.status(200).json(page);
}

async function markRead(req, res) {
  const { id } = req.validated.params;
  const result = await chatService.markConversationRead(id, req.user._id);
  res.status(200).json(result);
}

module.exports = {
  listConversations,
  startConversation,
  listMessages,
  markRead,
};
