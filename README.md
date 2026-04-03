# Amma Agro Interest App

A Next.js 16 dashboard for tracking customer outstandings, calculating running interest, recording settlements, and sending reminder statements by WhatsApp and email.

## What it does

- Stores customers, bills, and settlement entries in MySQL through Prisma
- Calculates overdue days, interest, principal, and remaining balance per customer
- Lets you add customers and bills from the web UI
- Records settlement payments separately from bill entries
- Sends manual WhatsApp reminders for a single customer
- Sends manual Gmail emails with a generated PDF statement
- Exposes a daily cron endpoint for scheduled reminder sending

## Tech stack

- Next.js 16
- React 19
- TypeScript
- Prisma
- MySQL
- Twilio WhatsApp
- Nodemailer with Gmail SMTP

## Environment variables

Create a `.env` file from `.env.example` and fill in your values.

```env
DATABASE_URL="mysql://root:password@localhost:3306/outstanding_whatsapp"
TWILIO_ACCOUNT_SID=""
TWILIO_AUTH_TOKEN=""
TWILIO_WHATSAPP_FROM="whatsapp:+14155238886"
GMAIL_USER="your-email@gmail.com"
GMAIL_APP_PASSWORD="your-16-character-app-password"
GMAIL_FROM="your-email@gmail.com"
CRON_SECRET="change-me"
```

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Copy the example environment file:

```bash
copy .env.example .env
```

3. Update `.env` with your MySQL, Twilio, and Gmail credentials.

4. Generate the Prisma client:

```bash
npm run prisma:generate
```

5. Push the schema to your database:

```bash
npm run prisma:push
```

6. Optional: seed sample data:

```bash
npm run seed
```

7. Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000`.

## App workflow

1. Add a customer with phone, optional WhatsApp number, email, and interest rate.
2. Add one or more bill entries for that customer.
3. View the dashboard to track principal, interest, settled amount, and remaining balance.
4. Record settlements when the customer makes a payment.
5. Send reminders manually or through the cron endpoint.

## WhatsApp setup

1. Create a Twilio account.
2. Enable the WhatsApp Sandbox or use an approved production sender.
3. Add `TWILIO_ACCOUNT_SID` and `TWILIO_AUTH_TOKEN`.
4. Set `TWILIO_WHATSAPP_FROM` in Twilio format, for example `whatsapp:+14155238886`.
5. For sandbox testing, make sure the target number has joined the sandbox.

## Gmail setup

1. Set `GMAIL_USER` to your Gmail address.
2. Turn on 2-Step Verification for that Google account.
3. Create a Google App Password for Mail.
4. Put that password into `GMAIL_APP_PASSWORD`.
5. Set `GMAIL_FROM` to the sender email address you want recipients to see.

## API routes

- `POST /api/send-outstanding/[customerId]`
  Sends a WhatsApp outstanding reminder for a single customer.
- `GET /api/cron/daily-outstanding`
  Sends daily reminders for all customers with unsettled bills.

If `CRON_SECRET` is set, call the cron route with:

```http
Authorization: Bearer <CRON_SECRET>
```

## Deployment notes

- `vercel.json` already includes a daily cron schedule at `08:00`.
- If you deploy outside Vercel, point your scheduler to `/api/cron/daily-outstanding`.
- Make sure all environment variables are added in your deployment platform.

## Notes

- PDF statements are generated at send time and attached to email reminders.
- Customers without an email address will still receive WhatsApp reminders if Twilio is configured.
- The dashboard search supports name, customer code, village, phone number, WhatsApp number, and email.
