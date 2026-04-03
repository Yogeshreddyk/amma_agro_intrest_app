import nodemailer from "nodemailer";

type EmailAttachment = {
  filename: string;
  content: Buffer;
  contentType: string;
};

export function getEmailConfigurationStatus() {
  const user = process.env.GMAIL_USER;
  const appPassword = process.env.GMAIL_APP_PASSWORD;
  const from = process.env.GMAIL_FROM || user || null;

  return {
    configured: Boolean(user && appPassword),
    from,
  };
}

export async function sendEmailMessage(
  to: string,
  subject: string,
  text: string,
  attachments: EmailAttachment[] = [],
) {
  const user = process.env.GMAIL_USER;
  const appPassword = process.env.GMAIL_APP_PASSWORD;
  const config = getEmailConfigurationStatus();

  if (!user || !appPassword || !config.from) {
    return {
      skipped: true,
      reason: "Gmail environment variables are not configured.",
    };
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user,
      pass: appPassword,
    },
  });

  const info = await transporter.sendMail({
    from: config.from,
    to: to.trim(),
    subject,
    text,
    attachments,
  });

  return {
    skipped: false,
    messageId: info.messageId,
  };
}
