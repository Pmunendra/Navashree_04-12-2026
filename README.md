# Navashree Hospitals — Backend + Admin Panel

Node.js / Express backend for the Navashree Hospitals website, using **MySQL**
with **Sequelize** (the JavaScript equivalent of SQLAlchemy) as the ORM.
Every form on the website (appointment booking, health package booking,
contact us, international consultation request, careers/research/events
enquiries) saves to its own MySQL table, and automatically:

- ✅ Sends a **WhatsApp message** to the hospital admin (and a confirmation to the patient) — via Twilio's WhatsApp API
- ✅ Sends an **email** to the hospital admin **and** the patient — via Nodemailer (SMTP)
- ✅ Is visible in a built-in **Admin Panel** (`/admin`) where staff can log in and view/update every submission

---

## 1. Requirements

- Node.js 18+
- MySQL 8+ (local install, or a hosted MySQL like PlanetScale / Railway / RDS)

---

## 2. Setup

```bash
cd backend
npm install
```

Create the database in MySQL (once):

```sql
CREATE DATABASE navashree_hospitals;
```

A `.env` file is already included with placeholder values — open it and fill in
your real details:

| Section | What to set |
|---|---|
| `DB_*` | Your MySQL host/user/password/database name |
| `ADMIN_*` / `JWT_SECRET` | Admin panel login credentials (used once by the seed script below) |
| `SMTP_*` | Your email provider's SMTP details (Gmail App Password, SendGrid, Zoho, etc.) |
| `TWILIO_*` | Your Twilio WhatsApp credentials (see step 5) |
| `ADMIN_WHATSAPP_NUMBER` | The WhatsApp number (with country code, e.g. `919999999999`) that should receive new-enquiry alerts |

Create the first admin login (reads `ADMIN_*` from `.env`):

```bash
npm run seed:admin
```

Start the server:

```bash
npm start
# or, for auto-reload while developing:
npm run dev
```

The first run automatically **creates all MySQL tables and columns** from
the Sequelize models (no manual SQL needed) — see section 4 below.

You should see:

```
=================================================
🚀 Navashree Hospitals API running on http://localhost:5000
🔐 Admin panel available at   http://localhost:5000/admin
🩺 Health/config check at     http://localhost:5000/api/health
-------------------------------------------------
📧 Email (SMTP):      ✅ configured   (or ⚠️  NOT configured)
💬 WhatsApp (Twilio): ✅ configured   (or ⚠️  NOT configured)
=================================================
```

Open **http://localhost:5000/api/health** any time to double-check what's
configured — this is the fastest way to see why an email/WhatsApp isn't
arriving.

---

## 3. Troubleshooting — "nothing happens when I submit the form"

Work through this checklist in order:

1. **Is the backend actually running?** Open http://localhost:5000/api/health
   in a browser. If it doesn't load, the server isn't running — go back to
   step 2 and run `npm start` (check the terminal for the MySQL connection
   error if it exits immediately).
2. **Open the browser console** (F12) on the website while submitting a
   form. If you see a network/CORS error, make sure `CORS_ORIGIN` in `.env`
   includes the exact URL you're opening the site from (or leave it as `*`
   for local development).
3. **Check `CONFIG.apiBase`** near the bottom of `frontend/index.html` — it
   must point to wherever the backend is actually running (default:
   `http://localhost:5000/api`).
4. **No email arriving?** Check `/api/health` — if it says "NOT configured",
   your `SMTP_*` values in `.env` are missing/wrong. Check the terminal logs
   too; Nodemailer prints the exact SMTP error there.
5. **No WhatsApp arriving?** Check `/api/health` the same way for Twilio. If
   using the Twilio **sandbox**, remember the recipient (admin's phone and
   any test patient number) must first send the sandbox's join code to the
   Twilio WhatsApp number once — Twilio won't deliver messages otherwise
   (see step 6 below).
6. Even with SMTP/Twilio unconfigured, the record is **always saved to
   MySQL** and visible in the admin panel — check there first to confirm
   the booking itself went through.

---

## 4. Admin Panel

Go to **http://localhost:5000/admin** and log in with the username/password
you set in `.env` (`ADMIN_USERNAME` / `ADMIN_PASSWORD`).

You'll see tabs for every form on the site:

- **Appointments**
- **Health Packages**
- **Contact Messages**
- **International Consults**
- **Careers / Research / Events**

Each row can have its status updated (e.g. Pending → Confirmed → Completed)
directly from the dropdown — no need to touch the database manually.

---

## 5. Database tables (auto-created)

Each website form maps to exactly one MySQL table, with columns matching
that form's fields. Sequelize creates/updates these automatically
(`sequelize.sync({ alter: true })` in `models/index.js`) — you never have
to write `CREATE TABLE` yourself.

| Table | Comes from | Key columns |
|---|---|---|
| `appointments` | "Book an Appointment" form | name, phone, email, department, doctor, preferred_date, message, status |
| `package_bookings` | "Book a Health Package" form | package_name, package_price, name, phone, email, preferred_date, time_slot, collection_mode, address, status |
| `contact_messages` | "Send Us a Message" (Contact Us page) | name, email, phone, message, status |
| `consultations` | "Request a Consultation" (International Patients page) | name, country, phone, email, treatment, message, status |
| `career_applications` | Careers / Research / Events "Apply" actions | subject, category, name, phone, email, message, status |
| `admins` | Admin panel login | name, username, email, password_hash |

Every table also gets `id`, `created_at`, and `updated_at` automatically.

---

## 6. WhatsApp setup (Twilio)

1. Create a free account at https://www.twilio.com/whatsapp
2. Activate the **WhatsApp Sandbox** (Console → Messaging → Try it out → Send a WhatsApp message)
3. Copy your **Account SID** and **Auth Token** into `.env`
4. Set `TWILIO_WHATSAPP_FROM=whatsapp:+14155238886` (the sandbox number Twilio gives you)
5. On your phone, send the sandbox's join code to that number on WhatsApp once (required by Twilio's sandbox) — do this from the admin's phone (`ADMIN_WHATSAPP_NUMBER`) and from any test patient numbers you use

For production (no "join code" step needed for patients), apply for a
**Twilio WhatsApp Business Profile** (or use Meta's WhatsApp Cloud API directly —
you'd only need to swap the contents of `services/whatsappService.js`).

**If you don't set up Twilio yet:** the server won't crash — it just logs
the WhatsApp message to the console instead, so you can keep testing
appointments/bookings/emails right away.

---

## 7. Email setup

Any SMTP provider works. Easiest for testing: Gmail with an **App Password**
(Google Account → Security → 2-Step Verification → App Passwords):

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=youraddress@gmail.com
SMTP_PASSWORD=your_16_char_app_password
```

For production, a transactional email service (SendGrid, Mailgun, Amazon SES,
Zoho Mail) is recommended over a personal Gmail account.

---

## 8. Connecting the frontend

The `frontend/index.html` in this project is already pointed at this
backend via the `CONFIG` object near the bottom of the file:

```js
const CONFIG = {
  apiBase: "http://localhost:5000/api",
  whatsappNumber: "919999999999",
  email: "info@navashreehospitals.com",
  ...
};
```

If you deploy the backend somewhere else (Railway, Render, a VPS, etc.),
just update `apiBase` to that URL and re-open the frontend — no other
changes needed. Every form (`appointmentForm`, `packageBookingForm`,
`contactForm`, `consultationForm`) already `POST`s straight to the matching
endpoint below, in addition to opening WhatsApp/email as an instant
fallback for the patient:

| Frontend form | Endpoint |
|---|---|
| Book Appointment | `POST /api/appointments` |
| Book a Health Package | `POST /api/packages` |
| Contact Us | `POST /api/contact` |
| Request a Consultation | `POST /api/consultations` |
| Careers / Research / Events apply | `POST /api/careers` |

---

## 9. Project structure

```
backend/
  server.js               entry point
  config/db.js             Sequelize (MySQL) connection
  models/                  one file per table + index.js that syncs them
  controllers/             request handlers (save to DB + send email/WhatsApp)
  routes/                  Express routes for each resource
  middleware/auth.js       JWT check for admin-only routes
  services/
    emailService.js        Nodemailer wrapper
    whatsappService.js     Twilio WhatsApp wrapper
  seed/createAdmin.js       one-time script to create the admin login
  public/admin/index.html   the admin panel (plain HTML/CSS/JS, no build step)
  .env.example              copy to .env and fill in your values
```

---

## 10. API quick reference

All `POST` endpoints below are public (called directly from the website).
All `GET` and `PATCH` endpoints require `Authorization: Bearer <token>`
(obtained from `POST /api/auth/login`) — this is what the admin panel uses.

```
POST   /api/auth/login              { username, password } -> { token }
GET    /api/auth/me                 -> current admin (auth required)

POST   /api/appointments            create
GET    /api/appointments            list (auth required)
PATCH  /api/appointments/:id/status { status } (auth required)

POST   /api/packages                create
GET    /api/packages                list (auth required)
PATCH  /api/packages/:id/status     { status } (auth required)

POST   /api/contact                 create
GET    /api/contact                 list (auth required)
PATCH  /api/contact/:id/status      { status } (auth required)

POST   /api/consultations           create
GET    /api/consultations           list (auth required)
PATCH  /api/consultations/:id/status { status } (auth required)

POST   /api/careers                 create
GET    /api/careers                 list (auth required)
PATCH  /api/careers/:id/status      { status } (auth required)
```
