export const ARCHITECTURE_NODES = [
  {
    id: "react",
    label: "React 18 SPA",
    subtitle: "Vite · Router · Query · Motion",
    position: [-2.6, 0.3, 0],
    color: "#5a9aa8",
    details:
      "Single-page client hosted on S3 + CloudFront. Uses TanStack Query for caching, Axios for JWT auth, and lazy-loaded Three.js + Motion for 3D UI layers.",
  },
  {
    id: "api",
    label: "Express API",
    subtitle: "Node.js · Zod · JWT · Socket.IO",
    position: [0, 0.3, 0],
    color: "#bb3a1d",
    details:
      "Layered REST & WebSocket server on EC2 behind Nginx HTTPS. Enforces Zod validation, JWT auth, per-user rate limits, and CORS restricted to the client origin.",
  },
  {
    id: "mongo",
    label: "MongoDB Atlas",
    subtitle: "Mongoose · Indexes · Transactions",
    position: [2.6, 0.9, -0.4],
    color: "#5f8d6b",
    details:
      "Stores users, communities, memberships, posts (with cached AI summaries), comments, votes, and real-time chat conversations/messages with compound and unique indexes.",
  },
  {
    id: "ai",
    label: "Anthropic Claude",
    subtitle: "Server-Side Post Summarization",
    position: [2.6, -0.8, 0.4],
    color: "#c88a4b",
    details:
      "Called only from the Express backend so API keys never reach the browser. Treats post text strictly as untrusted data, truncates long posts, and enforces timeouts.",
  },
];

export const ARCHITECTURE_EDGES = [
  { from: "react", to: "api", color: "#5a9aa8", speed: 0.45 },
  { from: "api", to: "mongo", color: "#5f8d6b", speed: 0.55 },
  { from: "api", to: "ai", color: "#c88a4b", speed: 0.38 },
];
