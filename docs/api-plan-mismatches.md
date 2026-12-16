# API Code vs. Technical Plan Mismatches

This list compares the **Technical Plan PDF** (`Reddit_Clone_Project_Report.pdf`, Section 6) against the actual routes implemented on `develop` / `feature/ai-post-summary`.

## 1. Implemented Endpoints Not Listed in the Plan Table
- `GET /api/health` — service health check (`{ status, message }`).
- `GET /api/users/:username/posts` — cursor-paginated active posts by a user (`{ available, items, nextCursor }`), added by Member 1.
- `GET /api/users/:username/comments` — cursor-paginated active comments by a user (`{ available, items, nextCursor }`), added by Member 1.
- `GET /api/docs` and `GET /api/docs.json` — Swagger UI and raw OpenAPI 3 JSON spec.

## 2. Request / Response Shape Differences
- `POST /api/auth/login` uses `identifier` (accepts either username or email) rather than `email`.
- `POST /api/communities` returns `{ community: { ... } }` with `201`, and `POST`/`DELETE /api/communities/:name/join` return `{ communityId, name, memberCount, isMember }`.
- `server/app.js` global error handler masks any `status >= 500` error as `SERVER_ERROR` / `"Internal server error"`. `postSummary.controller.js` handles `AppError` directly so AI-specific 5xx errors (`502 AI_PROVIDER_ERROR`, `503 AI_UNAVAILABLE`, `504 AI_TIMEOUT`) return friendly messages.

## 3. Planned Endpoints Not Yet Merged to `develop` / `main`
- **Posts & Feed (Member 3)**: `POST /api/communities/:name/posts` exists only on `origin/feature/posts-feed`; `GET /api/communities/:name/posts`, `GET /api/feed`, `GET /api/posts/:id`, `PATCH /api/posts/:id`, and `DELETE /api/posts/:id` are not yet implemented.
- **Comments (Member 4)**: `GET /api/posts/:id/comments`, `POST /api/posts/:id/comments`, `PATCH /api/comments/:id`, and `DELETE /api/comments/:id` are not yet implemented (`origin/feature/comments` is at initial commit).
- **Voting & Search (Member 5)**: `PUT /api/posts/:id/vote` and `GET /api/search?q=&type=` are not yet implemented (`origin/feature/voting-search` is at initial commit).
