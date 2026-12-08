import { maskPhone, maskEmail } from '../utils/mask.js';

// Sends SMS and email. Which service is used is chosen in .env:
//   SMS_PROVIDER=demo            (default) - nothing is sent; the code is shown in the app with a "Demo" label
//   EMAIL_PROVIDER=demo | brevo  (default demo)
//
// Why SMS is "demo" for now: in India every SMS sender must register on the TRAI DLT portal
// (sender ID + approved message templates). To go live, add a provider case below
// (e.g. MSG91 or Firebase) - the rest of the app does not change.

const smsProvider = () => (process.env.SMS_PROVIDER || 'demo').toLowerCase();
const emailProvider = () => (process.env.EMAIL_PROVIDER || 'demo').toLowerCase();

// True when codes for this channel are not really delivered
export const isDemoChannel = (channel) =>
  (channel === 'phone' ? smsProvider() : emailProvider()) === 'demo';

export async function sendSms(phone, text) {
  const provider = smsProvider();
  if (provider === 'demo') {
    console.log(`[DEMO SMS] to ${maskPhone(phone)}: ${text}`);
    return;
  }
  throw new Error(`SMS provider "${provider}" is not set up`);
}

export async function sendEmail({ to, subject, text, html }) {
  const provider = emailProvider();

  if (provider === 'demo') {
    console.log(`[DEMO EMAIL] to ${maskEmail(to)}: ${subject} - ${text}`);
    return;
  }

  if (provider === 'brevo') {
    // Brevo transactional email API (free tier). Uses Node's built-in fetch - no extra package.
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': process.env.BREVO_API_KEY,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'FikrNot', email: process.env.EMAIL_FROM },
        to: [{ email: to }],
        subject,
        textContent: text,
        htmlContent: html,
      }),
    });
    if (!response.ok) {
      const details = await response.text();
      throw new Error(`Brevo email failed (${response.status}): ${details.slice(0, 200)}`);
    }
    return;
  }

  throw new Error(`Email provider "${provider}" is not set up`);
}
