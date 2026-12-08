const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function sendEmail({ to, subject, html }) {
  const recipient = String(to ?? '').trim().toLowerCase();

  if (!EMAIL_REGEX.test(recipient)) {
    throw new Error(`Email tujuan tidak valid: ${JSON.stringify(to)}`);
  }

  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) {
    throw new Error(
      'RESEND_API_KEY atau RESEND_FROM_EMAIL belum diatur di environment variables'
    );
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL.trim(),
      to: [recipient],
      subject,
      html
    }),
    signal: AbortSignal.timeout(10000)
  });

  if (!res.ok) {
    throw new Error(`Resend ${res.status}: ${await res.text()}`);
  }

  return res.json();
}

module.exports = { sendEmail };