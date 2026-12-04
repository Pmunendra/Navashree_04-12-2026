# Navashree – Admin Login Fix Report

## 1. Root cause (verified against the real source + database)

**Localhost 500 — a coding bug in `controllers/authController.js`.**
The debug line `console.log('[AUTH] Password match:', match)` sat *above* `const match = await bcrypt.compare(...)`.
JavaScript throws `ReferenceError: Cannot access 'match' before initialization` the moment a valid admin is found,
the `catch` swallows it and returns `500 "Login failed."`. Reproduced on the original code:
valid username → 500 every time. (A wrong username returned 401 *before* reaching that line, which is why it looked inconsistent.)

**Render 401 — split source of truth for the admin password + ephemeral SQLite.**
- `server.js` auto-created the admin with a **hardcoded** password (`admin123`) and ignored `ADMIN_PASSWORD` from `.env`.
  The stored hash in your `database.sqlite` matches `admin123` and does **not** match `.env` `ADMIN_PASSWORD`.
  Logging in with the `.env` password → `401 Invalid username or password.` (correct behaviour for the wrong password).
- `database.sqlite` is **tracked in git**, so Render deploys that snapshot; Render's disk is **ephemeral**
  (no Persistent Disk configured), so anything changed at runtime (a seed run, new rows) is lost on each deploy/restart and the
  admin silently reverts to the committed `admin123` hash — which is why the problem kept coming back.
- Note: I cannot see your Render dashboard. The 401 cause above is what the code + DB prove; confirm by trying `admin` / `admin123` on Render.

**Other bugs found and fixed**
| Issue | Fix |
|---|---|
| `server.js` required native `bcrypt` while the rest used `bcryptjs` (two libs, native build can fail on Render) | Removed `bcrypt`; `bcryptjs` everywhere (hashes are compatible) |
| Missing `JWT_SECRET` surfaced as a misleading 401 "Invalid or expired token" / 500 | Validated at startup; clear 500 + log if absent at runtime |
| Local `JWT_SECRET` is the example placeholder from `.env.example` | Warns in dev, **refuses to start in production** |
| `sync({ alter: true })` on every boot (rebuilds SQLite tables each start) | Default is now create-if-missing; `alter` only via `DB_SYNC_ALTER=true`, with automatic file backup first |
| `/api/auth/me` trusted the token blindly | Now reads the admin from the DB (deleted/reset account → 401) |
| DB, patient data and backups not git-ignored | `.gitignore` updated (`*.sqlite`, backups) |

## 2. Modified / new files
Modified: `controllers/authController.js`, `middleware/auth.js`, `server.js`, `config/db.js`, `models/index.js`,
`seed/createAdmin.js`, `.env.example`, `.gitignore`, `package.json`, `package-lock.json` (bcrypt removed).
New: `config/env.js`, `services/adminBootstrap.js`, `scripts/auth-smoke-test.js`, `AUTH_FIX_REPORT.md`.
Untouched: frontend, admin panel UI, all other controllers/routes/models, `database.sqlite` (byte-identical).

## 3. Environment variables
| Variable | Required | Purpose |
|---|---|---|
| `JWT_SECRET` | **Yes** | Signs/verifies tokens. ≥32 random chars. `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | No (`7d`) | Token lifetime |
| `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Only if no admin exists yet / when resetting | Admin is created from these if that username is missing. Never overwrites an existing admin |
| `ADMIN_FORCE_RESET` | No | `true` for ONE start to reset that admin's password to `ADMIN_PASSWORD`; then remove it |
| `DB_STORAGE` | Render: **Yes** | Absolute SQLite path, e.g. `/var/data/navashree.sqlite` (Persistent Disk). Empty locally → `backend/database.sqlite` |
| `DB_SYNC_ALTER` | No | `true` for ONE run after model column changes (backup is taken) |
| `NODE_ENV` | Render: `production` | Enables strict checks (placeholder secret / weak admin password rejected) |

## 4. Localhost
1. `cd backend && npm install` (keep your existing `.env`; set a real `JWT_SECRET`, see above).
2. `npm start` — expect: `SQLite connection established`, `Tables verified`, `Admin "admin" already exists — left unchanged`.
3. Your existing local admin still has the old password **`admin123`**. Change it: set `ADMIN_PASSWORD=<new strong password>` and run `npm run seed:admin`.
4. Open `http://localhost:5000/admin` and log in. `npm run test:auth` runs the full automated check on a temporary DB.

## 5. Render
1. Untrack the DB and push: `git rm --cached database.sqlite && git add -A && git commit -m "Harden admin auth" && git push`.
   (The old DB stays in git *history* — keep the repo private, or purge history, as it contains appointment data.)
2. Render → your service → **Disks** → add a Persistent Disk, mount path `/var/data` (requires a paid instance; SQLite on the free tier is wiped on every deploy/restart — no code can change that. Alternative: move to Render Postgres).
3. **Environment**: `NODE_ENV=production`, `JWT_SECRET`, `ADMIN_NAME`, `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (strong), `DB_STORAGE=/var/data/navashree.sqlite`.
4. Build `npm install`, Start `npm start`. Deploy; logs should show `Admin "<username>" created.`
5. After the first successful login, nothing else is needed: restarts keep the admin; the password is never overwritten without `ADMIN_FORCE_RESET=true`.
6. Locked out? Set `ADMIN_PASSWORD` + `ADMIN_FORCE_RESET=true`, redeploy, log in, delete `ADMIN_FORCE_RESET`.

## 6. Testing report
Automated (`npm run test:auth`, temp DB, real server process): **33 passed, 0 failed**
- Startup: missing `JWT_SECRET` → refuses to start; production + placeholder secret → refuses; empty DB without `ADMIN_*` → refuses; production + weak admin password → refuses.
- Login: valid → 200 + token; invalid username → 401; invalid password → 401; missing username/password/empty body → 400; malformed JSON and object-injection payload → rejected; trailing space in username trimmed; response contains no hash.
- JWT: verifies with `JWT_SECRET`, contains id/username; `/api/auth/me` → 200 + profile (no hash); no token / tampered / wrong-secret / expired / deleted-admin → 401.
- Persistence: 3 restarts → still exactly 1 admin, existing rows preserved, login still works, admin not recreated.
- Password safety: different `ADMIN_PASSWORD` on a normal start is **not** applied; `ADMIN_FORCE_RESET=true` applies it; no secret/password in logs.

Manual, against a copy of **your uploaded `database.sqlite`**:
- Original code: valid login → **500** (`Cannot access 'match' before initialization`) — reproduced.
- Fixed code: `admin` / `admin123` → 200; wrong password → 401; all table rows byte-for-byte identical after boot; model columns all present in DB (so create-if-missing sync is safe).

Not testable from here: the live Render deployment (no access) — follow section 5 and check the deploy logs for the lines listed above.

## 7. Recommended next steps (not changed)
Rate-limit `/api/auth/login` (e.g. `express-rate-limit`); rotate the admin password away from `admin123`; restrict `CORS_ORIGIN` from `*` in production.
