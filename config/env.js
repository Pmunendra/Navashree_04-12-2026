/**
 * Startup environment validation.
 * Call validateEnv() once, right after dotenv.config(), BEFORE the server starts
 * listening. It never prints secret values — only which variables are wrong.
 */
const PLACEHOLDER_SECRET = /replace_with|changeme|your_?secret|example|^secret$/i;

function isProduction() {
  return process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER);
}

function validateEnv() {
  const errors = [];
  const warnings = [];
  const prod = isProduction();
  const secret = process.env.JWT_SECRET || '';

  // ---- JWT_SECRET: login cannot work without it ----
  if (!secret) {
    errors.push('JWT_SECRET is not set. Generate one with: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"');
  } else if (PLACEHOLDER_SECRET.test(secret) || secret.length < 32) {
    const msg = 'JWT_SECRET is a placeholder or shorter than 32 characters. Use a long random value.';
    (prod ? errors : warnings).push(msg);
  }

  // ---- Database location ----
  if (process.env.RENDER && !process.env.DB_STORAGE) {
    warnings.push(
      'Running on Render without DB_STORAGE. The default SQLite file lives on Render\'s EPHEMERAL disk and is ' +
      'reset on every deploy/restart. Attach a Persistent Disk and set DB_STORAGE (e.g. /var/data/navashree.sqlite).'
    );
  }

  warnings.forEach(w => console.warn(`⚠️  [ENV] ${w}`));
  if (errors.length) {
    errors.forEach(e => console.error(`❌ [ENV] ${e}`));
    console.error('❌ [ENV] Fix the variables above (see .env.example) and restart.');
    process.exit(1);
  }
  return { warnings };
}

module.exports = { validateEnv, isProduction };
