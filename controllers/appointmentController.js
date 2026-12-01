const { Appointment } = require('../models');
const { sendMail, adminNotificationHtml, patientConfirmationHtml } = require('../services/emailService');
const { notifyAdminWhatsApp, sendWhatsApp } = require('../services/whatsappService');

// POST /api/appointments  — public, called from the "Book an Appointment" form
exports.createAppointment = async (req, res) => {
  try {
    const { name, phone, email, department, doctor, date, message } = req.body;

    if (!name || !phone || !email || !department) {
      return res.status(400).json({ success: false, error: 'name, phone, email and department are required.' });
    }

    const appointment = await Appointment.create({
      name, phone, email, department,
      doctor: doctor || null,
      preferred_date: date || null,
      message: message || null
    });

    const rows = [
      ['Name', name], ['Phone', phone], ['Email', email],
      ['Department', department], ['Preferred Doctor', doctor],
      ['Preferred Date', date], ['Notes', message]
    ];

    // ---- Notify the hospital admin ----
    sendMail({
      to: process.env.ADMIN_NOTIFICATION_EMAIL,
      subject: `🩺 New Appointment Received — ${name}`,
      html: adminNotificationHtml({ heading: "You've received a new appointment", rows })
    });
    notifyAdminWhatsApp(
      `🩺 *You've received a new appointment!*\n\nName: ${name}\nPhone: ${phone}\nDepartment: ${department}\nDoctor: ${doctor || '—'}\nPreferred Date: ${date || '—'}\n\nCheck the admin panel for full details.`
    );

    // ---- Confirm to the patient ----
    sendMail({
      to: email,
      subject: `✅ Your appointment has been successfully accepted — ${process.env.HOSPITAL_NAME || 'Navashree Hospitals'}`,
      html: patientConfirmationHtml({
        name,
        heading: 'Your appointment has been successfully accepted!',
        message: `We've received your appointment request for <b>${department}</b>. Our team will call you shortly to confirm your exact time slot.`,
        rows: [['Department', department], ['Preferred Doctor', doctor], ['Preferred Date', date]]
      })
    });
    sendWhatsApp({
      to: phone,
      body: `✅ Hi ${name}, your appointment for *${department}* at ${process.env.HOSPITAL_NAME || 'Navashree Hospitals'} has been successfully accepted!\n\nOur team will call you shortly to confirm your exact time slot.\n\nNeed help sooner? Call us at ${process.env.HOSPITAL_PHONE || '+91 40 4244 4222'}.`
    });

    res.status(201).json({ success: true, data: appointment });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Something went wrong while saving your appointment.' });
  }
};

// GET /api/appointments — admin only
exports.listAppointments = async (req, res) => {
  const items = await Appointment.findAll({ order: [['created_at', 'DESC']] });
  res.json({ success: true, data: items });
};

// PATCH /api/appointments/:id/status — admin only
// PATCH /api/appointments/:id/status — admin only
exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const item = await Appointment.findByPk(req.params.id);
    console.log("==================================");
    console.log("🔥 UPDATE STATUS API CALLED");
    console.log("Status :", status);
    console.log("Phone  :", item.phone);
    console.log("Email  :", item.email);
    console.log("==================================");

    if (!item) {
      return res.status(404).json({
        success: false,
        error: "Appointment not found."
      });
    }

    item.status = status;
    await item.save();

    let heading = "";
    let message = "";
    let whatsappMessage = "";

    switch (status) {

      case "confirmed":
        heading = "Your Appointment is Confirmed ✅";
        message = `Your appointment with <b>${process.env.HOSPITAL_NAME || "Navashree Hospitals"}</b> has been confirmed. We look forward to seeing you.`;

        whatsappMessage =
`✅ Hi ${item.name},

Your appointment has been *CONFIRMED*.

🏥 Hospital : ${process.env.HOSPITAL_NAME || "Navashree Hospitals"}
🩺 Department : ${item.department}

Please arrive 15 minutes before your scheduled time.

Thank you.`;
        break;

      case "completed":
        heading = "Appointment Completed ✅";
        message = `Your appointment has been successfully completed. Thank you for choosing ${process.env.HOSPITAL_NAME || "Navashree Hospitals"}.`;

        whatsappMessage =
`✅ Hi ${item.name},

Your appointment has been *COMPLETED*.

Thank you for visiting ${process.env.HOSPITAL_NAME || "Navashree Hospitals"}.

Take care and stay healthy ❤️`;
        break;

      case "cancelled":
        heading = "Appointment Cancelled ❌";
        message = `We regret to inform you that your appointment has been cancelled. Please contact our hospital to schedule another appointment.`;

        whatsappMessage =
`❌ Hi ${item.name},

Your appointment has been *CANCELLED*.

Please contact us to book another appointment.

📞 ${process.env.HOSPITAL_PHONE || "+91 40 4244 4222"}

Thank you.`;
        break;

      default:
        heading = "Appointment Status Updated";
        message = `Your appointment status has been updated to <b>${status}</b>.`;

        whatsappMessage =
`Hello ${item.name},

Your appointment status has been updated to:

${status}`;
    }

    // ================= EMAIL =================

    await sendMail({
      to: item.email,
      subject: `${heading} - ${process.env.HOSPITAL_NAME || "Navashree Hospitals"}`,
      html: patientConfirmationHtml({
        name: item.name,
        heading,
        message,
        rows: [
          ["Department", item.department],
          ["Doctor", item.doctor || "-"],
          ["Preferred Date", item.preferred_date || "-"],
          ["Status", status.toUpperCase()]
        ]
      })
    });

    // ================= WHATSAPP =================
    console.log("📱 Sending WhatsApp...");
    console.log("Number :", item.phone);
    console.log("Message :", whatsappMessage);
    await sendWhatsApp({
      to: item.phone,
      body: whatsappMessage
    });
    console.log("WhatsApp Result :", result);
    res.json({
      success: true,
      message: "Appointment status updated successfully.",
      data: item
    });

  } catch (err) {
    console.error(err);

    res.status(500).json({
      success: false,
      error: err.message
    });
  }
};
