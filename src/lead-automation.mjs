import {
  BUSINESS_INFO,
  renderFeedbackRequestEmail,
  renderGoogleReviewRequestEmail,
  renderImmediateConfirmationEmail,
  renderInternalFeedbackNotificationEmail
} from './email/render.mjs';
import { notificationRecipients } from './admin-accounts.mjs';
import { GROWTH_CLIENT } from './growth-client-config.mjs';
import { resolveAttributionCredit } from './growth-attribution.mjs';

export const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store'
};

export const SECURITY_HEADERS = {
  'strict-transport-security': 'max-age=31536000',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin'
};

const FIELD_LIMITS = {
  firstName: 80,
  lastName: 80,
  email: 254,
  phone: 30,
  contactTimezone: 80,
  preferredCallbackTimezone: 80,
  projectType: 120,
  material: 80,
  source: 80,
  message: 1000,
  comment: 2000
};

const CONTACT_BODY_LIMIT = 20 * 1024;
export const AI_CALL_CONSENT_VERSION = 'ai_call_transcript_v1';
export const SMS_CONSENT_VERSION = 'sms_inquiry_v1';
// The exact checkbox text for each consent version, saved with every lead as evidence of
// what the customer agreed to. Changing the form copy requires a new version here.
export const CONSENT_COPY = Object.freeze({
  [AI_CALL_CONSENT_VERSION]: 'I agree to receive a call from Stone Bellisimo LLC’s AI voice assistant, which uses an artificial voice, about this inquiry at the phone number I provided. The call will be transcribed and shared with our team. Consent is not a condition of purchase.',
  [SMS_CONSENT_VERSION]: 'I agree to receive text messages from Stone Bellisimo LLC about this inquiry at the phone number I provided. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help. Consent is not a condition of purchase.'
});
const DEFAULT_FEEDBACK_DELAY_DAYS = 3;
const DEFAULT_TOKEN_TTL_DAYS = 90;
const DEFAULT_REVIEW_TOKEN_TTL_DAYS = 90;
const DEFAULT_CONTACT_RATE_LIMIT = 8;
const DEFAULT_FEEDBACK_BATCH_LIMIT = 25;
const DEFAULT_FEEDBACK_MAX_ATTEMPTS = 8;
const FEEDBACK_PREVIEW_TOKEN = 'preview-token-only-links-will-not-submit';
const GOOGLE_REVIEW_URL = 'https://search.google.com/local/writereview?placeid=ChIJVbaFyYZXwokRgfG3kFqd5MY';

const encoder = new TextEncoder();

export function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...JSON_HEADERS, ...SECURITY_HEADERS, ...extraHeaders }
  });
}

export function html(body, status = 200, extraHeaders = {}) {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      ...SECURITY_HEADERS,
      ...extraHeaders
    }
  });
}

export function methodNotAllowed(allowed) {
  return json(
    { success: false, message: 'Method not allowed.' },
    405,
    { allow: allowed.join(', ') }
  );
}

export function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(name, value);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

export function normalizeText(value, maxLength, { preserveLines = false } = {}) {
  if (typeof value !== 'string') return '';

  const controlChars = preserveLines ? /[\u0000-\u0009\u000B-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g;
  return value
    .replace(controlChars, ' ')
    .replace(preserveLines ? /[ \t]+/g : /\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function stripSubmissionMetadata(value) {
  if (typeof value !== 'string') return '';

  return value
    .replace(/\r\n?/g, '\n')
    .replace(/(?:^|\n)\s*---\s*Metadata\s*---[\s\S]*$/i, '')
    .trim();
}

// The estimate forms ask for one "Full name" field. It is split here so every
// downstream consumer (dashboard, identity matching, emails) keeps its
// first/last shape; older clients that still send both fields are unaffected.
function splitFullName(value) {
  const parts = normalizeText(value, FIELD_LIMITS.firstName + FIELD_LIMITS.lastName + 1).split(/\s+/).filter(Boolean);
  return { firstName: parts.shift() || '', lastName: parts.join(' ') };
}

export function validateContact(body) {
  const fromFullName = !body?.firstName && body?.fullName ? splitFullName(body.fullName) : null;
  const preferredContactMethod = ['call', 'text', 'scheduled_call', 'email'].includes(body?.preferredContactMethod)
    ? body.preferredContactMethod
    : '';
  const aiCallConsent = body?.aiCallConsent === true;
  const smsConsent = body?.smsConsent === true;
  const callbackValue = typeof body?.preferredCallbackAt === 'string' ? body.preferredCallbackAt.trim() : '';
  const callbackDate = callbackValue ? new Date(callbackValue) : null;
  const payload = {
    firstName: normalizeText(fromFullName ? fromFullName.firstName : body?.firstName, FIELD_LIMITS.firstName),
    lastName: normalizeText(fromFullName ? fromFullName.lastName : body?.lastName, FIELD_LIMITS.lastName),
    email: normalizeText(body?.email, FIELD_LIMITS.email).toLowerCase(),
    phone: normalizeText(body?.phone, FIELD_LIMITS.phone),
    preferredContactMethod,
    aiCallConsent: aiCallConsent && ['call', 'scheduled_call'].includes(preferredContactMethod),
    aiCallConsentTextVersion: aiCallConsent && ['call', 'scheduled_call'].includes(preferredContactMethod)
      ? AI_CALL_CONSENT_VERSION
      : null,
    smsConsent: smsConsent && preferredContactMethod === 'text',
    smsConsentTextVersion: smsConsent && preferredContactMethod === 'text' ? SMS_CONSENT_VERSION : null,
    phoneContactConsent: (
      aiCallConsent && ['call', 'scheduled_call'].includes(preferredContactMethod)
    ) || (
      smsConsent && preferredContactMethod === 'text'
    ),
    contactTimezone: normalizeText(body?.contactTimezone, FIELD_LIMITS.contactTimezone),
    preferredCallbackAt: null,
    preferredCallbackTimezone: normalizeText(body?.preferredCallbackTimezone, FIELD_LIMITS.preferredCallbackTimezone),
    projectType: normalizeText(body?.projectType, FIELD_LIMITS.projectType),
    material: normalizeText(body?.material, FIELD_LIMITS.material),
    source: normalizeText(body?.source, FIELD_LIMITS.source),
    postalCode: /^\d{5}(?:-\d{4})?$/.test(String(body?.postalCode || '').trim()) ? String(body.postalCode).trim() : '',
    discoverySource: ['google', 'facebook', 'instagram', 'referral', 'lead_provider', 'showroom', 'other'].includes(body?.discoverySource) ? body.discoverySource : '',
    message: normalizeText(stripSubmissionMetadata(body?.message), FIELD_LIMITS.message, { preserveLines: true })
  };
  payload.phoneE164 = normalizePhoneE164(payload.phone);

  // Name and phone are the only required fields: the team follows up by call
  // or text. Email is optional, but if one is given it has to be valid.
  if (!payload.firstName || !payload.phone) {
    return { error: 'Please fill out all required fields.' };
  }

  if (payload.phone.replace(/\D/g, '').length < 10) {
    return { error: 'Please enter a valid phone number.' };
  }

  if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
    return { error: 'Please enter a valid email address.' };
  }

  // The follow-up method is optional: the short estimate form does not ask, and
  // the team calls those leads back by hand. AI calls and texts only ever run
  // for a lead who picked that method and ticked its consent box.
  if (['call', 'text', 'scheduled_call'].includes(payload.preferredContactMethod) && !payload.phoneE164) {
    return { error: 'Please enter a valid phone number, including the country code if outside the U.S.' };
  }

  if (['call', 'scheduled_call'].includes(payload.preferredContactMethod) && !payload.aiCallConsent) {
    return { error: 'Please confirm consent for an AI call or choose another follow-up method.' };
  }

  if (payload.preferredContactMethod === 'text' && !payload.smsConsent) {
    return { error: 'Please confirm text-message consent or choose another follow-up method.' };
  }

  function isValidTimeZone(value) {
    if (!value) return false;
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: value });
      return true;
    } catch {
      return false;
    }
  }

  if (payload.preferredContactMethod === 'scheduled_call') {
    const now = Date.now();
    const maxCallbackTime = now + 90 * 24 * 60 * 60 * 1000;
    const timeZone = payload.preferredCallbackTimezone;
    if (
      !callbackValue ||
      Number.isNaN(callbackDate.valueOf()) ||
      !/(?:Z|[+-]\d{2}:\d{2})$/i.test(callbackValue) ||
      callbackDate.valueOf() <= now ||
      callbackDate.valueOf() > maxCallbackTime ||
      !isValidTimeZone(timeZone)
    ) {
      return { error: 'Please choose a future callback time within the next 90 days.' };
    }

    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
      }).formatToParts(callbackDate);
      const localTime = Object.fromEntries(parts.map(part => [part.type, part.value]));
      const minuteOfDay = Number(localTime.hour) * 60 + Number(localTime.minute);
      if (minuteOfDay < 9 * 60 || minuteOfDay >= 20 * 60) {
        return { error: 'Please choose a callback time between 9 a.m. and 8 p.m. in your local time.' };
      }
    } catch {
      return { error: 'Please choose a valid time zone for your callback.' };
    }
    payload.preferredCallbackAt = callbackDate.toISOString();
  }

  if (payload.preferredContactMethod === 'call' && !isValidTimeZone(payload.contactTimezone)) {
    return { error: 'Please enable a valid local time zone or choose another follow-up method.' };
  }

  if (hasSpamTrap(body)) {
    return { error: 'We could not submit your request. Please call us directly.' };
  }

  return { payload };
}

function normalizePhoneE164(value) {
  const phone = String(value || '').trim();
  if (!/^\+?[\d\s().-]+$/.test(phone)) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  if (phone.startsWith('+') && digits.length >= 8 && digits.length <= 15) return `+${digits}`;
  return '';
}

function hasSpamTrap(body = {}) {
  return Boolean(
    normalizeText(body.website, 200) ||
    normalizeText(body.company, 200) ||
    normalizeText(body._gotcha, 200)
  );
}

export async function readJson(request, limit = CONTACT_BODY_LIMIT) {
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > limit) {
    return { error: 'Request is too large.', status: 413 };
  }

  try {
    return { body: await request.json() };
  } catch (error) {
    return { error: 'Invalid JSON request.', status: 400 };
  }
}

async function readForm(request) {
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > CONTACT_BODY_LIMIT) {
    return { error: 'Request is too large.', status: 413 };
  }

  try {
    const form = await request.formData();
    return { body: Object.fromEntries(form.entries()) };
  } catch (error) {
    return { error: 'Invalid form request.', status: 400 };
  }
}

export function getEnv(env, name, fallback = '') {
  const value = env?.[name];
  if (value === undefined || value === null || value === '') return fallback;
  return String(value);
}

function isProductionEnv(env) {
  return getEnv(env, 'ENVIRONMENT').toLowerCase() === 'production';
}

function parsePositiveInteger(value, fallback, min = 1, max = 365) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) return fallback;
  return parsed;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

export function nowIso() {
  return new Date().toISOString();
}

function randomId(prefix) {
  if (crypto.randomUUID) return `${prefix}_${crypto.randomUUID()}`;

  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return `${prefix}_${bytesToHex(bytes)}`;
}

function bytesToHex(bytes) {
  return [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

function arrayBufferToBase64Url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export async function sha256Hex(value) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(String(value)));
  return bytesToHex(new Uint8Array(digest));
}

async function hmacBase64Url(secret, value) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(value));
  return arrayBufferToBase64Url(signature);
}

function timingSafeEqual(a, b) {
  const aBytes = encoder.encode(String(a));
  const bBytes = encoder.encode(String(b));
  let diff = aBytes.length ^ bBytes.length;
  const length = Math.max(aBytes.length, bBytes.length);

  for (let index = 0; index < length; index += 1) {
    diff |= (aBytes[index] || 0) ^ (bBytes[index] || 0);
  }

  return diff === 0;
}

function getFeedbackDelayDays(env) {
  return parsePositiveInteger(
    getEnv(env, 'FEEDBACK_DELAY_DAYS'),
    DEFAULT_FEEDBACK_DELAY_DAYS,
    1,
    30
  );
}

function getTokenTtlDays(env) {
  return parsePositiveInteger(
    getEnv(env, 'FEEDBACK_TOKEN_TTL_DAYS'),
    DEFAULT_TOKEN_TTL_DAYS,
    7,
    365
  );
}

function getFeedbackTokenSecret(env) {
  const explicit = getEnv(env, 'FEEDBACK_TOKEN_SECRET');
  if (explicit) return explicit;
  if (!isProductionEnv(env)) return 'local-development-feedback-token-secret';
  throw new Error('FEEDBACK_TOKEN_SECRET is not configured.');
}

export async function createFeedbackToken(leadId, expiresAt, env) {
  const secret = getFeedbackTokenSecret(env);
  const expiresEpoch = Math.floor(new Date(expiresAt).getTime() / 1000);
  const data = `v1.${leadId}.${expiresEpoch}`;
  const signature = await hmacBase64Url(secret, data);
  return `${data}.${signature}`;
}

function getReviewTokenTtlDays(env) {
  return parsePositiveInteger(getEnv(env, 'REVIEW_TOKEN_TTL_DAYS'), DEFAULT_REVIEW_TOKEN_TTL_DAYS, 7, 365);
}

export async function createReviewToken(leadId, expiresAt, nonce, env) {
  const secret = getFeedbackTokenSecret(env);
  const expiresEpoch = Math.floor(new Date(expiresAt).getTime() / 1000);
  const data = `r1.${leadId}.${expiresEpoch}.${nonce}`;
  return `${data}.${await hmacBase64Url(secret, data)}`;
}

async function verifyReviewToken(token, env) {
  const normalized = normalizeText(token, 700);
  const parts = normalized.split('.');
  if (parts.length !== 5 || parts[0] !== 'r1') return { ok: false, reason: 'invalid' };
  const [, leadId, expiresEpochRaw, nonce, signature] = parts;
  const expiresEpoch = Number(expiresEpochRaw);
  if (!leadId || !nonce || !Number.isInteger(expiresEpoch)) return { ok: false, reason: 'invalid' };
  if (Date.now() > expiresEpoch * 1000) return { ok: false, reason: 'expired' };
  const expected = await hmacBase64Url(getFeedbackTokenSecret(env), `r1.${leadId}.${expiresEpoch}.${nonce}`);
  if (!timingSafeEqual(signature, expected)) return { ok: false, reason: 'invalid' };
  return { ok: true, leadId, tokenHash: await sha256Hex(normalized) };
}

async function verifyFeedbackToken(token, env) {
  const normalized = normalizeText(token, 512);
  const parts = normalized.split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    return { ok: false, reason: 'invalid' };
  }

  const [, leadId, expiresEpochRaw, signature] = parts;
  const expiresEpoch = Number(expiresEpochRaw);
  if (!leadId || !Number.isInteger(expiresEpoch)) {
    return { ok: false, reason: 'invalid' };
  }

  if (Date.now() > expiresEpoch * 1000) {
    return { ok: false, reason: 'expired', leadId };
  }

  const secret = getFeedbackTokenSecret(env);
  const expectedSignature = await hmacBase64Url(secret, `v1.${leadId}.${expiresEpoch}`);
  if (!timingSafeEqual(signature, expectedSignature)) {
    return { ok: false, reason: 'invalid' };
  }

  return {
    ok: true,
    leadId,
    expiresAt: new Date(expiresEpoch * 1000).toISOString(),
    tokenHash: await sha256Hex(normalized)
  };
}

async function hashIp(ip, env) {
  const secret = getEnv(env, 'FEEDBACK_TOKEN_SECRET') || 'stonebellisimo-local-ip-hash';
  return sha256Hex(`${secret}:${ip}`);
}

function getClientIp(request) {
  const forwarded = request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for') ||
    request.headers.get('x-real-ip') ||
    '';
  return forwarded.split(',')[0].trim();
}

function getUserAgent(request) {
  return normalizeText(request.headers.get('user-agent') || '', 240);
}

function getBaseUrl(request, env) {
  const configured = getEnv(env, 'PUBLIC_SITE_URL') || getEnv(env, 'APP_BASE_URL');
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch (error) {
      // Fall through to request origin.
    }
  }
  return new URL(request.url).origin;
}

function d1Changes(result) {
  return Number(result?.meta?.changes || result?.changes || 0);
}

export function safeJsonStringify(value, maxLength = 12000) {
  try {
    return JSON.stringify(value).slice(0, maxLength);
  } catch (error) {
    return JSON.stringify({ error: 'Could not serialize payload.' });
  }
}

export function createD1Store(db) {
  if (!db) throw new Error('LEADS_DB binding is not configured.');

  return {
    async countRecentByIpHash(ipHash, sinceIso) {
      const row = await db
        .prepare('SELECT COUNT(*) AS count FROM leads WHERE ipHash = ? AND submittedAt >= ?')
        .bind(ipHash, sinceIso)
        .first();
      return Number(row?.count || 0);
    },

    async createLead(lead) {
      await db.prepare(`
        INSERT INTO leads (
          id, firstName, lastName, customerName, email, phone, projectType, material, source, message,
          submittedAt, designation, immediateEmailSentAt, feedbackEmailDueAt, feedbackEmailSentAt, feedbackEmailClaimedAt,
          feedbackStatus, feedbackEmailAttemptCount, feedbackEmailLastError, rating, feedbackComment,
          feedbackReceivedAt, feedbackSource, replyTokenHash, replyTokenExpiresAt, ipHash, userAgent,
          createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        lead.id,
        lead.firstName,
        lead.lastName,
        lead.customerName,
        lead.email,
        lead.phone,
        lead.projectType,
        lead.material,
        lead.source,
        lead.message,
        lead.submittedAt,
        lead.designation || null,
        lead.immediateEmailSentAt,
        lead.feedbackEmailDueAt,
        lead.feedbackEmailSentAt,
        lead.feedbackEmailClaimedAt,
        lead.feedbackStatus,
        lead.feedbackEmailAttemptCount,
        lead.feedbackEmailLastError,
        lead.rating,
        lead.feedbackComment,
        lead.feedbackReceivedAt,
        lead.feedbackSource,
        lead.replyTokenHash,
        lead.replyTokenExpiresAt,
        lead.ipHash,
        lead.userAgent,
        lead.createdAt,
        lead.updatedAt
      ).run();
      return lead;
    },

    async getLeadById(id) {
      return db.prepare('SELECT * FROM leads WHERE id = ? LIMIT 1').bind(id).first();
    },

    async markImmediateEmailSent(id, sentAt, messageId) {
      await db.prepare(`
        UPDATE leads
        SET immediateEmailSentAt = ?, updatedAt = ?
        WHERE id = ?
      `).bind(sentAt, sentAt, id).run();

      if (messageId) {
        await db.prepare(`
          UPDATE leads
          SET postmarkImmediateMessageId = ?
          WHERE id = ?
        `).bind(messageId, id).run();
      }
    },

    async getDueFeedbackLeads(now, staleBefore, limit, maxAttempts) {
      const result = await db.prepare(`
        SELECT * FROM leads
        WHERE feedbackEmailDueAt <= ?
          AND feedbackEmailSentAt IS NULL
          AND COALESCE(feedbackStatus, 'pending') NOT IN ('received', 'unparsed')
          AND COALESCE(feedbackEmailAttemptCount, 0) < ?
          AND (feedbackEmailClaimedAt IS NULL OR feedbackEmailClaimedAt <= ?)
        ORDER BY feedbackEmailDueAt ASC
        LIMIT ?
      `).bind(now, maxAttempts, staleBefore, limit).all();
      return result.results || [];
    },

    async claimFeedbackLead(id, claimedAt, staleBefore) {
      const result = await db.prepare(`
        UPDATE leads
        SET feedbackEmailClaimedAt = ?, feedbackStatus = 'sending', updatedAt = ?
        WHERE id = ?
          AND feedbackEmailSentAt IS NULL
          AND COALESCE(feedbackStatus, 'pending') NOT IN ('received', 'unparsed')
          AND (feedbackEmailClaimedAt IS NULL OR feedbackEmailClaimedAt <= ?)
      `).bind(claimedAt, claimedAt, id, staleBefore).run();
      return d1Changes(result) > 0;
    },

    async markFeedbackSent(id, sentAt, messageId) {
      await db.prepare(`
        UPDATE leads
        SET feedbackEmailSentAt = ?,
            feedbackEmailClaimedAt = NULL,
            feedbackStatus = 'sent',
            feedbackEmailLastError = NULL,
            postmarkFeedbackMessageId = ?,
            updatedAt = ?
        WHERE id = ?
      `).bind(sentAt, messageId || null, sentAt, id).run();
    },

    async markFeedbackSendFailed(id, failedAt, errorMessage) {
      await db.prepare(`
        UPDATE leads
        SET feedbackEmailClaimedAt = NULL,
            feedbackStatus = 'pending',
            feedbackEmailAttemptCount = COALESCE(feedbackEmailAttemptCount, 0) + 1,
            feedbackEmailLastError = ?,
            updatedAt = ?
        WHERE id = ?
      `).bind(errorMessage.slice(0, 1000), failedAt, id).run();
    },

    async saveFeedback(feedback) {
      const result = await db.prepare(`
        UPDATE leads
        SET rating = ?,
            feedbackComment = ?,
            feedbackReceivedAt = ?,
            feedbackStatus = 'received',
            feedbackSource = ?,
            updatedAt = ?
        WHERE id = ?
          AND COALESCE(feedbackStatus, 'pending') != 'received'
      `).bind(
        feedback.rating,
        feedback.comment,
        feedback.receivedAt,
        feedback.source,
        feedback.receivedAt,
        feedback.leadId
      ).run();

      const accepted = d1Changes(result) > 0;
      await db.prepare(`
        INSERT INTO feedback (id, leadId, rating, comment, source, status, rawMetadataJson, receivedAt, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        randomId('feedback'),
        feedback.leadId,
        feedback.rating,
        feedback.comment,
        feedback.source,
        accepted ? 'accepted' : 'duplicate',
        feedback.rawMetadataJson || null,
        feedback.receivedAt,
        feedback.receivedAt
      ).run();

      return { accepted };
    },

    async saveUnparsedFeedback(feedback) {
      const result = await db.prepare(`
        UPDATE leads
        SET feedbackComment = ?,
            feedbackReceivedAt = ?,
            feedbackStatus = 'unparsed',
            feedbackSource = ?,
            updatedAt = ?
        WHERE id = ?
          AND COALESCE(feedbackStatus, 'pending') != 'received'
      `).bind(
        feedback.comment,
        feedback.receivedAt,
        feedback.source,
        feedback.receivedAt,
        feedback.leadId
      ).run();

      const accepted = d1Changes(result) > 0;
      await db.prepare(`
        INSERT INTO feedback (id, leadId, rating, comment, source, status, rawMetadataJson, receivedAt, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        randomId('feedback'),
        feedback.leadId,
        null,
        feedback.comment,
        feedback.source,
        accepted ? 'unparsed' : 'duplicate',
        feedback.rawMetadataJson || null,
        feedback.receivedAt,
        feedback.receivedAt
      ).run();

      return { accepted };
    },

    async saveEmailEvent(event) {
      await db.prepare(`
        INSERT INTO email_events (
          id, leadId, eventType, recipient, subject, status, messageStream,
          postmarkMessageId, error, payloadJson, createdAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        event.id || randomId('email_event'),
        event.leadId || null,
        event.eventType,
        event.recipient || null,
        event.subject || null,
        event.status,
        event.messageStream || null,
        event.providerMessageId || event.postmarkMessageId || null,
        event.error || null,
        event.payloadJson || null,
        event.createdAt || nowIso()
      ).run();
      if (event.status === 'failed' && event.leadId) {
        await db.prepare('UPDATE leads SET emailIssue = 1, updatedAt = ? WHERE id = ?').bind(event.createdAt || nowIso(), event.leadId).run();
      }
    },

    async saveInboundEvent(event) {
      await db.prepare(`
        INSERT INTO postmark_inbound_events (
          id, leadId, postmarkMessageId, fromEmail, mailboxHash, subject, rating,
          status, rawJson, receivedAt, createdAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        event.id || randomId('inbound_event'),
        event.leadId || null,
        event.providerMessageId || event.postmarkMessageId || null,
        event.fromEmail || null,
        event.mailboxHash || null,
        event.subject || null,
        event.rating || null,
        event.status,
        event.rawJson || null,
        event.receivedAt || nowIso(),
        event.createdAt || nowIso()
      ).run();
    },

    async saveDeliveryEvent(event) {
      await db.prepare(`
        INSERT INTO postmark_delivery_events (
          id, leadId, eventType, messageId, recipient, receivedAt, rawJson, createdAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        event.id || randomId('delivery_event'),
        event.leadId || null,
        event.eventType || null,
        event.messageId || null,
        event.recipient || null,
        event.receivedAt || nowIso(),
        event.rawJson || null,
        event.createdAt || nowIso()
      ).run();
    }
  };
}

export function getStore(env, options = {}) {
  if (options.store) return options.store;
  return createD1Store(env?.LEADS_DB);
}

const EMAIL_PROVIDER = 'resend';
const RESEND_API_BASE = 'https://api.resend.com';
const DEFAULT_FROM_EMAIL = 'Stone Bellisimo <admin@stonebellisimollc.com>';

function emailFromAddress(env) {
  return getEnv(env, 'EMAIL_FROM', DEFAULT_FROM_EMAIL);
}

function isEmailMockMode(env) {
  const explicit = getEnv(env, 'EMAIL_MOCK_MODE').toLowerCase();
  if (explicit === 'true' || explicit === '1') return true;
  if (explicit === 'false' || explicit === '0') return false;
  return !isProductionEnv(env) && !getEnv(env, 'RESEND_API_KEY');
}

function splitRecipients(value) {
  const list = Array.isArray(value) ? value : String(value || '').split(',');
  return [...new Set(list.map(item => String(item || '').trim()).filter(Boolean))];
}

// Resend tags only accept ASCII letters, numbers, underscores and dashes.
function resendTagPart(value) {
  return String(value ?? '').replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 256);
}

export function resendTags(metadata = {}) {
  return Object.entries(metadata)
    .filter(([name, value]) => name && value !== undefined && value !== null && value !== '')
    .slice(0, 10)
    .map(([name, value]) => ({ name: resendTagPart(name), value: resendTagPart(value) }))
    .filter(tag => tag.name && tag.value);
}

export function buildResendPayload(env, email) {
  const payload = {
    from: emailFromAddress(env),
    to: splitRecipients(email.to),
    subject: email.subject,
    html: email.html,
    text: email.text,
    tags: resendTags(email.metadata || {})
  };
  const replyTo = splitRecipients(email.replyTo);
  if (replyTo.length) payload.reply_to = replyTo;
  return payload;
}

export async function sendResendEmail(env, email, fetchImpl = fetch) {
  const payload = buildResendPayload(env, email);
  if (!payload.to.length) throw new Error('Email has no recipients.');

  if (isEmailMockMode(env)) {
    console.info('Mock Resend email:', {
      to: payload.to,
      subject: payload.subject,
      tags: payload.tags
    });
    return {
      ok: true,
      mock: true,
      messageId: `mock_${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`
    };
  }

  const apiKey = getEnv(env, 'RESEND_API_KEY');
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is not configured.');
  }

  const headers = {
    'content-type': 'application/json',
    accept: 'application/json',
    authorization: `Bearer ${apiKey}`
  };
  // Resend drops a repeat of the same key for 24 hours, which makes a retry
  // after a lost response safe for callers that can name the send.
  if (email.idempotencyKey) headers['idempotency-key'] = String(email.idempotencyKey).slice(0, 256);

  let response;
  try {
    response = await fetchImpl(`${RESEND_API_BASE}/emails`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
  } catch (cause) {
    const error = new Error(`Resend delivery outcome is uncertain: ${cause?.message || 'network failure'}`);
    error.uncertainWrite = true;
    throw error;
  }

  let responseText = '';
  try {
    responseText = await response.text();
  } catch (cause) {
    if (response.ok) {
      return { ok: true, mock: false, messageId: null, response: null };
    }
    const error = new Error(`Resend delivery outcome is uncertain: ${cause?.message || 'response read failure'}`);
    error.uncertainWrite = response.status >= 500;
    throw error;
  }
  let responseJson = null;
  try {
    responseJson = responseText ? JSON.parse(responseText) : null;
  } catch {
    responseJson = null;
  }

  if (!response.ok) {
    const error = new Error(`Resend returned ${response.status}: ${(responseJson?.message || responseText).slice(0, 500)}`);
    // Validation, auth and rate-limit responses are definitive rejections. A 5xx
    // can arrive after the message was accepted, so retrying it would risk
    // sending the same customer email twice.
    error.uncertainWrite = response.status >= 500;
    throw error;
  }

  return {
    ok: true,
    mock: false,
    messageId: responseJson?.id || null,
    response: responseJson
  };
}

export async function sendAndRecordEmail({ env, store, lead, eventType, email, fetchImpl = fetch }) {
  const createdAt = nowIso();
  try {
    const result = await sendResendEmail(env, email, fetchImpl);
    try {
      await store.saveEmailEvent({
        leadId: lead?.id,
        eventType,
        recipient: email.to,
        subject: email.subject,
        status: result.mock ? 'mock_sent' : 'sent',
        provider: EMAIL_PROVIDER,
        providerMessageId: result.messageId,
        payloadJson: safeJsonStringify({ response: result.response || null, metadata: email.metadata || {} }),
        createdAt
      });
    } catch (recordError) {
      // The provider already accepted the email. Failing the request here
      // would make the scheduler retry a customer-facing message.
      console.error('Failed to record accepted email delivery:', recordError?.message || recordError);
    }
    return result;
  } catch (error) {
    try {
      await store.saveEmailEvent({
        leadId: lead?.id,
        eventType,
        recipient: email.to,
        subject: email.subject,
        status: error?.uncertainWrite ? 'uncertain' : 'failed',
        provider: EMAIL_PROVIDER,
        error: error?.message || 'Unknown email provider error.',
        payloadJson: safeJsonStringify({ metadata: email.metadata || {} }),
        createdAt
      });
    } catch (recordError) {
      console.error('Failed to record email delivery error:', recordError?.message || recordError);
    }
    throw error;
  }
}

function createLeadPayload(contact, request, env) {
  const submittedAt = new Date();
  const replyTokenExpiresAt = addDays(submittedAt, getTokenTtlDays(env));
  const id = randomId('lead');
  const customerName = `${contact.firstName} ${contact.lastName}`.trim();

  return {
    id,
    firstName: contact.firstName,
    lastName: contact.lastName,
    customerName,
    email: contact.email,
    phone: contact.phone,
    phoneE164: contact.phoneE164 || null,
    preferredContactMethod: contact.preferredContactMethod,
    aiCallConsent: contact.aiCallConsent,
    aiCallConsentTextVersion: contact.aiCallConsentTextVersion,
    aiCallConsentText: contact.aiCallConsent ? CONSENT_COPY[contact.aiCallConsentTextVersion] : null,
    aiCallConsentRecordedAt: contact.aiCallConsent ? submittedAt.toISOString() : null,
    aiCallStatus: contact.aiCallConsent ? 'pending_approval' : 'not_requested',
    aiCallDueAt: null,
    aiCallAttemptCount: 0,
    smsConsent: contact.smsConsent,
    smsConsentTextVersion: contact.smsConsentTextVersion,
    smsConsentText: contact.smsConsent ? CONSENT_COPY[contact.smsConsentTextVersion] : null,
    smsConsentRecordedAt: contact.smsConsent ? submittedAt.toISOString() : null,
    smsStatus: contact.smsConsent ? 'pending_approval' : 'not_requested',
    smsDueAt: null,
    contactTimezone: contact.contactTimezone || contact.preferredCallbackTimezone || null,
    phoneContactConsent: contact.phoneContactConsent,
    phoneContactConsentTextVersion: contact.aiCallConsentTextVersion || contact.smsConsentTextVersion,
    phoneContactConsentRecordedAt: contact.phoneContactConsent ? submittedAt.toISOString() : null,
    preferredCallbackAt: contact.preferredCallbackAt,
    preferredCallbackTimezone: contact.preferredCallbackAt ? contact.preferredCallbackTimezone : null,
    projectType: contact.projectType || 'Not specified',
    material: contact.material || 'Not specified',
    source: contact.source || 'Website Contact Form',
    postalCode: contact.postalCode || null,
    discoverySource: contact.discoverySource || null,
    message: contact.message || '',
    submittedAt: submittedAt.toISOString(),
    businessStatus: 'new',
    salesStatus: 'New Lead',
    designation: null,
    stageTimestamps: { newLeadAt: submittedAt.toISOString() },
    qualificationVersion: null,
    outcomeVersion: GROWTH_CLIENT.programCode,
    highLevelContactId: null,
    highLevelOpportunityId: null,
    sourcePlatform: null,
    sourceAccountId: null,
    sourcePostId: null,
    sourceContentId: null,
    consentState: 'not_requested',
    consentVersion: null,
    consentRecordedAt: null,
    dnd: false,
    optedOutAt: null,
    firstTouch: null,
    lastTouch: null,
    immediateEmailSentAt: null,
    // Legacy feedback links remain valid, but new website leads must never
    // enter the old form-age feedback scheduler.
    feedbackEmailDueAt: null,
    feedbackEmailSentAt: null,
    feedbackEmailClaimedAt: null,
    feedbackStatus: 'legacy_pending',
    feedbackEmailAttemptCount: 0,
    feedbackEmailLastError: null,
    rating: null,
    feedbackComment: null,
    feedbackReceivedAt: null,
    feedbackSource: null,
    reviewRequestDueAt: null,
    reviewRequestSentAt: null,
    reviewRequestClickedAt: null,
    reviewRequestRepliedAt: null,
    reviewReminderDueAt: null,
    reviewReminderSentAt: null,
    reviewRequestStatus: null,
    replyTokenHash: null,
    replyTokenExpiresAt: replyTokenExpiresAt.toISOString(),
    ipHash: null,
    userAgent: getUserAgent(request),
    createdAt: submittedAt.toISOString(),
    updatedAt: submittedAt.toISOString()
  };
}

async function prepareLead(contact, request, env) {
  const lead = createLeadPayload(contact, request, env);
  const token = await createFeedbackToken(lead.id, lead.replyTokenExpiresAt, env);
  lead.replyTokenHash = await sha256Hex(token);

  const clientIp = getClientIp(request);
  if (clientIp) {
    lead.ipHash = await hashIp(clientIp, env);
  }

  return { lead, token };
}

async function enforceContactRateLimit(store, request, env) {
  const clientIp = getClientIp(request);
  if (!clientIp || !store.countRecentByIpHash) return null;

  const ipHash = await hashIp(clientIp, env);
  const windowStart = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const recentCount = await store.countRecentByIpHash(ipHash, windowStart);
  const limit = parsePositiveInteger(getEnv(env, 'CONTACT_RATE_LIMIT'), DEFAULT_CONTACT_RATE_LIMIT, 1, 50);

  if (recentCount >= limit) {
    return json(
      { success: false, message: 'Too many requests. Please wait a few minutes and try again.' },
      429
    );
  }

  return null;
}

export async function handleContactRequest(request, env, options = {}) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204 });
  if (request.method !== 'POST') return methodNotAllowed(['POST', 'OPTIONS']);

  // Firestore is the system of record: the lead is persisted here and the admin
  // dashboard reads it directly, so there is no outbound forwarding step that
  // can block a submission or drop a lead.
  const { body, error, status } = await readJson(request);
  if (error) {
    return json({ success: false, message: error }, status);
  }

  const { payload: contact, error: validationError } = validateContact(body || {});
  if (validationError) {
    return json({ success: false, message: validationError }, 400);
  }

  const attribution = options.sanitizeAttribution
    ? options.sanitizeAttribution(body?.attribution || {})
    : null;
  const store = getStore(env, options);
  const rateLimitResponse = await enforceContactRateLimit(store, request, env);
  if (rateLimitResponse) return rateLimitResponse;

  const { lead } = await prepareLead(contact, request, env);
  if (attribution) {
    lead.attribution = attribution;
    const lastTouchInput = {
      utmSource: attribution.utmSource,
      utmMedium: attribution.utmMedium,
      utmCampaign: attribution.utmCampaign,
      utmContent: attribution.utmContent,
      referrerHost: attribution.referrerHost
    };
    // Fall back to the current session only when the browser sent no persisted
    // first touch: an older cached bundle, or a visitor whose storage was
    // cleared. Treating that as a genuine first touch is the closest honest
    // reading, and the resolved credit records which basis was used.
    const hasPersistedFirstTouch = Boolean(attribution.firstTouchUtmSource || attribution.firstTouchReferrerHost || attribution.firstTouchAt);
    const firstTouchInput = hasPersistedFirstTouch
      ? {
        utmSource: attribution.firstTouchUtmSource,
        utmMedium: attribution.firstTouchUtmMedium,
        utmCampaign: attribution.firstTouchUtmCampaign,
        utmContent: attribution.firstTouchUtmContent,
        referrerHost: attribution.firstTouchReferrerHost
      }
      : lastTouchInput;

    const credit = resolveAttributionCredit({ firstTouch: firstTouchInput, lastTouch: lastTouchInput });
    const firstTouchAt = hasPersistedFirstTouch && attribution.firstTouchAt
      ? new Date(attribution.firstTouchAt).toISOString()
      : lead.submittedAt;
    const firstTouchLandingPage = (hasPersistedFirstTouch && attribution.firstTouchLandingPage) || attribution.landingPage || '/';
    lead.attributionCredit = {
      channel: credit.creditedChannel,
      placement: credit.creditedPlacement,
      campaign: credit.creditedCampaign,
      managed: credit.managed,
      confidence: credit.confidence,
      basis: credit.creditBasis,
      evidence: credit.evidence,
      firstTouchChannel: credit.firstTouchChannel,
      lastTouchChannel: credit.lastTouchChannel
    };
    lead.firstTouch = {
      platform: credit.firstTouchChannel,
      contentId: firstTouchInput.utmContent || null,
      campaign: firstTouchInput.utmCampaign || null,
      medium: firstTouchInput.utmMedium || null,
      landingPage: firstTouchLandingPage,
      at: firstTouchAt
    };
    lead.lastTouch = {
      platform: credit.lastTouchChannel,
      contentId: attribution.utmContent || null,
      campaign: attribution.utmCampaign || null,
      medium: attribution.utmMedium || null,
      landingPage: attribution.landingPage || '/',
      at: lead.submittedAt
    };
    // `sourcePlatform` stays the managed-channel vocabulary the growth store
    // already understands, so an inferred Google visit never masquerades as a
    // tagged one downstream.
    lead.sourcePlatform = credit.managed ? credit.creditedChannel : null;
    lead.sourceContentId = credit.creditedPlacement || null;
  }
  const createWithAnalytics = options.createLeadWithAnalytics && attribution
    ? options.createLeadWithAnalytics
    : null;
  if (!createWithAnalytics) await store.createLead(lead);

  if (createWithAnalytics) {
    const created = await createWithAnalytics(lead, {
      id: `conversion_${lead.id}`,
      ...attribution,
      pagePath: attribution.landingPage || '/',
      ctaId: normalizeText(contact.source || 'website-form', 160),
      ctaType: 'estimate',
      ctaLabel: 'Estimate form submission',
      placement: normalizeText(contact.source || 'website', 120)
    });
    if (created?.leadId) lead.id = created.leadId;
  }

  // Email is optional on the estimate forms; a lead without one simply gets no
  // confirmation email (the team calls or texts instead).
  const confirmationEmail = lead.email ? renderImmediateConfirmationEmail({ lead }) : null;
  if (confirmationEmail) try {
    const result = await sendAndRecordEmail({
      env,
      store,
      lead,
      eventType: 'immediate_confirmation',
      email: {
        ...confirmationEmail,
        to: lead.email,
        replyTo: getEnv(env, 'BUSINESS_REPLY_TO_EMAIL', BUSINESS_INFO.email),
        idempotencyKey: `immediate_confirmation/${lead.id}`,
        metadata: {
          lead_id: lead.id,
          email_type: 'immediate_confirmation'
        }
      }
    });
    await store.markImmediateEmailSent(lead.id, nowIso(), result.messageId);
  } catch (error) {
    console.error('Immediate confirmation email failed:', error?.message || error);
  }

  if (!createWithAnalytics && options.recordAnalytics && attribution) {
    try {
      await options.recordAnalytics({
        id: `conversion_${lead.id}`,
        ...attribution,
        pagePath: attribution.landingPage || '/',
        ctaId: normalizeText(contact.source || 'website-form', 160),
        ctaType: 'estimate',
        ctaLabel: 'Estimate form submission',
        placement: normalizeText(contact.source || 'website', 120)
      });
    } catch (analyticsError) {
      console.error('Failed to record contact conversion:', analyticsError?.message || analyticsError);
    }
  }

  return json({ success: true, message: 'Thank you for your request! We will be in touch shortly.' });
}

// Replies land on a subdomain whose MX points at Resend, so the root domain's
// existing mail routing is untouched.
function getFeedbackReplyDomain(env) {
  return getEnv(env, 'FEEDBACK_REPLY_DOMAIN', 'reply.stonebellisimollc.com').replace(/^@/, '');
}

export function getFeedbackReplyTo(env, lead) {
  const tokenRef = String(lead.replyTokenHash || '').slice(0, 24);
  const domain = getFeedbackReplyDomain(env);
  return `feedback+${lead.id}.${tokenRef}@${domain}`;
}

export function getReviewReplyTo(env, lead) {
  const tokenRef = String(lead.reviewRequestTokenHash || '').slice(0, 24);
  const domain = getFeedbackReplyDomain(env);
  return `review+${lead.id}.${tokenRef}@${domain}`;
}

async function getLeadForFeedbackToken(token, env, store) {
  let verification;
  try {
    verification = await verifyFeedbackToken(token, env);
  } catch (error) {
    console.error('Feedback token verification failed:', error?.message || error);
    return { ok: false, reason: 'invalid' };
  }

  if (!verification.ok) return verification;

  const lead = await store.getLeadById(verification.leadId);
  if (!lead || !lead.replyTokenHash || !timingSafeEqual(lead.replyTokenHash, verification.tokenHash)) {
    return { ok: false, reason: 'invalid' };
  }

  if (lead.replyTokenExpiresAt && Date.now() > new Date(lead.replyTokenExpiresAt).getTime()) {
    return { ok: false, reason: 'expired' };
  }

  return { ok: true, lead, tokenHash: verification.tokenHash };
}

function isValidRating(value) {
  const rating = Number(value);
  return Number.isInteger(rating) && rating >= 1 && rating <= 5;
}

function isFeedbackPreviewToken(token) {
  return token === FEEDBACK_PREVIEW_TOKEN;
}

function feedbackPageShell({ title, body, status = 200 }) {
  return html(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>${escapeForPage(title)} | Stone Bellisimo LLC</title>
  <style>
    *,*::before,*::after{box-sizing:border-box}
    body{margin:0;min-height:100vh;font-family:Inter,Arial,sans-serif;background:#faf9f4;color:#171614;line-height:1.65;display:flex;align-items:center;justify-content:center;padding:28px}
    main{width:min(100%,680px);background:#fff;border:1px solid #e7dfd2;border-radius:18px;overflow:hidden;box-shadow:0 20px 60px rgba(23,22,20,.11)}
    .head{background:#171614;padding:28px 30px 24px}
    .head img{width:142px;height:auto;display:block;filter:brightness(0) invert(1)}
    .body{padding:34px 30px}
    .eyebrow{margin:22px 0 8px;color:#b39158;font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase}
    h1{margin:0;font-family:Georgia,serif;font-size:clamp(34px,8vw,52px);font-weight:400;line-height:1.05;color:#fff}
    h2{margin:0 0 12px;font-family:Georgia,serif;font-size:34px;font-weight:400;line-height:1.08;color:#171614}
    p{margin:0 0 18px;color:#6f6b63;font-size:15px}
    .ratings{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin:24px 0}
    .rating{display:flex;align-items:center;justify-content:center;min-height:56px;border-radius:999px;background:#171614;color:#fff;text-decoration:none;font-size:20px;font-weight:700;border:1px solid #171614}
    .rating.selected{background:#b39158;border-color:#b39158}
    .rating-option{position:relative;display:block;min-width:0}
    .rating-option input{position:absolute;opacity:0;pointer-events:none}
    .rating-option span{display:flex;align-items:center;justify-content:center;min-height:56px;border-radius:999px;background:#171614;color:#fff;text-decoration:none;font-size:20px;font-weight:700;border:1px solid #171614;cursor:pointer}
    .rating-option input:checked+span{background:#b39158;border-color:#b39158}
    .rating-option input:focus-visible+span{outline:3px solid rgba(179,145,88,.35);outline-offset:3px}
    label{display:block;margin:18px 0 8px;font-size:13px;font-weight:700;color:#171614}
    textarea{width:100%;min-height:138px;resize:vertical;border:1px solid #d9cdbd;border-radius:12px;padding:14px 15px;font:400 15px/1.5 Inter,Arial,sans-serif;color:#171614;background:#fcfbf8}
    button,.button{display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:999px;background:#b39158;color:#fff;text-decoration:none;padding:14px 24px;font-size:14px;font-weight:700;cursor:pointer}
    .muted{font-size:13px;color:#8b877f}
    .error{padding:12px 14px;border-radius:10px;background:#fff5f2;border:1px solid #edc5ba;color:#7c2417}
    .actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:22px}
    @media(max-width:520px){body{padding:0;align-items:stretch}main{border-radius:0;min-height:100vh}.body,.head{padding-left:22px;padding-right:22px}.ratings{gap:8px}.rating,.rating-option span{min-height:50px}}
  </style>
</head>
<body>
  <main>
    ${body}
  </main>
</body>
</html>`, status);
}

function escapeForPage(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderFeedbackHeader(title, eyebrow = 'Stone Bellisimo feedback') {
  return `<div class="head">
    <img src="/assets/img/logo-280.png" alt="Stone Bellisimo LLC">
    <div class="eyebrow">${escapeForPage(eyebrow)}</div>
    <h1>${escapeForPage(title)}</h1>
  </div>`;
}

function renderInvalidFeedbackPage(reason) {
  const copy = reason === 'expired'
    ? 'This feedback link has expired. You can still call, text, or email Stone Bellisimo if you would like to share anything with our team.'
    : 'This feedback link is not valid. For privacy, we cannot show project details from an invalid link.';

  return feedbackPageShell({
    title: 'Feedback Link',
    status: reason === 'expired' ? 410 : 400,
    body: `${renderFeedbackHeader('Feedback link')}
      <div class="body">
        <h2>We could not open that link.</h2>
        <p>${copy}</p>
        <div class="actions">
          <a class="button" href="tel:+12015531919">Call Office</a>
          <a class="button" href="mailto:${BUSINESS_INFO.email}">Email Stone Bellisimo</a>
        </div>
      </div>`
  });
}

function renderAlreadyReceivedPage() {
  return feedbackPageShell({
    title: 'Thank You',
    body: `${renderFeedbackHeader('Thank you')}
      <div class="body">
        <h2>We already received your feedback.</h2>
        <p>Thank you for taking the time to help Stone Bellisimo improve. If you need anything else, our team is here to help.</p>
        <div class="actions">
          <a class="button" href="/">Return to Website</a>
        </div>
      </div>`
  });
}

function renderFeedbackSubmissionPage(token, rating = '', errorMessage = '') {
  const selectedRating = isValidRating(rating) ? Number(rating) : null;
  const buttons = [1, 2, 3, 4, 5].map(value => {
    const checked = value === selectedRating ? ' checked' : '';
    return `<label class="rating-option" aria-label="Rate ${value} out of 5">
      <input type="radio" name="rating" value="${value}"${checked}>
      <span>${value}</span>
    </label>`;
  }).join('');

  const heading = selectedRating
    ? `Your rating: ${selectedRating} out of 5`
    : 'Share your feedback';

  return feedbackPageShell({
    title: 'Share Feedback',
    body: `${renderFeedbackHeader('Thank you')}
      <div class="body">
        <h2>${escapeForPage(heading)}</h2>
        <p>Thank you for reaching out to Stone Bellisimo. You can choose a rating, type a comment, or do both.</p>
        ${errorMessage ? `<p class="error">${escapeForPage(errorMessage)}</p>` : ''}
        <form method="post" action="/feedback">
          <input type="hidden" name="token" value="${escapeForPage(token)}">
          <div class="ratings" role="radiogroup" aria-label="Experience rating">${buttons}</div>
          <p class="muted">1 means poor. 5 means excellent. A rating is helpful, but your written feedback is welcome either way.</p>
          <label for="comment">Your feedback</label>
          <textarea id="comment" name="comment" maxlength="${FIELD_LIMITS.comment}" placeholder="Tell us what went well or what we could improve."></textarea>
          <div class="actions">
            <button type="submit">Submit Feedback</button>
          </div>
        </form>
      </div>`
  });
}

function renderPreviewFeedbackPage(token, rating = '') {
  const selectedRating = isValidRating(rating) ? Number(rating) : null;
  const buttons = [1, 2, 3, 4, 5].map(value => {
    const selected = value === selectedRating ? ' selected' : '';
    const href = `/feedback?token=${encodeURIComponent(token)}&rating=${value}`;
    return `<a class="rating${selected}" href="${href}" aria-label="Preview rate ${value} out of 5">${value}</a>`;
  }).join('');
  const heading = selectedRating ? `Preview rating: ${selectedRating} out of 5` : 'Preview feedback link';

  return feedbackPageShell({
    title: 'Feedback Preview',
    body: `${renderFeedbackHeader('Feedback preview')}
      <div class="body">
        <h2>${escapeForPage(heading)}</h2>
        <p>This is a test email preview, so no feedback was submitted. Real customer feedback emails include private signed links that open the live submission form.</p>
        <div class="ratings">${buttons}</div>
        <p class="muted">To test a real submission, create a test lead and send the scheduled feedback email for that lead.</p>
        <div class="actions">
          <a class="button" href="/">Return to Website</a>
        </div>
      </div>`
  });
}

function renderThanksPage() {
  return feedbackPageShell({
    title: 'Feedback Received',
    body: `${renderFeedbackHeader('Feedback received')}
      <div class="body">
        <h2>Thank you.</h2>
        <p>Your feedback was received by Stone Bellisimo. We appreciate you helping our team keep improving.</p>
        <div class="actions">
          <a class="button" href="/">Return to Website</a>
        </div>
      </div>`
  });
}

async function notifyBusinessOfFeedback({ env, store, lead, feedback, request }) {
  // Feedback now reaches everyone who can act on it, not one shared address.
  const recipients = notificationRecipients(env);
  const to = recipients.join(', ');
  if (!to) return;

  const notification = renderInternalFeedbackNotificationEmail({
    lead,
    feedback,
    baseUrl: getBaseUrl(request, env)
  });

  try {
    await sendAndRecordEmail({
      env,
      store,
      lead,
      eventType: 'internal_feedback_notification',
      email: {
        ...notification,
        to,
        replyTo: lead.email || BUSINESS_INFO.email,
        metadata: {
          lead_id: lead.id,
          email_type: 'internal_feedback_notification',
          feedback_source: feedback.source
        }
      }
    });
  } catch (error) {
    console.error('Internal feedback notification failed:', error?.message || error);
  }
}

export async function handleFeedbackRequest(request, env, options = {}) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204 });
  if (!['GET', 'POST'].includes(request.method)) return methodNotAllowed(['GET', 'POST', 'OPTIONS']);

  if (request.method === 'GET') {
    const url = new URL(request.url);
    const token = normalizeText(url.searchParams.get('token') || '', 512);
    const rating = normalizeText(url.searchParams.get('rating') || '', 2);

    if (!token) return renderInvalidFeedbackPage('invalid');
    if (isFeedbackPreviewToken(token)) return renderPreviewFeedbackPage(token, rating);

    const store = getStore(env, options);
    const result = await getLeadForFeedbackToken(token, env, store);
    if (!result.ok) return renderInvalidFeedbackPage(result.reason);

    if (['received', 'unparsed'].includes(result.lead.feedbackStatus)) return renderAlreadyReceivedPage();
    if (rating && !isValidRating(rating)) return renderFeedbackSubmissionPage(token);

    return renderFeedbackSubmissionPage(token, rating);
  }

  const { body, error, status } = await readForm(request);
  if (error) return feedbackPageShell({ title: 'Feedback Error', status, body: `${renderFeedbackHeader('Feedback error')}<div class="body"><h2>We could not read that submission.</h2><p>${escapeForPage(error)}</p></div>` });

  const token = normalizeText(body.token, 512);
  const rawRating = normalizeText(body.rating, 2);
  const rating = rawRating ? Number(rawRating) : null;
  const comment = normalizeText(body.comment, FIELD_LIMITS.comment, { preserveLines: true });

  if (!token) return renderInvalidFeedbackPage('invalid');
  if (rawRating && !isValidRating(rating)) return renderInvalidFeedbackPage('invalid');
  if (!rawRating && !comment) {
    return renderFeedbackSubmissionPage(token, '', 'Please choose a rating or type a quick comment before submitting.');
  }
  if (isFeedbackPreviewToken(token)) return renderPreviewFeedbackPage(token, rating);

  const store = getStore(env, options);
  const result = await getLeadForFeedbackToken(token, env, store);
  if (!result.ok) return renderInvalidFeedbackPage(result.reason);
  if (['received', 'unparsed'].includes(result.lead.feedbackStatus)) return renderAlreadyReceivedPage();

  const feedback = {
    leadId: result.lead.id,
    rating,
    comment,
    source: rating ? 'landing_page' : 'landing_page_unrated',
    receivedAt: nowIso(),
    rawMetadataJson: null
  };
  const saved = rating
    ? await store.saveFeedback(feedback)
    : await store.saveUnparsedFeedback(feedback);
  if (!saved.accepted) return renderAlreadyReceivedPage();

  await notifyBusinessOfFeedback({ env, store, lead: result.lead, feedback, request });
  return renderThanksPage();
}

const RESEND_SIGNATURE_TOLERANCE_SECONDS = 5 * 60;

function base64ToBytes(value) {
  const binary = atob(String(value || ''));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function bytesToBase64(bytes) {
  let binary = '';
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

// Resend signs webhooks with Svix: HMAC-SHA256 over "id.timestamp.rawBody",
// keyed with the base64 part of the whsec_ secret, sent as "v1,<sig>" entries.
export async function signResendWebhook(secret, id, timestamp, rawBody) {
  const keyBytes = base64ToBytes(String(secret).replace(/^whsec_/, ''));
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(`${id}.${timestamp}.${rawBody}`));
  return bytesToBase64(signature);
}

export async function verifyResendWebhook(rawBody, headers, secret, nowMs = Date.now()) {
  if (!secret) return false;
  const id = headers.get('svix-id') || headers.get('webhook-id');
  const timestamp = headers.get('svix-timestamp') || headers.get('webhook-timestamp');
  const signatureHeader = headers.get('svix-signature') || headers.get('webhook-signature');
  if (!id || !timestamp || !signatureHeader) return false;
  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds) || Math.abs(nowMs / 1000 - seconds) > RESEND_SIGNATURE_TOLERANCE_SECONDS) return false;

  let expected;
  try {
    expected = await signResendWebhook(secret, id, timestamp, rawBody);
  } catch {
    return false;
  }
  return signatureHeader.split(' ').some(entry => {
    const [version, signature] = entry.split(',');
    return version === 'v1' && signature && timingSafeEqual(signature, expected);
  });
}

function parseLeadReference(recipients = []) {
  const pattern = /(feedback|review)\+([a-zA-Z0-9_-]+(?:-[a-zA-Z0-9_-]+)*)\.([a-f0-9]{12,64})@/i;
  for (const candidate of recipients) {
    const match = String(candidate || '').match(pattern);
    if (match) {
      return {
        type: match[1].toLowerCase(),
        leadId: match[2],
        tokenRef: match[3].toLowerCase()
      };
    }
  }
  return {};
}

function stripHtml(value = '') {
  return String(value)
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<blockquote[\s\S]*?<\/blockquote>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function decodeDataUri(value = '') {
  const match = String(value).match(/^data:([^,]*?),(.*)$/s);
  if (!match) return String(value);
  try {
    if (/;base64/i.test(match[1])) return new TextDecoder().decode(base64ToBytes(match[2]));
    return decodeURIComponent(match[2]);
  } catch {
    return '';
  }
}

// Customers reply on top of our email, so everything from the first quote
// marker down is our own message (which contains rating digits) and must not
// be parsed as their answer.
const QUOTE_MARKERS = [
  /^On .+wrote:\s*$/i,
  /^-{2,}\s*Original Message\s*-{2,}/i,
  /^_{10,}/,
  /^From:\s.+/i,
  /^Sent from my /i,
  /^>/
];

export function stripQuotedReply(text = '') {
  const lines = String(text).replace(/\r\n/g, '\n').split('\n');
  const kept = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    const twoLines = `${line}\n${(lines[index + 1] || '').trim()}`;
    if (QUOTE_MARKERS.some(marker => marker.test(line)) || /^On .+\n.*wrote:\s*$/i.test(twoLines)) break;
    kept.push(lines[index]);
  }
  return kept.join('\n').trim();
}

function emailAddressOf(value = '') {
  const text = String(value || '');
  const bracketed = text.match(/<([^>]+)>/);
  return (bracketed ? bracketed[1] : text).trim() || null;
}

export function normalizeResendInboundEmail(data = {}, content = {}) {
  const html = content.html ? (content.html_format === 'data_uri' || /^data:/i.test(content.html) ? decodeDataUri(content.html) : content.html) : '';
  const fullText = content.text || stripHtml(html);
  const recipients = [
    ...(Array.isArray(data.to) ? data.to : []),
    ...(Array.isArray(data.received_for) ? data.received_for : []),
    ...(Array.isArray(content.to) ? content.to : []),
    ...(Array.isArray(content.received_for) ? content.received_for : [])
  ].map(emailAddressOf).filter(Boolean);
  return {
    messageId: data.email_id || content.id || null,
    fromEmail: emailAddressOf(content.from || data.from),
    subject: content.subject || data.subject || null,
    recipients: [...new Set(recipients)],
    text: normalizeText(stripQuotedReply(fullText), FIELD_LIMITS.comment, { preserveLines: true })
  };
}

function extractRatingAndComment(text) {
  const normalized = normalizeText(text, FIELD_LIMITS.comment, { preserveLines: true });
  const match = normalized.match(/(?:^|[\s:>-])([1-5])(?:\s*(?:\/\s*5|out\s+of\s+5|stars?)|\b)/i);
  if (!match) return { rating: null, comment: normalized };

  const rating = Number(match[1]);
  const before = normalized.slice(0, match.index).trim();
  const after = normalized.slice(match.index + match[0].length).trim();
  const comment = [before, after].filter(Boolean).join('\n\n').trim();
  return { rating, comment };
}

// Shared by the Resend received-email webhook and tests. `inbound` is the
// provider-neutral shape from normalizeResendInboundEmail.
export async function processInboundReply({ inbound, env, store, request, eventId = null }) {
  const receivedAt = nowIso();
  const reference = parseLeadReference(inbound.recipients || []);
  const inboundBase = {
    ...(eventId ? { id: eventId } : {}),
    provider: EMAIL_PROVIDER,
    providerMessageId: inbound.messageId || null,
    fromEmail: inbound.fromEmail || null,
    subject: inbound.subject || null,
    bodyText: inbound.text || '',
    rawJson: safeJsonStringify({ recipients: inbound.recipients || [], subject: inbound.subject, from: inbound.fromEmail }, 60000),
    receivedAt,
    createdAt: receivedAt
  };

  if (!reference.leadId || !reference.tokenRef) {
    await store.saveInboundEvent({ ...inboundBase, status: 'unmatched' });
    return { status: 'unmatched' };
  }

  const lead = await store.getLeadById(reference.leadId);
  const tokenHash = reference.type === 'review' ? lead?.reviewRequestTokenHash : lead?.replyTokenHash;
  const tokenExpiresAt = reference.type === 'review' ? lead?.reviewRequestTokenExpiresAt : lead?.replyTokenExpiresAt;
  if (!lead || !String(tokenHash || '').toLowerCase().startsWith(reference.tokenRef)) {
    await store.saveInboundEvent({ ...inboundBase, leadId: reference.leadId, status: 'invalid_reference' });
    return { status: 'invalid_reference' };
  }

  if (tokenExpiresAt && Date.now() > new Date(tokenExpiresAt).getTime()) {
    await store.saveInboundEvent({ ...inboundBase, leadId: lead.id, status: 'expired_reference' });
    return { status: 'expired_reference' };
  }

  const inboundText = inbound.text || '';
  const parsed = extractRatingAndComment(inboundText);
  const rawMetadataJson = safeJsonStringify({
    providerMessageId: inboundBase.providerMessageId,
    fromEmail: inboundBase.fromEmail,
    subject: inboundBase.subject
  });

  if (parsed.rating) {
    const feedback = {
      leadId: lead.id,
      rating: parsed.rating,
      comment: parsed.comment,
      source: 'email_reply',
      receivedAt,
      rawMetadataJson
    };
    const saved = await store.saveFeedback(feedback);
    if (store.markReviewRequestReplied) await store.markReviewRequestReplied(lead.id, receivedAt);
    const status = saved.accepted ? 'parsed' : 'duplicate';
    await store.saveInboundEvent({ ...inboundBase, leadId: lead.id, rating: parsed.rating, status });
    if (saved.accepted) await notifyBusinessOfFeedback({ env, store, lead, feedback, request });
    return { status };
  }

  const feedback = {
    leadId: lead.id,
    rating: null,
    comment: inboundText,
    source: 'email_reply_unparsed',
    receivedAt,
    rawMetadataJson
  };
  const saved = await store.saveUnparsedFeedback(feedback);
  // An email reply is a response to the review invitation even when it does
  // not contain a parseable rating. It must suppress the one reminder.
  if (store.markReviewRequestReplied) await store.markReviewRequestReplied(lead.id, receivedAt);
  const status = saved.accepted ? 'unparsed' : 'duplicate';
  await store.saveInboundEvent({ ...inboundBase, leadId: lead.id, status });
  if (saved.accepted) await notifyBusinessOfFeedback({ env, store, lead, feedback, request });
  return { status };
}

async function fetchResendReceivedEmail(emailId, env, fetchImpl = fetch) {
  const apiKey = getEnv(env, 'RESEND_API_KEY');
  if (!apiKey) throw new Error('RESEND_API_KEY is not configured.');
  const response = await fetchImpl(`${RESEND_API_BASE}/emails/receiving/${encodeURIComponent(emailId)}`, {
    headers: { authorization: `Bearer ${apiKey}`, accept: 'application/json' }
  });
  if (!response.ok) throw new Error(`Resend received-email lookup failed (${response.status}).`);
  return response.json();
}

function tagValue(tags, name) {
  if (Array.isArray(tags)) return tags.find(tag => tag?.name === name)?.value || null;
  if (tags && typeof tags === 'object') return tags[name] || null;
  return null;
}

// Provider event names mapped onto the delivery types the staff alerts use.
const RESEND_DELIVERY_EVENT_TYPES = Object.freeze({
  'email.sent': 'Sent',
  'email.delivered': 'Delivery',
  'email.delivery_delayed': 'DeliveryDelayed',
  'email.bounced': 'Bounce',
  'email.complained': 'SpamComplaint',
  'email.suppressed': 'Suppressed',
  'email.failed': 'Failed',
  'email.opened': 'Open',
  'email.clicked': 'Click'
});

export function normalizeResendDeliveryEvent(payload = {}, eventId = null) {
  const data = payload.data || {};
  const recipients = Array.isArray(data.to) ? data.to : [data.to].filter(Boolean);
  return {
    ...(eventId ? { id: eventId } : {}),
    provider: EMAIL_PROVIDER,
    leadId: tagValue(data.tags, 'lead_id') || tagValue(data.tags, 'leadId'),
    eventType: RESEND_DELIVERY_EVENT_TYPES[payload.type] || payload.type || null,
    bounceType: data.bounce?.type || null,
    reason: data.bounce?.message || data.failed?.reason || data.suppressed?.message || null,
    messageId: data.email_id || null,
    recipient: recipients.join(', ') || null,
    rawJson: safeJsonStringify(payload, 60000)
  };
}

const RESEND_WEBHOOK_BODY_LIMIT = 256 * 1024;

// One endpoint for every Resend webhook: received replies plus delivery events.
export async function handleResendWebhookRequest(request, env, options = {}) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204 });
  if (request.method !== 'POST') return methodNotAllowed(['POST', 'OPTIONS']);

  if (Number(request.headers.get('content-length') || 0) > RESEND_WEBHOOK_BODY_LIMIT) {
    return json({ success: false, message: 'Request is too large.' }, 413);
  }
  const rawBody = await request.text();
  if (rawBody.length > RESEND_WEBHOOK_BODY_LIMIT) {
    return json({ success: false, message: 'Request is too large.' }, 413);
  }
  if (!(await verifyResendWebhook(rawBody, request.headers, getEnv(env, 'RESEND_WEBHOOK_SECRET'), options.nowMs))) {
    return json({ success: false, message: 'Unauthorized.' }, 401);
  }

  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return json({ success: false, message: 'Invalid JSON request.' }, 400);
  }

  const store = getStore(env, options);
  const deliveryId = request.headers.get('svix-id') || request.headers.get('webhook-id');
  const eventId = deliveryId ? `resend_${String(deliveryId).replace(/[^A-Za-z0-9_-]/g, '_')}` : null;

  if (payload?.type === 'email.received') {
    const emailId = payload.data?.email_id;
    if (!emailId) return json({ success: true, message: 'Inbound message acknowledged.' });
    let content;
    try {
      content = await fetchResendReceivedEmail(emailId, env, options.fetchImpl || fetch);
    } catch (error) {
      // A non-2xx makes Resend redeliver, so a transient lookup failure is not lost.
      console.error('Resend received-email lookup failed:', error?.message || error);
      return json({ success: false, message: 'Could not load the received email.' }, 502);
    }
    const inbound = normalizeResendInboundEmail(payload.data, content);
    const result = await processInboundReply({ inbound, env, store, request, eventId });
    return json({ success: true, message: 'Inbound message acknowledged.', status: result.status });
  }

  if (String(payload?.type || '').startsWith('email.')) {
    try {
      const receivedAt = nowIso();
      await store.saveDeliveryEvent({ ...normalizeResendDeliveryEvent(payload, eventId), receivedAt, createdAt: receivedAt });
    } catch (error) {
      console.error('Failed to store Resend delivery event:', error?.message || error);
    }
  }

  return json({ success: true, message: 'Resend event acknowledged.' });
}

function googleReviewUrl(env) {
  const candidate = getEnv(env, 'GOOGLE_REVIEW_URL', GOOGLE_REVIEW_URL);
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' && /(^|\.)google\.com$/.test(parsed.hostname)) return parsed.toString();
  } catch { /* use the verified default */ }
  return GOOGLE_REVIEW_URL;
}

function reviewRedirectUrl(env, token) {
  const origin = getEnv(env, 'PUBLIC_SITE_URL', BUSINESS_INFO.website);
  const url = new URL('/api/review/redirect', origin);
  url.searchParams.set('token', token);
  return url.toString();
}

// The application router exposes this handler at /api/review/redirect. The
// signature identifies the lead without putting any customer information into
// the link, and a click is never treated as proof a Google review was posted.
export async function handleGoogleReviewRedirectRequest(request, env, options = {}) {
  if (request.method !== 'GET') return methodNotAllowed(['GET']);
  const token = new URL(request.url).searchParams.get('token') || '';
  const store = getStore(env, options);
  const verification = await verifyReviewToken(token, env);
  const lead = verification.ok ? await store.getLeadById(verification.leadId) : null;
  if (!verification.ok || !lead || !timingSafeEqual(lead.reviewRequestTokenHash || '', verification.tokenHash) ||
    lead.businessStatus !== 'completed' || !lead.reviewRequestSentAt) {
    return json({ success: false, message: 'Invalid review link.' }, 404);
  }
  if (!lead.reviewRequestClickedAt && !lead.reviewRequestRepliedAt && store.markReviewRequestClicked) {
    await store.markReviewRequestClicked(lead.id, nowIso());
  }
  return new Response(null, { status: 302, headers: { location: googleReviewUrl(env), 'cache-control': 'no-store' } });
}

export async function processDueFeedbackEmails(env, options = {}) {
  if (options.outboundPaused === true) {
    return { checked: 0, sent: 0, skipped: 0, failed: 0, paused: true };
  }
  const store = getStore(env, options);
  const current = nowIso();
  const staleBefore = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const limit = parsePositiveInteger(getEnv(env, 'FEEDBACK_BATCH_LIMIT'), DEFAULT_FEEDBACK_BATCH_LIMIT, 1, 100);
  const maxAttempts = parsePositiveInteger(getEnv(env, 'FEEDBACK_MAX_ATTEMPTS'), DEFAULT_FEEDBACK_MAX_ATTEMPTS, 1, 25);
  // Retains its exported name for the existing scheduled function while the
  // behavior is now the completion-based Google review flow.
  const initial = store.getDueReviewRequests ? await store.getDueReviewRequests(current, staleBefore, limit, maxAttempts) : [];
  const remaining = Math.max(0, limit - initial.length);
  const reminders = remaining && store.getDueReviewReminders
    ? await store.getDueReviewReminders(current, staleBefore, remaining, maxAttempts)
    : [];
  const dueLeads = [...initial.map(lead => ({ lead, kind: 'request' })), ...reminders.map(lead => ({ lead, kind: 'reminder' }))];
  const summary = { checked: dueLeads.length, sent: 0, skipped: 0, failed: 0 };

  for (const item of dueLeads) {
    const { lead, kind } = item;
    const claimed = await store.claimReviewRequest(lead.id, kind, current, staleBefore);
    if (!claimed) {
      summary.skipped += 1;
      continue;
    }

    let deliveryAccepted = false;
    try {
      const freshLead = await store.getLeadById(lead.id);
      if (!freshLead || !freshLead.email || freshLead.businessStatus !== 'completed' || freshLead.dnd === true || freshLead.optedOutAt || freshLead.reviewRequestRepliedAt ||
        (kind === 'request' ? freshLead.reviewRequestSentAt : freshLead.reviewReminderSentAt) ||
        (kind === 'reminder' && freshLead.reviewRequestClickedAt)) {
        if (store.releaseReviewRequestClaim) {
          await store.releaseReviewRequestClaim(lead.id, kind, current, !freshLead ? 'lead_missing' : 'fresh_read_suppressed', nowIso());
        }
        summary.skipped += 1;
        continue;
      }

      let token;
      if (kind === 'request') {
        const expiresAt = addDays(new Date(), getReviewTokenTtlDays(env)).toISOString();
        const nonce = randomId('review').replace(/^review_/, '');
        token = await createReviewToken(freshLead.id, expiresAt, nonce, env);
        const tokenHash = await sha256Hex(token);
        await store.recordReviewRequestToken(freshLead.id, tokenHash, expiresAt, nonce, current);
        Object.assign(freshLead, { reviewRequestTokenHash: tokenHash, reviewRequestTokenExpiresAt: expiresAt, reviewRequestTokenNonce: nonce });
      } else {
        if (!freshLead.reviewRequestTokenHash || !freshLead.reviewRequestTokenExpiresAt || !freshLead.reviewRequestTokenNonce) {
          throw new Error('Review token is missing.');
        }
        token = await createReviewToken(freshLead.id, freshLead.reviewRequestTokenExpiresAt, freshLead.reviewRequestTokenNonce, env);
        if (!timingSafeEqual(freshLead.reviewRequestTokenHash, await sha256Hex(token))) throw new Error('Review token hash mismatch.');
      }

      const feedbackEmail = renderGoogleReviewRequestEmail({
        lead: freshLead,
        reviewUrl: reviewRedirectUrl(env, token),
        reminder: kind === 'reminder'
      });
      const replyTo = getReviewReplyTo(env, freshLead);
      const result = await sendAndRecordEmail({
        env,
        store,
        lead: freshLead,
        eventType: kind === 'reminder' ? 'google_review_reminder' : 'google_review_request',
        email: {
          ...feedbackEmail,
          to: freshLead.email,
          replyTo,
          idempotencyKey: `${kind === 'reminder' ? 'google_review_reminder' : 'google_review_request'}/${freshLead.id}`,
          metadata: {
            lead_id: freshLead.id,
            email_type: kind === 'reminder' ? 'google_review_reminder' : 'google_review_request'
          }
        }
      });

      // Once Resend accepts the message, any later persistence failure is
      // uncertain from the customer's perspective. Quarantine it rather than
      // retrying and risking a duplicate review invitation.
      deliveryAccepted = true;
      await store.markReviewRequestSent(freshLead.id, kind, nowIso(), result.messageId);
      summary.sent += 1;
    } catch (error) {
      summary.failed += 1;
      if ((deliveryAccepted || error?.uncertainWrite) && store.markReviewRequestUncertain) {
        summary.uncertain = Number(summary.uncertain || 0) + 1;
        await store.markReviewRequestUncertain(lead.id, kind, nowIso(), error?.message || 'Google review delivery outcome is uncertain.');
      } else {
        await store.markReviewRequestSendFailed(lead.id, kind, nowIso(), error?.message || 'Google review email failed.');
      }
      console.error('Google review email failed:', lead.id, error?.message || error);
    }
  }

  return summary;
}
