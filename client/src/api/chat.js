import api from "./axios";

export async function fetchConversations() {
  const { data } = await api.get("/chat/conversations");
  return data.conversations;
}

export async function startConversation(recipientUsername) {
  const { data } = await api.post("/chat/conversations", {
    recipientUsername,
  });
  return data.conversation;
}

export async function fetchMessages(conversationId, cursor = null) {
  const params = { limit: 25 };
  if (cursor) params.cursor = cursor;
  const { data } = await api.get(`/chat/conversations/${conversationId}/messages`, {
    params,
  });
  return data;
}

export async function markConversationRead(conversationId) {
  const { data } = await api.post(`/chat/conversations/${conversationId}/read`);
  return data;
}
