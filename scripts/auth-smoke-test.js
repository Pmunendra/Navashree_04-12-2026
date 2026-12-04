/**
 * Auth smoke test:   npm run test:auth
 * Boots the real server several times against a TEMPORARY SQLite file (your real
 * database.sqlite is never touched) and checks the whole admin-login flow.
 */
const { spawn } = require('child_process');
const net = require('net');
const os = require('os');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');

const ROOT = path.join(__dirname, '..');
const TMP_DB = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'navashree-auth-')), 'test.sqlite');
const SECRET = 'test_' + require('crypto').randomBytes(24).toString('hex');
const PASS = 'Str0ng-Test-Pass!';
let passed = 0, failed = 0;

const freePort = () => new Promise(r => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
function check(name, cond, extra = '') {
  cond ? passed++ : failed++;
  console.log(`${cond ? '  PASS' : '  FAIL'}  ${name}${cond ? '' : '  ' + extra}`);
}

// Every variable is set explicitly ('' = unset) so dotenv can't fill gaps from a local .env.
function baseEnv(over = {}) {
  return { ...process.env, NODE_ENV: 'test', RENDER: '', DB_STORAGE: TMP_DB, DB_SYNC_ALTER: '', JWT_SECRET: SECRET,
    JWT_EXPIRES_IN: '1h', ADMIN_NAME: 'Test Admin', ADMIN_USERNAME: 'tester', ADMIN_EMAIL: 'tester@example.com',
    ADMIN_PASSWORD: PASS, ADMIN_FORCE_RESET: '', ...over };
}

function start(env) {
  return new Promise(async (resolve) => {
    const port = await freePort();
    const child = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: { ...env, PORT: String(port) } });
    let out = '';
    const onData = d => { out += d; if (/running on port/.test(out)) resolve({ child, port, out: () => out, up: true }); };
    child.stdout.on('data', onData); child.stderr.on('data', d => (out += d));
    child.on('exit', code => resolve({ child, port, out: () => out, up: false, code }));
  });
}
const stop = s => new Promise(r => { if (s.child.exitCode !== null) return r(); s.child.on('exit', r); s.child.kill(); });
const post = (s, body, raw) => fetch(`http://127.0.0.1:${s.port}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: raw ?? JSON.stringify(body) });
const me = (s, token) => fetch(`http://127.0.0.1:${s.port}/api/auth/me`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
const db = (sql) => new Promise((res, rej) => { const sq = require('sqlite3'); const d = new sq.Database(TMP_DB); d.all(sql, (e, r) => { d.close(); e ? rej(e) : res(r); }); });

(async () => {
  console.log('\n[1] Startup validation');
  let s = await start(baseEnv({ JWT_SECRET: '' }));
  check('server refuses to start when JWT_SECRET is missing', !s.up && s.code === 1 && /JWT_SECRET is not set/.test(s.out()));
  s = await start(baseEnv({ NODE_ENV: 'production', JWT_SECRET: 'replace_with_a_long_random_secret_string' }));
  check('production refuses placeholder JWT_SECRET', !s.up && s.code === 1);
  fs.rmSync(TMP_DB, { force: true });
  s = await start(baseEnv({ ADMIN_USERNAME: '', ADMIN_EMAIL: '', ADMIN_PASSWORD: '' }));
  check('empty DB + no ADMIN_* credentials -> refuses to start (no silent default admin)', !s.up && s.code === 1);
  fs.rmSync(TMP_DB, { force: true });
  s = await start(baseEnv({ NODE_ENV: 'production', JWT_SECRET: SECRET, ADMIN_PASSWORD: 'admin123' }));
  check('production refuses weak ADMIN_PASSWORD', !s.up && s.code === 1);
  fs.rmSync(TMP_DB, { force: true });

  console.log('\n[2] Login flow (fresh database)');
  s = await start(baseEnv());
  check('server starts and seeds admin', s.up && /Admin "tester" created/.test(s.out()), s.out());
  let r = await post(s, { username: 'tester', password: PASS }); let j = await r.json();
  check('valid login -> 200 + token', r.status === 200 && j.success && typeof j.token === 'string');
  check('response never contains password_hash', !JSON.stringify(j).includes('password_hash') && !JSON.stringify(j).includes('$2'));
  const token = j.token;
  const decoded = jwt.verify(token, SECRET);
  check('JWT verifies with JWT_SECRET and carries id/username', decoded.id === 1 && decoded.username === 'tester');
  r = await post(s, { username: 'tester ', password: PASS });
  check('username with trailing space still logs in (trimmed)', r.status === 200);
  r = await post(s, { username: 'nobody', password: PASS });
  check('invalid username -> 401', r.status === 401);
  r = await post(s, { username: 'tester', password: 'wrong-password' });
  check('invalid password -> 401', r.status === 401);
  r = await post(s, { username: 'tester' }); check('missing password -> 400', r.status === 400);
  r = await post(s, { password: PASS }); check('missing username -> 400', r.status === 400);
  r = await post(s, {}); check('empty body -> 400', r.status === 400);
  r = await post(s, null, 'not json at all'); check('malformed JSON -> no 200 / no crash', r.status >= 400);
  r = await post(s, { username: { $ne: 1 }, password: { $ne: 1 } }); check('object-injection payload -> 400', r.status === 400);

  console.log('\n[3] /api/auth/me and token verification');
  r = await me(s, token); j = await r.json();
  check('/me with valid token -> 200 + admin profile', r.status === 200 && j.admin.username === 'tester' && j.admin.email === 'tester@example.com' && !('password_hash' in j.admin));
  r = await me(s); check('/me without token -> 401', r.status === 401);
  r = await me(s, token.slice(0, -3) + 'abc'); check('/me with tampered token -> 401', r.status === 401);
  r = await me(s, jwt.sign({ id: 1 }, 'some-other-secret')); check('/me with token signed by another secret -> 401', r.status === 401);
  r = await me(s, jwt.sign({ id: 1 }, SECRET, { expiresIn: -10 })); check('/me with expired token -> 401', r.status === 401);
  r = await me(s, jwt.sign({ id: 999 }, SECRET)); check('/me with valid token for deleted admin -> 401', r.status === 401);

  console.log('\n[4] Persistence & no duplicates across restarts');
  await db("insert into appointments (name,phone,email,department,created_at,updated_at) values ('Sentinel','000','s@x.com','Gen','2026-01-01','2026-01-01')");
  const before = (await db('select count(*) c from appointments'))[0].c;
  await stop(s);
  for (let i = 0; i < 2; i++) { s = await start(baseEnv()); await stop(s); }
  s = await start(baseEnv());
  check('restart logs "already exists", does not recreate', /already exists/.test(s.out()));
  check('still exactly 1 admin after 3 restarts', (await db('select count(*) c from admins'))[0].c === 1);
  check('existing rows preserved after restarts', (await db('select count(*) c from appointments'))[0].c === before);
  r = await post(s, { username: 'tester', password: PASS }); check('login still works after restarts', r.status === 200);
  await stop(s);

  console.log('\n[5] Password is NOT overwritten by a normal start with a different ADMIN_PASSWORD');
  s = await start(baseEnv({ ADMIN_PASSWORD: 'Another-Password-9' }));
  r = await post(s, { username: 'tester', password: PASS }); check('old password still valid', r.status === 200);
  r = await post(s, { username: 'tester', password: 'Another-Password-9' }); check('env password NOT applied without ADMIN_FORCE_RESET', r.status === 401);
  await stop(s);

  console.log('\n[6] Explicit reset with ADMIN_FORCE_RESET=true');
  s = await start(baseEnv({ ADMIN_PASSWORD: 'Another-Password-9', ADMIN_FORCE_RESET: 'true' }));
  check('reset is logged with a warning (no password in log)', /RESET/.test(s.out()) && !s.out().includes('Another-Password-9'));
  r = await post(s, { username: 'tester', password: 'Another-Password-9' }); check('new password works', r.status === 200);
  r = await post(s, { username: 'tester', password: PASS }); check('old password rejected', r.status === 401);
  check('still exactly 1 admin', (await db('select count(*) c from admins'))[0].c === 1);
  check('no secrets/passwords in server log', !s.out().includes(SECRET) && !s.out().includes(PASS));
  await stop(s);

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  fs.rmSync(path.dirname(TMP_DB), { recursive: true, force: true });
  process.exit(failed ? 1 : 0);
})();
