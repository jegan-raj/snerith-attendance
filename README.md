# SNERITH ENGINEERS: Attendance and Vouchers

React (Next.js) web app. Database and receipt photos on **Supabase**. Hosted on **Vercel**.
Works on phones and laptops. Employees can install it on the home screen with your logo as the icon.

## What it does

**Employees** (sign in with Employee ID or email + their own password)
- Punch in / punch out for **today only**. No editing, no past days.
- After 6 PM the app asks "Are you starting a night shift?".
- Claim a voucher (expense) with a receipt photo, and see their own claim status.
- First time: **Activate account** with the work email, a 6-digit code arrives by email, they choose their own password, and their Employee ID is shown. **Forgot password** works the same way.

**Admin** (one passcode)
- Dashboard, today's punches, attendance (edit any day), employees (add / edit / remove / reset password),
  vouchers (approve / reject / paid / print), leave, monthly summary, settings (rules, holidays).
- Download the monthly Excel register.

**Automatic**
- Every night just after midnight (India time): forgotten check-outs are marked "Missed Punch", people with no punch are marked Absent (or On Leave), weekly off and holidays are skipped.
- On the 1st of every month: each employee gets an email with **only their own** attendance for the month that just ended, with an Excel sheet attached.
- No other emails are sent (only the 6-digit codes when someone activates or resets a password).

## Attendance rules (change them in Admin > Settings)

| Situation | Result |
|---|---|
| Worked less than 4 hours | Absent |
| Check-in before 8:30 AM and worked 8+ hours | **OD** |
| Check-in 8:30 to 9:30 AM and worked 8+ hours | **Present** |
| Check-in up to 9:30 AM but worked less than 8 hours | Half Day |
| Check-in after 9:30 AM (4+ hours worked) | Half Day |
| Check-in after 6 PM and "Yes, night shift", 8+ hours | Present (check-out can be next morning) |
| Night shift with fewer than 8 hours | Half Day |
| Checked in, not yet out | Working |
| Forgot to check out | Missed Punch (admin can correct it) |

"8 hours" is the setting **Hours for Present / OD**. Set it to 7 if you want 7 hours to count.

---

## Setup (about 30 minutes, once)

### 1. Supabase (database)
1. Go to supabase.com, sign in, **New project**. Choose region **South Asia (Mumbai)**. Save the database password.
2. Open **SQL Editor > New query**, paste everything from `supabase/schema.sql`, click **Run**.
3. New query again: paste `supabase/storage.sql`, click **Run** (this creates the private bucket for receipt photos).
4. Copy three things:
   - **Project Settings > API**: *Project URL* and the *service_role* key (keep this secret).
   - **Project Settings > Database > Connection string**: choose **Transaction pooler** (port 6543). Put your database password in it. This is `DATABASE_URL`.

### 2. Email (Gmail example)
1. On the Gmail account you will send from, turn on **2-Step Verification**.
2. Open myaccount.google.com/apppasswords, create an app password (16 letters). This is `SMTP_PASS`.

### 3. Put the code on GitHub
Create a new private repository and upload this whole folder (without `node_modules`).

### 4. Vercel (hosting)
1. Go to vercel.com, **Add New > Project**, pick your GitHub repository.
2. Before pressing Deploy, open **Environment Variables** and add everything from `.env.example`:

| Name | Value |
|---|---|
| `DATABASE_URL` | the Supabase pooler string |
| `SUPABASE_URL` | Supabase Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service_role key |
| `SESSION_SECRET` | any long random text (30+ characters) |
| `ADMIN_PASSCODE` | the passcode you will type on the admin page (6+ characters) |
| `CRON_SECRET` | any long random text (the nightly job uses it) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | `smtp.gmail.com` / `465` / your Gmail / the app password |
| `MAIL_FROM` | `SNERITH ENGINEERS <yourcompany@gmail.com>` |

3. Press **Deploy**. The nightly job is already set in `vercel.json` (it runs at 00:30 India time, Mumbai region).

### 5. Check it works
1. Open `https://your-site.vercel.app/api/health`. It should say `"database":"connected"`.
2. Open `https://your-site.vercel.app/admin`, type your `ADMIN_PASSCODE`.
3. **Employees > Add employee**: name, department, **work email**. The ID (E001, E002...) is automatic.
4. On a phone open `https://your-site.vercel.app`, tap **First time? Activate account**, type that email, enter the code from the email, choose a password. The Employee ID is shown.

Tell employees the website address. On the phone they choose *Add to Home Screen* and the SNERITH logo appears as the app icon.

### 6. Change the admin passcode later
Change `ADMIN_PASSCODE` in Vercel, then **Redeploy**. The admin is signed out everywhere.

---

## Notes
- **Vercel free (Hobby) plan** runs the nightly job once a day, which is what this app needs. The run can happen up to an hour late; the app handles that.
- **Gmail** can send about 100 emails a day, plenty for 10 employees (monthly sheets + codes).
- Monthly emails are sent for the month that just ended. In Admin > Monthly you can also send them yourself at any time, to everyone or to one person.
- Receipt photos are private. Only the admin can open them (a link that works for 10 minutes).
- Employee passwords are stored hashed. After 5 wrong passwords the account is locked for 15 minutes.

## Run on your own computer (optional)
```
npm install
copy .env.example to .env.local and fill it in
npm run dev        # http://localhost:3000
npm test           # automatic tests (in-memory database, nothing to set up)
```

## Folder map
```
supabase/schema.sql      database tables (run once)
supabase/storage.sql     receipt photo bucket (run once)
src/lib/rules.js         the attendance rules
src/lib/attendance.js    punch in/out, admin edit, nightly close
src/lib/reports.js       monthly sheet + email (one employee at a time)
src/lib/account.js       activate, sign in, forgot password
src/app/                 pages and API routes
src/components/          screens
tests/                   automatic tests
public/logo.png          your logo (also the app icon)
```
