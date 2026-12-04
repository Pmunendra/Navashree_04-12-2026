// const { Appointment } = require('../models');
// const { sendMail, adminNotificationHtml, patientConfirmationHtml } = require('../services/emailService');
// const { notifyAdminWhatsApp, sendWhatsApp } = require('../services/whatsappService');

// // POST /api/appointments  — public, called from the "Book an Appointment" form
// exports.createAppointment = async (req, res) => {
//   try {
//     const { name, phone, email, department, doctor, date, message } = req.body;

//     if (!name || !phone || !email || !department) {
//       return res.status(400).json({ success: false, error: 'name, phone, email and department are required.' });
//     }

//     const appointment = await Appointment.create({
//       name, phone, email, department,
//       doctor: doctor || null,
//       preferred_date: date || null,
//       message: message || null
//     });

//     const rows = [
//       ['Name', name], ['Phone', phone], ['Email', email],
//       ['Department', department], ['Preferred Doctor', doctor],
//       ['Preferred Date', date], ['Notes', message]
//     ];

//     // ---- Notify the hospital admin ----
//     sendMail({
//       to: process.env.ADMIN_NOTIFICATION_EMAIL,
//       subject: `🩺 New Appointment Received — ${name}`,
//       html: adminNotificationHtml({ heading: "You've received a new appointment", rows })
//     });
//     notifyAdminWhatsApp(
//       `🩺 *You've received a new appointment!*\n\nName: ${name}\nPhone: ${phone}\nDepartment: ${department}\nDoctor: ${doctor || '—'}\nPreferred Date: ${date || '—'}\n\nCheck the admin panel for full details.`
//     );

//     // ---- Confirm to the patient ----
//     sendMail({
//       to: email,
//       subject: `✅ Your appointment has been successfully accepted — ${process.env.HOSPITAL_NAME || 'Navashree Hospitals'}`,
//       html: patientConfirmationHtml({
//         name,
//         heading: 'Your appointment has been successfully accepted!',
//         message: `We've received your appointment request for <b>${department}</b>. Our team will call you shortly to confirm your exact time slot.`,
//         rows: [['Department', department], ['Preferred Doctor', doctor], ['Preferred Date', date]]
//       })
//     });
//     sendWhatsApp({
//       to: phone,
//       body: `✅ Hi ${name}, your appointment for *${department}* at ${process.env.HOSPITAL_NAME || 'Navashree Hospitals'} has been successfully accepted!\n\nOur team will call you shortly to confirm your exact time slot.\n\nNeed help sooner? Call us at ${process.env.HOSPITAL_PHONE || '+91 40 4244 4222'}.`
//     });

//     res.status(201).json({ success: true, data: appointment });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ success: false, error: 'Something went wrong while saving your appointment.' });
//   }
// };

// // GET /api/appointments — admin only
// exports.listAppointments = async (req, res) => {
//   const items = await Appointment.findAll({ order: [['created_at', 'DESC']] });
//   res.json({ success: true, data: items });
// };

// // PATCH /api/appointments/:id/status — admin only
// // PATCH /api/appointments/:id/status — admin only
// exports.updateStatus = async (req, res) => {
//   try {
//     const { status } = req.body;

//     const item = await Appointment.findByPk(req.params.id);
//     console.log("==================================");
//     console.log("🔥 UPDATE STATUS API CALLED");
//     console.log("Status :", status);
//     console.log("Phone  :", item.phone);
//     console.log("Email  :", item.email);
//     console.log("==================================");

//     if (!item) {
//       return res.status(404).json({
//         success: false,
//         error: "Appointment not found."
//       });
//     }

//     item.status = status;
//     await item.save();

//     let heading = "";
//     let message = "";
//     let whatsappMessage = "";

//     switch (status) {

//       case "confirmed":
//         heading = "Your Appointment is Confirmed ✅";
//         message = `Your appointment with <b>${process.env.HOSPITAL_NAME || "Navashree Hospitals"}</b> has been confirmed. We look forward to seeing you.`;

//         whatsappMessage =
// `✅ Hi ${item.name},

// Your appointment has been *CONFIRMED*.

// 🏥 Hospital : ${process.env.HOSPITAL_NAME || "Navashree Hospitals"}
// 🩺 Department : ${item.department}

// Please arrive 15 minutes before your scheduled time.

// Thank you.`;
//         break;

//       case "completed":
//         heading = "Appointment Completed ✅";
//         message = `Your appointment has been successfully completed. Thank you for choosing ${process.env.HOSPITAL_NAME || "Navashree Hospitals"}.`;

//         whatsappMessage =
// `✅ Hi ${item.name},

// Your appointment has been *COMPLETED*.

// Thank you for visiting ${process.env.HOSPITAL_NAME || "Navashree Hospitals"}.

// Take care and stay healthy ❤️`;
//         break;

//       case "cancelled":
//         heading = "Appointment Cancelled ❌";
//         message = `We regret to inform you that your appointment has been cancelled. Please contact our hospital to schedule another appointment.`;

//         whatsappMessage =
// `❌ Hi ${item.name},

// Your appointment has been *CANCELLED*.

// Please contact us to book another appointment.

// 📞 ${process.env.HOSPITAL_PHONE || "+91 40 4244 4222"}

// Thank you.`;
//         break;

//       default:
//         heading = "Appointment Status Updated";
//         message = `Your appointment status has been updated to <b>${status}</b>.`;

//         whatsappMessage =
// `Hello ${item.name},

// Your appointment status has been updated to:

// ${status}`;
//     }

//     // ================= EMAIL =================

//     await sendMail({
//       to: item.email,
//       subject: `${heading} - ${process.env.HOSPITAL_NAME || "Navashree Hospitals"}`,
//       html: patientConfirmationHtml({
//         name: item.name,
//         heading,
//         message,
//         rows: [
//           ["Department", item.department],
//           ["Doctor", item.doctor || "-"],
//           ["Preferred Date", item.preferred_date || "-"],
//           ["Status", status.toUpperCase()]
//         ]
//       })
//     });

//     // ================= WHATSAPP =================
//     console.log("📱 Sending WhatsApp...");
//     console.log("Number :", item.phone);
//     console.log("Message :", whatsappMessage);
//     await sendWhatsApp({
//       to: item.phone,
//       body: whatsappMessage
//     });
//     console.log("WhatsApp Result :", result);
//     res.json({
//       success: true,
//       message: "Appointment status updated successfully.",
//       data: item
//     });

//   } catch (err) {
//     console.error(err);

//     res.status(500).json({
//       success: false,
//       error: err.message
//     });
//   }
// };



const { Appointment } = require('../models');

const {
  sendMail,
  adminNotificationHtml,
  patientConfirmationHtml
} = require('../services/emailService');

const {
  notifyAdminWhatsApp,
  sendWhatsApp
} = require('../services/whatsappService');

// ==========================================
// SAFE EMAIL SENDING
// ==========================================

async function sendEmailSafely(options, label) {
  try {
    if (!options.to) {
      console.error(`❌ ${label} email failed: Recipient email is missing.`);
      return false;
    }

    const result = await sendMail(options);

    console.log(`✅ ${label} email sent successfully:`, result);

    return true;
  } catch (error) {
    console.error(`❌ ${label} email failed:`, error.message);
    return false;
  }
}

// ==========================================
// SAFE WHATSAPP SENDING
// ==========================================

async function sendWhatsAppSafely(sendFunction, label) {
  try {
    const result = await sendFunction();

    console.log(`✅ ${label} WhatsApp sent successfully:`, result);

    return true;
  } catch (error) {
    console.error(`❌ ${label} WhatsApp failed:`, error.message);

    return false;
  }
}

// ==========================================
// POST /api/appointments
// PUBLIC - CREATE APPOINTMENT
// ==========================================

exports.createAppointment = async (req, res) => {
  try {
    const {
      name,
      phone,
      email,
      department,
      doctor,
      date,
      message
    } = req.body;

    // Validate required fields
    if (!name || !phone || !email || !department) {
      return res.status(400).json({
        success: false,
        error: 'name, phone, email and department are required.'
      });
    }

    // Save appointment in database
    const appointment = await Appointment.create({
      name,
      phone,
      email,
      department,
      doctor: doctor || null,
      preferred_date: date || null,
      message: message || null
    });

    console.log('==================================');
    console.log('NEW APPOINTMENT CREATED');
    console.log('Name:', name);
    console.log('Phone:', phone);
    console.log('Email:', email);
    console.log('Department:', department);
    console.log('==================================');

    const rows = [
      ['Name', name],
      ['Phone', phone],
      ['Email', email],
      ['Department', department],
      ['Preferred Doctor', doctor || '-'],
      ['Preferred Date', date || '-'],
      ['Notes', message || '-']
    ];

    // ======================================
    // ADMIN EMAIL NOTIFICATION
    // ======================================

    await sendEmailSafely({
      to: process.env.ADMIN_NOTIFICATION_EMAIL,
      subject: `New Appointment Received - ${name}`,
      html: adminNotificationHtml({
        heading: "You've received a new appointment",
        rows
      })
    }, 'Admin');

    // ======================================
    // ADMIN WHATSAPP NOTIFICATION
    // ======================================

    await sendWhatsAppSafely(
      () => notifyAdminWhatsApp(
        `New appointment received!\n\nName: ${name}\nPhone: ${phone}\nEmail: ${email}\nDepartment: ${department}\nDoctor: ${doctor || '-'}\nPreferred Date: ${date || '-'}`
      ),
      'Admin'
    );

    // ======================================
    // PATIENT EMAIL CONFIRMATION
    // ======================================

    await sendEmailSafely({
      to: email,
      subject: `Your appointment request - ${process.env.HOSPITAL_NAME || 'Navashree Hospitals'}`,
      html: patientConfirmationHtml({
        name,
        heading: 'Your appointment request has been received!',
        message: `We've received your appointment request for <b>${department}</b>. Our team will call you shortly to confirm your exact time slot.`,
        rows: [
          ['Department', department],
          ['Preferred Doctor', doctor || '-'],
          ['Preferred Date', date || '-']
        ]
      })
    }, 'Patient');

    // ======================================
    // PATIENT WHATSAPP CONFIRMATION
    // ======================================

    await sendWhatsAppSafely(
      () => sendWhatsApp({
        to: phone,
        body: `Hi ${name}, we received your appointment request for ${department}. Our team will contact you shortly.`
      }),
      'Patient'
    );

    // ======================================
    // API RESPONSE
    // ======================================

    return res.status(201).json({
      success: true,
      message: 'Appointment request submitted successfully.',
      data: appointment
    });

  } catch (error) {
    console.error('Appointment creation failed:', error);

    return res.status(500).json({
      success: false,
      error: 'Something went wrong while saving your appointment.'
    });
  }
};

// ==========================================
// GET /api/appointments
// ADMIN - LIST ALL APPOINTMENTS
// ==========================================

exports.listAppointments = async (req, res) => {
  try {
    const items = await Appointment.findAll({
      order: [['created_at', 'DESC']]
    });

    return res.json({
      success: true,
      data: items
    });

  } catch (error) {
    console.error('Fetching appointments failed:', error);

    return res.status(500).json({
      success: false,
      error: 'Unable to fetch appointments.'
    });
  }
};

// ==========================================
// PATCH /api/appointments/:id/status
// ADMIN - UPDATE APPOINTMENT STATUS
// ==========================================

exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      'pending',
      'confirmed',
      'completed',
      'cancelled'
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid appointment status.'
      });
    }

    // Find appointment
    const item = await Appointment.findByPk(req.params.id);

    // Check appointment exists
    if (!item) {
      return res.status(404).json({
        success: false,
        error: 'Appointment not found.'
      });
    }

    console.log('==================================');
    console.log('UPDATE STATUS API CALLED');
    console.log('Appointment ID:', req.params.id);
    console.log('Status:', status);
    console.log('Phone:', item.phone);
    console.log('Email:', item.email);
    console.log('==================================');

    // Update database
    item.status = status;
    await item.save();

    let heading = '';
    let message = '';
    let whatsappMessage = '';

    // ======================================
    // STATUS MESSAGE GENERATION
    // ======================================

    switch (status) {

      case 'confirmed':

        heading = 'Your Appointment is Confirmed';

        message = `Your appointment with <b>${process.env.HOSPITAL_NAME || 'Navashree Hospitals'}</b> has been confirmed. We look forward to seeing you.`;

        whatsappMessage =
`Hi ${item.name},

Your appointment has been CONFIRMED.

Hospital: ${process.env.HOSPITAL_NAME || 'Navashree Hospitals'}
Department: ${item.department}
Doctor: ${item.doctor || '-'}
Preferred Date: ${item.preferred_date || '-'}

Please arrive 15 minutes before your scheduled time.

Thank you.`;

        break;

      case 'completed':

        heading = 'Appointment Completed';

        message = `Your appointment has been successfully completed. Thank you for choosing ${process.env.HOSPITAL_NAME || 'Navashree Hospitals'}.`;

        whatsappMessage =
`Hi ${item.name},

Your appointment has been COMPLETED.

Thank you for visiting ${process.env.HOSPITAL_NAME || 'Navashree Hospitals'}.

Take care and stay healthy.`;

        break;

      case 'cancelled':

        heading = 'Appointment Cancelled';

        message = 'We regret to inform you that your appointment has been cancelled. Please contact our hospital to schedule another appointment.';

        whatsappMessage =
`Hi ${item.name},

Your appointment has been CANCELLED.

Please contact us to book another appointment.

Phone: ${process.env.HOSPITAL_PHONE || '+91 40 4244 4222'}

Thank you.`;

        break;

      default:

        heading = 'Appointment Status Updated';

        message = `Your appointment status has been updated to <b>${status}</b>.`;

        whatsappMessage =
`Hello ${item.name},

Your appointment status has been updated to:

${status}`;

        break;
    }

    // ======================================
    // PATIENT EMAIL NOTIFICATION
    // ======================================

    await sendEmailSafely({
      to: item.email,
      subject: `${heading} - ${process.env.HOSPITAL_NAME || 'Navashree Hospitals'}`,
      html: patientConfirmationHtml({
        name: item.name,
        heading,
        message,
        rows: [
          ['Department', item.department],
          ['Doctor', item.doctor || '-'],
          ['Preferred Date', item.preferred_date || '-'],
          ['Status', status.toUpperCase()]
        ]
      })
    }, 'Appointment Status');

    // ======================================
    // PATIENT WHATSAPP NOTIFICATION
    // ======================================

    await sendWhatsAppSafely(
      () => sendWhatsApp({
        to: item.phone,
        body: whatsappMessage
      }),
      'Appointment Status'
    );

    // ======================================
    // SUCCESS RESPONSE
    // ======================================

    return res.json({
      success: true,
      message: 'Appointment status updated successfully.',
      data: item
    });

  } catch (error) {
    console.error('Appointment status update failed:', error);

    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

