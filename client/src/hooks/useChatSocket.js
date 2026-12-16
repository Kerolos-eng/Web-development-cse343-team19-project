import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { getToken } from "../api/session";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(
    /\/api\/?$/,
    ""
  );

export function useChatSocket({
  enabled,
  activeConversationId,
  onNewMessage,
  onConversationUpdated,
  onReconnect,
}) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState(() => new Set());
  const [typingByConv, setTypingByConv] = useState({});

  const callbacksRef = useRef({
    onNewMessage,
    onConversationUpdated,
    onReconnect,
  });
  callbacksRef.current = { onNewMessage, onConversationUpdated, onReconnect };

  const activeConvRef = useRef(activeConversationId);
  activeConvRef.current = activeConversationId;

  useEffect(() => {
    if (!enabled) return undefined;
    const token = getToken();
    if (!token) return undefined;

    const socket = io(SOCKET_URL, {
      auth: { token },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      if (activeConvRef.current) {
        socket.emit("conversation:join", {
          conversationId: activeConvRef.current,
        });
      }
      callbacksRef.current.onReconnect?.();
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    socket.on("presence:list", ({ onlineUserIds: ids = [] }) => {
      setOnlineUserIds(new Set(ids));
    });

    socket.on("presence:update", ({ userId, online }) => {
      setOnlineUserIds((prev) => {
        const next = new Set(prev);
        if (online) next.add(userId);
        else next.delete(userId);
        return next;
      });
    });

    socket.on("message:new", (payload) => {
      callbacksRef.current.onNewMessage?.(payload);
    });

    socket.on("conversation:updated", (payload) => {
      callbacksRef.current.onConversationUpdated?.(payload);
    });

    socket.on("typing:update", ({ conversationId, username, isTyping }) => {
      setTypingByConv((prev) => ({
        ...prev,
        [conversationId]: isTyping ? username : null,
      }));
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [enabled]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !connected || !activeConversationId) return;
    socket.emit("conversation:join", { conversationId: activeConversationId });
    socket.emit("message:read", { conversationId: activeConversationId });
  }, [connected, activeConversationId]);

  function sendMessage(conversationId, body) {
    return new Promise((resolve, reject) => {
      const socket = socketRef.current;
      if (!socket || !connected) {
        reject(new Error("Chat is reconnecting. Please try again."));
        return;
      }
      socket.emit("message:send", { conversationId, body }, (ack) => {
        if (ack?.error) reject(new Error(ack.error.message));
        else resolve(ack?.message);
      });
    });
  }

  function emitTyping(conversationId, isTyping) {
    const socket = socketRef.current;
    if (!socket || !connected || !conversationId) return;
    socket.emit(isTyping ? "typing:start" : "typing:stop", { conversationId });
  }

  return {
    connected,
    onlineUserIds,
    typingUser: activeConversationId
      ? typingByConv[activeConversationId] || null
      : null,
    sendMessage,
    emitTyping,
  };
}
