import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sendResendEmail } from '../src/resend-email.mjs';

const email = { to: 'first@example.com, second@example.com', replyTo: 'feedback+lead.ref@example.com',
  subject: 'Estimate received', html: '<p>Received</p>', text: 'Received' };
const config = { apiKey: 'test-only', from: 'Stone <quotes@example.com>', email };

test('formats the Resend request and preserves reply routing', async () => {
  const result = await sendResendEmail({ ...config, fetchImpl: async (url, request) => {
    assert.equal(url, 'https://api.resend.com/emails');
    assert.equal(request.headers.authorization, 'Bearer test-only');
    assert.deepEqual(JSON.parse(request.body), { from: config.from, subject: email.subject, html: email.html, text: email.text,
      to: ['first@example.com','second@example.com'], reply_to: ['feedback+lead.ref@example.com'] });
    return Response.json({ id: 'receipt-1' });
  }});
  assert.equal(result.messageId, 'receipt-1');
});

test('handles definite quota failure without echoing provider content', async () => {
  await assert.rejects(sendResendEmail({ ...config, fetchImpl: async () => new Response('private@example.com', { status: 429 }) }),
    error => !error.uncertainWrite && /429/.test(error.message) && !error.message.includes('@'));
});

test('does not retry potentially accepted mail after unexpected responses', async () => {
  await assert.rejects(sendResendEmail({ ...config, fetchImpl: async () => new Response('', { status: 503 }) }),
    error => error.uncertainWrite === true);
  await assert.rejects(sendResendEmail({ ...config, fetchImpl: async () => { throw Error('interrupted'); } }),
    error => error.uncertainWrite === true);
  assert.equal((await sendResendEmail({ ...config, fetchImpl: async () => new Response('') })).ok, true);
});

test('requires both the sender and key before contacting the provider', async () => {
  const fetchImpl = () => assert.fail('contacted provider with missing config');
  await assert.rejects(sendResendEmail({ ...config, apiKey: '', fetchImpl }), /RESEND_API_KEY/);
  await assert.rejects(sendResendEmail({ ...config, from: '', fetchImpl }), /RESEND_FROM_EMAIL/);
});
