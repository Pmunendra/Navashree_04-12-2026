const { Consultation } = require('../models');
const { sendMail, adminNotificationHtml, patientConfirmationHtml } = require('../services/emailService');
const { notifyAdminWhatsApp, sendWhatsApp } = require('../services/whatsappService');

// POST /api/consultations — public, called from the International Patients "Request a Consultation" form
exports.createConsultation = async (req, res) => {
  try {
    const { name, country, phone, email, treatment, message } = req.body;
    if (!name || !country || !phone || !email || !treatment) {
      return res.status(400).json({ success: false, error: 'name, country, phone, email and treatment are required.' });
    }

    const entry = await Consultation.create({ name, country, phone, email, treatment, message: message || null });

    const rows = [['Name', name], ['Country', country], ['Phone', phone], ['Email', email], ['Treatment', treatment], ['Notes', message]];

    sendMail({
      to: process.env.ADMIN_NOTIFICATION_EMAIL,
      subject: `🌍 New International Consultation Request — ${name}`,
      html: adminNotificationHtml({ heading: "You've received a new international consultation request", rows })
    });
    notifyAdminWhatsApp(`🌍 *You've received a new international consultation request!*\n\nName: ${name}\nCountry: ${country}\nPhone: ${phone}\nTreatment: ${treatment}`);

    sendMail({
      to: email,
      subject: `✅ Your consultation request has been successfully accepted — ${process.env.HOSPITAL_NAME || 'Navashree Hospitals'}`,
      html: patientConfirmationHtml({
        name,
        heading: 'Your consultation request has been successfully accepted!',
        message: `Our international patient care team will review your case and respond within 24–48 hours with a treatment plan and cost estimate.`,
        rows: [['Treatment', treatment]]
      })
    });
    sendWhatsApp({ to: phone, body: `✅ Hi ${name}, your consultation request regarding *${treatment}* has been successfully accepted! Our international patient care team will respond within 24–48 hours.` });

    res.status(201).json({ success: true, data: entry });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Something went wrong while sending your request.' });
  }
};

exports.listConsultations = async (req, res) => {
  const items = await Consultation.findAll({ order: [['created_at', 'DESC']] });
  res.json({ success: true, data: items });
};

exports.updateStatus = async (req, res) => {
  const { status } = req.body;
  const item = await Consultation.findByPk(req.params.id);
  if (!item) return res.status(404).json({ success: false, error: 'Not found.' });
  item.status = status;
  await item.save();
  res.json({ success: true, data: item });
};
