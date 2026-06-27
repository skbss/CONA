# Security Review — Moodreel Full-Stack Audit

Perform a comprehensive, line-by-line security audit of the entire Moodreel codebase.
Stack: **Flutter 3.x** (iOS/Android) + **Next.js 15** (web) + **Node.js/Express** (API backend).
This skill is designed to run from scratch on every invocation with no assumed prior state.

---

## Scope

Audit every file in the following paths:

**Backend** (`server/`):
- `server/index.ts` — Express app, routes, middleware wiring, process stability hooks
- `server/lib/cookies.ts` — centralized cookie options (`setSessionCookie` / `clearSessionCookie`)
- `server/db.ts` — MySQL connection pool config
- `server/middleware/auth.middleware.ts` — JWT verification
- `server/middleware/authorize.middleware.ts` — RBAC role check
- `server/middleware/validate.middleware.ts` — Zod validation wrapper
- `server/middleware/rateLimiter.ts` — all rate-limiter instances
- `server/controllers/*.ts` — all controllers
- `server/services/*.ts` — all services
- `server/repositories/*.ts` — all repositories
- `server/schema.sql` — database schema

**Flutter Mobile** (`lib/`):
- `lib/main.dart` — app entry point, router setup, process config
- `lib/services/auth_service.dart` — Google sign-in, token storage calls
- `lib/services/api_service.dart` — Dio setup, interceptors, base URL
- `lib/services/storage_service.dart` — secure storage wrapper
- `lib/router/` — GoRouter config, auth guards
- `lib/screens/auth/` — login/logout screens
- `lib/screens/group/` — group session screens
- `android/app/src/main/AndroidManifest.xml` — permissions, exported components
- `android/app/src/main/res/xml/network_security_config.xml` — cert pinning, cleartext
- `ios/Runner/Info.plist` — ATS config, permissions, URL schemes

**Next.js Web** (`web/` or `frontend/`):
- `middleware.ts` — session guard, route protection
- `app/` or `pages/` — page components, especially auth and group session pages
- `lib/auth.ts` or `lib/session.ts` — session management, cookie handling
- `lib/api.ts` — API client, interceptors
- `next.config.ts` — headers, rewrites, env exposure
- Any `*.tsx` files — scan for `dangerouslySetInnerHTML`

**Config / Root**:
- `.env.example` — placeholder values only, no real secrets
- `.gitignore` — must exclude all `.env*` variants
- `server/package.json`, `package.json` — dependency audit
- `pubspec.yaml` — Flutter dependency audit

---

## Audit Checklist

Work through every category. For each check, read the relevant file(s), find the exact line(s), and report PASS / FAIL / WARNING with file path and line number.

### 1. Authentication & JWT (Backend)

- [ ] **JWT secret hardcoded fallback** — Search for `|| '` or `|| "` near `JWT_SECRET`. Any fallback is CRITICAL.
  ```
  FAIL: const JWT_SECRET = process.env.JWT_SECRET || 'fallback';
  PASS: if (!process.env.JWT_SECRET) process.exit(1);
  ```
- [ ] **JWT algorithm pinned** — `jwt.verify()` and `jwt.sign()` must specify `{ algorithm: 'HS256' }` explicitly.
- [ ] **JWT expiry set** — `jwt.sign()` must include `expiresIn`. Missing = tokens never expire.
- [ ] **Refresh token rotation** — issuing a new access token must invalidate the old refresh token (single-use).
- [ ] **Google token verified server-side** — `OAuth2Client.verifyIdToken()` used; never `jwt.decode()` without verify.
- [ ] **Audience check** — `verifyIdToken` includes `audience: process.env.GOOGLE_CLIENT_ID`.
- [ ] **Token not echoed in response body** — No route sends the raw JWT alongside the Set-Cookie header.
- [ ] **Process stability hooks** — `uncaughtException` and `unhandledRejection` registered before all app logic in `server/index.ts`.

### 2. Cookie Security (Web)

- [ ] **Centralized cookie shape** — All `res.cookie()` calls go through `setSessionCookie()` in `server/lib/cookies.ts`. No inline cookie options at call sites.
- [ ] **httpOnly: true** — Verify in `setSessionCookie`.
- [ ] **secure: true** — Always set; must not be `NODE_ENV === 'production'` conditional.
- [ ] **sameSite: 'none'** — Required for cross-site `moodreel.com` ↔ `api.moodreel.com`. Verify this is intentional (see security standards §1).
- [ ] **domain: '.moodreel.com'** — Explicit domain in production. Missing domain = overly broad scope.
- [ ] **clearSessionCookie called on logout** — The logout route calls `clearSessionCookie` with identical attributes to `setSessionCookie`. Attribute mismatch = browser silently keeps stale cookie.

### 3. Flutter Token Storage

- [ ] **No SharedPreferences for tokens** — Grep `lib/` for `SharedPreferences`, `prefs.setString`, `prefs.getString`. Any use for auth tokens is CRITICAL.
- [ ] **flutter_secure_storage used** — Auth tokens written with `_storage.write(key: ..., value: ...)`.
- [ ] **encryptedSharedPreferences: true** — Android options in `flutter_secure_storage` initialization.
- [ ] **Keychain accessibility** — iOS accessibility not set to `always` (use `first_unlock_this_device`).
- [ ] **Logout clears all secure storage** — `deleteAll()` or explicit `delete(key: ...)` called on logout path.
- [ ] **No token in URL or log** — Grep `lib/` for `print(` near token variable names. Dart `print()` appears in logcat.

### 4. Flutter Router Auth Guards

- [ ] **GoRouter redirect on all private routes** — Every route under `/app/`, `/group/`, `/profile/` etc. has a `redirect` that checks auth state.
- [ ] **No UI-only auth gate** — Grep for `isLoggedIn ? Widget() : SizedBox()` as the sole protection on any screen. Route-level redirect must also exist.
- [ ] **Unauthenticated deep-link handling** — Deep link to `/group/:token` while logged out → redirects to login → returns to intended route after login.

### 5. Authorization & RBAC (Backend)

- [ ] **All admin routes double-protected** — Every route under `/api/admin/*` has both `authMiddleware` AND `authorize(['admin'])` or `authorize(['admin', 'moderator'])`.
- [ ] **No missing authorize() calls** — Grep `app.post('/api/admin`, `app.put('/api/admin`, `app.delete('/api/admin` — each must be followed by `authorize(`.
- [ ] **IDOR prevention** — Watchlist, rating, and group-session endpoints verify `req.user.id === resource.user_id` before mutating. DB-level filtering alone is not sufficient.
- [ ] **Role escalation blocked** — No endpoint allows a user to set their own `role`. Grep `updateUser` / any profile update body schema for `role` field acceptance.
- [ ] **Group host privileges** — Host-only actions (kick, close, tie-breaker) verify `session.host_id === req.user.id` server-side.
- [ ] **Guest session scope** — Guest tokens (no account) are scoped: they can only access the specific group session they joined; no other API endpoints accept them.

### 6. Input Validation

- [ ] **Zod on every POST/PUT/PATCH** — Every state-changing route calls `validate(SomeSchema)` middleware before the controller. List any route missing validation.
- [ ] **String length limits** — All `z.string()` fields have `.max()`.
- [ ] **Numeric bounds** — Score, sequence numbers, `page`, `limit`, `duration_minutes` have `.min()` and `.max()`.
- [ ] **Email normalization** — Zod schema uses `.toLowerCase().trim()` or equivalent before storage.
- [ ] **ORDER BY allowlist** — Any user-controlled sort parameter is validated against a string-literal allowlist before interpolation into SQL.
- [ ] **TMDB ingested data validated** — Strings from TMDB are capped, URLs validated for `https://` prefix + domain allowlist before storage.
- [ ] **Flutter form validation** — `TextField` widgets for search/group names have `maxLength` set (UX validation; server is authoritative).

### 7. SQL & Database

- [ ] **Parameterized queries only** — Grep `server/` for template literals in SQL: `` `SELECT ${``, `` `WHERE ${``, `` `ORDER BY ${`` (the last is only safe if validated against an allowlist — mark WARNING if found). Any string concatenation is CRITICAL.
- [ ] **No raw user input in ORDER BY / LIMIT** — These clauses cannot use `?` in mysql2. Confirm all usage is against an allowlist.
- [ ] **No credentials in db.ts** — `db.ts` reads all connection params from `process.env` only. No inline strings.
- [ ] **No SQL logged** — `console.log` / `log.info` calls do not include raw SQL text or parameter values.

### 8. Environment Variables & Secrets

- [ ] **Startup validation** — Server calls `process.exit(1)` when any required env var is missing. Verify for: `JWT_SECRET`, `MYSQL_*`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `TMDB_API_KEY`, `REDIS_URL`.
- [ ] **No secrets in source code** — Grep `server/` and `lib/` for `password:`, `secret:`, `apiKey:`, `token:` assigned to string literals (not `process.env` or env-read functions).
- [ ] **`.env` in `.gitignore`** — Check `.gitignore` for `.env`, `.env.local`, `.env.production`, `.env.*`.
- [ ] **No NEXT_PUBLIC_ secrets** — `NEXT_PUBLIC_*` vars are bundled into the browser. Verify TMDB_API_KEY, JWT_SECRET, DB credentials are NOT prefixed `NEXT_PUBLIC_`.
- [ ] **No secrets in Flutter binary** — Grep `lib/` for API keys, secrets assigned to Dart string literals. Flutter compiles to binary; obfuscation is not encryption.
- [ ] **No secrets in `pubspec.yaml`** — Check for any API keys in the Flutter dependencies config.

### 9. Network Security (Flutter)

- [ ] **HTTPS enforced in base URL** — `ApiService` Dio `BaseOptions.baseUrl` starts with `https://`. Check that debug/staging flags don't accidentally persist to production builds.
- [ ] **Certificate pinning configured** — `network_security_config.xml` present on Android with `<pin-set>` for `api.moodreel.com`. At least two pins (primary + backup).
- [ ] **ATS not disabled** — `Info.plist` does not contain `NSAllowsArbitraryLoads: true`.
- [ ] **cleartext traffic disabled on Android** — `network_security_config.xml` has `cleartextTrafficPermitted="false"` for the production domain. No fallback `cleartextTrafficPermitted="true"` on `<base-config>`.
- [ ] **Pinning disabled in debug** — Certificate pinning is gated by build flavor or `kDebugMode`. Confirm it does NOT run in debug builds (blocks development tooling).

### 10. Android Manifest & iOS Plist

- [ ] **android:allowBackup="false"** — `AndroidManifest.xml` has this attribute on `<application>`. Missing = ADB backup can extract secure storage.
- [ ] **android:debuggable not "true" in release** — Must not appear or must be `false` in the release manifest.
- [ ] **No unintended exported components** — All `<activity>`, `<receiver>`, `<service>` in `AndroidManifest.xml` have `android:exported="false"` unless specifically required (only `FlutterActivity` for main entry and the OAuth redirect activity should be exported).
- [ ] **iOS permissions declared with purpose strings** — Any `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`, `NSLocationWhenInUseUsageDescription` etc. must be present with a meaningful string. No blanket permissions for unused features.
- [ ] **iOS URL scheme registered** — `moodreel://` scheme registered under `CFBundleURLTypes` for OAuth redirect. Verify it doesn't conflict with other apps (custom scheme hijacking).
- [ ] **Universal Links configured** — `apple-app-site-association` file served from `moodreel.com` for `applinks:moodreel.com` to prevent custom-scheme phishing on iOS 13+.

### 11. Deep Link & OAuth Redirect Security

- [ ] **OAuth redirect URI exact match** — Registered redirect URI in Google Cloud Console matches exactly what `google_sign_in` sends. No wildcard paths.
- [ ] **Incoming deep-link params validated** — Group session token from deep link is validated against DB (exists, not expired, not full) before any state change.
- [ ] **No tokens in deep-link URL** — Group invites carry only an opaque session ID, not a token that grants broader access.
- [ ] **OTT deep-link URL allowlist** — Before `launchUrl()`, verify the URL starts with an allowlisted scheme (`netflix://`, `primevideo://`, `hotstar://`, `https://`). Reject anything else.

### 12. CORS Configuration

- [ ] **Origin allowlist enforced** — CORS callback does not return `callback(null, true)` for unrecognized origins.
- [ ] **No-origin requests blocked in production** — `if (!origin)` branch returns an error when `NODE_ENV === 'production'`.
- [ ] **credentials: true never with origin: '*'** — Grep for both in the same CORS config. Any occurrence is CRITICAL.
- [ ] **Dev localhost not in production** — `localhost:3000` only appears in CORS list when `NODE_ENV !== 'production'`.

### 13. Security Headers (Helmet.js)

- [ ] **Helmet is first middleware** — `app.use(helmet(...))` is registered before all routes and other middleware in `server/index.ts`.
- [ ] **CSP directives present** — `contentSecurityPolicy.directives` includes: `defaultSrc`, `scriptSrc`, `styleSrc`, `imgSrc`, `connectSrc`, `objectSrc: ["'none'"]`, `frameAncestors: ["'none'"]`.
- [ ] **TMDB image domain in imgSrc** — `https://image.tmdb.org` present in `imgSrc` (required for poster images). Verify no `*` wildcard.
- [ ] **crossOriginResourcePolicy** — Must not be `cross-origin` unless specifically required for public assets. Prefer `same-site`.
- [ ] **referrerPolicy: strict-origin-when-cross-origin** — Prevents auth tokens leaking in `Referer` headers to OTT deep-link targets.
- [ ] **X-Frame-Options not overridden** — Helmet defaults to `SAMEORIGIN`. Grep for explicit override loosening it.

### 14. Rate Limiting

- [ ] **Auth endpoints rate-limited** — `/api/auth/*` has dedicated limiter (≤10 req/15min per IP, `skipSuccessfulRequests: true`).
- [ ] **Global limiter not too permissive** — Global limiter ≤60 req/min. Verify it is registered before all routes.
- [ ] **Group session creation rate-limited** — `POST /api/groups` has ≤5 req/hour per user.
- [ ] **Recommendation endpoint rate-limited** — `/api/recommendations/*` has per-user limiter.
- [ ] **Redis store used** — Rate limiters use Redis store, not in-memory store. In-memory store resets on server restart and doesn't work across multiple instances.
- [ ] **Scanner path middleware** — Middleware blocking `.env`, `.php`, `wp-admin`, `phpinfo`, `.git/`, `xmlrpc`, `/etc/passwd`, `/proc/` is registered before Helmet/CORS and returns 404 with a WARN log.

### 15. Group Session Security (Phase 2)

- [ ] **Session tokens are UUID v4** — `POST /api/groups` uses `crypto.randomUUID()`, not `Date.now()` or sequential IDs.
- [ ] **One-vote-per-member enforced at DB level** — `session_votes` table has a unique constraint on `(session_id, user_id, round)`.
- [ ] **Host privileges verified server-side** — Kick, close, and tie-breaker endpoints verify `session.host_id === req.user.id` in the repository/service layer.
- [ ] **Guest token scope** — Guest JWTs have a `scope: 'group_session'` claim and are rejected by `authMiddleware` on all non-group endpoints.
- [ ] **Session expiry** — Group sessions have a TTL (e.g., 48h after creation). Expired sessions return 404, not stale data.

### 16. Error Handling & Information Disclosure

- [ ] **Global error middleware registered** — `(err, req, res, next)` handler registered last in `server/index.ts`.
- [ ] **No stack traces in responses** — Grep `server/` for `err.stack`, `error.stack` inside `res.json(` or `res.send(`.
- [ ] **No internal paths in error messages** — Error messages don't reveal file-system paths, SQL text, or module names.
- [ ] **Consistent error shape** — All error responses use `{ error: 'string' }` only.
- [ ] **Flutter error boundaries** — `FlutterError.onError` and `PlatformDispatcher.instance.onError` are set in `main.dart` to log to crash reporter (not print to console in release).

### 17. Logging & Audit Trail

- [ ] **Structured logger used** — `console.log` not present in any `server/` file outside of test code. Grep: `console\.log` in `server/src/`.
- [ ] **No sensitive data in logs** — Grep for `log.*token`, `log.*password`, `log.*secret`, `log.*stack`. None should appear in non-debug paths.
- [ ] **Auth failures logged** — Failed `jwt.verify()` and failed Google token verification produce WARN log with: timestamp, IP, reason (not token value).
- [ ] **Admin actions logged** — Content create/delete/publish, user role change produce INFO audit log entries.
- [ ] **Group session events logged** — Session create, join, vote round complete, close, tie-breaker invoked all logged with userId and sessionId.
- [ ] **No token values in logs** — Token strings, even `token.substring(0, 8)` prefixes, must not be logged.
- [ ] **Flutter: no print() in release** — `dart analyze` should flag or ProGuard rules should strip `print()` calls. `debugPrint()` is acceptable (no-ops in release).

### 18. Next.js 15 (App Router) Security

#### 18a. Server / Client Boundary

- [ ] **`server-only` guard on DB and secrets modules** — Grep `web/lib/` (or equivalent) for `import 'server-only'` in every file that imports `process.env` secrets, the DB pool, or backend-only utilities. Any missing guard is HIGH (accidental client bundle inclusion).
- [ ] **No server imports in Client Components** — Grep all `'use client'` files for imports from `@/lib/db`, `@/lib/tmdb`, or any module containing `process.env` secrets. Any such import is CRITICAL.
- [ ] **Bundle analyzer run** — Verify `ANALYZE=true next build` output (or equivalent) has been reviewed. No server modules in the client bundle.

#### 18b. Server Actions

- [ ] **Auth check inside every Server Action** — Grep all `'use server'` files for `getServerSession()` (or equivalent auth check) called before any business logic. A Server Action without an auth check is equivalent to an unprotected API endpoint — CRITICAL.
- [ ] **Zod validation inside every Server Action** — Every action that accepts arguments must call `Schema.safeParse()` before use. Missing validation = same risk as an unvalidated POST endpoint.
- [ ] **No sensitive data returned from actions** — Actions return only what the UI needs. Grep action return statements for fields like `password`, `token`, `secret`, `role` that shouldn't reach the client.
- [ ] **`allowedOrigins` not set to `'*'`** — Check `next.config.ts` `experimental.serverActions.allowedOrigins`. A wildcard disables Next.js's built-in CSRF protection for Server Actions — CRITICAL.
- [ ] **Rate limiting applied to expensive actions** — Recommendation generation, group session creation, and any write action that touches the DB must check a rate limiter before executing.

#### 18c. Route Handlers (`app/api/`)

- [ ] **Auth check in every protected Route Handler** — Read all `app/api/**/route.ts` files. Every `GET/POST/PUT/DELETE` handler for a protected resource must call the auth-check function before any logic.
- [ ] **Input validation in every Route Handler** — Query params, path params, and request bodies must be Zod-validated. Verify no raw `req.nextUrl.searchParams.get()` is passed directly to DB queries.
- [ ] **No `export const runtime = 'edge'` without review** — Edge runtime strips Node.js APIs. Verify any edge route doesn't attempt to use `mysql2`, `crypto` Node builtins, or `server-only` modules.

#### 18d. `next.config.ts` Security

- [ ] **Security headers set in `headers()` function** — Verify `next.config.ts` exports a `headers()` async function returning at minimum: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security` with preload.
- [ ] **CSP uses nonces, not `'unsafe-inline'`** — Verify `script-src` in CSP uses `'nonce-${nonce}'` pattern (generated in `middleware.ts`) rather than `'unsafe-inline'`. `'unsafe-inline'` without nonces is HIGH.
- [ ] **`remotePatterns` allowlist present** — `next.config.ts` `images.remotePatterns` is defined. Grep for `hostname: '**'` or `hostname: '*'` — any wildcard is HIGH (open image proxy). Allowed: `image.tmdb.org`, `img.omdbapi.com`, and confirmed OTT CDN hostnames only.
- [ ] **No `domains` array** — `images.domains` is deprecated and less secure than `remotePatterns`. Flag if present.
- [ ] **`NEXT_PUBLIC_*` vars contain no secrets** — Grep `next.config.ts` `env:` block and all source files for `NEXT_PUBLIC_TMDB_API_KEY`, `NEXT_PUBLIC_JWT`, `NEXT_PUBLIC_DB`, `NEXT_PUBLIC_SECRET`. Any match is CRITICAL.

#### 18e. Middleware

- [ ] **Matcher is explicit** — `middleware.ts` `config.matcher` explicitly lists `/app/:path*` and `/api/:path*`. Verify no auth-required route is accidentally excluded by an overly broad static-file exclusion pattern.
- [ ] **Nonce generated per request** — `middleware.ts` calls `crypto.randomBytes(16).toString('base64')` per request and sets it on the response `Content-Security-Policy` header and a `x-nonce` response header (picked up by Root Layout).
- [ ] **No-auth routes are intentional** — List all routes NOT covered by the middleware matcher. Verify each is intentionally public (title detail pages, landing, invite accept page before login).

#### 18f. Environment Variables

- [ ] **API URL enforces HTTPS** — `NEXT_PUBLIC_API_URL` starts with `https://`. Check where it is consumed; verify no HTTP fallback in dev that leaks into staging.
- [ ] **`NEXTAUTH_SECRET` (if using NextAuth.js) meets entropy requirement** — Min 32 chars, cryptographically random. Not a dictionary word.
- [ ] **`NEXTAUTH_URL` is set in production** — Missing `NEXTAUTH_URL` causes NextAuth.js to fall back to `http://localhost`, breaking OAuth redirects silently.

#### 18g. XSS & Client-Side Safety

- [ ] **`dangerouslySetInnerHTML` usage** — Grep all `.tsx` / `.jsx` for `dangerouslySetInnerHTML`. Any usage must be wrapped in `DOMPurify.sanitize()`. Unsanitized usage is HIGH.
- [ ] **Open redirect prevention** — Any `router.push()`, `redirect()`, or `window.location` using a `callbackUrl`, `returnTo`, or `next` query param must validate the destination is same-origin. Grep for these patterns.
- [ ] **No token in localStorage or sessionStorage** — Grep `localStorage.setItem` and `sessionStorage.setItem` for keys containing `token`, `session`, `jwt`, `auth`.

#### 18h. Open Graph / Metadata Leakage

- [ ] **Private pages return generic OG tags** — Read `generateMetadata` in any `/app/app/**` route (authenticated pages). Verify it does not expose user names, group session details, or watchlist data in `<meta>` tags.
- [ ] **Group session invite page is gated** — The `/invite/[token]` page (or equivalent) uses `generateMetadata` that reveals only: app name + "You've been invited." — not the session title or participant names before the user authenticates.

### 19. OTT & External API Security

- [ ] **TMDB API key server-side only** — TMDB API key never appears in Flutter code or `NEXT_PUBLIC_*` vars. All TMDB calls go through the backend.
- [ ] **TMDB attribution compliance** — TMDB ToS requires attribution on any UI displaying their data. Verify attribution text/logo is present on title pages.
- [ ] **Availability data validated** — Streaming availability API responses are schema-validated (Zod) before being stored or returned to clients.
- [ ] **OTT URL allowlist enforced** — Server-side OTT URL builder only produces URLs for allowlisted domains (netflix.com, primevideo.com, hotstar.com, etc.). No user-supplied OTT URL is trusted.

### 20. Flutter Code Security

- [ ] **No eval() / dart:mirrors in release** — Grep `lib/` for `eval`, `dart:mirrors`, `reflectable`. These indicate dynamic code execution.
- [ ] **No hardcoded credentials** — Grep `lib/` for string literals matching patterns: `password`, `secret`, `apiKey`, `Bearer `, `sk-`, `pk-`.
- [ ] **Release build obfuscated** — `build.gradle` / `Makefile` / CI config includes `--obfuscate --split-debug-info=...` flags for release builds.
- [ ] **ProGuard / R8 not disabled** — `android/app/build.gradle` does not set `minifyEnabled false` for the release build type.
- [ ] **No debug flags in release** — Grep `lib/` for `kDebugMode` gating behavior that should also be off in release (e.g., HTTP logging, verbose errors).
- [ ] **Jailbreak/root detection present** — `flutter_jailbreak_detection` (or equivalent) is initialized at app start. Used for analytics flagging, not hard blocking.

### 21. Dependencies & Supply Chain

- [ ] **npm audit clean (server)** — Run `npm audit --audit-level=high` in `server/`. Report any high/critical advisories.
- [ ] **npm audit clean (web)** — Run `npm audit --audit-level=high` in web frontend directory.
- [ ] **Flutter pub audit** — Run `dart pub audit` in project root. Report any known vulnerabilities.
- [ ] **No pinned `*` or `>=` ranges** — Check `package.json` and `pubspec.yaml` for insecure version ranges on: `jsonwebtoken`, `helmet`, `express`, `dio`, `flutter_secure_storage`, `google_sign_in`.
- [ ] **No eval() or Function() constructor** — Grep `server/` and `lib/` for `eval(`, `new Function(`.
- [ ] **No child_process.exec with user input** — Grep `server/` for `exec(`, `spawn(` with template literals or string concatenation.
- [ ] **Renovate or Dependabot configured** — Check `.github/dependabot.yml` or `renovate.json` is present and covers both npm and pub ecosystems.

---

## How to Run This Audit

1. **Read files in parallel** — Use the Explore subagent or parallel Read calls to ingest all files at once.
2. **Grep for patterns** — Key greps to run:
   - `grep -r "localStorage.setItem\|sessionStorage.setItem" lib/ frontend/`
   - `grep -r "SharedPreferences" lib/` (flag any auth-token usage)
   - `grep -r "console\.log" server/src/`
   - `grep -r "dangerouslySetInnerHTML" frontend/`
   - `grep -rE "\`(SELECT|INSERT|UPDATE|DELETE)[^\`]*\$\{" server/`
   - `grep -r "allowBackup" android/app/src/main/AndroidManifest.xml`
   - `grep -r "NSAllowsArbitraryLoads" ios/Runner/Info.plist`
   - `grep -r "NEXT_PUBLIC_.*SECRET\|NEXT_PUBLIC_.*KEY\|NEXT_PUBLIC_.*PASSWORD" .`
   - `grep -rE "eval\(|new Function\(" server/ lib/`
3. **Run dependency audits:**
   - `cd server && npm audit --audit-level=high`
   - `cd frontend && npm audit --audit-level=high` (if Next.js is separate)
   - `dart pub audit`
4. **For each checklist item** — Report exact file path, line number, vulnerable line, severity, and a one-line remediation.

---

## Output Format

```
## Security Audit Report — Moodreel
Date: <today>
Auditor: <name or "automated">

### CRITICAL (must fix before any production deploy)
- [FAIL] lib/services/auth_service.dart:34 — token written to SharedPreferences instead of flutter_secure_storage
  Fix: Replace with _secureStorage.write(key: 'access_token', value: token)

### HIGH
- [FAIL] server/middleware/rateLimiter.ts:12 — global limiter uses in-memory store; resets on restart, ineffective across instances
  Fix: Replace with RedisStore from rate-limit-redis.

### MEDIUM
- [WARN] ios/Runner/Info.plist — NSAllowsArbitraryLoads not present (ATS defaults on) — verify third-party SDKs don't add exceptions
  Fix: Explicitly set NSAllowsArbitraryLoads: false and audit any per-domain exemptions added by SDKs.

### LOW / BEST PRACTICE
- [WARN] lib/screens/search_screen.dart:88 — TextField has no maxLength; relies on server validation only
  Fix: Add maxLength: 200 to the TextField for UX consistency (server remains authoritative).

### PASS (no issues found)
- [PASS] JWT algorithm pinned to HS256 in sign() and verify()
- [PASS] flutter_secure_storage used for token storage with encryptedSharedPreferences: true
- [PASS] CORS allowlist enforced; no-origin blocked in production
- [PASS] Parameterized queries only; no SQL concatenation found
- [PASS] Android: allowBackup="false" set in AndroidManifest.xml
- [PASS] OTT deep-link URLs validated against scheme allowlist before launchUrl()

### npm/pub audit results
server/:     X critical, Y high, Z moderate
frontend/:   X critical, Y high, Z moderate
Flutter pub: X critical, Y high, Z moderate

### Summary
Total issues: N critical, N high, N medium, N low
Blocking production: YES / NO
```

Every FAIL must include the exact file:line and a one-line fix. Do not omit any check — mark it PASS if no issue found.

---

## Rules for This Skill

- **Never skip a check** — if a file doesn't exist or can't be read, report that as a finding ("file not found — check is pending implementation").
- **Never assume** — read the actual code, do not rely on documentation claims.
- **Be precise** — every finding needs a file path and line number.
- **No false positives** — only report what you can verify in source code.
- **Re-run fully each time** — treat every invocation as the first run.
- **Flutter ≠ React** — do not apply React-specific checks (e.g., `useEffect` token storage) to Flutter code. Use the Flutter-specific checks in this document.
