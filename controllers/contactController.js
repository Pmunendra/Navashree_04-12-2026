const { ContactMessage } = require('../models');
const { sendMail, adminNotificationHtml, patientConfirmationHtml } = require('../services/emailService');
const { notifyAdminWhatsApp } = require('../services/whatsappService');

// POST /api/contact — public, called from the Contact Us page form
exports.createContactMessage = async (req, res) => {
  try {
    const { name, email, phone, message } = req.body;
    if (!name || !email || !phone || !message) {
      return res.status(400).json({ success: false, error: 'name, email, phone and message are required.' });
    }

    const entry = await ContactMessage.create({ name, email, phone, message });

    sendMail({
      to: process.env.ADMIN_NOTIFICATION_EMAIL,
      subject: `✉️ New Contact Message — ${name}`,
      html: adminNotificationHtml({ heading: "You've received a new contact message", rows: [['Name', name], ['Email', email], ['Phone', phone], ['Message', message]] })
    });
    notifyAdminWhatsApp(`✉️ *You've received a new contact message!*\n\nName: ${name}\nPhone: ${phone}\nEmail: ${email}\nMessage: ${message}`);

    sendMail({
      to: email,
      subject: `✅ We've received your message — ${process.env.HOSPITAL_NAME || 'Navashree Hospitals'}`,
      html: patientConfirmationHtml({
        name,
        heading: 'Thanks for reaching out!',
        message: `We've received your message and our team will get back to you shortly.`,
        rows: [['Your message', message]]
      })
    });

    res.status(201).json({ success: true, data: entry });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Something went wrong while sending your message.' });
  }
};

exports.listContactMessages = async (req, res) => {
  const items = await ContactMessage.findAll({ order: [['created_at', 'DESC']] });
  res.json({ success: true, data: items });
};

exports.updateStatus = async (req, res) => {
  const { status } = req.body;
  const item = await ContactMessage.findByPk(req.params.id);
  if (!item) return res.status(404).json({ success: false, error: 'Not found.' });
  item.status = status;
  await item.save();
  res.json({ success: true, data: item });
};
