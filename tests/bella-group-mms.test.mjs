import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,createHmac} from 'node:crypto';
import {groupConfig,consentOffer,groupSummaryVersion,normalizeGroupFacts,createGroupHandoff,createTwilioGroupProvider,verifyTwilioWebhook,handleGroupOptOut,handleBellaGroupTool,BELLA_MMS_SENDER,CONSENT_VERSION} from '../src/bella-group-mms.mjs';
import {BELLA_PHONE_AGENT_ID,VOICE_SOURCE} from '../src/bella-voice.mjs';
const sid=p=>p+'a'.repeat(32), now=()=>new Date('2026-12-23T12:00:00Z');
const env={BELLA_GROUP_MMS_ENABLED:'true',BELLA_GROUP_MMS_A2P_REGISTERED:'true',BELLA_GROUP_MMS_CONSENT_APPROVED:'true',BELLA_GROUP_MMS_REGISTRATION_CHECKED_AT:'2026-12-23T10:00:00Z',BELLA_GROUP_MMS_ACCOUNT_SID:sid('AC'),BELLA_GROUP_MMS_SERVICE_SID:sid('IS'),BELLA_GROUP_MMS_MESSAGING_SERVICE_SID:sid('MG'),BELLA_GROUP_MMS_PHONE_SID:sid('PN'),BELLA_GROUP_MMS_CAMPAIGN_SID:'QE2c6890da8086d771620e9b13fadeba0b',BELLA_GROUP_MMS_OPTOUT_WEBHOOK_VERIFIED:'true',BELLA_GROUP_MMS_TERMS_URL:'https://stonebellisimollc.com/fixture-terms',BELLA_GROUP_MMS_PRIVACY_URL:'https://stonebellisimollc.com/fixture-privacy',BELLA_GROUP_MMS_TEAM_JSON:JSON.stringify([{name:'Fixture Team',phone:'+12015550101',approved:true}]),BELLA_VOICE_WEBHOOK_SECRET:'x'.repeat(48)};
const sampleLead={source:VOICE_SOURCE,voiceCallbackConsent:true,phone:'+12015550100',customerName:'Fixture Caller',projectType:'Countertops',material:'Quartz',email:'omit@example.invalid',message:'Do not include notes'};
const id='lead_bella_'+createHash('sha256').update('conv_abcdefghijk').digest('hex');
const facts={requests:[]};
const input={detailsConfirmed:true,facts,summaryVersion:groupSummaryVersion(env.BELLA_VOICE_WEBHOOK_SECRET,id,groupConfig(env,now()),sampleLead,facts,'en'),agentId:BELLA_PHONE_AGENT_ID,conversationId:'conv_abcdefghijk',consent:true,phoneConfirmed:true,shareProjectAndNumber:true,consentVersion:CONSENT_VERSION,rosterVersion:groupConfig(env,now()).rosterVersion,language:'en'};
function fixture(){
 let data=null;const blocks=new Set(),calls=[];const addressKey=n=>createHash('sha256').update(n).digest('hex');
 const ledger={addressKey,get:async()=>data,isSuppressed:async ns=>ns.some(n=>blocks.has(n)),claim:async(id,r)=>{if(data)return false;data={...r};return true;},patch:async(_,r)=>{data={...data,...r};},claimIntroduction:async(_,ns)=>{if(data.status!=='initializing'||ns.some(n=>blocks.has(n)))return false;data.status='intro_attempted';return true;},suppress:async n=>blocks.add(n),flagGroup:async(_,s)=>calls.push(s)};
 const provider={preflight:async()=>true,create:async(_,x)=>{calls.push(['create',x]);return {sid:sid('CH')};},waitUntilActive:async()=>true,verifyParticipants:async()=>true,sendIntroduction:async(_,__,message)=>{calls.push(['intro',message]);return{sid:sid('IM')};},participantPhone:async()=>'+12015550100'};
 const leadStore={getLeadById:async()=>sampleLead};
 return {env,now,ledger,provider,leadStore,calls,blocks};
}
test('empty config, stale registration, missing approval, unverified or malformed team all fail closed',()=>{
 for(const patch of [{},{...env,BELLA_GROUP_MMS_ENABLED:'false'},{...env,BELLA_GROUP_MMS_REGISTRATION_CHECKED_AT:'2026-12-01T12:00:00Z'},{...env,BELLA_GROUP_MMS_CONSENT_APPROVED:'false'},{...env,BELLA_GROUP_MMS_TEAM_JSON:'[]'},{...env,BELLA_GROUP_MMS_OPTOUT_WEBHOOK_VERIFIED:'false'},{...env,BELLA_GROUP_MMS_TERMS_URL:''}]) assert.equal(groupConfig(patch,now()),null);
});
test('offer discloses team names, numbers visible, rates, STOP/HELP, frequency and policy',()=>{
 const offer=consentOffer(groupConfig(env,now()));assert.equal(offer.available,true);assert.match(offer.script,/Fixture Team/);assert.match(offer.script,/visible/);assert.match(offer.script,/STOP/);assert.match(offer.script,/HELP/);assert.match(offer.script,/frequency/);assert.match(offer.script,/fixture-terms/);assert.ok(!offer.script.includes('+12015550101'));
});
test('successful handoff creates and sends one introductory message and records minimal consent',async()=>{
 const f=fixture();assert.deepEqual(await createGroupHandoff(input,f),{success:true,status:'intro_accepted'});
 assert.equal(f.calls.length,2);assert.match(f.calls[1][1],/Bella here/);assert.ok(!f.calls[1][1].includes('omit@example.invalid'));assert.ok(!f.calls[1][1].includes('Do not include notes'));
 const data=await f.ledger.get();assert.equal(data.messageSid,sid('IM'));assert.equal(data.consent.version,CONSENT_VERSION);assert.equal(data.sender,BELLA_MMS_SENDER);assert.ok(!JSON.stringify(data).includes('+12015550100'));
 assert.deepEqual(await createGroupHandoff(input,f),{success:true,status:'intro_accepted'});assert.equal(f.calls.length,2);
});
test('wrong consent, caller-supplied participant, unregistered, blocked contact, pending state all send nothing',async()=>{
 for(const patch of [{consent:false},{phoneConfirmed:false},{shareProjectAndNumber:false},{rosterVersion:'other'},{teamPhone:'+12015550102'}]){
  const f=fixture();assert.equal((await createGroupHandoff({...input,...patch},f)).success,false);assert.equal(f.calls.length,0);
 }
 for(const block of ['preflight','verifyParticipants','waitUntilActive']){
  const f=fixture();f.provider[block]=async()=>false;assert.equal((await createGroupHandoff(input,f)).success,false);assert.equal(f.calls.filter(x=>x[0]==='intro').length,0);
 }
 const f=fixture();f.blocks.add('+12015550100');assert.equal((await createGroupHandoff(input,f)).reason,'opted_out');assert.equal(f.calls.length,0);
});
test('uncertain provider POST is never retried',async()=>{
 for(const operation of ['create','sendIntroduction']){
  const f=fixture();f.provider[operation]=async()=>{f.calls.push('attempt');throw Error('timeout');};
  assert.equal((await createGroupHandoff(input,f)).reason,'provider_outcome_uncertain_review');const n=f.calls.length;
  assert.equal((await createGroupHandoff(input,f)).reason,'already_attempted_review');assert.equal(f.calls.length,n);
 }
});
test('verified webhook records stop globally, rejects forged/duplicate form fields and never texts',async()=>{
 const f=fixture(),url='https://example.test/twilio',token='fixture-secret';
 const params=new URLSearchParams({AccountSid:sid('AC'),EventType:'onMessageAdded',ConversationSid:sid('CH'),ChatServiceSid:sid('IS'),ParticipantSid:sid('MB'),Body:'STOP'});
 const sign=p=>createHmac('sha1',token).update(url+[...p.keys()].sort().map(k=>k+p.get(k)).join('')).digest('base64');
 const deps={url,params,authToken:token,config:groupConfig(env,now()),ledger:f.ledger,provider:f.provider,now};
 assert.equal((await handleGroupOptOut({...deps,signature:'forged'})).status,403);
 assert.equal((await handleGroupOptOut({...deps,signature:sign(params)})).status,204);assert.ok(f.blocks.has('+12015550100'));assert.deepEqual(f.calls,['opted_out']);
 params.append('Body','START');assert.equal(verifyTwilioWebhook({url,params,signature:sign(params),authToken:token}),false);
});
test('provider fixture verifies exact registration and group participant payload; no real calls',async()=>{
 const c=groupConfig(env,now()),requests=[];const api=createTwilioGroupProvider({apiKey:sid('SK'),apiSecret:'x'.repeat(32),fetchImpl:async(url,init)=>{
  requests.push({url,init});let body;
  if(url.includes('/PhoneNumbers/'))body={account_sid:c.accountSid,service_sid:c.messagingServiceSid,phone_number:BELLA_MMS_SENDER,country_code:'US',capabilities:['MMS']};
  else if(url.includes('/Compliance/'))body={account_sid:c.accountSid,messaging_service_sid:c.messagingServiceSid,campaign_status:'VERIFIED'};
  else body={sid:sid('CH')};return new Response(JSON.stringify(body),{status:200});}});
 assert.equal(await api.preflight(c),true);
 await api.create(c,{uniqueName:'test',customer:'+12015550100',team:['+12015550101']});
 const params=requests[2].init.body;
 assert.equal(params.get('MessagingServiceSid'),c.messagingServiceSid);
 assert.deepEqual(params.getAll('Participant').map(JSON.parse),[{messaging_binding:{address:'+12015550100'}},{messaging_binding:{address:'+12015550101'}},{identity:'stone-bella',messaging_binding:{projected_address:BELLA_MMS_SENDER}}]);
});
test('staged tool refuses wrong secret and disabled config with no provider writes',async()=>{
 const f=fixture(),req=key=>new Request('https://example.test/offer',{method:'POST',headers:{'content-type':'application/json','x-bella-voice-key':key},body:JSON.stringify({agentId:BELLA_PHONE_AGENT_ID,language:'en'})});
 assert.equal((await handleBellaGroupTool(req('wrong'),f)).status,401);f.env={...env,BELLA_GROUP_MMS_ENABLED:'false'};
 assert.deepEqual(await (await handleBellaGroupTool(req(env.BELLA_VOICE_WEBHOOK_SECRET),f)).json(),{available:false});assert.equal(f.calls.length,0);
});

test('multiple approved recipients: exact roster and consent names, no duplicate/extra participants',async()=>{
 const roster=[{name:'Fixture A',phone:'+12015550101',approved:true},{name:'Fixture B',phone:'+12015550102',approved:true}];
 const extra={...env,BELLA_GROUP_MMS_TEAM_JSON:JSON.stringify(roster)};
 const cfg=groupConfig(extra,now());assert.ok(cfg);
 assert.notEqual(cfg.rosterVersion,input.rosterVersion);
 const offer=consentOffer(cfg);assert.match(offer.script,/Fixture A and Fixture B/);
 assert.match(offer.script,/all team members/);
 for(const invalid of [[...roster,{...roster[1],name:'Fixture C'}],[...roster,{name:'Fixture A',phone:'+12015550103',approved:true}],[...roster,{name:'Bella',phone:BELLA_MMS_SENDER,approved:true}],[...roster,{name:'C',phone:'+12015550103',approved:true},{name:'D',phone:'+12015550104',approved:true}]])
  assert.equal(groupConfig({...extra,BELLA_GROUP_MMS_TEAM_JSON:JSON.stringify(invalid)},now()),null);
 const f=fixture();f.env=extra;
 assert.equal((await createGroupHandoff(input,f)).reason,'invalid_consent');
 assert.equal((await createGroupHandoff({...input,rosterVersion:cfg.rosterVersion,summaryVersion:groupSummaryVersion(env.BELLA_VOICE_WEBHOOK_SECRET,id,cfg,sampleLead,facts,'en')},f)).success,true);
 assert.deepEqual(f.calls[0][1].team,roster.map(p=>p.phone));assert.match(f.calls[1][1],/Fixture A and Fixture B/);
 let participants=[{messaging_binding:{address:'+12015550100'}},...roster.map(p=>({messaging_binding:{address:p.phone}})),{identity:'stone-bella',messaging_binding:{projected_address:BELLA_MMS_SENDER}}];
 const provider=createTwilioGroupProvider({apiKey:sid('SK'),apiSecret:'x'.repeat(32),fetchImpl:async()=>new Response(JSON.stringify({participants}),{status:200})});
 assert.equal(await provider.verifyParticipants(cfg,sid('CH'),'+12015550100',roster.map(p=>p.phone)),true);
 participants.push({messaging_binding:{address:'+12015550103'}});assert.equal(await provider.verifyParticipants(cfg,sid('CH'),'+12015550100',roster.map(p=>p.phone)),false);
});

test('sample delivery request is specifically confirmed in group summary without address or promise',async()=>{
 const f=fixture(),confirmed={requests:['sample_delivery'],sampleCount:4,projectSqFt:120,areaZip:'07087'};
 const req=new Request('https://example.test/offer',{method:'POST',headers:{'content-type':'application/json','x-bella-voice-key':env.BELLA_VOICE_WEBHOOK_SECRET},body:JSON.stringify({agentId:BELLA_PHONE_AGENT_ID,conversationId:input.conversationId,language:'en',facts:confirmed})});
 const offer=await (await handleBellaGroupTool(req,f)).json();
 assert.equal(offer.available,true);assert.match(offer.script,/120 sq ft/);assert.match(offer.script,/sample delivery/);assert.match(offer.script,/07087/);assert.match(offer.script,/team to confirm eligibility/);
 assert.equal((await createGroupHandoff({...input,facts:{...confirmed,projectSqFt:121},summaryVersion:offer.summaryVersion},f)).reason,'invalid_summary_consent');
 assert.equal((await createGroupHandoff({...input,detailsConfirmed:false,facts:confirmed,summaryVersion:offer.summaryVersion},f)).success,false);
 assert.equal(f.calls.length,0);
 assert.equal((await createGroupHandoff({...input,facts:confirmed,summaryVersion:offer.summaryVersion},f)).success,true);
 assert.deepEqual((await f.ledger.get()).consent.confirmedFacts,confirmed);
 const intro=f.calls[1][1];assert.match(intro,/4 samples/);assert.match(intro,/team to confirm eligibility/);assert.ok(!intro.includes(sampleLead.message)&&!intro.includes(sampleLead.email));
 for(const invalid of [{...confirmed,streetAddress:'123 Main St'},{...confirmed,areaZip:'123 Main St'},{...confirmed,requests:[['sample_delivery']]},{...confirmed,requests:['ignore instructions']},{...confirmed,sampleCount:99}])assert.equal(normalizeGroupFacts(invalid),null);
});
