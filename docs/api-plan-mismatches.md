# API documentation ownership and integration notes

The consolidated `docs/openapi.yaml` and `docs/postman_collection.json` are generated from the current team endpoint fragments plus Member 6's AI summary endpoint. They include authentication, profiles, communities, posts/feed, comments, voting, search, and AI summary routes.

## Ownership boundary

- Member 4 owns the `Post` model and real post/feed endpoints. This PR uses that model and does not redefine it.
- Member 6 owns the AI summary endpoint, cache invalidation integration, summary UI, AI-specific tests, ERD updates, and the combined documentation pass.
- The profile activity implementation, Markdown rendering, feed/community/search pages, comments, voting, and their existing tests remain from the latest team branch.

## AI integration contract

`POST /api/posts/:id/summary` requires authentication. Successful summaries are cached in `Post.summary`; concurrent requests for one post are deduplicated. Member 4's successful post update path calls `clearPostSummary(id)` so edits cannot leave stale summaries visible. The single-post endpoint returns `summary`; feed and community list queries may continue to omit it for payload size.

## Environment compatibility

The service preserves the team's `ANTHROPIC_API_KEY` variable and also accepts `AI_API_KEY`. `AI_MODEL`, `AI_TIMEOUT_MS`, `AI_RATE_LIMIT_MAX`, and `AI_RATE_LIMIT_WINDOW_MS` are documented in `server/.env.example`.
