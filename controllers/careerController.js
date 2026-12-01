const { CareerApplication } = require('../models');
const { sendMail, adminNotificationHtml, patientConfirmationHtml } = require('../services/emailService');
const { notifyAdminWhatsApp, sendWhatsApp } = require('../services/whatsappService');

// POST /api/careers — public, used by Careers / Research / Events "quick apply" forms
exports.createApplication = async (req, res) => {
  try {
    const { subject, category, name, phone, email, message } = req.body;
    if (!subject || !name || !phone || !email) {
      return res.status(400).json({ success: false, error: 'subject, name, phone and email are required.' });
    }

    const entry = await CareerApplication.create({
      subject,
      category: ['career', 'research', 'event'].includes(category) ? category : 'career',
      name, phone, email,
      message: message || null
    });

    const rows = [['Subject', subject], ['Category', category || 'career'], ['Name', name], ['Phone', phone], ['Email', email], ['Message', message]];

    sendMail({
      to: process.env.ADMIN_NOTIFICATION_EMAIL,
      subject: `📩 New Enquiry (${category || 'career'}) — ${subject}`,
      html: adminNotificationHtml({ heading: "You've received a new enquiry", rows })
    });
    notifyAdminWhatsApp(`📩 *You've received a new enquiry!*\n\nSubject: ${subject}\nName: ${name}\nPhone: ${phone}\nEmail: ${email}`);

    sendMail({
      to: email,
      subject: `✅ We've received your enquiry — ${process.env.HOSPITAL_NAME || 'Navashree Hospitals'}`,
      html: patientConfirmationHtml({
        name,
        heading: 'Your enquiry has been successfully received!',
        message: `Thanks for reaching out regarding "${subject}". Our team will get back to you soon.`,
      })
    });
    sendWhatsApp({ to: phone, body: `✅ Hi ${name}, your enquiry regarding *${subject}* has been successfully received! Our team will get back to you soon.` });

    res.status(201).json({ success: true, data: entry });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Something went wrong while sending your enquiry.' });
  }
};

exports.listApplications = async (req, res) => {
  const items = await CareerApplication.findAll({ order: [['created_at', 'DESC']] });
  res.json({ success: true, data: items });
};

exports.updateStatus = async (req, res) => {
  const { status } = req.body;
  const item = await CareerApplication.findByPk(req.params.id);
  if (!item) return res.status(404).json({ success: false, error: 'Not found.' });
  item.status = status;
  await item.save();
  res.json({ success: true, data: item });
};
