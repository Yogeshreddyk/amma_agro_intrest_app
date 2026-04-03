import Twilio from "twilio";

function normalizeDigits(value: string) {
  return value.replace(/[^\d]/g, "");
}

export function normalizeWhatsAppAddress(value: string) {
  const trimmedValue = value.trim();

  if (trimmedValue.startsWith("whatsapp:")) {
    const digits = normalizeDigits(trimmedValue.slice("whatsapp:".length));
    return `whatsapp:+${digits}`;
  }

  const digits = normalizeDigits(trimmedValue);
  return `whatsapp:+${digits}`;
}

export function getWhatsAppConfigurationStatus() {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_WHATSAPP_FROM;

  return {
    configured: Boolean(sid && token && from),
    from: from ? normalizeWhatsAppAddress(from) : null,
  };
}

export async function sendWhatsAppMessage(to: string, body: string) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const config = getWhatsAppConfigurationStatus();

  if (!sid || !token || !config.from) {
    return {
      skipped: true,
      reason: "Twilio environment variables are not configured.",
    };
  }

  const client = Twilio(sid, token);
  const normalizedTo = normalizeWhatsAppAddress(to);

  const message = await client.messages.create({
    from: config.from,
    to: normalizedTo,
    body,
  });

  return {
    skipped: false,
    sid: message.sid,
  };
}
