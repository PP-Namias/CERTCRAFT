# CERTCRAFT Agent Instructions

## Overview

CERTCRAFT is a Next.js 16 certificate generator with drag-and-drop editing, Firebase authentication, batch generation, and n8n-powered email queue system. Ralph is integrated for autonomous iterative development.

## Commands

```bash
# Dev server
pnpm dev

# Lint
pnpm lint

# Production build (includes typecheck)
pnpm build

# Run Ralph with Amp (default)
./scripts/ralph/ralph.sh [max_iterations]

# Run Ralph with Claude Code
./scripts/ralph/ralph.sh --tool claude [max_iterations]

# Diagnose database
node diagnose.js
```

## Key Files

- `scripts/ralph/ralph.sh` - The bash loop that spawns fresh AI instances (supports `--tool amp` or `--tool claude`)
- `scripts/ralph/prompt.md` - Instructions given to each Amp instance
- `scripts/ralph/CLAUDE.md` - Instructions given to each Claude Code instance
- `scripts/ralph/prd.json` - User stories with passes status (the task list)
- `scripts/ralph/prd.json.example` - Example PRD format for reference
- `scripts/ralph/progress.txt` - Append-only learnings for future iterations
- `skills/prd/SKILL.md` - Skill for generating PRDs
- `skills/ralph/SKILL.md` - Skill for converting PRDs to JSON

## Architecture

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui
- **Database**: Drizzle ORM + better-sqlite3 (dev) / PostgreSQL (prod)
- **Auth**: Firebase Auth (Email/Password + Google OAuth)
- **Email**: n8n webhook integration (NOT direct SMTP)
- **Export**: html2canvas for 2x resolution PNG
- **Package Manager**: pnpm (never npm/yarn)

## Patterns

- Each Ralph iteration spawns a fresh AI instance with clean context
- Memory persists via git history, `progress.txt`, and `prd.json`
- Stories should be small enough to complete in one context window
- Always update AGENTS.md with discovered patterns for future iterations
- All database operations use typed functions from `src/lib/db.ts` (never raw SQL)
- API routes return `NextResponse.json({ success: boolean, ... })`
- Email queue has a 50-item limit enforced in the POST handler
- No AI-generated emojis in any content -- this is an enforced repository policy

## Authentication Architecture (US-001)

### Two-Layer Auth System
- **Middleware** (`src/middleware.ts`): Edge Runtime compatible, lightweight JWT decode (no crypto verification), sets `x-user-uid` header for downstream handlers
- **API Route Verification** (`src/lib/verify-auth.ts`): Full Firebase Admin SDK verification via `verifyIdToken()`, used inside individual route handlers
- **firebase-admin CANNOT run in Edge Runtime** -- this is why middleware does lightweight decode only

### Auth Flow
1. User signs in via Firebase Auth (client-side)
2. `SessionProvider` component calls `initSessionSync()` on mount
3. `auth-session.ts` listens to `onAuthStateChanged`, writes `__session` cookie with Firebase ID token
4. Token auto-refreshes every 50 minutes (tokens expire after 60 min)
5. For page routes: middleware checks `__session` cookie, redirects to `/login` if missing
6. For API routes: middleware extracts `Authorization: Bearer <token>`, decodes JWT, sets `x-user-uid` header
7. API route handlers call `verifyAuth(request)` for full verification or `getUserUid(request)` for trusted middleware mode

### Client-Side API Calls
- **Always use `apiFetch()`** from `src/lib/api-client.ts` instead of raw `fetch()` for any `/api/*` calls
- `apiFetch()` auto-attaches `Authorization: Bearer <token>` header from `auth.currentUser.getIdToken()`
- Handles Content-Type for JSON bodies automatically

### Public Routes (no auth required)
- Pages: `/`, `/login`, `/tutorials`
- APIs: `/api/health`, `/api/update-status`

### Key Files
- `src/lib/firebase-admin.ts` - Firebase Admin SDK init, `verifyIdToken()`, `getFirebaseAdmin()`
- `src/lib/verify-auth.ts` - `verifyAuth(request)` returns AuthResult or AuthError
- `src/middleware.ts` - Edge-compatible route protection
- `src/lib/auth-session.ts` - Client-side session cookie sync (`initSessionSync()`, `getAuthToken()`, `getAuthHeaders()`)
- `src/lib/api-client.ts` - Authenticated fetch wrapper (`apiFetch()`, `getAuthHeaders()`)
- `src/components/auth/session-provider.tsx` - React component that initializes session sync

### Environment Variables for Firebase Admin
- `FIREBASE_ADMIN_PROJECT_ID` (falls back to `NEXT_PUBLIC_FIREBASE_PROJECT_ID`)
- `FIREBASE_ADMIN_CLIENT_EMAIL` (optional, for full service account auth)
- `FIREBASE_ADMIN_PRIVATE_KEY` (optional, for full service account auth)

## Gotchas

- Next.js 16.1.1 deprecates `middleware.ts` in favor of `proxy.ts` but middleware still works (shows as "Proxy (Middleware)" in build output)
- pnpm workspace requires `-w` flag to install root dependencies: `pnpm add -w <package>`
- `src/components/certificate/batch-generator.tsx` uses `(global as any).fetch` pattern for test mocking -- do NOT replace with apiFetch
- `emailHistory` table schema exists in both SQLite and PostgreSQL variants in `src/lib/db/schema.ts`
- On Windows, `node_modules/.bin/jest` is a bash script -- always use `npx jest` instead
- `const dbAny = db as any;` in `src/lib/db.ts` is the single intentional `as any` cast (typed function returns make it safe)

## Testing (US-016)

### Test Configuration
- ESLint flat config (`eslint.config.mjs`) ignores `scripts/**`, `coverage/**`, `diagnose.js` via `globalIgnores`
- Test files (`**/__tests__/**`, `**/*.test.*`) have relaxed ESLint rules: `no-require-imports: off`, `display-name: off`, `rules-of-hooks: off`, `ban-ts-comment: off`
- `package.json` test scripts use `npx jest --maxWorkers=2` to prevent OOM on Windows
- `--forceExit` is set on test/test:ci scripts because the email queue page's 5-second `setInterval` creates open handles

### Known Pre-existing Test Failures
- `src/lib/__tests__/batch-generator.test.ts` -- jsdom does not implement `HTMLCanvasElement.prototype.toDataURL`; needs `canvas` npm package or mock
- `src/components/certificate/__tests__/canvas.test.tsx` -- expects `[data-testid="certificate-canvas"]` which no longer exists in the component
- `src/lib/__tests__/db-functions.test.ts` -- OOM when running with full suite (passes when run alone: `npx jest db-functions`)
- `src/app/email-queue/__tests__/page.batch-send.test.tsx` -- hangs due to component's `setInterval` + complex async init; skipped with `describe.skip`

### Jest Mocking Patterns
- firebase-admin: mock `src/lib/firebase-admin.ts` returning `{ verifyIdToken: jest.fn(), getFirebaseAdmin: jest.fn() }`
- Rate limiter: mock `src/lib/rate-limiter.ts` returning `{ consume: jest.fn().mockResolvedValue(true) }`
- Firestore: mock both `firebase-admin/firestore` and individual collection refs
- `apiFetch`: mock `@/lib/api-client` with `{ apiFetch: jest.fn(), getAuthHeaders: jest.fn() }`
- Nodemailer: mock `nodemailer` with `{ createTransport: jest.fn().mockReturnValue({ sendMail: jest.fn() }) }`
