import test from 'node:test';import assert from 'node:assert/strict';import {mkdtempSync,rmSync,readFileSync,chmodSync,realpathSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {randomBytes} from 'node:crypto';import {openWhatsAppLedger} from '../src/bella-whatsapp-ledger.mjs';import {openWhatsAppWorker} from '../src/bella-whatsapp-worker.mjs';
const id='lead_bella_'+'1'.repeat(64),id2='lead_bella_'+'2'.repeat(64),parties=['+12025550101','+12025550102'];
function record(){return {status:'queued',recipients:parties,key:'fixture',name:'Synthetic Fixture',consent:{recordedAt:new Date().toISOString()}};}
function fixture(t){const dir=realpathSync(mkdtempSync(join(tmpdir(),'bella-ledger-')));chmodSync(dir,0o700);t.after(()=>rmSync(dir,{recursive:true,force:true}));return {file:join(dir,'ledger.db'),key:randomBytes(32)};}
test('atomic durable claim survives reopen and stores no plaintext contact or summary',t=>{const f=fixture(t);let l=openWhatsAppLedger(f.file,f.key);assert.equal(l.claim(id,record(),parties),true);assert.equal(l.claim(id,record(),parties),false);l.close();assert.doesNotMatch(readFileSync(f.file).toString(),/Synthetic Fixture|12025550101/);l=openWhatsAppLedger(f.file,f.key);assert.equal(l.get(id).status,'queued');assert.equal(l.claimDispatch(id,parties),true);assert.equal(l.claimDispatch(id,parties),false);l.patch(id,{status:'verifying',groupId:'fixture'});assert.equal(l.claimIntroduction(id,parties),true);assert.equal(l.claimIntroduction(id,parties),false);l.patch(id,{status:'intro_accepted',messageId:'fixture'});l.close();});
test('restart pauses and quarantines in-flight work, not replayed',t=>{const f=fixture(t);let l=openWhatsAppLedger(f.file,f.key);l.claim(id,record(),parties);l.claim(id2,record(),parties);l.claimDispatch(id,parties);assert.equal(l.claimDispatch(id2,parties),false);l.close();l=openWhatsAppLedger(f.file,f.key);assert.equal(l.recoverInterrupted(),1);assert.equal(l.get(id).status,'manual_review');assert.equal(l.isPaused(),true);assert.equal(l.claimDispatch(id2,parties),false);l.close();});
test('suppression persists across reopen and rejects introduction',t=>{const f=fixture(t);let l=openWhatsAppLedger(f.file,f.key);l.claim(id,record(),parties);l.claimDispatch(id,parties);l.patch(id,{status:'verifying'});l.suppress(parties[0]);l.close();l=openWhatsAppLedger(f.file,f.key);assert.equal(l.isSuppressed(parties),true);assert.equal(l.claimIntroduction(id,parties),false);assert.equal(l.claim(id2,record(),parties),false);l.close();});
test('stale consent never dispatches',t=>{const f=fixture(t),l=openWhatsAppLedger(f.file,f.key);l.claim(id,{...record(),consent:{recordedAt:'2000-01-01T00:00:00Z'}},parties);assert.equal(l.claimDispatch(id,parties),false);assert.equal(l.get(id).status,'manual_review');l.close();});
test('worker is disabled with no live or simulation config',async()=>assert.equal(await openWhatsAppWorker({env:{}}),null));

import {createHash} from 'node:crypto';
import {BELLA_PHONE_AGENT_ID,VOICE_SOURCE} from '../src/bella-voice.mjs';
import {offerWhatsApp,enqueueWhatsApp,mockWacli} from '../src/bella-whatsapp-prototype.mjs';
test('durable queue accepts consent, worker sends simulated intro once, and exclusive lock prevents duplicate worker',async t=>{
 const f=fixture(t),account='+12025550103',customer=parties[0],staff=parties[1],group='12345@g.us';
 const env={BELLA_WHATSAPP_PROTOTYPE:'true',BELLA_WHATSAPP_REVIEW_APPROVED:'true',BELLA_WHATSAPP_ACCOUNT_PHONE:account,BELLA_WHATSAPP_TEAM_JSON:JSON.stringify([{name:'Synthetic Staff',phone:staff,approved:true}]),BELLA_VOICE_WEBHOOK_SECRET:'mock-only-'.repeat(8)};
 const ops=[],provider=mockWacli(async a=>{ops.push(a);const data=a[0]==='account-identity'?{jid:account.slice(1)+'@s.whatsapp.net'}:a[1]==='create'?{jid:group}:a[1]==='info'?{jid:group,members:[account,customer,staff].map(p=>p.slice(1)+'@s.whatsapp.net')}:{sent:true,messageId:'fixture-message'};return {exitCode:0,data};});
 const options={env,ledgerPath:f.file,ledgerKey:f.key,simulationProvider:provider,exclusiveOwnerVerified:true};
 let worker=await openWhatsAppWorker(options);assert.ok(worker);assert.equal(await openWhatsAppWorker(options),null);
 const leadStore={getLeadById:async()=>({source:VOICE_SOURCE,voiceCallbackConsent:true,phone:customer,customerName:'Synthetic Customer',projectType:'countertops',material:'quartz'})};
 const input={agentId:BELLA_PHONE_AGENT_ID,conversationId:'conv_example123',whatsappPhone:customer,language:'en',facts:{requests:['sample_delivery'],projectSqFt:120,sampleCount:3}};
 const leadId='lead_bella_'+createHash('sha256').update(input.conversationId).digest('hex');
 const offer=await offerWhatsApp(input,{env,leadStore});
 const consent={...input,consentVersion:offer.consentVersion,rosterVersion:offer.rosterVersion,summaryVersion:offer.summaryVersion,consent:true,detailsConfirmed:true,whatsappPhoneConfirmed:true,directAddAllowed:true,shareProjectAndNumbers:true};
 assert.equal((await enqueueWhatsApp(consent,{env,leadStore,ledger:worker.ledger})).status,'queued');worker.close();
 worker=await openWhatsAppWorker(options);assert.equal((await worker.runOnce()).status,'intro_accepted');assert.equal((await worker.runOnce()).reason,'empty');assert.equal(worker.ledger.get(leadId).status,'intro_accepted');assert.equal(ops.length,4);worker.close();
});
