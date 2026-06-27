# Moodreel Security Standards — Flutter + Node.js Platform

This document defines mandatory security and architectural standards for the Moodreel platform.
Stack: **Flutter 3.x** (iOS/Android) + **Next.js 15** (web) + **Node.js/Express** (API backend).
All new features and refactors must adhere to these rules. "Mobile" means Flutter unless noted.

---

## 1. Authentication & Session Management

### Google OAuth 2.0 Flow

- **Mobile (Flutter):** Use `google_sign_in` package. The Flutter app receives a Google ID token; it MUST be sent to the backend for server-side verification — never trust the frontend payload directly.
- **Web (Next.js):** Use server-side OAuth redirect flow (not the JS SDK pop-up) so the authorization code never touches client JS.
- **Backend:** Verify Google ID tokens using `google-auth-library` `OAuth2Client.verifyIdToken()` with `audience: process.env.GOOGLE_CLIENT_ID`. Never decode without verification.

### JWT / Session Issuance

After Google token verification, the backend issues an internal session JWT:

- **Secret:** loaded from `process.env.JWT_SECRET` only. No hardcoded fallback. Server exits on startup if missing.
- **Algorithm:** `HS256` pinned explicitly in both `sign()` and `verify()` calls. Never rely on implicit defaults.
- **Expiry:** `expiresIn: '15m'` (access) + `expiresIn: '7d'` (refresh). Tokens without `expiresIn` are forbidden.
- **Rotation:** refresh tokens are single-use; issuing a new access token must rotate the refresh token.

### Session Storage by Platform

| Platform | Storage | Why |
|---|---|---|
| Mobile (Flutter) | `flutter_secure_storage` | AES-encrypted, backed by Keystore (Android) / Keychain (iOS) |
| Web (Next.js) | HttpOnly + Secure cookie | JS cannot read it; immune to XSS token theft |
| Never | `localStorage`, `sessionStorage`, Dart `SharedPreferences` | Plain-text on disk; accessible to any JS/Dart code |

### Cookie Shape (Web Only)

Cookie options are centralized in `server/lib/cookies.ts` (`setSessionCookie` / `clearSessionCookie`). Never inline cookie options at a call site — every `set` must have a matching `clear` with identical attributes.

```typescript
{
  httpOnly: true,
  secure: true,           // always; served only over HTTPS
  sameSite: 'none',       // required: frontend (moodreel.com) ↔ API (api.moodreel.com) are cross-site
  domain: '.moodreel.com',// explicit domain; no subdomain scope creep
  path: '/',
  maxAge: 15 * 60         // 15 minutes (access token lifetime)
}
```

`sameSite: 'none'` CSRF exposure is mitigated by: strict CORS allowlist + `Secure` flag + `HttpOnly` + per-route `authMiddleware` — not by `sameSite` alone.

### Flutter Token Handling

```dart
// CORRECT — write to secure storage
await _secureStorage.write(key: 'access_token', value: token);

// WRONG — never do this
SharedPreferences prefs = await SharedPreferences.getInstance();
prefs.setString('token', token);  // plain-text on disk

// WRONG — never store in memory-only global state that persists across app restarts
// (forces re-auth on cold start; prefer secure storage + short-lived tokens)
```

### Protected Routes

- **Flutter:** Use `GoRouter` with a `redirect` callback that checks `AuthNotifier` state. Any route requiring auth must have `redirect: (ctx, state) => authState.isLoggedIn ? null : '/login'`.
- **Next.js:** Use a `middleware.ts` at the app root that checks the session cookie and redirects unauthenticated users away from `/app/*` routes.
- **Never** rely solely on UI hiding (e.g., `isLoggedIn ? Widget() : SizedBox()`). The redirect must happen at the router level.

### Unauthorized Handling

- **Flutter:** Dio interceptor catches `401` responses → clears secure storage → navigates to `/login`. No other code path should handle `401`.
- **Next.js:** Axios/fetch interceptor or Next.js middleware catches `401` → clears cookie via `document.cookie` expiry → redirects.

---

## 2. Next.js 15 (App Router) Security

### Server / Client Boundary — The Most Dangerous Misconfiguration in App Router

The App Router's `'use server'` / `'use client'` boundary is the most common source of accidental secret exposure. A single bad import can bundle a DB connection, API key, or internal utility into the client JavaScript bundle.

**Rules:**
- Any module that imports `process.env` secrets, the database pool, or backend-only logic must start with `import 'server-only'` from the `server-only` package. This causes a build-time error if the module is accidentally imported into a Client Component.
- Never `import db from '@/lib/db'` in a Client Component or in any file that doesn't have `'use server'` / `'server-only'` guard.
- Next.js's bundle analyzer (`ANALYZE=true next build`) must be run before every production release to verify no server modules appear in the client bundle.

```typescript
// lib/db.ts — MUST start with this
import 'server-only';
import { createPool } from 'mysql2/promise';
// ...

// lib/tmdb.ts — server-only TMDB client
import 'server-only';
// TMDB_API_KEY never reaches the browser
```

### Server Actions Security

Server Actions (`'use server'` functions) are HTTP endpoints exposed by Next.js. They have the same attack surface as Express routes and need the same protections.

- **Auth check inside every action** — never rely on the page that renders the form being protected. Actions can be called directly.
  ```typescript
  'use server';
  export async function addToWatchlist(titleId: string) {
    const session = await getServerSession();         // verify auth first
    if (!session) throw new Error('Unauthorized');
    const parsed = AddToWatchlistSchema.safeParse({ titleId }); // then validate
    if (!parsed.success) throw new Error('Invalid input');
    // ... business logic
  }
  ```
- **Zod validation inside every action** — actions receive raw form data or arguments from the client; validate before use.
- **Rate limiting** — wrap expensive actions (recommendation generation, group session create) with a server-side rate-limiter check against the session user ID.
- **Never return sensitive data** — action return values are serialized and sent to the browser. Return only what the UI needs.
- **CSRF protection** — Next.js 15 provides built-in CSRF protection for Server Actions via the `Origin` header check (same-origin enforcement). Do NOT disable this by setting `experimental.serverActions.allowedOrigins` to `'*'`. If cross-origin actions are needed, add only the specific trusted origin.

### Route Handlers (`app/api/`)

Route Handlers are Next.js 15's replacement for `pages/api/`. They have no middleware chain by default — every security concern must be applied explicitly inside the handler.

```typescript
// app/api/recommendations/route.ts
import { NextRequest, NextResponse } from 'next/server';
import 'server-only';

export async function GET(req: NextRequest) {
  // 1. Auth
  const session = await getServerSession(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  // 2. Rate limit
  const limited = await checkRateLimit(session.userId, 'recommendations', 30, 60);
  if (limited) return NextResponse.json({ error: 'Too Many Requests' }, { status: 429 });
  // 3. Validate query params
  const parsed = RecommendationQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid params' }, { status: 400 });
  // 4. Business logic
}
```

### `next.config.ts` — Security Headers

In Next.js, security headers are set in `next.config.ts` via the `headers()` async function, **not** via Express Helmet (Helmet only applies to the Node.js API server, not the Next.js web app). Both must be configured independently.

```typescript
// next.config.ts
const nextConfig = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          // CSP is set separately; see nonce section below
          { key: 'Content-Security-Policy', value: buildCSP() },
        ],
      },
    ];
  },
};
```

### Content Security Policy — Nonces Required with RSC

A static `script-src 'self'` CSP **does not work** with Next.js App Router. The framework injects inline `<script>` tags for RSC payload hydration. The only correct approach is a **nonce**:

```typescript
// middleware.ts — generate a nonce per request
import { NextResponse } from 'next/server';
import crypto from 'crypto';

export function middleware(request: NextRequest) {
  const nonce = crypto.randomBytes(16).toString('base64');
  const csp = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}'`,          // nonce for RSC inline scripts
    `style-src 'self' 'unsafe-inline'`,             // Tailwind requires unsafe-inline; document justification
    `img-src 'self' data: https://image.tmdb.org`,  // TMDB posters
    `connect-src 'self' https://api.moodreel.com`,
    `font-src 'self'`,
    `object-src 'none'`,
    `frame-ancestors 'none'`,
    `upgrade-insecure-requests`,
  ].join('; ');

  const response = NextResponse.next();
  response.headers.set('Content-Security-Policy', csp);
  response.headers.set('x-nonce', nonce);           // pass nonce to layout via header
  return response;
}
```

Pass the nonce from `headers()` in the Root Layout to the `<Script>` component (`nonce={nonce}`). Without this, any strict CSP will break RSC hydration.

### `next/image` — Remote Patterns Allowlist

The `next/image` component has a built-in image optimization server (`/_next/image`). Without an explicit `remotePatterns` allowlist, it becomes an **open proxy** — any URL can be proxied and cached by your server.

```typescript
// next.config.ts
images: {
  remotePatterns: [
    { protocol: 'https', hostname: 'image.tmdb.org', pathname: '/t/p/**' },
    { protocol: 'https', hostname: 'img.omdbapi.com' },
    // Add OTT service poster CDNs as each is confirmed — no wildcards
  ],
  // Explicitly deny: no { hostname: '**' } or { hostname: '*' }
},
```

Never use `domains: ['*']` (deprecated) or an over-broad `remotePatterns` with `**` hostnames.

### Middleware.ts — Matcher Must Be Explicit

The `matcher` config in `middleware.ts` determines which routes middleware runs on. An over-broad or under-specified matcher is a common source of auth bypass.

```typescript
export const config = {
  matcher: [
    // Protect all /app/* routes
    '/app/:path*',
    // Protect API route handlers
    '/api/:path*',
    // Exclude static files and Next.js internals
    '/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)',
  ],
};
```

Verify that the matcher does NOT accidentally exclude routes that require auth (e.g., a broad `_next` exclusion that also skips `/app/_next`-shaped paths).

### Environment Variables — Next.js Specific

| Variable | Where it lives | Rule |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Client bundle | Must start with `https://`; no secrets |
| `NEXT_PUBLIC_TMDB_ATTRIBUTION` | Client bundle | Attribution text/logo URL only |
| `TMDB_API_KEY` | Server only | Never `NEXT_PUBLIC_`; used only in Server Components / Route Handlers |
| `JWT_SECRET` | Server only (API) | Never in Next.js at all — lives in the backend API only |
| `NEXTAUTH_SECRET` | Server only | If using NextAuth.js — min 32 chars, random |
| `NEXTAUTH_URL` | Server only | Canonical URL of the Next.js app; not secret but not `NEXT_PUBLIC_` |

- Next.js statically replaces `process.env.NEXT_PUBLIC_*` at build time. Even if you don't render it, the string literal ends up in the JS bundle. **Any secret in a `NEXT_PUBLIC_*` var is fully public.**
- Server Component `process.env` access (non-`NEXT_PUBLIC_`) is safe — these values are never sent to the browser.

### Open Graph Metadata — Private Page Guard

`generateMetadata` in Next.js runs on the server and generates `<meta>` tags. For group session pages:

- Do NOT include the session title, participant names, or any user-identifying data in OG tags for private (invite-only) sessions.
- Check that `generateMetadata` for `/app/*` pages returns generic metadata (or no OG tags), not user-specific data that could be scraped via the Open Graph protocol.
- Public title pages (`/title/[id]`) may freely include title name, poster, description — these are public.

---

## 3. Network Security

### Transport

- All API calls MUST use HTTPS. HTTP is forbidden in production.
- Flutter: configure `dart:io` `SecurityContext` or a Dio `BaseOptions` that enforces `https://` in the base URL. Throw on `http://` base URLs in non-debug builds.
- Next.js API routes and server actions always run server-side; client-side fetches must target `NEXT_PUBLIC_API_URL` which is enforced to start with `https://` at build time (see §5 on env vars).

### Certificate Pinning (Mobile)

For critical auth and payment endpoints, pin the server certificate:

```dart
// In your Dio setup (production builds only)
(_dio.httpClientAdapter as IOHttpClientAdapter).createHttpClient = () {
  final client = HttpClient();
  client.badCertificateCallback = (cert, host, port) {
    return _pinnedCerts.contains(cert.sha256);
  };
  return client;
};
```

- Maintain at least two pinned certificates (primary + backup/rotation) to allow cert rotation without a forced app update.
- Do NOT pin in debug/profile builds — it blocks Charles/mitmproxy during development.

### Android Network Security Config

`android/app/src/main/res/xml/network_security_config.xml` must be present in production builds:

```xml
<network-security-config>
  <domain-config cleartextTrafficPermitted="false">
    <domain includeSubdomains="true">api.moodreel.com</domain>
    <pin-set expiration="2027-01-01">
      <pin digest="SHA-256">your-primary-pin-base64==</pin>
      <pin digest="SHA-256">your-backup-pin-base64==</pin>
    </pin-set>
  </domain-config>
</network-security>
```

Referenced in `AndroidManifest.xml` via `android:networkSecurityConfig="@xml/network_security_config"`.

### iOS App Transport Security

`ios/Runner/Info.plist` must NOT contain `NSAllowsArbitraryLoads: true` in production. ATS must be enabled. If a third-party SDK requires a domain exemption, it must be scoped to that domain only, with written justification in a comment.

---

## 3. Data Storage & Privacy on Device

| Data type | Storage | Notes |
|---|---|---|
| Session tokens | `flutter_secure_storage` | Encrypted, hardware-backed |
| User preferences (theme, language) | `SharedPreferences` / `Hive` | Non-sensitive only |
| Watchlist / cached recs | `sqflite` or `Hive` | Encrypt DB file if it contains watch history |
| PII (email, name, picture URL) | Never stored locally | Fetch from API on session restore |
| OTT credentials | Never | We never store third-party credentials |

- Enable `flutter_secure_storage` Android option `encryptedSharedPreferences: true`.
- iOS: use `accessibility: KeychainAccessibility.first_unlock_this_device` (not `always` — requires device unlock before access).
- On logout: call `flutter_secure_storage.deleteAll()` and clear any in-memory state.

---

## 4. Authorization & RBAC (Backend)

### Backend Architecture: CSR Pattern

1. **Controllers** — routing, request parsing, response formatting.
2. **Services** — business logic, validation, orchestration.
3. **Repositories** — all database operations (mysql2/promise parameterized queries).
4. **Middleware** — centralized auth (`authMiddleware`), role check (`authorize(['admin'])`), Zod validation (`validate(schema)`), rate limiting.
5. **DTOs** — services format responses before returning. Never expose raw DB rows. No internal IDs, hashed passwords, or timestamps leaked in API responses.

### Route Protection Rules

- Every route under `/api/admin/*` must have both `authMiddleware` AND `authorize(['admin'])` or `authorize(['admin', 'moderator'])`.
- User-owned resources (watchlist, ratings, group sessions): middleware must verify `req.user.id === resource.user_id` before mutating — not just DB-level filtering.
- Role escalation: no endpoint may allow a user to set their own `role` field. `updateUser` must explicitly strip `role` from the accepted body schema.
- Group session ownership: only the **host** (session creator) may kick members, close the session, or pick a tie-breaker title. This is enforced server-side, not client-side.

---

## 5. Input Validation

### Backend (Node.js/Express)

- Every `POST`, `PUT`, `PATCH` route must call `validate(ZodSchema)` middleware before the controller. No exceptions.
- All string fields: `.max(limit)` to prevent DoS payloads.
- All numeric fields (scores, sequence numbers, page sizes): `.min()` and `.max()`.
- Emails: lowercased and trimmed before storage. Zod: `z.string().email().toLowerCase().trim()`.
- Page/limit query params: validated against an allowlist of permitted values, not passed raw to `LIMIT`/`OFFSET`.
- `ORDER BY` fields: validated against a string-literal allowlist (e.g., `['title', 'created_at', 'popularity']`). Never interpolated from user input.

### Flutter (Client)

Client-side validation is UX only — it never replaces server validation. Validate:
- Email format before sending (reduce round-trips).
- String length in text fields (`maxLength` on `TextField`).
- File sizes before upload (poster images, profile pictures).

### TMDB / External Data Ingestion

All data ingested from TMDB, OMDb, or streaming availability APIs must be sanitized before storage:
- Strings: strip control characters, enforce max length per field.
- URLs (poster/backdrop): validate `https://` prefix + domain allowlist before storing.
- JSON blobs (TMDB genres, keywords): schema-validate with Zod before persisting.
- Never execute or `eval()` ingested data.

---

## 6. SQL & Database

- Parameterized queries only via `mysql2/promise`. No string concatenation in SQL.
- `ORDER BY` and `LIMIT` cannot use `?` placeholders — validate against an explicit allowlist before interpolation.
- `connection.pool` config reads exclusively from `process.env`. No credentials in source code.
- No `console.log` of raw SQL queries or query parameters in any non-debug code path.

---

## 7. Environment Variables & Secrets

### Required vars — server exits (`process.exit(1)`) if any are missing at startup:

```
JWT_SECRET          — min 32 chars, cryptographically random
MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE
GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
TMDB_API_KEY, OMDB_API_KEY
STREAMING_PROVIDER_API_KEY
REDIS_URL           — for rate-limiter / session cache
LOG_DIR             — path for append-only log files
```

### Flutter / Next.js env rules:

- `NEXT_PUBLIC_*` vars are bundled into client JS. Only non-secret config goes here (API base URL, TMDB attribution string, feature flags).
- TMDB API key: used server-side only. Never in a `NEXT_PUBLIC_*` var or in Flutter code.
- Flutter: secrets are never compiled into the Dart binary. API calls go through the backend; the Flutter app has no direct TMDB/OMDb keys.
- `.env`, `.env.local`, `.env.production` must be in `.gitignore`. `.env.example` with placeholder values is committed.

---

## 8. CORS Configuration (Backend)

```typescript
origin(origin, callback) {
  const allowed = [
    'https://moodreel.com',
    'https://www.moodreel.com',
    ...(process.env.NODE_ENV !== 'production' ? ['http://localhost:3000'] : [])
  ];
  if (!origin) {
    // No-origin (curl, server-to-server) — only in development
    return process.env.NODE_ENV === 'production'
      ? callback(new Error('No-origin requests blocked in production'))
      : callback(null, true);
  }
  return allowed.includes(origin)
    ? callback(null, true)
    : callback(new Error(`CORS blocked: ${origin}`));
}
```

- `credentials: true` is NEVER paired with `origin: '*'`.
- Flutter mobile app calls are same-origin from the OS networking stack — they don't send an `Origin` header. This is handled by the `!origin` branch above (blocked in production for browser security; mobile apps bypass CORS at the HTTP level, which is expected).

---

## 9. Security Headers (Helmet.js)

`app.use(helmet(...))` is the **first** middleware registered, before all routes.

Minimum required CSP directives for Moodreel:

```typescript
contentSecurityPolicy: {
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'"],                        // no unsafe-inline
    styleSrc: ["'self'", "'unsafe-inline'"],      // Tailwind/CSS-in-JS may require; document if so
    imgSrc: ["'self'", "data:", "https://image.tmdb.org", "https://img.omdbapi.com"],
    connectSrc: ["'self'", "https://api.moodreel.com"],
    mediaSrc: ["'none'"],                         // no direct media; all through OTT deep-links
    objectSrc: ["'none'"],
    frameAncestors: ["'none'"],                   // blocks clickjacking
    upgradeInsecureRequests: [],
  }
}
```

- `crossOriginResourcePolicy: { policy: 'same-site' }` — not `cross-origin`.
- Helmet's `X-Frame-Options` defaults to `SAMEORIGIN` — do not override to `ALLOWALL`.
- `referrerPolicy: { policy: 'strict-origin-when-cross-origin' }` — prevents leaking auth tokens in Referer headers to OTT deep-link targets.

---

## 10. Rate Limiting

All limiters use `express-rate-limit` + Redis store (`rate-limit-redis`) for distributed correctness across multiple server instances.

| Limiter | Scope | Limit | Applied to |
|---|---|---|---|
| Global | per-IP | 60 req/min | All routes; skips requests with valid `aby_session` cookie |
| Auth | per-IP | 10 req/15min | `/api/auth/*`; `skipSuccessfulRequests: true` |
| Recommendation | per-user | 30 req/min | `/api/recommendations/*` |
| Group session create | per-user | 5/hour | `POST /api/groups` |
| Group session actions | per-user | 60 req/min | `/api/groups/:id/*` (voting, nominations) |
| TMDB ingestion trigger | per-user | 20 req/min | `GET /api/titles/:id` (triggers cache-miss fetch) |
| Scanner block | per-IP | 1 req (instant ban) | Paths matching `.env`, `.php`, `wp-admin`, `phpinfo`, `.git/`, `xmlrpc`, `/etc/passwd` |

---

## 11. File Handling

Moodreel does not accept user file uploads at MVP. When poster/backdrop images are proxied:

- Only serve images from the TMDB/OMDb CDN allowlist. Never proxy arbitrary URLs.
- Validate `Content-Type` from upstream before forwarding to client.
- If user profile pictures are ever accepted: strict MIME-type check (`image/jpeg`, `image/png`, `image/webp` only), max 2 MB, dimensions capped, stored in S3/object store (not local disk), served via signed URL with short TTL.
- No `path.join()` with user-supplied strings. File paths constructed from `crypto.randomUUID()` only.

---

## 12. Error Handling & Information Disclosure

Global error handler — registered last, after all routes:

```typescript
app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
  log.error('Unhandled error', { message: err.message, path: req.path, method: req.method });
  res.status(err.status || 500).json({ error: 'Internal Server Error' });
});
```

- Never send `err.stack` in responses.
- Never send SQL text, file-system paths, or internal module names in error messages.
- All error responses use `{ error: 'string' }` shape only.
- Flutter: catch `DioException` in a centralized interceptor — never display raw `error.message` from the server to the user; map to friendly strings.

---

## 13. Logging & Audit Trail

Structured JSON logger (Winston or Pino) on the backend. `console.log` is forbidden in production code paths.

Log shape:
```json
{ "level": "INFO", "ts": "...", "msg": "request", "method": "GET", "path": "/", "status": 200, "ms": 7, "ip": "...", "userId": null, "hasCookie": false }
```

Log levels: `INFO`, `WARN`, `ERROR`, `FATAL`.

**Mandatory audit log events:**
- Failed JWT verification: timestamp, IP, reason (not token value)
- Failed Google token verification: same
- Google login success: userId, IP, timestamp
- Admin actions: quiz/content create/delete/publish, user role change
- Group session: create, join, close, tie-breaker invoked
- Rate limiter triggered: IP, path, limit exceeded
- Scanner path blocked: IP, path

**Forbidden in logs:**
- Token strings (even prefixes)
- Passwords, secrets, API keys
- Full SQL queries with parameter values
- Stack traces in non-FATAL entries

`LOG_DIR` env var controls log directory. Logs are append-only; no automatic deletion.

---

## 14. Flutter Mobile Platform Security

### Android

- `minSdkVersion 21` (Android 5.0+). This ensures AES-backed Keystore is available.
- `android:allowBackup="false"` in `AndroidManifest.xml` — prevents ADB backup extracting secure storage.
- `android:debuggable="false"` in release manifest.
- ProGuard/R8 enabled in release builds. Flutter already handles most; add rules for reflection-heavy plugins.
- Exported activities: only the main `FlutterActivity` exported. No unintended exported components.
- Broadcast receivers for OAuth redirect must NOT be exported without permission check.

### iOS

- `NSFaceIDUsageDescription` declared if biometrics are used.
- `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription` only if feature requires them — no blanket permissions.
- `ITSAppUsesNonExemptEncryption: false` only if no custom encryption is used (flutter_secure_storage uses OS encryption which is exempt). Verify before App Store submission.
- App Transport Security: no `NSAllowsArbitraryLoads`.

### Root / Jailbreak Detection

- Use `flutter_jailbreak_detection` for informational detection at app launch.
- Do NOT block app startup for detected devices — false positives exist. Instead, flag to analytics + disable biometric shortcuts.
- Never use root/jailbreak detection as a security control on its own.

### Deep Link Security (OAuth Redirect + Group Session Invites)

- Register a custom scheme (`moodreel://`) AND an HTTPS App Link / Universal Link for `moodreel.com`.
- Validate all incoming deep-link parameters server-side. The group session token from a deep link is validated against the DB before any action is taken.
- OAuth redirect URI must be an exact match against the registered redirect URIs in Google Cloud Console. No wildcard paths.
- Never pass tokens in URL fragments or query parameters across app-external boundaries.

### Code Obfuscation (Release Builds)

```sh
flutter build apk --release --obfuscate --split-debug-info=build/symbols
flutter build ipa --release --obfuscate --split-debug-info=build/symbols
```

Upload `build/symbols` to Sentry/Crashlytics for de-obfuscated crash reports. Never ship un-obfuscated release builds.

---

## 15. OTT Deep-Link Security (Phase 3)

- Deep-link URLs to OTT platforms (Netflix, Prime, Hotstar) are constructed server-side using a verified title ID → OTT canonical ID mapping. Never constructed from user-supplied strings.
- The OTT URL is returned in the API response; the Flutter app opens it via `url_launcher`. Validate the returned URL starts with an allowlisted scheme (`netflix://`, `primevideo://`, `https://`) before calling `launchUrl`.
- No OTT credentials are stored or proxied. Availability data is read-only from the streaming provider API.

---

## 16. Group Session Security (Phase 2)

- Session tokens are `crypto.randomUUID()` v4 — not sequential IDs or timestamps.
- Session tokens are single-use for join; they cannot be reused after the session closes.
- Guest join (no account): guests receive a scoped, short-lived (24h) session token. They can vote and nominate but cannot access any other user's data.
- Vote manipulation: the backend enforces one-vote-per-member per round at the DB level (unique constraint on `session_id + user_id + round`), not just client-side.
- Host privileges (kick, close, tie-breaker) are verified server-side against `session.host_id === req.user.id`.
- Rate-limit group session creation per user (5/hour) to prevent session spam.

---

## 17. Privacy & Compliance

### Data Minimization

- Collect only: email, name, Google `sub` ID (for re-auth), taste profile vector, watchlist, ratings, session history.
- Do NOT collect: precise GPS, device identifiers (IDFA/GAID) without consent, contacts, or any data not listed above.
- Analytics store uses a separate, rotating identifier — never the account `user_id`.

### Consent & Rights (GDPR / CCPA / DPDP Act 2023)

- **Consent flows** before collecting: personalization data, analytics participation, precise location.
- **Data export:** `GET /api/me/export` returns all user data as JSON within 30 days.
- **Deletion:** `DELETE /api/me` triggers immediate anonymization of analytics rows + account deletion within 72 hours. Soft-delete with a 30-day grace period is acceptable.
- **Age gate:** UI enforces age 13+ at signup. Under-13 is out of scope. Teen defaults (13–17) are age-appropriate per market.

### k-Anonymity for Analytics

No cohort statistic is surfaced or used in recommendations until the cohort contains ≥ k=50 distinct users. Smaller cohorts fall back to higher-level aggregates.

---

## 18. Dependency & Supply Chain Security

- `npm audit --audit-level=high` passes in CI for both `server/` and any web frontend. Failing audit blocks the build.
- `flutter pub audit` (or `dart pub audit`) runs in CI. Report any known vulnerabilities.
- No `eval()`, `new Function()`, or `child_process.exec()` with user-supplied strings anywhere.
- Package versions pinned in `pubspec.yaml` (Flutter) and `package.json` (Node.js) — no `>=x.y.z` ranges for security-sensitive packages (`jsonwebtoken`, `helmet`, `express`, `dio`, `flutter_secure_storage`).
- Renovate or Dependabot configured to raise PRs for security patches within 48 hours of advisory publication.

---

## 19. Process Stability (Backend)

Register these at the top of `server/index.ts`, before any app logic:

```typescript
process.on('uncaughtException', (err) => {
  log.fatal('uncaughtException', { error: err.message, stack: err.stack });
  process.exit(1);
});
process.on('unhandledRejection', (reason) => {
  log.fatal('unhandledRejection', { reason: String(reason) });
  process.exit(1);
});
```

`trust proxy: 1` is set so Hostinger/Cloudflare reverse-proxy `X-Forwarded-For` is correctly unwrapped for rate-limiter IP tracking.
