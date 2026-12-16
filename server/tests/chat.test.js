const http = require("http");
const request = require("supertest");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { io: createClient } = require("socket.io-client");

const app = require("../app");
const User = require("../models/User");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const { attachChatSocket } = require("../socket/chatSocket");

const ALICE_ID = new mongoose.Types.ObjectId().toString();
const BOB_ID = new mongoose.Types.ObjectId().toString();
const CHARLIE_ID = new mongoose.Types.ObjectId().toString();
const CONV_ID = new mongoose.Types.ObjectId().toString();

function makeToken(userId) {
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, { expiresIn: "1h" });
}

describe("Bonus Real-Time Chat (REST + Socket.IO)", () => {
  let conversationsStore;
  let messagesStore;

  beforeAll(() => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret";
  });

  beforeEach(() => {
    conversationsStore = new Map([
      [
        CONV_ID,
        {
          _id: CONV_ID,
          participants: [
            { _id: ALICE_ID, username: "alice", avatarUrl: "" },
            { _id: BOB_ID, username: "bob", avatarUrl: "" },
          ],
          participantKey: [ALICE_ID, BOB_ID].sort().join(":"),
          lastMessageText: "Hi Bob",
          lastMessageAt: new Date("2026-12-16T00:00:03.000Z"),
          unreadCounts: new Map([[BOB_ID, 1]]),
          save: jest.fn(async function save() {
            return this;
          }),
        },
      ],
    ]);

    messagesStore = [
      {
        _id: new mongoose.Types.ObjectId("675e5e5cd36db77a262dab01").toString(),
        conversationId: CONV_ID,
        senderId: ALICE_ID,
        body: "First message",
        readBy: [ALICE_ID],
        createdAt: new Date("2026-12-16T00:00:01.000Z"),
      },
      {
        _id: new mongoose.Types.ObjectId("675e5e5cd36db77a262dab02").toString(),
        conversationId: CONV_ID,
        senderId: BOB_ID,
        body: "Second message",
        readBy: [BOB_ID],
        createdAt: new Date("2026-12-16T00:00:02.000Z"),
      },
      {
        _id: new mongoose.Types.ObjectId("675e5e5cd36db77a262dab03").toString(),
        conversationId: CONV_ID,
        senderId: ALICE_ID,
        body: "Hi Bob",
        readBy: [ALICE_ID],
        createdAt: new Date("2026-12-16T00:00:03.000Z"),
      },
    ];

    const usersById = {
      [ALICE_ID]: { _id: ALICE_ID, username: "alice", avatarUrl: "" },
      [BOB_ID]: { _id: BOB_ID, username: "bob", avatarUrl: "" },
      [CHARLIE_ID]: { _id: CHARLIE_ID, username: "charlie", avatarUrl: "" },
    };

    jest.spyOn(User, "findById").mockImplementation(async (id) => {
      return usersById[String(id)] || null;
    });

    jest.spyOn(Conversation, "findById").mockImplementation(async (id) => {
      return conversationsStore.get(String(id)) || null;
    });

    jest.spyOn(Conversation, "find").mockImplementation((query) => {
      const uid = String(query.participants);
      const matched = Array.from(conversationsStore.values()).filter((c) =>
        c.participants.some((p) => String(p._id || p) === uid)
      );
      return {
        populate: () => ({
          sort: () => ({
            limit: async () => matched,
          }),
        }),
      };
    });

    jest.spyOn(Message, "find").mockImplementation((filter) => {
      let rows = messagesStore.filter(
        (m) => String(m.conversationId) === String(filter.conversationId)
      );
      if (filter.$or) {
        const ltDate = filter.$or[0].createdAt.$lt;
        rows = rows.filter((m) => m.createdAt < ltDate);
      }
      rows = [...rows].sort((a, b) => b.createdAt - a.createdAt);
      return {
        sort: () => ({
          limit: async (n) => rows.slice(0, n),
        }),
      };
    });

    jest.spyOn(Message, "create").mockImplementation(async (doc) => {
      const created = {
        _id: new mongoose.Types.ObjectId().toString(),
        ...doc,
        createdAt: new Date(),
      };
      messagesStore.push(created);
      return created;
    });

    jest.spyOn(Message, "updateMany").mockResolvedValue({ modifiedCount: 1 });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("users can read only their own conversations (Charlie gets 403)", async () => {
    const aliceRes = await request(app)
      .get(`/api/chat/conversations/${CONV_ID}/messages`)
      .set("Authorization", `Bearer ${makeToken(ALICE_ID)}`);
    expect(aliceRes.status).toBe(200);
    expect(aliceRes.body.items).toHaveLength(3);

    const charlieRes = await request(app)
      .get(`/api/chat/conversations/${CONV_ID}/messages`)
      .set("Authorization", `Bearer ${makeToken(CHARLIE_ID)}`);
    expect(charlieRes.status).toBe(403);
    expect(charlieRes.body.error.code).toBe("FORBIDDEN");

    const charlieRead = await request(app)
      .post(`/api/chat/conversations/${CONV_ID}/read`)
      .set("Authorization", `Bearer ${makeToken(CHARLIE_ID)}`);
    expect(charlieRead.status).toBe(403);

    const charlieList = await request(app)
      .get("/api/chat/conversations")
      .set("Authorization", `Bearer ${makeToken(CHARLIE_ID)}`);
    expect(charlieList.status).toBe(200);
    expect(charlieList.body.conversations).toHaveLength(0);
  });

  test("cursor pagination returns older messages without duplicates", async () => {
    const page1 = await request(app)
      .get(`/api/chat/conversations/${CONV_ID}/messages?limit=2`)
      .set("Authorization", `Bearer ${makeToken(ALICE_ID)}`);

    expect(page1.status).toBe(200);
    expect(page1.body.items.map((m) => m.body)).toEqual([
      "Second message",
      "Hi Bob",
    ]);
    expect(page1.body.nextCursor).toBeTruthy();

    const page2 = await request(app)
      .get(
        `/api/chat/conversations/${CONV_ID}/messages?limit=2&cursor=${page1.body.nextCursor}`
      )
      .set("Authorization", `Bearer ${makeToken(ALICE_ID)}`);

    expect(page2.status).toBe(200);
    expect(page2.body.items.map((m) => m.body)).toEqual(["First message"]);
    expect(page2.body.nextCursor).toBeNull();
  });

  test("Socket.IO enforces JWT auth, delivers messages to participants, and blocks Charlie", async () => {
    const httpServer = http.createServer(app);
    const ioServer = attachChatSocket(httpServer);

    await new Promise((resolve) => httpServer.listen(0, resolve));
    const { port } = httpServer.address();
    const url = `http://127.0.0.1:${port}`;

    let unauthSocket;
    let aliceSocket;
    let bobSocket;
    let charlieSocket;

    try {
      // 1. Rejects missing JWT
      unauthSocket = createClient(url, { reconnection: false });
      const authErr = await new Promise((resolve) => {
        unauthSocket.on("connect_error", (err) => resolve(err.message));
      });
      expect(authErr).toBe("UNAUTHORIZED");

      // 2. Connects Alice & Bob with valid JWTs
      aliceSocket = createClient(url, {
        auth: { token: makeToken(ALICE_ID) },
        reconnection: false,
      });
      bobSocket = createClient(url, {
        auth: { token: makeToken(BOB_ID) },
        reconnection: false,
      });
      charlieSocket = createClient(url, {
        auth: { token: makeToken(CHARLIE_ID) },
        reconnection: false,
      });

      await Promise.all([
        new Promise((r) => aliceSocket.on("connect", r)),
        new Promise((r) => bobSocket.on("connect", r)),
        new Promise((r) => charlieSocket.on("connect", r)),
      ]);

      // 3. Alice & Bob join room; Charlie is blocked
      const aliceJoin = await new Promise((r) =>
        aliceSocket.emit("conversation:join", { conversationId: CONV_ID }, r)
      );
      const bobJoin = await new Promise((r) =>
        bobSocket.emit("conversation:join", { conversationId: CONV_ID }, r)
      );
      const charlieJoin = await new Promise((r) =>
        charlieSocket.emit("conversation:join", { conversationId: CONV_ID }, r)
      );

      expect(aliceJoin.ok).toBe(true);
      expect(bobJoin.ok).toBe(true);
      expect(charlieJoin.error.code).toBe("FORBIDDEN");

      // 4. Typing indicator reaches Bob
      const typingPromise = new Promise((r) =>
        bobSocket.once("typing:update", r)
      );
      aliceSocket.emit("typing:start", { conversationId: CONV_ID });
      const typingEvent = await typingPromise;
      expect(typingEvent.isTyping).toBe(true);
      expect(typingEvent.userId).toBe(ALICE_ID);

      // 5. Real-time message delivery to Bob; Charlie cannot send
      const messagePromise = new Promise((r) =>
        bobSocket.once("message:new", r)
      );
      const sendAck = await new Promise((r) =>
        aliceSocket.emit(
          "message:send",
          { conversationId: CONV_ID, body: "Hello in real time!" },
          r
        )
      );
      expect(sendAck.ok).toBe(true);

      const delivered = await messagePromise;
      expect(delivered.message.body).toBe("Hello in real time!");

      const charlieSendAck = await new Promise((r) =>
        charlieSocket.emit(
          "message:send",
          { conversationId: CONV_ID, body: "Sneaky message" },
          r
        )
      );
      expect(charlieSendAck.error.code).toBe("FORBIDDEN");
    } finally {
      unauthSocket?.disconnect();
      aliceSocket?.disconnect();
      bobSocket?.disconnect();
      charlieSocket?.disconnect();
      ioServer.close();
      await new Promise((resolve) => httpServer.close(resolve));
    }
  });
});
