import { createHash, timingSafeEqual } from 'node:crypto';
import { createLeadPayload, json, validateContact } from './lead-automation.mjs';

export const BELLA_PHONE_AGENT_ID = 'agent_5801maffn8k9ec28ytj64bb4axx7';
export const VOICE_SOURCE = 'Bella AI Voice - Phone';
const DIGEST = value => createHash('sha256').update(String(value)).digest();
const MAX_BYTES = 4096;
const ALLOWED_LEAD_FIELDS = new Set(['agentId','conversationId','consent','fullName','phone','email','projectType','material','postalCode','message']);

function authenticate(request, secret) {
  const provided = request.headers.get('x-bella-voice-key') || '';
  return typeof secret === 'string' && secret.length >= 32 && provided.length <= 512
    && timingSafeEqual(DIGEST(secret), DIGEST(provided));
}

async function boundedJson(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) throw new Error('invalid');
  const length = Number(request.headers.get('content-length') || '0');
  if (!Number.isFinite(length) || length > MAX_BYTES || length < 0) throw new Error('too large');
  if (!request.body) throw new Error('invalid');
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BYTES) { await reader.cancel(); throw new Error('too large'); }
      chunks.push(Buffer.from(value));
    }
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!body || Array.isArray(body) || typeof body !== 'object') throw new Error('invalid');
    return body;
  } finally { reader.releaseLock(); }
}

function boundedString(value, maximum, required = false) {
  if (value == null && !required) return '';
  if (typeof value !== 'string' || value.length > maximum || /[\x00-\x1f\x7f]/.test(value)) throw new Error('bad field');
  const clean = value.trim().replace(/\s+/g, ' ');
  if (required && !clean) throw new Error('required');
  return clean;
}

function normalizePhone(value) {
  const phone = boundedString(value, 30, true);
  if (!/^\+?[\d ().-]+$/.test(phone)) throw new Error('invalid phone');
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10 && !phone.startsWith('+')) return '+1' + digits;
  if (digits.length === 11 && digits.startsWith('1')) return '+' + digits;
  if (phone.startsWith('+') && /^[1-9]\d{7,14}$/.test(digits)) return '+' + digits;
  throw new Error('invalid phone');
}

function validateLead(body) {
  if (Object.keys(body).some(key => !ALLOWED_LEAD_FIELDS.has(key))) throw new Error('unknown field');
  if (body.consent !== true) throw new Error('consent');
  const conversationId = boundedString(body.conversationId, 128, true);
  if (!/^conv_[A-Za-z0-9_-]{8,120}$/.test(conversationId)) throw new Error('invalid conversation');
  const postalCode = boundedString(body.postalCode, 10);
  if (postalCode && !/^\d{5}(?:-\d{4})?$/.test(postalCode)) throw new Error('invalid zip');
  const payload = {
    fullName: boundedString(body.fullName, 80, true),
    phone: normalizePhone(body.phone),
    email: boundedString(body.email, 254),
    projectType: boundedString(body.projectType, 120),
    material: boundedString(body.material, 80),
    postalCode,
    message: boundedString(body.message, 500),
    source: VOICE_SOURCE
  };
  const { payload: contact, error } = validateContact(payload);
  if (error) throw new Error('invalid contact');
  const id = 'lead_bella_' + DIGEST(conversationId).toString('hex');
  return { id, contact };
}

function dateKey(date) { return date.toISOString().slice(0, 10); }
function fixed(year, month, day) { return new Date(Date.UTC(year, month - 1, day)); }
function nthWeekday(year, month, weekday, n) {
  const date = fixed(year, month, 1);
  date.setUTCDate(1 + (7 + weekday - date.getUTCDay()) % 7 + (n - 1) * 7);
  return date;
}
function observed(date) {
  const result = new Date(date);
  if (date.getUTCDay() === 6) result.setUTCDate(date.getUTCDate() - 1);
  if (date.getUTCDay() === 0) result.setUTCDate(date.getUTCDate() + 1);
  return result;
}
// Conservative transfer policy, not an assertion about the showroom's holiday schedule.
function federalClosureDates(year) {
  const fixedHolidays = [[1,1],[6,19],[7,4],[11,11],[12,25]];
  const closed = [];
  for (const yr of [year - 1, year, year + 1]) {
    for (const [month,day] of fixedHolidays) {
      const date = fixed(yr, month, day);
      closed.push(dateKey(date), dateKey(observed(date)));
    }
  }
  const memorial = fixed(year, 5, 31);
  memorial.setUTCDate(memorial.getUTCDate() - (memorial.getUTCDay() + 6) % 7);
  for (const date of [nthWeekday(year,1,1,3),nthWeekday(year,2,1,3),memorial,
    nthWeekday(year,9,1,1),nthWeekday(year,10,1,2),nthWeekday(year,11,4,4)]) closed.push(dateKey(date));
  return new Set(closed);
}

export function liveTransferAvailability(now, env = {}) {
  const closed = reason => ({ available: false, reason });
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) return closed('unavailable');
  const forced = String(env.BELLA_TRANSFER_FORCE_CLOSED || '').toLowerCase();
  if (forced && forced !== 'false') return closed('manual_closure');
  const overrides = String(env.BELLA_TRANSFER_CLOSED_DATES || '').split(',').map(s=>s.trim()).filter(Boolean);
  if (overrides.some(s=>!/^\d{4}-\d{2}-\d{2}$/.test(s) || !Number.isFinite(Date.parse(s)) || dateKey(new Date(s)) !== s)) return closed('unavailable');
  try {
    const values = Object.fromEntries(new Intl.DateTimeFormat('en-US',{
      timeZone:'America/New_York', year:'numeric',month:'2-digit',day:'2-digit',
      weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
    }).formatToParts(now).map(p=>[p.type,p.value]));
    const date = values.year + '-' + values.month + '-' + values.day;
    const minute = Number(values.hour)*60 + Number(values.minute);
    if (!Number.isFinite(minute)) return closed('unavailable');
    if (overrides.includes(date)) return closed('manual_closure');
    if (federalClosureDates(Number(values.year)).has(date)) return closed('holiday_policy');
    if (!['Mon','Tue','Wed','Thu','Fri'].includes(values.weekday) || minute < 480 || minute >= 1020) return closed('outside_hours');
    // Expiry is short, and clipped to closing boundary; tool should be called just before transfer.
    const remainingMs = (1020-minute)*60000 - now.getUTCSeconds()*1000 - now.getUTCMilliseconds();
    return { available:true, reason:'regular_transfer_window', expiresAt:new Date(now.getTime()+Math.min(30000,remainingMs)).toISOString() };
  } catch { return closed('unavailable'); }
}

function sameLead(existing, lead) {
  return existing && existing.source === VOICE_SOURCE && existing.voiceCallbackConsent === true &&
    ['firstName','lastName','email','phone','projectType','material','postalCode','message'].every(k=>existing[k]===lead[k]);
}

export async function handleBellaVoiceRequest(request, env, { store, now = () => new Date() } = {}) {
  if (!authenticate(request, env.BELLA_VOICE_WEBHOOK_SECRET)) return json({success:false,message:'Unauthorized.'},401);
  if (request.method !== 'POST') return json({success:false,message:'POST required.'},405,{allow:'POST'});
  const path = new URL(request.url).pathname.replace(/^\/bellaVoiceApi(?=\/)/,'').replace(/\/$/,'');
  if (!['/lead','/availability'].includes(path)) return json({success:false,message:'Not found.'},404);
  let body;
  try { body = await boundedJson(request); }
  catch (error) { return json({success:false,message:'Invalid or oversized JSON body.'},error.message==='too large'?413:400); }
  if (body.agentId !== BELLA_PHONE_AGENT_ID) return json({success:false,message:'Unauthorized.'},403);
  if (path === '/availability') {
    if (Object.keys(body).some(k=>k!=='agentId')) return json({available:false,reason:'invalid_request'},400);
    return json(liveTransferAvailability(now(),env));
  }
  let input;
  try { input = validateLead(body); }
  catch { return json({success:false,message:'Consent and valid confirmed contact details are required.'},400); }
  const lead = createLeadPayload(input.contact, new Request('https://stonebellisimollc.com/'), env);
  lead.id = input.id;
  // Only transactional, human callback permission, not marketing or SMS opt-in.
  lead.voiceCallbackConsent = true;
  lead.voiceCallbackConsentVersion = 'bella-phone-callback-v1';
  lead.voiceCallbackConsentRecordedAt = lead.submittedAt;
  lead.voiceEmailProvided = Boolean(lead.email);
  try {
    // Firestore create() is atomic and emits the existing normal notifyNewLead event once, unlike set().
    const existing = await store.getLeadById(lead.id);
    if (existing) return sameLead(existing,lead) ? json({success:true,leadId:lead.id}) : json({success:false,message:'Lead already saved; staff can make corrections.'},409);
    try { await store.createLead(lead); }
    catch (error) {
      if (error?.code !== 6 && error?.code !== 'already-exists') throw error;
      const prior = await store.getLeadById(lead.id);
      return sameLead(prior,lead) ? json({success:true,leadId:lead.id}) : json({success:false,message:'Lead already saved; staff can make corrections.'},409);
    }
    return json({success:true,leadId:lead.id});
  } catch { return json({success:false,message:'Lead cannot be confirmed saved. Please try again with the same conversation.'},503); }
}
