const fs = require("fs");
const path = require("path");

// Load real Mongoose models so the ERD stays in sync with schemas & indexes
const User = require("../models/User");
const Community = require("../models/Community");
const Membership = require("../models/Membership");
const RegisteredPost = require("../models/Post");
const mongoose = require("mongoose");
const Post = mongoose.models.Post || RegisteredPost;

const REAL_MODELS = [
  { name: "USERS", model: User, note: "Implemented (Member 1)" },
  { name: "COMMUNITIES", model: Community, note: "Implemented (Member 2)" },
  { name: "MEMBERSHIPS", model: Membership, note: "Implemented (Member 2)" },
  ...(Post
    ? [{ name: "POSTS", model: Post, note: "Implemented (Member 4 posts/feed + Member 6 summary)" }]
    : []),
];

function mapType(schemaType) {
  if (!schemaType) return "Mixed";
  if (schemaType.instance === "ObjectId") return "ObjectId";
  if (schemaType.instance === "String") return "String";
  if (schemaType.instance === "Number") return "Number";
  if (schemaType.instance === "Date") return "Date";
  if (schemaType.instance === "Boolean") return "Boolean";
  if (schemaType.instance === "Array") return "Array";
  return schemaType.instance || "Mixed";
}

function formatEntityFromModel(entityName, model) {
  const schema = model.schema;
  const lines = [`    ${entityName} {`];
  const uniquePaths = new Set();

  for (const [fields, opts] of schema.indexes()) {
    const keys = Object.keys(fields);
    if (opts?.unique && keys.length === 1) {
      uniquePaths.add(keys[0]);
    }
  }

  for (const [fieldName, schemaType] of Object.entries(schema.paths)) {
    if (fieldName === "__v") continue;
    const typeName = mapType(schemaType);
    const keyTag =
      fieldName === "_id"
        ? " PK"
        : schemaType.options?.ref
          ? " FK"
          : schemaType.options?.unique || uniquePaths.has(fieldName)
            ? " UK"
            : "";
    const comment = schemaType.options?.ref
      ? ` "ref: ${schemaType.options.ref}"`
      : "";
    lines.push(`        ${typeName} ${fieldName.replace(/\./g, "_")}${keyTag}${comment}`);
  }

  lines.push("    }");
  return lines.join("\n");
}

function formatIndexesTable() {
  const rows = [];
  for (const { name, model, note } of REAL_MODELS) {
    const idxList = [];
    for (const [p, st] of Object.entries(model.schema.paths)) {
      if (st.options?.unique) idxList.push(`unique(${p})`);
    }
    for (const [fields, opts] of model.schema.indexes()) {
      const desc = Object.entries(fields)
        .map(([k, v]) => `${k}:${v}`)
        .join(", ");
      idxList.push(opts?.unique ? `unique(${desc})` : `(${desc})`);
    }
    rows.push(`| \`${name.toLowerCase()}\` | ${note} | ${idxList.join("; ") || "_id"} |`);
  }
  rows.push(
    "| `comments` | Planned (Member 3, unmerged) | `(postId, createdAt)`; `(parentId)` |"
  );
  rows.push(
    "| `votes` | Planned (Member 5, unmerged) | `unique(userId, postId)`; `(postId)` |"
  );
  rows.push(
    "| `conversations` | Out of scope for this PR | `unique(participantKey)`; `(participants, lastMessageAt:-1)` |"
  );
  rows.push(
    "| `messages` | Out of scope for this PR | `(conversationId, createdAt:-1, _id:-1)`; `(conversationId, readBy)` |"
  );
  return rows.join("\n");
}

function buildMermaidErd() {
  const realEntities = REAL_MODELS.map(({ name, model }) =>
    formatEntityFromModel(name, model)
  ).join("\n\n");

  return `erDiagram
${realEntities}

    COMMENTS_PLANNED {
        ObjectId _id PK
        ObjectId postId FK "ref: Post"
        ObjectId authorId FK "ref: User"
        ObjectId parentId FK "nullable, self-ref"
        String body
        String status "active | removed | deleted"
        Date createdAt
        Date updatedAt
    }

    VOTES_PLANNED {
        ObjectId _id PK
        ObjectId userId FK "ref: User"
        ObjectId postId FK "ref: Post"
        Number value "+1 | -1"
        Date createdAt
    }


    USERS ||--o{ COMMUNITIES : "creates (creatorId)"
    USERS ||--o{ MEMBERSHIPS : "joins"
    COMMUNITIES ||--o{ MEMBERSHIPS : "has members"
    USERS ||--o{ POSTS : "authors"
    COMMUNITIES ||--o{ POSTS : "contains"
    POSTS ||--o{ COMMENTS_PLANNED : "has comments"
    USERS ||--o{ COMMENTS_PLANNED : "writes"
    COMMENTS_PLANNED ||--o{ COMMENTS_PLANNED : "replies to (parentId)"
    USERS ||--o{ VOTES_PLANNED : "casts"
    POSTS ||--o{ VOTES_PLANNED : "receives"
`;
}

const mmd = buildMermaidErd();
const docsDir = path.resolve(__dirname, "../../docs");
fs.writeFileSync(path.join(docsDir, "erd.mmd"), mmd);

const md = `# Database Schema (ERD)

Generated from the Mongoose models in \`server/models/\` (\`User\`, \`Community\`, \`Membership\`, \`Post\`), plus planned collections from the Technical Plan (\`comments\`, \`votes\`) and planned collections (\`conversations\`, \`messages\`).

\`\`\`mermaid
${mmd}\`\`\`

## Collections and Indexes

| Collection | Status | Indexes |
| --- | --- | --- |
${formatIndexesTable()}
`;

fs.writeFileSync(path.join(docsDir, "erd.md"), md);
console.log("Generated docs/erd.mmd and docs/erd.md");
