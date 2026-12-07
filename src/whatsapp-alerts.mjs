import { postTwilioResource } from './twilio-automation.mjs';

// New website inquiries are pushed to the owner's WhatsApp through Twilio.
// Messages to him start outside a 24-hour customer-care window, so production
// sends use a Meta-approved Content template (TWILIO_WHATSAPP_LEAD_TEMPLATE_SID).
// Without one, a plain body is sent, which only works on the Twilio sandbox or
// inside an open conversation window.

export const DEFAULT_WHATSAPP_ALERT_TO = '+12012816423'; // Cesar Yunda, owner cell published on the site

const CONTACT_METHOD_LABELS = Object.freeze({
  call: 'Call ASAP',
  text: 'Text',
  scheduled_call: 'Call at requested time',
  email: 'Email only'
});

function isEnabled(value) {
  return String(value || '').toLowerCase() === 'true';
}

export function normalizeWhatsAppNumber(value) {
  const raw = String(value || '').replace(/^whatsapp:/i, '').trim();
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  if (raw.startsWith('+') && digits.length >= 8 && digits.length <= 15) return `+${digits}`;
  return '';
}

export function whatsappAlertConfig(env = {}) {
  const recipients = String(env.WHATSAPP_LEAD_ALERT_TO || DEFAULT_WHATSAPP_ALERT_TO)
    .split(',')
    .map(normalizeWhatsAppNumber)
    .filter(Boolean);
  return {
    enabled: isEnabled(env.WHATSAPP_LEAD_ALERTS_ENABLED),
    from: normalizeWhatsAppNumber(env.TWILIO_WHATSAPP_FROM),
    messagingServiceSid: /^MG[a-f\d]{32}$/i.test(env.TWILIO_WHATSAPP_MESSAGING_SERVICE_SID || '') ? env.TWILIO_WHATSAPP_MESSAGING_SERVICE_SID : '',
    templateSid: /^HX[a-f\d]{32}$/i.test(env.TWILIO_WHATSAPP_LEAD_TEMPLATE_SID || '') ? env.TWILIO_WHATSAPP_LEAD_TEMPLATE_SID : '',
    recipients: [...new Set(recipients)]
  };
}

// WhatsApp rejects template variables that are empty or contain newlines,
// tabs or long runs of spaces, so every value is flattened and capped.
function templateValue(value, maxLength) {
  const flat = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (!flat) return '-';
  return flat.length > maxLength ? `${flat.slice(0, maxLength - 1)}…` : flat;
}

export function buildLeadWhatsAppVariables(lead = {}) {
  const name = lead.customerName || `${lead.firstName || ''} ${lead.lastName || ''}`.trim();
  const project = [lead.projectType, lead.material].filter(Boolean).join(' / ');
  const preference = CONTACT_METHOD_LABELS[lead.preferredContactMethod] || 'Not specified';
  return {
    1: templateValue(name || 'A website visitor', 80),
    2: templateValue(lead.phoneE164 || lead.phone, 30),
    3: templateValue(lead.email, 120),
    4: templateValue(project, 120),
    5: templateValue(preference, 40),
    6: templateValue(lead.message, 500)
  };
}

// Used only without an approved template (sandbox testing).
export function buildLeadWhatsAppBody(lead = {}) {
  const v = buildLeadWhatsAppVariables(lead);
  return `New Stone Bellisimo inquiry from ${v[1]}.\n\nPhone: ${v[2]}\nEmail: ${v[3]}\nProject: ${v[4]}\nPrefers: ${v[5]}\n\nMessage: ${v[6]}`;
}

export function whatsappAlertReady(config) {
  return config.enabled && config.recipients.length > 0 && Boolean(config.from || config.messagingServiceSid);
}

export async function sendLeadWhatsAppAlert({ lead, env, to, fetchImpl = fetch }) {
  const config = whatsappAlertConfig(env);
  if (!whatsappAlertReady(config)) throw new Error('WhatsApp lead alerts are disabled or missing a sender.');
  const recipient = normalizeWhatsAppNumber(to);
  if (!recipient) throw new Error('A valid WhatsApp recipient number is required.');

  const fields = { To: `whatsapp:${recipient}` };
  if (config.messagingServiceSid) fields.MessagingServiceSid = config.messagingServiceSid;
  else fields.From = `whatsapp:${config.from}`;

  if (config.templateSid) {
    fields.ContentSid = config.templateSid;
    fields.ContentVariables = JSON.stringify(buildLeadWhatsAppVariables(lead));
  } else {
    fields.Body = buildLeadWhatsAppBody(lead);
  }
  return postTwilioResource('Messages', fields, env, fetchImpl);
}
