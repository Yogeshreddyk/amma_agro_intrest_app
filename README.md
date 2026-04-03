# Outstanding WhatsApp Tracker

A Next.js full-stack app that stores customer outstanding rows in MySQL, calculates overdue interest daily, and sends WhatsApp reminders.

## Features
- Next.js 16 App Router with TypeScript
- Prisma + MySQL for customer and outstanding bill storage
- Dashboard to add customers and bill rows
- Interest, overdue days, and total outstanding calculation
- Manual WhatsApp send per customer
- Manual Gmail email send per customer
- Daily cron endpoint for scheduled outstanding messages

## Setup
1. Copy `.env.example` to `.env` and fill in your MySQL, Twilio, and Gmail values.
2. Run `npm install`
3. Run `npm run prisma:generate`
4. Run `npm run prisma:push`
5. Optional sample data: `npm run seed`
6. Start the app: `npm run dev`

## Twilio WhatsApp setup
1. Create a Twilio account and open the WhatsApp sender or Sandbox page.
2. Copy `Account SID` into `TWILIO_ACCOUNT_SID`.
3. Copy `Auth Token` into `TWILIO_AUTH_TOKEN`.
4. Keep `TWILIO_WHATSAPP_FROM` in Twilio format, for example `whatsapp:+14155238886`.
5. Join the Twilio sandbox from the target WhatsApp number before testing, unless you are using an approved production sender.
6. Save the file and restart the Next.js server after changing `.env`.

## Gmail setup
1. Add `GMAIL_USER` with your Gmail address.
2. Turn on 2-Step Verification in the Google account.
3. Create a Google App Password for Mail.
4. Put that 16-character app password into `GMAIL_APP_PASSWORD`.
5. Optionally set `GMAIL_FROM`; if you leave it blank, the app uses `GMAIL_USER`.
6. Restart the Next.js server after changing `.env`.

## Daily cron trigger
The app exposes `GET /api/cron/daily-outstanding`.

If `CRON_SECRET` is set, call it with:
```
Authorization: Bearer <CRON_SECRET>
```

`vercel.json` includes a daily schedule at `08:00` for Vercel cron. If you deploy elsewhere, point your scheduler to the same route.

## Notes
- The app message format is based on the PDF structure: customer details plus bill date, bill number, amount, due date, overdue days, interest, and total.
- Twilio WhatsApp is wired in as the sending provider.
- Gmail is wired in as the email provider through SMTP using Nodemailer.
