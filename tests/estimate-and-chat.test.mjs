import test from 'node:test';
import assert from 'node:assert/strict';
import { validateContact } from '../src/lead-automation.mjs';
import { handleChatRequest, PROJECT_OPTIONS } from '../src/bella-chat.mjs';

test('estimate forms need only a name and phone; email is optional', () => {
  const { payload, error } = validateContact({ fullName: 'Ada  Mae Stone', phone: '(201) 555-0101' });
  assert.equal(error, undefined);
  assert.equal(payload.firstName, 'Ada');
  assert.equal(payload.lastName, 'Mae Stone');
  assert.equal(payload.email, '');
});

test('a single-word name is accepted', () => {
  const { payload } = validateContact({ fullName: 'Cher', phone: '2015550101' });
  assert.equal(payload.firstName, 'Cher');
  assert.equal(payload.lastName, '');
});

test('older clients sending first and last name still work', () => {
  const { payload } = validateContact({ firstName: 'Ada', lastName: 'Stone', email: 'ada@example.com', phone: '2015550101' });
  assert.equal(payload.lastName, 'Stone');
  assert.equal(payload.email, 'ada@example.com');
});

test('name, phone and email format are still enforced', () => {
  assert.ok(validateContact({ phone: '2015550101' }).error);
  assert.ok(validateContact({ fullName: 'Ada' }).error);
  assert.ok(validateContact({ fullName: 'Ada', phone: '555-0101' }).error);
  assert.ok(validateContact({ fullName: 'Ada', phone: '2015550101', email: 'not-an-email' }).error);
});

function fakeDb() {
  const data = new Map();
  let auto = 0;
  const docRef = (collection, id) => {
    const key = `${collection}/${id}`;
    return {
      id,
      async get() { return { exists: data.has(key), data: () => structuredClone(data.get(key)) }; },
      async set(value) { data.set(key, structuredClone(value)); },
      async update(value) { data.set(key, { ...data.get(key), ...structuredClone(value) }); }
    };
  };
  return {
    data,
    collection: name => ({ doc: id => docRef(name, id || `auto${++auto}`) }),
    runTransaction: async fn => fn({ get: ref => ref.get(), set: (ref, value) => ref.set(value) })
  };
}

const post = (path, body, token) => new Request(`https://stonebellisimollc.com${path}`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.9', ...(token ? { authorization: `Bearer ${token}` } : {}) },
  body: JSON.stringify(body || {})
});

test('chat session and message run one agent turn and can open the estimate form', async () => {
  const db = fakeDb();
  const session = await (await handleChatRequest(post('/api/chat/session'), {}, { db })).json();
  assert.ok(session.token);
  const runTurn = async ({ message, onTool }) => {
    assert.equal(message, 'Can someone measure my kitchen?');
    assert.deepEqual(await onTool('show_estimate_form', { project: 'Kitchen Countertops', material: 'Lava' }), { ok: true, shown: true });
    return 'Sure! Fill in the short form below.';
  };
  const response = await handleChatRequest(post('/api/chat/message', { message: 'Can someone measure my kitchen?' }, session.token), { ELEVENLABS_API_KEY: 'k' }, { db, runTurn });
  const body = await response.json();
  assert.equal(body.reply, 'Sure! Fill in the short form below.');
  assert.deepEqual(body.action, { type: 'estimate_form', project: 'Kitchen Countertops', material: '' });
  assert.ok(PROJECT_OPTIONS.includes(body.action.project));
});

test('chat falls back to the estimate form when the agent fails', async () => {
  const db = fakeDb();
  const { token } = await (await handleChatRequest(post('/api/chat/session'), {}, { db })).json();
  const runTurn = async () => { throw new Error('agent unavailable'); };
  const body = await (await handleChatRequest(post('/api/chat/message', { message: 'hello' }, token), { ELEVENLABS_API_KEY: 'k' }, { db, runTurn })).json();
  assert.equal(body.degraded, true);
  assert.equal(body.action.type, 'estimate_form');
});

test('chat rejects a forged token', async () => {
  const db = fakeDb();
  const { token } = await (await handleChatRequest(post('/api/chat/session'), {}, { db })).json();
  const forged = `${token.split('.')[0]}.wrong`;
  const response = await handleChatRequest(post('/api/chat/message', { message: 'hi' }, forged), { ELEVENLABS_API_KEY: 'k' }, { db });
  assert.equal(response.status, 401);
});

test('chat sessions are rate limited per connection', async () => {
  const db = fakeDb();
  let last;
  for (let i = 0; i < 11; i += 1) last = await handleChatRequest(post('/api/chat/session'), {}, { db });
  assert.equal(last.status, 429);
});
