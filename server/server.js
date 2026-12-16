require("dotenv").config();

const http = require("http");
const app = require("./app");
const connectDB = require("./config/db");
const { validateEnv } = require("./config/env");
const { attachChatSocket } = require("./socket/chatSocket");
const User = require("./models/User");

async function startServer() {
  try {
    const env = validateEnv(process.env);

    if (env.MONGO_URI) {
      await connectDB();
      await User.init();
    } else {
      console.warn("Running without MongoDB");
    }

    if (!env.AI_API_KEY) {
      console.warn(
        "AI_API_KEY is not set; POST /api/posts/:id/summary will return 503"
      );
    }

    const httpServer = http.createServer(app);
    attachChatSocket(httpServer);

    httpServer.listen(env.PORT, () => {
      console.log(`Server running at http://localhost:${env.PORT}`);
    });
  } catch (error) {
    console.error("Startup failed:", error.message);
    process.exit(1);
  }
}

startServer();
