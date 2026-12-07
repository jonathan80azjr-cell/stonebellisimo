import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildResendPayload,
  handleResendWebhookRequest,
  normalizeResendDeliveryEvent,
  sendAndRecordEmail,
  signResendWebhook,
  stripQuotedReply,
  verifyResendWebhook
} from '../src/lead-automation.mjs';
import {
  buildLeadWhatsAppVariables,
  sendLeadWhatsAppAlert,
  whatsappAlertConfig
} from '../src/whatsapp-alerts.mjs';

const WEBHOOK_SECRET = `whsec_${Buffer.from('resend-test-signing-key-32-bytes!').toString('base64')}`;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

async function signedRequest(payload, { secret = WEBHOOK_SECRET, timestamp = Math.floor(Date.now() / 1000), id = 'msg_test_1', body } = {}) {
  const rawBody = body ?? JSON.stringify(payload);
  const signature = await signResendWebhook(secret, id, String(timestamp), JSON.stringify(payload));
  return new Request('https://stonebellisimollc.com/api/resend/webhook', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'svix-id': id,
      'svix-timestamp': String(timestamp),
      'svix-signature': `v1,${signature}`
    },
    body: rawBody
  });
}

test('Resend payload splits recipients, keeps reply-to and sanitizes tags', () => {
  const payload = buildResendPayload({}, {
    to: 'a@example.com, b@example.com, a@example.com',
    subject: 'Hi',
    html: '<p>Hi</p>',
    text: 'Hi',
    replyTo: 'owner@example.com',
    metadata: { lead_id: 'lead_123', email_type: 'new lead!', empty: '' }
  });
  assert.equal(payload.from, 'Stone Bellisimo <admin@stonebellisimollc.com>');
  assert.deepEqual(payload.to, ['a@example.com', 'b@example.com']);
  assert.deepEqual(payload.reply_to, ['owner@example.com']);
  assert.deepEqual(payload.tags, [
    { name: 'lead_id', value: 'lead_123' },
    { name: 'email_type', value: 'new_lead_' }
  ]);
});

test('a live send calls Resend with the key and idempotency key and records the message id', async () => {
  const calls = [];
  const saved = [];
  const result = await sendAndRecordEmail({
    env: { ENVIRONMENT: 'production', RESEND_API_KEY: 're_test' },
    store: { saveEmailEvent: async event => { saved.push(event); } },
    lead: { id: 'lead_1' },
    eventType: 'immediate_confirmation',
    email: { to: 'ada@example.com', subject: 'Thanks', html: '<p>x</p>', text: 'x', idempotencyKey: 'immediate_confirmation/lead_1' },
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return jsonResponse({ id: 'email_abc' });
    }
  });
  assert.equal(result.messageId, 'email_abc');
  assert.equal(calls[0].url, 'https://api.resend.com/emails');
  assert.equal(calls[0].init.headers.authorization, 'Bearer re_test');
  assert.equal(calls[0].init.headers['idempotency-key'], 'immediate_confirmation/lead_1');
  assert.equal(saved[0].provider, 'resend');
  assert.equal(saved[0].providerMessageId, 'email_abc');
  assert.equal(saved[0].status, 'sent');
});

test('a 5xx from Resend is uncertain while a validation error is a definite failure', async () => {
  const saved = [];
  const store = { saveEmailEvent: async event => { saved.push(event); } };
  const env = { ENVIRONMENT: 'production', RESEND_API_KEY: 're_test' };
  const email = { to: 'ada@example.com', subject: 'Thanks', html: 'x', text: 'x' };

  await assert.rejects(sendAndRecordEmail({ env, store, eventType: 'x', email, fetchImpl: async () => jsonResponse({ message: 'down' }, 503) }),
    error => error.uncertainWrite === true);
  await assert.rejects(sendAndRecordEmail({ env, store, eventType: 'x', email, fetchImpl: async () => jsonResponse({ message: 'Invalid from' }, 422) }),
    error => error.uncertainWrite === false && /Invalid from/.test(error.message));
  assert.deepEqual(saved.map(event => event.status), ['uncertain', 'failed']);
});

test('Resend webhook signatures are checked against the raw body and timestamp', async () => {
  const body = '{"type":"email.delivered"}';
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = await signResendWebhook(WEBHOOK_SECRET, 'msg_1', timestamp, body);
  const headers = sig => new Headers({ 'svix-id': 'msg_1', 'svix-timestamp': timestamp, 'svix-signature': sig });

  assert.equal(await verifyResendWebhook(body, headers(`v1,${signature}`), WEBHOOK_SECRET), true);
  assert.equal(await verifyResendWebhook(body, headers(`v1,bogus v1,${signature}`), WEBHOOK_SECRET), true);
  assert.equal(await verifyResendWebhook(`${body} `, headers(`v1,${signature}`), WEBHOOK_SECRET), false);
  assert.equal(await verifyResendWebhook(body, headers(`v1,${signature}`), ''), false);
  assert.equal(await verifyResendWebhook(body, headers(`v1,${signature}`), WEBHOOK_SECRET, Date.now() + 10 * 60 * 1000), false);
});

test('unsigned webhook requests are rejected', async () => {
  const request = await signedRequest({ type: 'email.delivered', data: {} }, { secret: `whsec_${Buffer.from('another-key').toString('base64')}` });
  const response = await handleResendWebhookRequest(request, { RESEND_WEBHOOK_SECRET: WEBHOOK_SECRET }, { store: {} });
  assert.equal(response.status, 401);
});

test('quoted text below a reply is not parsed as the customer answer', () => {
  const text = 'Great job, 5 stars!\n\nOn Tue, Nov 25, 2026 at 9:00 AM Stone Bellisimo <\nadmin@stonebellisimollc.com> wrote:\n> Rate us 1 2 3 4 5';
  assert.equal(stripQuotedReply(text), 'Great job, 5 stars!');
  assert.equal(stripQuotedReply('Loved it\n-----Original Message-----\nFrom: x'), 'Loved it');
});

test('a received reply is fetched from Resend and saved as lead feedback', async () => {
  const tokenHash = 'abcdef0123456789abcdef0123456789';
  const lead = { id: 'lead_reply', email: 'ada@example.com', customerName: 'Ada', replyTokenHash: tokenHash };
  const feedback = [];
  const inbound = [];
  const store = {
    getLeadById: async id => (id === lead.id ? lead : null),
    saveFeedback: async item => { feedback.push(item); return { accepted: true }; },
    saveUnparsedFeedback: async item => { feedback.push(item); return { accepted: true }; },
    saveInboundEvent: async event => { inbound.push(event); },
    markReviewRequestReplied: async () => {},
    saveEmailEvent: async () => {}
  };
  const payload = {
    type: 'email.received',
    data: {
      email_id: 'recv_1',
      from: 'Ada <ada@example.com>',
      to: [`feedback+${lead.id}.${tokenHash.slice(0, 24)}@reply.stonebellisimollc.com`],
      subject: 'Re: How did we do?'
    }
  };
  const lookups = [];
  const response = await handleResendWebhookRequest(await signedRequest(payload), {
    RESEND_WEBHOOK_SECRET: WEBHOOK_SECRET,
    RESEND_API_KEY: 're_test',
    EMAIL_MOCK_MODE: 'true'
  }, {
    store,
    fetchImpl: async url => {
      lookups.push(url);
      return jsonResponse({ id: 'recv_1', from: 'Ada <ada@example.com>', text: '4 - the install crew was great\n\nOn Mon, Stone Bellisimo wrote:\n> 1 2 3 4 5' });
    }
  });

  assert.equal(response.status, 200);
  assert.equal(lookups[0], 'https://api.resend.com/emails/receiving/recv_1');
  assert.equal(feedback[0].rating, 4);
  assert.match(feedback[0].comment, /install crew/);
  assert.equal(inbound[0].status, 'parsed');
  assert.equal(inbound[0].fromEmail, 'ada@example.com');
  assert.equal(inbound[0].id, 'resend_msg_test_1');
});

test('a failed received-email lookup asks Resend to redeliver', async () => {
  const payload = { type: 'email.received', data: { email_id: 'recv_2', to: ['x@reply.stonebellisimollc.com'] } };
  const response = await handleResendWebhookRequest(await signedRequest(payload), {
    RESEND_WEBHOOK_SECRET: WEBHOOK_SECRET, RESEND_API_KEY: 're_test'
  }, { store: {}, fetchImpl: async () => jsonResponse({}, 500) });
  assert.equal(response.status, 502);
});

test('Resend delivery events map onto the alerting types', async () => {
  const event = normalizeResendDeliveryEvent({
    type: 'email.bounced',
    data: { email_id: 'em_1', to: ['typo@exmaple.com'], tags: { lead_id: 'lead_9' }, bounce: { type: 'Permanent', message: 'Mailbox does not exist' } }
  }, 'resend_msg_2');
  assert.deepEqual(
    { eventType: event.eventType, bounceType: event.bounceType, leadId: event.leadId, recipient: event.recipient, reason: event.reason, id: event.id },
    { eventType: 'Bounce', bounceType: 'Permanent', leadId: 'lead_9', recipient: 'typo@exmaple.com', reason: 'Mailbox does not exist', id: 'resend_msg_2' }
  );
  assert.equal(normalizeResendDeliveryEvent({ type: 'email.complained', data: { tags: [{ name: 'lead_id', value: 'lead_3' }] } }).leadId, 'lead_3');

  const saved = [];
  const response = await handleResendWebhookRequest(await signedRequest({ type: 'email.complained', data: { email_id: 'em_2', to: ['a@b.co'] } }), {
    RESEND_WEBHOOK_SECRET: WEBHOOK_SECRET
  }, { store: { saveDeliveryEvent: async item => { saved.push(item); } } });
  assert.equal(response.status, 200);
  assert.equal(saved[0].eventType, 'SpamComplaint');
});

test('WhatsApp template variables are flattened and never empty', () => {
  const variables = buildLeadWhatsAppVariables({
    firstName: 'Dana', lastName: 'Rivera', phone: '(201) 555-0100', projectType: 'Kitchen countertops',
    material: 'Quartz', preferredContactMethod: 'text', message: 'Line one\n\nLine\ttwo      spaced'
  });
  assert.equal(variables[1], 'Dana Rivera');
  assert.equal(variables[3], '-');
  assert.equal(variables[4], 'Kitchen countertops / Quartz');
  assert.equal(variables[5], 'Text');
  assert.equal(variables[6], 'Line one Line two spaced');
  assert.equal(buildLeadWhatsAppVariables({ message: 'x'.repeat(900) })[6].length, 500);
});

test('WhatsApp alerts default to the owner and stay off until enabled', async () => {
  const config = whatsappAlertConfig({});
  assert.equal(config.enabled, false);
  assert.deepEqual(config.recipients, ['+12012816423']);
  await assert.rejects(sendLeadWhatsAppAlert({ lead: {}, env: {}, to: '+12012816423' }), /disabled/);
});

test('WhatsApp alerts send the approved template through Twilio', async () => {
  const calls = [];
  const env = {
    WHATSAPP_LEAD_ALERTS_ENABLED: 'true',
    TWILIO_WHATSAPP_FROM: '+15512928353',
    TWILIO_WHATSAPP_LEAD_TEMPLATE_SID: `HX${'a'.repeat(32)}`,
    TWILIO_ACCOUNT_SID: `AC${'b'.repeat(32)}`,
    TWILIO_AUTH_TOKEN: 'token'
  };
  const message = await sendLeadWhatsAppAlert({
    lead: { customerName: 'Dana Rivera', phone: '2015550100' },
    env,
    to: '201-281-6423',
    fetchImpl: async (url, init) => {
      calls.push({ url, body: Object.fromEntries(init.body) });
      return jsonResponse({ sid: `SM${'c'.repeat(32)}`, status: 'queued' }, 201);
    }
  });
  assert.equal(message.status, 'queued');
  assert.match(calls[0].url, /Accounts\/ACb+\/Messages\.json$/);
  assert.equal(calls[0].body.To, 'whatsapp:+12012816423');
  assert.equal(calls[0].body.From, 'whatsapp:+15512928353');
  assert.equal(calls[0].body.ContentSid, env.TWILIO_WHATSAPP_LEAD_TEMPLATE_SID);
  assert.equal(JSON.parse(calls[0].body.ContentVariables)[1], 'Dana Rivera');
  assert.equal(calls[0].body.Body, undefined);
});
