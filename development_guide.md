# Moodreel — Development Guide

**Stack:** Flutter 3.x (iOS/Android) · Next.js 15 App Router (Web) · Node.js/Express (API) · MySQL (Hostinger Business Plan)
**Date:** June 2026 · **Status:** Pre-inception reference

---

## 1. Monorepo Structure

```
moodreel/
├── apps/
│   ├── mobile/              # Flutter app (iOS + Android)
│   │   ├── lib/
│   │   ├── android/
│   │   ├── ios/
│   │   └── pubspec.yaml
│   ├── web/                 # Next.js 15 App Router
│   │   ├── app/
│   │   ├── lib/
│   │   ├── middleware.ts
│   │   ├── next.config.ts
│   │   └── package.json
│   └── api/                 # Node.js/Express backend
│       ├── src/
│       │   ├── controllers/
│       │   ├── services/
│       │   ├── repositories/
│       │   ├── middleware/
│       │   ├── lib/
│       │   └── index.ts
│       ├── schema.sql
│       └── package.json
├── packages/
│   ├── types/               # Shared TypeScript types / OpenAPI-generated DTOs
│   └── design-tokens/       # Figma tokens → CSS vars + Dart theme
├── .env.example
├── .gitignore
└── turbo.json / pnpm-workspace.yaml
```

Use **pnpm workspaces** + **Turborepo** for the monorepo. This gives cached builds, parallel task running, and clear dependency boundaries between apps.

---

## 2. Local Development Setup

### Prerequisites

| Tool | Version | Purpose |
|---|---|---|
| Node.js | 22 LTS | Next.js + API |
| pnpm | 9.x | Package manager |
| Flutter SDK | 3.x (stable) | Mobile app |
| Dart | bundled with Flutter | |
| MySQL | 8.x | Local DB (matches Hostinger) |
| Redis | 7.x | Rate limiter + session cache (local) |
| mkcert | latest | Local HTTPS (required; sameSite=none requires Secure) |

### First-time setup

```bash
# 1. Install mkcert for local HTTPS
brew install mkcert && mkcert -install
mkcert localhost 127.0.0.1

# 2. Install dependencies
pnpm install

# 3. Copy env and fill in values
cp .env.example .env.local

# 4. Seed local MySQL
mysql -u root -p < apps/api/schema.sql
mysql -u root -p moodreel < apps/api/seed.sql  # dev fixtures

# 5. Start all services (Turbo runs api + web in parallel)
pnpm dev
```

### Why local HTTPS matters

`sameSite: 'none'` cookies require `Secure`. Without HTTPS locally, the session cookie is never sent → every API call returns 401. Use `mkcert` to generate `localhost` certificates and configure:
- Express: `https.createServer({ key, cert }, app)`
- Next.js: `next dev --experimental-https` (built-in since Next.js 14) or a local reverse-proxy (Caddy / nginx)

---

## 3. Hostinger Business Plan — Deployment Architecture

Hostinger Business Plan provides shared hosting with Node.js support (via Passenger/PM2), MySQL, and SSH access. It does **not** provide Docker, Kubernetes, or arbitrary port binding. Work within these constraints:

```
Internet
    │
    ▼
Hostinger CDN / Cloudflare (DNS proxy)
    │
    ├──► moodreel.com          → Next.js (static export + Node.js runtime)
    │                             served via Hostinger's Node.js hosting
    │
    └──► api.moodreel.com      → Node.js/Express
                                  managed by PM2 on Hostinger
                                  PORT assigned by Hostinger env

MySQL: Hostinger's managed MySQL 8.x
       Host: internal (localhost or Hostinger DB host)
       Accessed only from the API server — never from Next.js directly

Redis: Hostinger Business does not include Redis
       Use Upstash Redis (free tier sufficient for rate limiting)
       or Redis Cloud — connect from API server via TLS
```

### Hostinger-specific constraints and workarounds

| Constraint | Workaround |
|---|---|
| No Docker | Use PM2 ecosystem config (`ecosystem.config.js`) for process management |
| No root access | All binaries installed via `npm` / `pnpm` globally under user space |
| Port assigned by env | Read `process.env.PORT` — never hardcode 3000 or 8080 |
| Shared MySQL host | Use connection pool with `connectionLimit: 5` (conservative; shared server) |
| No Redis included | Upstash Redis via HTTPS REST API (or `@upstash/ratelimit` which abstracts this) |
| File system is persistent | PM2 log files accumulate — configure `max_size` and `retain` in PM2 logrotate |
| Node.js version control | Use `.node-version` file; install via `nvm` on the Hostinger SSH shell |
| No zero-downtime rolling deploy | Use PM2 `reload` (graceful restart) instead of `restart` |

### PM2 Ecosystem Config

```javascript
// apps/api/ecosystem.config.js
module.exports = {
  apps: [{
    name: 'moodreel-api',
    script: 'dist/index.js',
    instances: 1,           // Business plan = 1 CPU core effectively
    exec_mode: 'fork',      // not cluster — single instance
    env_production: {
      NODE_ENV: 'production',
    },
    log_file: '../../logs/api-combined.log',
    out_file: '../../logs/api-out.log',
    error_file: '../../logs/api-err.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss',
    max_size: '50M',        // rotate when log exceeds 50 MB
    retain: 10,             // keep 10 rotated files
    merge_logs: true,
  }]
};
```

`LOG_DIR` in `.env.production` should point to `../../logs/` — outside the repo root, so log files are never accidentally committed or served.

### MySQL on Hostinger

```typescript
// apps/api/src/lib/db.ts
import 'server-only'; // if ever imported in Next.js context
import mysql from 'mysql2/promise';

export const pool = mysql.createPool({
  host:     process.env.MYSQL_HOST,
  user:     process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE,
  port:     Number(process.env.MYSQL_PORT ?? 3306),
  connectionLimit: 5,        // conservative for shared hosting
  connectTimeout: 10_000,
  waitForConnections: true,
  queueLimit: 0,
  timezone: '+00:00',        // always UTC; never rely on server timezone
  ssl: process.env.MYSQL_SSL === 'true'
    ? { rejectUnauthorized: true }
    : undefined,             // Hostinger internal MySQL may not need TLS; check per environment
});
```

- Never expose MySQL port to the internet. Hostinger's firewall should block 3306 externally — verify this in Hostinger hPanel.
- Use the internal hostname Hostinger provides (often `localhost` or a private IP), not the public one, to avoid traffic going out over the internet.
- Run `SHOW STATUS LIKE 'Threads_connected'` periodically to confirm you're not exhausting the connection pool.

---

## 4. Next.js 15 App Router — Development Patterns

### App Directory Structure

```
apps/web/app/
├── (public)/               # Route group — no auth required
│   ├── page.tsx            # Landing page (SSG)
│   ├── title/[id]/page.tsx # Title detail (ISR, public)
│   └── invite/[token]/page.tsx  # Group invite landing (SSR)
├── (auth)/                 # Route group — auth flows
│   ├── login/page.tsx
│   └── auth/callback/route.ts   # OAuth callback Route Handler
├── app/                    # Route group — authenticated app shell
│   ├── layout.tsx          # Auth-guarded layout
│   ├── discover/page.tsx
│   ├── group/[id]/page.tsx
│   └── profile/page.tsx
└── api/                    # Route Handlers
    ├── auth/[...nextauth]/route.ts
    └── revalidate/route.ts  # ISR revalidation webhook
```

### Data Fetching Rules

| Where | How | Rule |
|---|---|---|
| Public title pages | `fetch()` in Server Component + `revalidate: 3600` (ISR) | Cached, fast, SEO-indexed |
| Authenticated user data | Server Component fetch with session check, no-store | Never cached; always fresh |
| Client-side mutations | Server Action or Route Handler | Never direct DB access from client |
| Real-time (Phase 2 group sessions) | WebSocket via API server | Next.js does not support persistent WS; proxy through Express |

```typescript
// CORRECT — public title page (ISR)
export const revalidate = 3600;
export default async function TitlePage({ params }: { params: { id: string } }) {
  const title = await fetchTitle(params.id); // server-side TMDB fetch
  return <TitleDetail title={title} />;
}

// CORRECT — authenticated page (no cache)
export default async function DiscoverPage() {
  const session = await getServerSession();
  if (!session) redirect('/login');
  const recs = await fetchRecommendations(session.userId); // no cache
  return <RecommendationFeed recs={recs} />;
}
```

### TypeScript Config

```json
// apps/web/tsconfig.json — strict mode is non-negotiable
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,   // catches undefined array access
    "exactOptionalPropertyTypes": true,
    "noImplicitReturns": true,
    "paths": {
      "@/lib/*": ["./lib/*"],
      "@/components/*": ["./components/*"]
    }
  }
}
```

---

## 5. Node.js/Express API — Development Patterns

### Request Lifecycle (CSR Pattern)

```
Request → Scanner Block → Rate Limiter → CORS → Helmet → Auth Middleware
        → Authorize (RBAC) → Validate (Zod) → Controller → Service → Repository → DB
Response ← DTO formatting ← Service ← Repository
```

Every layer has one responsibility. No business logic in controllers; no DB calls in services directly (go through repository).

### Folder Conventions

```
apps/api/src/
├── controllers/
│   └── recommendations.controller.ts   # parse req, call service, format res
├── services/
│   └── recommendations.service.ts      # business logic, orchestration
├── repositories/
│   └── recommendations.repository.ts   # all SQL, parameterized only
├── middleware/
│   ├── auth.middleware.ts
│   ├── authorize.middleware.ts
│   ├── validate.middleware.ts           # Zod wrapper
│   └── rateLimiter.ts                   # all limiter instances
├── lib/
│   ├── cookies.ts                       # setSessionCookie / clearSessionCookie
│   ├── logger.ts                        # structured JSON logger
│   └── errors.ts                        # AppError class with status codes
├── schemas/
│   └── recommendations.schema.ts        # Zod schemas (shared with web via packages/types)
└── index.ts
```

### Error Handling Pattern

Define a single `AppError` class:

```typescript
// lib/errors.ts
export class AppError extends Error {
  constructor(public message: string, public status: number = 500) {
    super(message);
  }
}
```

Throw `AppError` from services; the global error handler catches it:

```typescript
// Anywhere in service layer
if (!title) throw new AppError('Title not found', 404);
if (quota.exceeded) throw new AppError('Too many requests', 429);
```

Never `try/catch` in controllers just to re-throw — let it bubble to the global handler.

### MySQL Query Conventions

```typescript
// CORRECT — parameterized, destructured result
const [rows] = await pool.query<RowDataPacket[]>(
  'SELECT id, title, year FROM titles WHERE id = ?',
  [titleId]
);

// CORRECT — INSERT with generated ID
const [result] = await pool.query<ResultSetHeader>(
  'INSERT INTO watchlist (user_id, title_id) VALUES (?, ?)',
  [userId, titleId]
);
const newId = result.insertId;

// WRONG — never do this
const [rows] = await pool.query(`SELECT * FROM titles WHERE id = ${titleId}`);

// CORRECT — ORDER BY with allowlist
const ALLOWED_SORT = ['title', 'year', 'popularity', 'created_at'] as const;
type SortField = typeof ALLOWED_SORT[number];
function toSortField(input: unknown): SortField {
  if (ALLOWED_SORT.includes(input as SortField)) return input as SortField;
  return 'popularity'; // safe default
}
const [rows] = await pool.query(
  `SELECT * FROM titles ORDER BY ${toSortField(req.query.sort)} LIMIT ? OFFSET ?`,
  [limit, offset]
);
```

### DTO Pattern — Never Expose Raw Rows

```typescript
// repositories/user.repository.ts — returns DB row
type UserRow = { id: number; email: string; name: string; role: string; picture: string; created_at: Date };

// services/user.service.ts — strips internals
export type UserDTO = { id: number; name: string; picture: string };

function toUserDTO(row: UserRow): UserDTO {
  return { id: row.id, name: row.name, picture: row.picture };
  // 'email', 'role', 'created_at' never leave the service layer unless explicitly required
}
```

---

## 6. Flutter — Development Patterns

### Package Selection

| Purpose | Package | Notes |
|---|---|---|
| HTTP client | `dio` | Interceptors for auth + error handling |
| Secure storage | `flutter_secure_storage` | Keystore/Keychain backed |
| Navigation | `go_router` | Declarative; supports deep links, auth redirects |
| State management | `riverpod` (recommended) or `bloc` | Riverpod for smaller scope; Bloc for complex group session state |
| Google Sign-In | `google_sign_in` | Send ID token to backend; do not trust client payload |
| Localization | `flutter_localizations` + `intl` | Hindi, English from day one |
| Image loading | `cached_network_image` | Disk cache for TMDB posters |
| Analytics | `firebase_analytics` (with consent gate) | Or Amplitude; never log PII |
| Crash reporting | `firebase_crashlytics` | Upload symbols from obfuscated builds |

### Dio Interceptor Pattern

All token attach + 401 handling in one place:

```dart
class AuthInterceptor extends Interceptor {
  final FlutterSecureStorage _storage;
  final Ref _ref;  // if using Riverpod

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) async {
    final token = await _storage.read(key: 'access_token');
    if (token != null) {
      options.headers['Authorization'] = 'Bearer $token';
    }
    handler.next(options);
  }

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) async {
    if (err.response?.statusCode == 401) {
      await _storage.deleteAll();
      _ref.read(authProvider.notifier).logout();
      // GoRouter redirect handled by authProvider change
    }
    handler.next(err);
  }
}
```

### GoRouter Auth Guard Pattern

```dart
final router = GoRouter(
  redirect: (context, state) {
    final isLoggedIn = ref.read(authProvider).isLoggedIn;
    final isAuthRoute = state.matchedLocation.startsWith('/login');
    if (!isLoggedIn && !isAuthRoute) return '/login?from=${state.uri}';
    if (isLoggedIn && isAuthRoute) return '/discover';
    return null;
  },
  routes: [ ... ],
);
```

### State Management — Riverpod Conventions

```dart
// Feature-scoped providers; never a single global state blob
@riverpod
Future<List<RecommendationDTO>> recommendations(RecommendationsRef ref) async {
  final api = ref.watch(apiServiceProvider);
  return api.getRecommendations();
}

// Invalidate on logout
ref.invalidate(recommendationsProvider);
```

### Flutter Localization Setup

```dart
// main.dart
MaterialApp.router(
  localizationsDelegates: const [
    AppLocalizations.delegate,
    GlobalMaterialLocalizations.delegate,
    GlobalWidgetsLocalizations.delegate,
  ],
  supportedLocales: const [
    Locale('en'),  // English (US + UK)
    Locale('hi'),  // Hindi (India)
  ],
);
```

All user-visible strings go in `lib/l10n/app_en.arb` and `app_hi.arb` — never hardcoded in widget trees.

---

## 7. Shared API Contract (OpenAPI)

Define the API contract once; generate typed clients for both web and mobile.

```
packages/types/
├── openapi.yaml          # source of truth
├── generated/
│   ├── ts/               # TypeScript client (used by Next.js)
│   └── dart/             # Dart client (used by Flutter)
```

Generate with:
```bash
# TypeScript client for Next.js
pnpm dlx @openapitools/openapi-generator-cli generate \
  -i packages/types/openapi.yaml \
  -g typescript-fetch \
  -o packages/types/generated/ts

# Dart client for Flutter
dart pub global run openapi-generator \
  -i packages/types/openapi.yaml \
  -g dart-dio \
  -o packages/types/generated/dart
```

Run generation in CI whenever `openapi.yaml` changes. Treat a drift between the spec and implementation as a failing test.

---

## 8. Database — MySQL Schema Conventions

### Migration Strategy

Use `db-migrate` (Node.js) for MySQL migrations. Schema changes must never be applied by hand in production.

```
apps/api/migrations/
├── 20260625-001-create-users.sql
├── 20260625-002-create-titles.sql
├── 20260625-003-create-watchlist.sql
└── ...
```

Rules:
- Every migration is **additive first**: add columns with defaults before dropping old ones. No single-step destructive migrations.
- All migrations must be tested on a local MySQL 8 instance matching Hostinger's version before applying to production.
- Never modify a migration file after it has been applied to any environment. Write a new migration instead.

### Index Conventions

```sql
-- All foreign keys must have an index
ALTER TABLE watchlist ADD INDEX idx_user_id (user_id);
ALTER TABLE watchlist ADD INDEX idx_title_id (title_id);

-- Composite index for the most common query pattern
ALTER TABLE recommendations ADD INDEX idx_user_rec (user_id, created_at DESC);

-- Full-text index for title search (MySQL native FTS as MVP; migrate to Elasticsearch later)
ALTER TABLE titles ADD FULLTEXT INDEX ft_title_name (name, overview);
```

### Timezone Rule

- MySQL server timezone: set to UTC (`SET GLOBAL time_zone = '+00:00'`).
- All `DATETIME`/`TIMESTAMP` columns store UTC.
- The Node.js pool sets `timezone: '+00:00'` (see §3).
- All date formatting for display happens in the UI layer, using the user's locale.

---

## 9. Git Workflow

### Branch Strategy (GitHub Flow — simple, suits small team)

```
main           ← always deployable; protected branch
  └── feature/MR-42-add-watchlist
  └── fix/MR-67-cookie-clear-on-logout
  └── chore/MR-89-update-deps
```

- Branch names: `feature/MR-{issue}-{short-description}`, `fix/`, `chore/`.
- `main` is protected: require 1 reviewer approval + CI passing before merge.
- No force pushes to `main`.

### Commit Convention (Conventional Commits)

```
feat(api): add watchlist repository and endpoint
fix(web): clear session cookie on 401 response
chore(deps): bump flutter_secure_storage to 9.2.2
docs(api): document rate limiter configuration
test(api): add integration tests for auth middleware
```

### What Goes in `.gitignore`

```
# Secrets — never committed
.env
.env.local
.env.production
.env.staging
*.pem
*.key

# Build artifacts
apps/web/.next/
apps/api/dist/
apps/mobile/build/

# Debug symbols (uploaded to crash reporter, not committed)
apps/mobile/build/symbols/

# Logs — stored outside repo per LOG_DIR convention
logs/

# OS / IDE
.DS_Store
.idea/
.vscode/settings.json  # commit .vscode/extensions.json only
```

---

## 10. CI/CD Pipeline

### GitHub Actions — Per-app pipelines

```yaml
# .github/workflows/api.yml — runs on changes to apps/api/**
jobs:
  test:
    steps:
      - npm ci
      - npm run lint
      - npm run typecheck
      - npm test              # Jest integration tests against a MySQL service container
      - npm audit --audit-level=high

  build:
    needs: test
    steps:
      - npm run build         # tsc → dist/
      - Upload dist artifact

  deploy:
    needs: build
    if: github.ref == 'refs/heads/main'
    steps:
      - SSH to Hostinger
      - pnpm install --prod
      - pm2 reload moodreel-api    # graceful reload, not restart
```

```yaml
# .github/workflows/web.yml — runs on changes to apps/web/**
jobs:
  test:
    steps:
      - pnpm install
      - pnpm lint
      - pnpm typecheck
      - pnpm test
      - pnpm audit --audit-level=high
      - ANALYZE=true pnpm build   # fail on unexpected bundle size growth

  deploy:
    if: github.ref == 'refs/heads/main'
    steps:
      - pnpm build
      - Sync .next/ to Hostinger via rsync or Hostinger Git deployment
```

```yaml
# .github/workflows/mobile.yml — runs on changes to apps/mobile/**
jobs:
  analyze:
    steps:
      - flutter pub get
      - dart pub audit
      - flutter analyze
      - flutter test

  build_android:
    needs: analyze
    steps:
      - flutter build apk --release --obfuscate --split-debug-info=build/symbols
      - Upload to Firebase App Distribution (internal testing)

  build_ios:
    needs: analyze
    runs-on: macos-latest
    steps:
      - flutter build ipa --release --obfuscate --split-debug-info=build/symbols
      - Upload to TestFlight
```

### Deployment to Hostinger via SSH

```bash
# apps/api/scripts/deploy.sh — run from GitHub Actions via SSH
set -e
cd ~/moodreel/apps/api
git pull origin main
pnpm install --frozen-lockfile --prod
pnpm run build
pm2 reload ecosystem.config.js --env production
pm2 save
```

Keep `NODE_ENV=production` environment variables set in PM2's ecosystem config, not in the shell profile — they survive PM2 restarts.

---

## 11. Testing Strategy

### Backend (Node.js/Express)

| Layer | Test type | Tool | What to test |
|---|---|---|---|
| Repository | Integration | Jest + MySQL test DB | Actual SQL queries against a seeded MySQL 8 instance |
| Service | Unit | Jest | Business logic; mock repository |
| Controller/Route | Integration | Supertest | Full HTTP request → response; real middleware chain |
| Auth middleware | Integration | Supertest | Valid JWT, expired JWT, missing JWT, wrong algorithm |

**Never mock the database for repository tests.** Use a dedicated test MySQL instance (GitHub Actions `services: mysql:8.0`). Mock/prod divergence in SQL is a real failure mode.

### Next.js (Web)

| Layer | Test type | Tool |
|---|---|---|
| Server Components | Unit | Vitest + `@testing-library/react` |
| Server Actions | Integration | Vitest; mock session, real Zod validation |
| Route Handlers | Integration | Vitest + `undici` mock fetch |
| Pages / UI | E2E | Playwright |

Playwright tests cover the **golden paths**: landing → login → discover → add to watchlist → logout. Run in CI against a real Next.js dev server pointed at a test API.

### Flutter

| Layer | Test type | Tool |
|---|---|---|
| Business logic (services, providers) | Unit | `flutter_test` |
| Widgets | Widget test | `flutter_test` |
| Full user flows | Integration | `integration_test` + Patrol |

Test the GoRouter auth redirect: unauthenticated deep link → login redirect → return to destination after auth.

---

## 12. Performance Budget

### Web (Next.js)

| Metric | Target | Measured via |
|---|---|---|
| LCP (title page, desktop) | < 1.8s | Lighthouse CI |
| LCP (title page, mobile 4G India) | < 2.5s | WebPageTest (Mumbai node) |
| CLS | < 0.05 | Lighthouse CI |
| FID / INP | < 100ms | Lighthouse CI |
| JS bundle (initial load) | < 150 KB gzipped | `ANALYZE=true next build` |
| Time to first recommendation | < 60s (user flow) | Playwright E2E timing |

- Use `next/image` for all poster/backdrop images — automatic WebP conversion, lazy loading, `sizes` attribute required.
- Static title pages (`/title/[id]`) must use ISR (`revalidate: 3600`) — never SSR on every request.
- Use `React.Suspense` boundaries around recommendation feeds so the page shell loads immediately.

### Flutter Mobile

| Metric | Target |
|---|---|
| Cold start to first frame (Android) | < 2s |
| APK size (split by ABI) | < 25 MB |
| Frame rate (60fps target) | < 5% jank on mid-range Android (Snapdragon 680) |

- Profile mode (`flutter run --profile`) is the only meaningful perf measurement. Debug mode is 10x slower.
- Use `const` constructors wherever possible — reduces rebuild cost.
- Paginate recommendation lists; never load > 20 items at once.

---

## 13. Observability

### Structured Logging (Backend)

Every request log line:
```json
{ "level": "INFO", "ts": "2026-06-25T10:00:00Z", "msg": "request",
  "method": "GET", "path": "/api/recommendations", "status": 200,
  "ms": 34, "ip": "1.2.3.4", "userId": 42, "hasCookie": true }
```

Use `pino` (faster than Winston; structured by default). Log to stdout + append to `LOG_DIR` file.

### Error Tracking

- **Backend + Web:** Sentry (Node.js SDK + Next.js SDK). DSN from env var, never hardcoded.
- **Flutter:** `firebase_crashlytics` (or Sentry Flutter). Upload debug symbols from obfuscated builds.
- PII must not appear in Sentry events. Scrub `email`, `name`, `token` fields in the `beforeSend` hook.

### Analytics

- Use a privacy-first analytics tool (PostHog self-hosted, or Plausible) for web page analytics — avoids GDPR consent complexity of GA4.
- Custom events (recommendation accepted, group session created, skip-then-resume) sent to the backend analytics pipeline, not a third-party JS SDK.
- Flutter: `firebase_analytics` with consent gate — no events sent until user accepts analytics opt-in.

---

## 14. TMDB Integration Conventions

- All TMDB calls are made from the **API backend** (server-side). Never from Next.js Route Handlers or Flutter directly.
- Rate limit: TMDB allows ~50 req/s. Use a job queue (`bull` / `bullmq`) with backoff for ingestion.
- Cache TMDB responses in MySQL with a `fetched_at` column. Stale threshold: 24h for stable metadata (title info), 1h for availability data.
- Required attribution: display "This product uses the TMDB API but is not endorsed or certified by TMDB." and the TMDB logo on any page showing TMDB data (see TMDB ToS).
- Store only the fields you use — do not dump the full TMDB response blob into the DB.

---

## 15. Development Checklist — Before First Commit

- [ ] `.env.example` filled with placeholder values, committed
- [ ] `.env` and all variants in `.gitignore`
- [ ] `server-only` guard on all DB/secret modules in Next.js
- [ ] `strict: true` in all `tsconfig.json` files
- [ ] MySQL connection pool `connectionLimit: 5` (Hostinger shared)
- [ ] PM2 `ecosystem.config.js` committed (no secrets inline)
- [ ] `LOG_DIR` points outside repo root in production
- [ ] `mkcert` local HTTPS setup documented in `README.md`
- [ ] Renovate or Dependabot configured for npm + pub
- [ ] Flutter `--obfuscate` flag in CI release build steps
- [ ] `android:allowBackup="false"` in `AndroidManifest.xml`
- [ ] `remotePatterns` allowlist in `next.config.ts` (no wildcards)
- [ ] Nonce-based CSP wired up in `middleware.ts`
- [ ] Upstash Redis URL configured for rate limiter (no in-memory store)
- [ ] OpenAPI spec (`openapi.yaml`) created and client generation scripted
- [ ] `dart pub audit` and `npm audit` in CI pipelines
