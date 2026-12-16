const mongoose = require("mongoose");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const User = require("../models/User");
const AppError = require("../errors/AppError");

function makeParticipantKey(idA, idB) {
  return [String(idA), String(idB)].sort().join(":");
}

function encodeCursor(msg) {
  const payload = JSON.stringify({
    t: new Date(msg.createdAt).toISOString(),
    id: String(msg._id),
  });
  return Buffer.from(payload, "utf8").toString("base64url");
}

function decodeCursor(cursor) {
  try {
    const parsed = JSON.parse(
      Buffer.from(cursor, "base64url").toString("utf8")
    );
    const date = new Date(parsed.t);
    if (
      Number.isNaN(date.getTime()) ||
      !mongoose.isObjectIdOrHexString(parsed.id)
    ) {
      throw new Error("Invalid cursor");
    }
    return { date, id: new mongoose.Types.ObjectId(parsed.id) };
  } catch {
    throw new AppError("VALIDATION_ERROR", "Invalid pagination cursor.", 400);
  }
}

function isParticipant(conversation, userId) {
  const target = String(userId);
  return (conversation.participants || []).some((p) => {
    const pid = p?._id ? String(p._id) : String(p);
    return pid === target;
  });
}

async function getAuthorizedConversation(conversationId, userId) {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    throw new AppError("CONVERSATION_NOT_FOUND", "Conversation not found.", 404);
  }
  if (!isParticipant(conversation, userId)) {
    throw new AppError(
      "FORBIDDEN",
      "You do not have access to this conversation.",
      403
    );
  }
  return conversation;
}

function getUnreadCount(conversation, userId) {
  const key = String(userId);
  if (conversation.unreadCounts instanceof Map) {
    return conversation.unreadCounts.get(key) || 0;
  }
  return conversation.unreadCounts?.[key] || 0;
}

function serializeConversation(conversation, currentUserId) {
  const myId = String(currentUserId);
  const participants = conversation.participants || [];
  const peer = participants.find((p) => String(p._id || p) !== myId) || null;

  return {
    _id: conversation._id,
    peer: peer
      ? {
          _id: peer._id || peer,
          username: peer.username || "",
          avatarUrl: peer.avatarUrl || "",
        }
      : null,
    lastMessageText: conversation.lastMessageText || "",
    lastMessageAt: conversation.lastMessageAt,
    unreadCount: getUnreadCount(conversation, myId),
  };
}

async function listUserConversations(userId) {
  const conversations = await Conversation.find({ participants: userId })
    .populate("participants", "username avatarUrl")
    .sort({ lastMessageAt: -1, _id: -1 })
    .limit(50);

  return conversations.map((c) => serializeConversation(c, userId));
}

async function startOrGetConversation(currentUserId, recipientUsername) {
  const recipient = await User.findOne({
    username: recipientUsername.trim().toLowerCase(),
  });
  if (!recipient) {
    throw new AppError("USER_NOT_FOUND", "Recipient user not found.", 404);
  }
  if (String(recipient._id) === String(currentUserId)) {
    throw new AppError(
      "VALIDATION_ERROR",
      "You cannot start a conversation with yourself.",
      400
    );
  }

  const participantKey = makeParticipantKey(currentUserId, recipient._id);
  let conversation = await Conversation.findOne({ participantKey }).populate(
    "participants",
    "username avatarUrl"
  );

  if (!conversation) {
    conversation = await Conversation.create({
      participants: [currentUserId, recipient._id],
      participantKey,
    });
    conversation = await Conversation.findById(conversation._id).populate(
      "participants",
      "username avatarUrl"
    );
  }

  return serializeConversation(conversation, currentUserId);
}

async function listMessages(conversationId, userId, { limit = 25, cursor } = {}) {
  await getAuthorizedConversation(conversationId, userId);

  const filter = { conversationId };
  if (cursor) {
    const { date, id } = decodeCursor(cursor);
    filter.$or = [
      { createdAt: { $lt: date } },
      { createdAt: date, _id: { $lt: id } },
    ];
  }

  const rows = await Message.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit + 1);

  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const nextCursor = hasMore ? encodeCursor(items[items.length - 1]) : null;

  return {
    items: items.reverse(),
    nextCursor,
  };
}

async function createMessage(conversationId, senderId, body) {
  const conversation = await getAuthorizedConversation(conversationId, senderId);
  const trimmed = String(body || "").trim();
  if (!trimmed) {
    throw new AppError("VALIDATION_ERROR", "Message cannot be empty.", 400);
  }

  const message = await Message.create({
    conversationId: conversation._id,
    senderId,
    body: trimmed,
    readBy: [senderId],
  });

  conversation.lastMessageText = trimmed.slice(0, 140);
  conversation.lastMessageAt = message.createdAt;

  const senderStr = String(senderId);
  for (const participant of conversation.participants) {
    const pid = String(participant._id || participant);
    if (pid !== senderStr) {
      const prev = getUnreadCount(conversation, pid);
      if (conversation.unreadCounts instanceof Map) {
        conversation.unreadCounts.set(pid, prev + 1);
      } else {
        conversation.unreadCounts = {
          ...(conversation.unreadCounts || {}),
          [pid]: prev + 1,
        };
      }
    }
  }

  await conversation.save();
  return { message, conversation };
}

async function markConversationRead(conversationId, userId) {
  const conversation = await getAuthorizedConversation(conversationId, userId);

  await Message.updateMany(
    { conversationId: conversation._id, readBy: { $ne: userId } },
    { $addToSet: { readBy: userId } }
  );

  const key = String(userId);
  if (conversation.unreadCounts instanceof Map) {
    conversation.unreadCounts.set(key, 0);
  } else {
    conversation.unreadCounts = {
      ...(conversation.unreadCounts || {}),
      [key]: 0,
    };
  }
  await conversation.save();

  return { conversationId: String(conversation._id), unreadCount: 0 };
}

module.exports = {
  makeParticipantKey,
  encodeCursor,
  decodeCursor,
  isParticipant,
  getAuthorizedConversation,
  listUserConversations,
  startOrGetConversation,
  listMessages,
  createMessage,
  markConversationRead,
};
