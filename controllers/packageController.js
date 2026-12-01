const { PackageBooking } = require('../models');
const { sendMail, adminNotificationHtml, patientConfirmationHtml } = require('../services/emailService');
const { notifyAdminWhatsApp, sendWhatsApp } = require('../services/whatsappService');

// POST /api/packages — public, called from the "Book a Health Package" form
exports.createPackageBooking = async (req, res) => {
  try {
    const { package: packageName, name, phone, email, date, slot, mode, address, price } = req.body;

    if (!packageName || !name || !phone || !email) {
      return res.status(400).json({ success: false, error: 'package, name, phone and email are required.' });
    }

    const booking = await PackageBooking.create({
      package_name: packageName,
      package_price: price || null,
      name, phone, email,
      preferred_date: date || null,
      time_slot: slot || null,
      collection_mode: mode || null,
      address: address || null
    });

    const rows = [
      ['Package', packageName], ['Price', price], ['Name', name], ['Phone', phone], ['Email', email],
      ['Preferred Date', date], ['Time Slot', slot], ['Sample Collection', mode], ['Address', address]
    ];

    sendMail({
      to: process.env.ADMIN_NOTIFICATION_EMAIL,
      subject: `🧪 New Health Package Booking — ${packageName}`,
      html: adminNotificationHtml({ heading: "You've received a new health package booking", rows })
    });
    notifyAdminWhatsApp(
      `🧪 *You've received a new health package booking!*\n\nPackage: ${packageName}\nName: ${name}\nPhone: ${phone}\nDate: ${date || '—'}\nSlot: ${slot || '—'}\nCollection: ${mode || '—'}`
    );

    sendMail({
      to: email,
      subject: `✅ Your health package booking has been successfully accepted — ${packageName}`,
      html: patientConfirmationHtml({
        name,
        heading: 'Your health package booking has been successfully accepted!',
        message: `We've received your booking for <b>${packageName}</b>. Our team will confirm your ${slot ? 'time slot' : 'appointment'} shortly.`,
        rows: [['Package', packageName], ['Date', date], ['Time Slot', slot], ['Sample Collection', mode]]
      })
    });
    sendWhatsApp({
      to: phone,
      body: `✅ Hi ${name}, your booking for *${packageName}* has been successfully accepted!\n\nWe'll confirm your ${slot || 'slot'} shortly. — ${process.env.HOSPITAL_NAME || 'Navashree Hospitals'}`
    });

    res.status(201).json({ success: true, data: booking });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Something went wrong while saving your booking.' });
  }
};

exports.listPackageBookings = async (req, res) => {
  const items = await PackageBooking.findAll({ order: [['created_at', 'DESC']] });
  res.json({ success: true, data: items });
};

exports.updateStatus = async (req, res) => {
  const { status } = req.body;
  const item = await PackageBooking.findByPk(req.params.id);
  if (!item) return res.status(404).json({ success: false, error: 'Not found.' });
  item.status = status;
  await item.save();
  res.json({ success: true, data: item });
};
