# Authentication and profiles

## Run locally

Use the commands in the root README to install the locked dependencies and start both apps. For account features, set `MONGO_URI` and a high-entropy `JWT_SECRET` in `server/.env`. Keep `JWT_EXPIRES_IN=7d` or use an explicit time unit such as `1h`. The development health endpoint also works without MongoDB.

To generate a local secret, run `node -p "require('node:crypto').randomBytes(32).toString('hex')"` in your terminal and save the result in your ignored `server/.env` file.

## Contracts for teammates

- The `User` model uses MongoDB ObjectIds and unique indexes on normalized usernames and emails. The username is the lowercase profile handle. Public links use `/user/:username`.
- Import `requireAuth` and `optionalAuth` from `server/middleware/auth.js`. Both expose the same User document as `req.user`, with the ObjectId at `req.user._id` and its string representation at `req.user.id`. Express 5 forwards rejected middleware promises to the error handler.
- The AI branch's preliminary middleware already accepts the `sub` claim and exposes both ID aliases. During integration, keep the middleware from this branch and issue Member 1 tokens. Fixtures that previously signed only `id`, `_id`, or `userId` must sign a real User ObjectId in `sub` and provide an expiry. The `AppError` constructor matches the AI branch.
- Public users carry `_id`, `username`, `avatarUrl`, `bio`, and `createdAt`. Only authentication responses and the signed-in profile update include email. The standalone OpenAPI document is ready for the merged Swagger spec.
- Frontend routes use the existing Router and Query provider. Add screens under the `AppLayout` route in `client/src/App.jsx`, and wrap routes that require an account in `ProtectedRoute`. Use `useAuth` and the shared Axios instance. Mark a TanStack query with `meta: { public: true }` only when its data is independent of the signed-in account. Other queries and mutation entries are cleared when the account changes or ends.

## Profile activity

`GET /api/users/:username/posts` and `GET /api/users/:username/comments` return `{ available, items, nextCursor }`. Send the previous `nextCursor` with the same username and tab to get the next page. The order is descending by `createdAt` and then `_id`. The default limit is 20 and the maximum is 50.

The adapter reads the agreed `posts` and `comments` collections directly. It requires ObjectId `authorId` on both, `communityId` on posts and `postId` on comments. It returns active documents with a BSON Date `createdAt`, and comments require an active parent post with the planned relationships. It projects public activity fields. An absent or empty collection yields an empty list when there is no incompatible activity data. Collections containing only preliminary documents without the agreed relationships yield `available: false`.

The AI branch's preliminary `Post` model has no `authorId` or `communityId`. Once the post and comment branches are combined, use the owners' final models and preserve the relationships and status contract above. The profile adapter will then read the real records. If activity grows, coordinate compound indexes on `authorId, status, createdAt, _id` with the collection owners. Profile entries render as text until the post-detail UI is integrated.

## Session storage

The browser stores the Bearer token in `sessionStorage`, so the session survives a refresh in that tab. The Axios interceptor attaches it only to the configured API origin. A 401 on a request made with the current token clears the session. Login and registration requests omit it. A temporary connection failure during restoration offers a retry. Scripts running on the same origin can read session storage, so XSS can expose the token. Logout clears the browser's copy. A previously copied JWT remains valid until expiry.

## Tests

From `server`, run `npm run lint` and `npm test`. The regular suite uses Supertest, with model spies for focused tests. A separate integration suite exercises real writes, unique indexes, profile access and activity.

For the real MongoDB suite, run a disposable local MongoDB instance, then run these commands from `server` in PowerShell. Set the port to your disposable instance's port.

```powershell
$env:AUTH_TEST_MONGO_URI = 'mongodb://127.0.0.1:27017/'
npm.cmd test
Remove-Item Env:AUTH_TEST_MONGO_URI
```

The suite accepts a loopback URI with no database in its path. It creates a randomly named `cse343_auth_test_` database and drops only that database after the run. Use `npm run lint` and `npm run build` from `client`.
