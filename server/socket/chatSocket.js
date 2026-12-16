const { Server } = require("socket.io");
const mongoose = require("mongoose");
const User = require("../models/User");
const { getTokenSubject } = require("../services/auth.service");
const chatService = require("../services/chat.service");

function extractSocketToken(socket) {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === "string" && authToken.trim()) {
    return authToken.replace(/^Bearer\s+/i, "").trim();
  }
  const header = socket.handshake.headers?.authorization || "";
  const match = /^Bearer\s+([^\s,]+)$/i.exec(header);
  return match ? match[1] : null;
}

function attachChatSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      methods: ["GET", "POST"],
    },
  });

  // userId -> Set<socketId> for online presence tracking
  const onlineUsers = new Map();

  io.use(async (socket, next) => {
    try {
      const token = extractSocketToken(socket);
      if (!token) return next(new Error("UNAUTHORIZED"));

      const userId = getTokenSubject(token);
      if (!mongoose.isObjectIdOrHexString(userId)) {
        return next(new Error("UNAUTHORIZED"));
      }

      const user = await User.findById(userId);
      if (!user) return next(new Error("UNAUTHORIZED"));

      socket.user = {
        _id: String(user._id),
        username: user.username,
      };
      return next();
    } catch {
      return next(new Error("UNAUTHORIZED"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user._id;
    socket.join(`user:${userId}`);

    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    const sockets = onlineUsers.get(userId);
    const becameOnline = sockets.size === 0;
    sockets.add(socket.id);

    socket.emit("presence:list", {
      onlineUserIds: Array.from(onlineUsers.keys()),
    });

    if (becameOnline) {
      socket.broadcast.emit("presence:update", { userId, online: true });
    }

    socket.on("conversation:join", async ({ conversationId } = {}, ack) => {
      try {
        await chatService.getAuthorizedConversation(conversationId, userId);
        socket.join(`conv:${conversationId}`);
        if (typeof ack === "function") ack({ ok: true });
      } catch (err) {
        if (typeof ack === "function") {
          ack({ error: { code: err.code || "FORBIDDEN", message: err.message } });
        }
      }
    });

    socket.on("message:send", async ({ conversationId, body } = {}, ack) => {
      try {
        const { message, conversation } = await chatService.createMessage(
          conversationId,
          userId,
          body
        );
        const payload = {
          conversationId: String(conversation._id),
          message,
        };
        io.to(`conv:${conversation._id}`).emit("message:new", payload);

        for (const p of conversation.participants) {
          const pid = String(p._id || p);
          io.to(`user:${pid}`).emit("conversation:updated", {
            conversationId: String(conversation._id),
            lastMessageText: conversation.lastMessageText,
            lastMessageAt: conversation.lastMessageAt,
          });
        }

        if (typeof ack === "function") ack({ ok: true, message });
      } catch (err) {
        if (typeof ack === "function") {
          ack({
            error: {
              code: err.code || "VALIDATION_ERROR",
              message: err.message,
            },
          });
        }
      }
    });

    socket.on("typing:start", async ({ conversationId } = {}) => {
      try {
        await chatService.getAuthorizedConversation(conversationId, userId);
        socket.to(`conv:${conversationId}`).emit("typing:update", {
          conversationId,
          userId,
          username: socket.user.username,
          isTyping: true,
        });
      } catch {
        // ignore unauthorized typing events
      }
    });

    socket.on("typing:stop", async ({ conversationId } = {}) => {
      try {
        await chatService.getAuthorizedConversation(conversationId, userId);
        socket.to(`conv:${conversationId}`).emit("typing:update", {
          conversationId,
          userId,
          username: socket.user.username,
          isTyping: false,
        });
      } catch {
        // ignore unauthorized typing events
      }
    });

    socket.on("message:read", async ({ conversationId } = {}) => {
      try {
        await chatService.markConversationRead(conversationId, userId);
        socket.to(`conv:${conversationId}`).emit("read:update", {
          conversationId,
          userId,
        });
      } catch {
        // ignore unauthorized read events
      }
    });

    socket.on("disconnect", () => {
      const active = onlineUsers.get(userId);
      if (!active) return;
      active.delete(socket.id);
      if (active.size === 0) {
        onlineUsers.delete(userId);
        socket.broadcast.emit("presence:update", { userId, online: false });
      }
    });
  });

  return io;
}

module.exports = { attachChatSocket };
