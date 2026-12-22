import test from 'node:test';
import assert from 'node:assert/strict';
import { BELLA_PHONE_AGENT_ID, handleBellaVoiceRequest, liveTransferAvailability } from '../src/bella-voice.mjs';

const env = { BELLA_VOICE_WEBHOOK_SECRET:'x'.repeat(48) };
const valid = {agentId:BELLA_PHONE_AGENT_ID,conversationId:'conv_fixture_123456789',consent:true,fullName:'Synthetic Example',phone:'201-555-0100',projectType:'Countertops',material:'Quartz',postalCode:'07087'};
function fixture() {
  const leads = new Map(); let writes = 0;
  const store = {
    async getLeadById(id){return leads.get(id)||null;},
    async createLead(lead){if(leads.has(lead.id))throw Object.assign(new Error(),{code:6});leads.set(lead.id,lead);writes++;}
  };
  return {leads,store,get writes(){return writes;}};
}
function call(body, store, {secret=env.BELLA_VOICE_WEBHOOK_SECRET,path='/lead',method='POST',now}={}) {
  return handleBellaVoiceRequest(new Request('https://example.test/bellaVoiceApi'+path,{method,headers:{'x-bella-voice-key':secret,'content-type':'application/json'},...(method==='POST'?{body:JSON.stringify(body)}:{})}),env,{store,now});
}
test('authorized contact stored once with dashboard fields and phone-only consent',async()=>{
  const f=fixture();const r=await call(valid,f.store);assert.equal(r.status,200);
  const result=await r.json();assert.deepEqual(Object.keys(result),['success','leadId']);
  const lead=f.leads.get(result.leadId);
  assert.equal(lead.phone,'+12015550100');assert.equal(lead.email,'');assert.equal(lead.customerName,'Synthetic Example');
  assert.equal(lead.source,'Bella AI Voice - Phone');assert.equal(lead.businessStatus,'new');assert.equal(lead.salesStatus,'New Lead');assert.ok(lead.submittedAt);
  assert.equal(lead.consentState,'not_requested');assert.equal(lead.voiceCallbackConsent,true);assert.equal(lead.immediateEmailSentAt,null);
  assert.equal(lead.sourcePlatform,null);assert.equal(lead.feedbackEmailDueAt,null);assert.equal(lead.ipHash,null);assert.equal(lead.conversationId,undefined);
  const dupe=await call(valid,f.store);assert.deepEqual(await dupe.json(),result);assert.equal(f.writes,1);
  assert.equal((await call({...valid,phone:'2015550101'},f.store)).status,409);assert.equal(f.writes,1);
});
test('concurrent retry is idempotent via create-only precondition',async()=>{
  const f=fixture();const responses=await Promise.all([call(valid,f.store),call(valid,f.store)]);
  assert.deepEqual(await responses[0].json(),await responses[1].json());assert.equal(f.writes,1);
});
test('invalid consent, agent, transient metadata, phone, email, oversized or unknown fields rejected',async()=>{
  const f=fixture();
  for(const input of [{...valid,consent:false},{...valid,consent:'true'},{...valid,agentId:'agent_other'},{...valid,conversationId:'other'},{...valid,phone:'123'}, {...valid,phone:'2015550100 ext 2'},{...valid,email:'not-email'},{...valid,message:'x'.repeat(5000)},{...valid,transcript:'no'},{...valid,fullName:'\u0000'}]){
    assert.ok((await call(input,f.store)).status>=400);
  }
  assert.equal((await call(valid,f.store,{secret:''})).status,401);
  assert.equal((await call(valid,f.store,{method:'GET'})).status,405);
  assert.equal(f.writes,0);
});
test('unavailable store is retriable without contact data leakage',async()=>{
  const r=await call(valid,{getLeadById:async()=>{throw new Error('sensitive');}});
  assert.equal(r.status,503);const b=await r.text();assert.ok(!b.includes('sensitive')&&!b.includes(valid.phone));
});
test('timezone DST and business-hour boundaries',()=>{
  const result=s=>liveTransferAvailability(new Date(s));
  for(const s of ['2026-12-22T12:59:59Z','2026-12-22T22:00:00Z','2026-07-14T11:59:59Z','2026-07-14T21:00:00Z','2026-12-19T15:00:00Z','2026-12-27T15:00:00Z']) assert.equal(result(s).available,false,s);
  for(const s of ['2026-12-22T13:00:00Z','2026-12-22T21:59:59Z','2026-07-14T12:00:00Z','2026-07-14T20:59:59Z','2026-03-09T12:00:00Z','2026-11-02T13:00:00Z']) assert.equal(result(s).available,true,s);
  assert.equal(result('2026-12-22T21:59:59Z').expiresAt,'2026-12-22T22:00:00.000Z');
});
test('holiday and manual closure fail closed',()=>{
  for(const s of ['2026-12-25T15:00:00Z','2027-01-01T15:00:00Z','2026-07-03T15:00:00Z','2026-05-25T15:00:00Z','2021-12-31T15:00:00Z']) assert.equal(liveTransferAvailability(new Date(s)).available,false,s);
  const date=new Date('2026-12-22T15:00:00Z');
  assert.equal(liveTransferAvailability(date,{BELLA_TRANSFER_CLOSED_DATES:'2026-12-22'}).available,false);
  assert.equal(liveTransferAvailability(date,{BELLA_TRANSFER_CLOSED_DATES:'2026-02-31'}).available,false);
  assert.equal(liveTransferAvailability(date,{BELLA_TRANSFER_FORCE_CLOSED:'true'}).available,false);
  assert.equal(liveTransferAvailability(new Date('bad')).available,false);
});
test('availability route authenticates and refuses extraneous caller-supplied time',async()=>{
  const f=fixture();
  const r=await call({agentId:BELLA_PHONE_AGENT_ID},f.store,{path:'/availability',now:()=>new Date('2026-12-22T15:00:00Z')});
  assert.equal((await r.json()).available,true);
  assert.equal((await call({agentId:BELLA_PHONE_AGENT_ID,time:'now'},f.store,{path:'/availability'})).status,400);
  assert.equal((await call({agentId:BELLA_PHONE_AGENT_ID},f.store,{path:'/availability',secret:'wrong'})).status,401);
  assert.equal(f.writes,0);
});
