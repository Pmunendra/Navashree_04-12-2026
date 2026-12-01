const nodemailer = require('nodemailer');
require('dotenv').config();

let transporter = null;
let verified = false;

function isConfigured() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD);
}

function getTransporter() {
  if (transporter) return transporter;
  if (!isConfigured()) return null;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true', // true for port 465, false for 587/others
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD
    }
  });

  // Verify once at startup so connection problems show up immediately in the console
  // instead of silently failing the first time a patient submits a form.
  transporter.verify((err) => {
    if (err) {
      console.error('❌ SMTP verification failed — check SMTP_* values in .env:', err.message);
    } else if (!verified) {
      verified = true;
      console.log('✅ SMTP connected — emails will be sent for real.');
    }
  });

  return transporter;
}

/**
 * Send an email. If SMTP isn't configured, logs to console instead of throwing,
 * so the rest of the request (saving to DB, sending WhatsApp) still succeeds.
 */
async function sendMail({ to, subject, html }) {
  if (!to) return { skipped: true, reason: 'no recipient' };

  const t = getTransporter();
  if (!t) {
    console.log(`📧 [EMAIL SKIPPED — SMTP not configured in .env] To: ${to} | Subject: ${subject}`);
    return { skipped: true };
  }
  try {
    const info = await t.sendMail({
      from: `"${process.env.SMTP_FROM_NAME || process.env.HOSPITAL_NAME || 'Navashree Hospitals'}" <${process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER}>`,
      to,
      subject,
      html
    });
    console.log(`📧 Email sent to ${to} (${info.messageId})`);
    return info;
  } catch (err) {
    console.error(`❌ Email to ${to} failed:`, err.message);
    return { error: err.message };
  }
}

const HOSPITAL_NAME = () => process.env.HOSPITAL_NAME || 'Navashree Hospitals';
const HOSPITAL_PHONE = () => process.env.HOSPITAL_PHONE || '+91 40 4244 4222';
const HOSPITAL_EMAIL = () => process.env.HOSPITAL_EMAIL || 'info@navashreehospitals.com';

function emailShell(innerHtml) {
  return `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;background:#F3F5F8;padding:24px 0">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #E5E9F0">
      <div style="background:#0B2C5C;padding:22px 26px;text-align:center">
        <div style="color:#fff;font-size:18px;font-weight:800;letter-spacing:.5px">${HOSPITAL_NAME().toUpperCase()}</div>
      </div>
      <div style="padding:26px">
        ${innerHtml}
      </div>
      <div style="background:#F7F8FA;padding:16px 26px;text-align:center;font-size:11.5px;color:#8a94a6;border-top:1px solid #E5E9F0">
        ${HOSPITAL_NAME()} · 📞 ${HOSPITAL_PHONE()} · ✉ ${HOSPITAL_EMAIL()}<br>
        This is an automated message — please do not reply directly to this email.
      </div>
    </div>
  </div>`;
}

function rowsTable(rows) {
  return `
    <table style="width:100%;border-collapse:collapse;margin-top:14px">
      ${rows.map(([label, value]) => `
        <tr>
          <td style="padding:9px 0;border-bottom:1px solid #EEF1F5;font-weight:700;color:#33415c;width:150px;font-size:13px;vertical-align:top">${label}</td>
          <td style="padding:9px 0;border-bottom:1px solid #EEF1F5;color:#1F2937;font-size:13px;vertical-align:top">${value ?? '—'}</td>
        </tr>`).join('')}
    </table>`;
}

/**
 * INTERNAL / ADMIN notification — used whenever a new form is submitted.
 * "heading" is a short alert line, e.g. "You've received a new appointment"
 */
function adminNotificationHtml({ heading, rows }) {
  return emailShell(`
    <div style="display:inline-block;background:#FFF3E0;color:#B96A00;font-size:11.5px;font-weight:800;letter-spacing:.5px;padding:4px 10px;border-radius:20px;margin-bottom:12px">NEW SUBMISSION</div>
    <h2 style="margin:0 0 4px;font-size:19px;color:#0B2C5C">${heading}</h2>
    <p style="margin:0;font-size:13px;color:#667085">Log in to the admin panel to view full details and update status.</p>
    ${rowsTable(rows)}
  `);
}

/**
 * PATIENT-FACING confirmation — friendly tone, used to reassure the patient
 * their submission was received.
 */
function patientConfirmationHtml({ name, heading, message, rows }) {
  return emailShell(`
    <div style="width:48px;height:48px;border-radius:50%;background:#E5F5EA;color:#2E8B57;font-size:24px;line-height:48px;text-align:center;margin-bottom:14px">✓</div>
    <h2 style="margin:0 0 8px;font-size:19px;color:#0B2C5C">${heading}</h2>
    <p style="margin:0 0 6px;font-size:14px;color:#3a4a63">Hi ${name || 'there'},</p>
    <p style="margin:0;font-size:14px;color:#3a4a63;line-height:1.7">${message}</p>
    ${rows ? rowsTable(rows) : ''}
  `);
}

module.exports = { sendMail, adminNotificationHtml, patientConfirmationHtml, isConfigured };
