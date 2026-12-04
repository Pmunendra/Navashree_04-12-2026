require('dotenv').config();
require('./config/env').validateEnv(); // fail fast on missing/placeholder JWT_SECRET etc.
const express = require('express');
const cors = require('cors');
const path = require('path');

// const { syncDatabase } = require('./models');
const { syncDatabase } = require('./models');
const { ensureAdmin } = require('./services/adminBootstrap');
const { isConfigured: emailConfigured } = require('./services/emailService');
const { isConfigured: whatsappConfigured } = require('./services/whatsappService');

const authRoutes = require('./routes/authRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const packageRoutes = require('./routes/packageRoutes');
const contactRoutes = require('./routes/contactRoutes');
const consultationRoutes = require('./routes/consultationRoutes');
const careerRoutes = require('./routes/careerRoutes');

const app = express();

// ---- Core middleware ----
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS_ORIGIN defaults to "*" (allow any origin) — perfect for local development
// where the frontend is opened via file://, Live Server, etc. Restrict this to
// your real domain(s) before going to production.
const allowedOrigins = (process.env.CORS_ORIGIN || '*').split(',').map(s => s.trim());
app.use(cors({
  origin: allowedOrigins.includes('*') ? true : allowedOrigins,
  credentials: true
}));

// ---- Static admin panel (plain HTML/CSS/JS — no template engine needed) ----
// app.use('/admin', express.static(path.join(__dirname, 'public/admin')));
app.use('/admin', express.static(path.join(__dirname, 'public/admin')));

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public/admin/index.html'));
});
// Serve hospital website
app.use(express.static(path.join(__dirname, 'frontend')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// ---- API routes ----
app.use('/api/auth', authRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/packages', packageRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/consultations', consultationRoutes);
app.use('/api/careers', careerRoutes);

// Health/status check — also tells you exactly what's configured and what isn't.
// Open this in a browser any time to sanity-check your setup: /api/health
app.get('/api/health', (req, res) => res.json({
  success: true,
  message: 'Navashree Hospitals API is running.',
  config: {
    email: emailConfigured() ? 'configured' : 'NOT configured (emails will be logged to console only)',
    whatsapp: whatsappConfigured() ? 'configured' : 'NOT configured (WhatsApp messages will be logged to console only)'
  }
}));

// app.get('/', (req, res) => res.redirect('/admin'));

// ---- 404 + error handler ----
app.use((req, res) => res.status(404).json({ success: false, error: 'Route not found.' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ success: false, error: 'Internal server error.' });
});

const PORT = process.env.PORT || 5000;
(async () => {
  try {
    await syncDatabase();

    // Idempotent: creates the admin from ADMIN_* env vars only if it does not exist yet.
    const seeded = await ensureAdmin();
    if (seeded.status === 'no-admin-no-credentials') {
      console.error('❌ No admin account exists and ADMIN_USERNAME / ADMIN_EMAIL / ADMIN_PASSWORD are not set. ' +
        'Set them (see .env.example) and restart.');
      process.exit(1);
    }

    // app.listen(PORT, () => {
    //   // existing code
    // });
    app.listen(PORT, '0.0.0.0', () => {
    console.log(`Navashree Backend running on port ${PORT}`);
    console.log(`Admin Panel: http://localhost:${PORT}/admin`);
});

  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();
// (async () => {
//   try {
//     await syncDatabase();
//     app.listen(PORT, () => {
//       console.log('');
//       console.log('=================================================');
//       console.log(`🚀 Navashree Hospitals API running on http://localhost:${PORT}`);
//       console.log(`🔐 Admin panel available at   http://localhost:${PORT}/admin`);
//       console.log(`🩺 Health/config check at     http://localhost:${PORT}/api/health`);
//       console.log('-------------------------------------------------');
//       console.log(`📧 Email (SMTP):    ${emailConfigured() ? '✅ configured' : '⚠️  NOT configured — see .env (SMTP_*)'}`);
//       console.log(`💬 WhatsApp (Twilio): ${whatsappConfigured() ? '✅ configured' : '⚠️  NOT configured — see .env (TWILIO_*)'}`);
//       console.log('=================================================');
//       console.log('');
//     });
//   } catch (err) {
//     console.error('❌ Failed to start server — check your MySQL connection in .env:', err.message);
//     process.exit(1);
//   }
// })();
