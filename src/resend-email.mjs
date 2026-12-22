// Outbound transport only. Keep Postmark inbound routes for existing reply links.
export async function sendResendEmail({ apiKey, from, email, fetchImpl = fetch }) {
  if (!apiKey) throw new Error('RESEND_API_KEY is not configured.');
  if (!from) throw new Error('RESEND_FROM_EMAIL is not configured.');
  const to = (Array.isArray(email.to) ? email.to : String(email.to || '').split(','))
    .map(address => address.trim()).filter(Boolean);
  const replyTo = String(email.replyTo || '').split(',').map(address => address.trim()).filter(Boolean);
  if (!to.length) throw new Error('Resend recipient is missing.');
  const body = { from, to, subject: email.subject, html: email.html, text: email.text };
  if (replyTo.length) body.reply_to = replyTo;

  let response;
  try {
    response = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000)
    });
  } catch {
    throw Object.assign(new Error('Resend delivery outcome is uncertain: request interrupted.'), { uncertainWrite: true });
  }
  if (!response.ok) {
    // Avoid logging raw provider messages, which may include personal data.
    throw Object.assign(new Error(`Resend rejected the request (HTTP ${response.status}).`),
      { uncertainWrite: response.status >= 500 || response.status === 408 || response.status === 409 });
  }
  // After a successful HTTP response, never retry merely because the receipt was unreadable.
  const receipt = await response.json().catch(() => null);
  return { ok: true, mock: false, messageId: receipt?.id || null,
    response: receipt?.id ? { id: receipt.id } : null };
}
