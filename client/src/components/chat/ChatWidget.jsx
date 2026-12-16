import { Component, Suspense, lazy, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion as Motion } from "motion/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../hooks/useAuth";
import { useMotionTheme } from "../../hooks/useMotionTheme";
import { isWebGLAvailable } from "../../utils/webgl";
import {
  fetchConversations,
  fetchMessages,
  markConversationRead,
  startConversation,
} from "../../api/chat";
import { useChatSocket } from "../../hooks/useChatSocket";

const ChatBubble3D = lazy(() => import("./ChatBubble3D"));

class BubbleErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export default function ChatWidget() {
  const { user } = useAuth();
  const { shouldReduceMotion } = useMotionTheme();
  const queryClient = useQueryClient();
  const webglSupported = useMemo(() => isWebGLAvailable(), []);

  const [isOpen, setIsOpen] = useState(false);
  const [activeConvId, setActiveConvId] = useState(null);
  const [newRecipient, setNewRecipient] = useState("");
  const [draft, setDraft] = useState("");
  const [olderMessages, setOlderMessages] = useState([]);
  const [chatError, setChatError] = useState("");
  const typingTimerRef = useRef(null);

  const conversationsQuery = useQuery({
    queryKey: ["chat", "conversations"],
    queryFn: fetchConversations,
    enabled: Boolean(user),
  });

  const messagesQuery = useQuery({
    queryKey: ["chat", "messages", activeConvId],
    queryFn: () => fetchMessages(activeConvId),
    enabled: Boolean(user && activeConvId && isOpen),
  });

  const { connected, onlineUserIds, typingUser, sendMessage, emitTyping } =
    useChatSocket({
      enabled: Boolean(user),
      activeConversationId: isOpen ? activeConvId : null,
      onNewMessage: ({ conversationId, message }) => {
        queryClient.setQueryData(
          ["chat", "messages", conversationId],
          (old) => {
            if (!old) return { items: [message], nextCursor: null };
            const exists = old.items.some((m) => m._id === message._id);
            if (exists) return old;
            return { ...old, items: [...old.items, message] };
          }
        );
        if (isOpen && activeConvId === conversationId) {
          markConversationRead(conversationId).catch(() => {});
        }
        queryClient.invalidateQueries({ queryKey: ["chat", "conversations"] });
      },
      onConversationUpdated: () => {
        queryClient.invalidateQueries({ queryKey: ["chat", "conversations"] });
      },
      onReconnect: () => {
        queryClient.invalidateQueries({ queryKey: ["chat"] });
      },
    });

  if (!user) return null;

  const conversations = conversationsQuery.data || [];
  const totalUnread = conversations.reduce(
    (sum, c) => sum + (c.unreadCount || 0),
    0
  );
  const activeConversation = conversations.find((c) => c._id === activeConvId);
  const combinedMessages = [
    ...olderMessages,
    ...(messagesQuery.data?.items || []),
  ];

  async function handleStartChat(e) {
    e.preventDefault();
    setChatError("");
    if (!newRecipient.trim()) return;
    try {
      const conv = await startConversation(newRecipient.trim());
      setNewRecipient("");
      setOlderMessages([]);
      setActiveConvId(conv._id);
      queryClient.invalidateQueries({ queryKey: ["chat", "conversations"] });
    } catch (err) {
      setChatError(
        err.response?.data?.error?.message || "Could not start conversation."
      );
    }
  }

  async function handleSendMessage(e) {
    e.preventDefault();
    setChatError("");
    const text = draft.trim();
    if (!text || !activeConvId) return;
    try {
      setDraft("");
      emitTyping(activeConvId, false);
      await sendMessage(activeConvId, text);
    } catch (err) {
      setChatError(err.message || "Failed to send message.");
    }
  }

  async function handleLoadOlder() {
    const cursor = messagesQuery.data?.nextCursor;
    if (!cursor || !activeConvId) return;
    const olderPage = await fetchMessages(activeConvId, cursor);
    setOlderMessages((prev) => [...olderPage.items, ...prev]);
    queryClient.setQueryData(["chat", "messages", activeConvId], (old) =>
      old ? { ...old, nextCursor: olderPage.nextCursor } : old
    );
  }

  function handleDraftChange(value) {
    setDraft(value);
    if (!activeConvId) return;
    emitTyping(activeConvId, true);
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      emitTyping(activeConvId, false);
    }, 1200);
  }

  const bubbleFallback = (
    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-lg font-bold text-white shadow-md">
      💬
    </span>
  );

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">
      <AnimatePresence>
        {isOpen && (
          <Motion.section
            aria-label="Direct Messages"
            initial={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 0, y: 18, scale: 0.94 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.96 }
            }
            transition={{ duration: shouldReduceMotion ? 0 : 0.28 }}
            className="panel flex h-[26rem] w-[min(92vw,23rem)] flex-col overflow-hidden shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-sand px-4 py-2.5">
              <div className="flex items-center gap-2">
                {activeConvId && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveConvId(null);
                      setOlderMessages([]);
                    }}
                    className="rounded px-1.5 py-0.5 text-xs font-semibold text-muted hover:bg-cream"
                  >
                    ←
                  </button>
                )}
                <h2 className="text-sm font-bold">
                  {activeConversation?.peer
                    ? `u/${activeConversation.peer.username}`
                    : "Direct Messages"}
                </h2>
                <span
                  title={connected ? "Connected" : "Reconnecting..."}
                  className={`h-2 w-2 rounded-full ${
                    connected ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
              </div>
              <button
                type="button"
                aria-label="Close chat"
                onClick={() => setIsOpen(false)}
                className="rounded-full px-2 py-0.5 text-xs font-semibold text-muted hover:bg-cream"
              >
                ✕
              </button>
            </header>

            {chatError && (
              <p role="alert" className="notice-error mx-3 mt-2 text-xs">
                {chatError}
              </p>
            )}

            {!activeConvId ? (
              <div className="flex flex-1 flex-col overflow-hidden p-3">
                <form onSubmit={handleStartChat} className="flex gap-2">
                  <input
                    type="text"
                    value={newRecipient}
                    onChange={(e) => setNewRecipient(e.target.value)}
                    placeholder="Start chat with username..."
                    className="field py-1.5 text-sm"
                  />
                  <button type="submit" className="button-primary px-3 py-1.5">
                    Chat
                  </button>
                </form>

                <ul className="mt-3 flex-1 space-y-1.5 overflow-y-auto">
                  {conversations.length === 0 ? (
                    <li className="py-6 text-center text-xs text-muted">
                      No conversations yet.
                    </li>
                  ) : (
                    conversations.map((conv) => {
                      const peerId = conv.peer?._id;
                      const isOnline = peerId && onlineUserIds.has(peerId);
                      return (
                        <li key={conv._id}>
                          <button
                            type="button"
                            onClick={() => {
                              setOlderMessages([]);
                              setActiveConvId(conv._id);
                              markConversationRead(conv._id).catch(() => {});
                            }}
                            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-cream"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`h-2 w-2 rounded-full ${
                                    isOnline ? "bg-emerald-500" : "bg-sand"
                                  }`}
                                />
                                <span className="truncate text-sm font-semibold">
                                  u/{conv.peer?.username || "user"}
                                </span>
                              </div>
                              {conv.lastMessageText && (
                                <p className="truncate text-xs text-muted">
                                  {conv.lastMessageText}
                                </p>
                              )}
                            </div>
                            {conv.unreadCount > 0 && (
                              <span className="ml-2 rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold text-white">
                                {conv.unreadCount}
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })
                  )}
                </ul>
              </div>
            ) : (
              <div className="flex flex-1 flex-col overflow-hidden">
                <div className="flex-1 space-y-2 overflow-y-auto p-3">
                  {messagesQuery.data?.nextCursor && (
                    <button
                      type="button"
                      onClick={handleLoadOlder}
                      className="w-full rounded-lg border border-sand py-1 text-xs font-medium text-muted hover:bg-cream"
                    >
                      Load older messages
                    </button>
                  )}

                  {combinedMessages.map((msg) => {
                    const isMine = String(msg.senderId) === String(user._id);
                    return (
                      <Motion.div
                        key={msg._id}
                        initial={
                          shouldReduceMotion
                            ? { opacity: 1 }
                            : { opacity: 0, y: 10, x: isMine ? 10 : -10 }
                        }
                        animate={{ opacity: 1, y: 0, x: 0 }}
                        transition={
                          shouldReduceMotion
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 320, damping: 26 }
                        }
                        className={`flex ${
                          isMine ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-3 py-1.5 text-sm ${
                            isMine
                              ? "bg-brand text-white"
                              : "panel-soft text-ink"
                          }`}
                        >
                          {msg.body}
                        </div>
                      </Motion.div>
                    );
                  })}

                  {typingUser && (
                    <p className="text-xs italic text-muted">
                      u/{typingUser} is typing...
                    </p>
                  )}
                </div>

                <form
                  onSubmit={handleSendMessage}
                  className="flex gap-2 border-t border-sand p-2.5"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => handleDraftChange(e.target.value)}
                    placeholder="Type a message..."
                    className="field py-1.5 text-sm"
                  />
                  <button type="submit" className="button-primary px-3 py-1.5">
                    Send
                  </button>
                </form>
              </div>
            )}
          </Motion.section>
        )}
      </AnimatePresence>

      <button
        type="button"
        aria-label={isOpen ? "Close direct messages" : "Open direct messages"}
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative flex h-14 w-14 items-center justify-center rounded-full border border-sand bg-cream/90 shadow-lg transition-transform duration-300 hover:scale-105"
      >
        {shouldReduceMotion || !webglSupported ? (
          bubbleFallback
        ) : (
          <BubbleErrorBoundary fallback={bubbleFallback}>
            <Suspense fallback={bubbleFallback}>
              <ChatBubble3D />
            </Suspense>
          </BubbleErrorBoundary>
        )}
        {totalUnread > 0 && (
          <span className="absolute -right-1 -top-1 rounded-full bg-brand px-1.5 py-0.5 text-[11px] font-bold text-white">
            {totalUnread}
          </span>
        )}
      </button>
    </div>
  );
}
