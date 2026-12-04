// require('dotenv').config();

// let client = null;

// function isConfigured() {
//   return !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_WHATSAPP_FROM);
// }

// function getClient() {
//   if (client) return client;
//   if (!isConfigured()) return null;
//   const twilio = require('twilio');
//   client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
//   return client;
// }

// /**
//  * Send a WhatsApp message via Twilio. "to" must be a plain phone number with
//  * country code, e.g. "919999999999" — the "whatsapp:+" prefix is added here.
//  * If Twilio isn't configured, logs to console instead of throwing.
//  */
// async function sendWhatsApp({ to, body }) {
//   if (!to) return { skipped: true, reason: 'no recipient' };

//   const c = getClient();
//   const from = process.env.TWILIO_WHATSAPP_FROM;

//   if (!c) {
//     console.log(`💬 [WHATSAPP SKIPPED — Twilio not configured in .env] To: ${to} | Message:\n${body}\n`);
//     return { skipped: true };
//   }

//   try {
//     const cleanTo = to.toString().replace(/[^\d]/g, '');
//     const msg = await c.messages.create({ from, to: `whatsapp:+${cleanTo}`, body });
//     console.log(`💬 WhatsApp sent to +${cleanTo} (sid: ${msg.sid})`);
//     return msg;
//   } catch (err) {
//     // Twilio sandbox numbers must first send the join code from WhatsApp —
//     // error 63007/63016 usually means the recipient hasn't joined the sandbox yet.
//     console.error(`❌ WhatsApp to ${to} failed:`, err.message);
//     return { error: err.message };
//   }
// }

// /** Notify the hospital's admin WhatsApp number about a new record */
// async function notifyAdminWhatsApp(body) {
//   return sendWhatsApp({ to: process.env.ADMIN_WHATSAPP_NUMBER, body });
// }

// module.exports = { sendWhatsApp, notifyAdminWhatsApp, isConfigured };
require('dotenv').config();

let client = null;

// function isConfigured() {
//   return !!(
//     process.env.TWILIO_ACCOUNT_SID &&
//     process.env.TWILIO_AUTH_TOKEN &&
//     process.env.TWILIO_WHATSAPP_FROM
//   );
// }

function isConfigured() {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const from = process.env.TWILIO_WHATSAPP_FROM?.trim();

  return !!(
    sid &&
    sid.startsWith("AC") &&
    token &&
    from &&
    from.startsWith("whatsapp:")
  );
}


function getClient() {
  if (client) return client;
  if (!isConfigured()) return null;

  const twilio = require('twilio');
  client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );

  return client;
}

async function sendWhatsApp({ to, body }) {

  if (!to) {
    return { skipped: true, reason: "No recipient" };
  }

  const c = getClient();
  const from = process.env.TWILIO_WHATSAPP_FROM;

  if (!c) {
    console.log("Twilio not configured");
    return { skipped: true };
  }

  try {

    // Remove spaces, +, -, ()
    let cleanTo = to.toString().replace(/\D/g, "");

    // Remove leading zeros
    cleanTo = cleanTo.replace(/^0+/, "");

    // Add India country code
    if (cleanTo.length === 10) {
      cleanTo = "91" + cleanTo;
    }

    console.log("Sending WhatsApp To :", cleanTo);

    const msg = await c.messages.create({
      from,
      to: `whatsapp:+${cleanTo}`,
      body
    });

    console.log(`✅ WhatsApp sent to +${cleanTo}`);
    return msg;

  } catch (err) {

    console.error("❌ WhatsApp Error:", err.message);

    return {
      error: err.message
    };
  }
}

async function notifyAdminWhatsApp(body) {
  return sendWhatsApp({
    to: process.env.ADMIN_WHATSAPP_NUMBER,
    body
  });
}

module.exports = {
  sendWhatsApp,
  notifyAdminWhatsApp,
  isConfigured
};