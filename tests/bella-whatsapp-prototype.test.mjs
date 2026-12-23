import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {BELLA_PHONE_AGENT_ID,VOICE_SOURCE} from '../src/bella-voice.mjs';
import {offerWhatsApp,enqueueWhatsApp,processWhatsApp,mockWacli} from '../src/bella-whatsapp-prototype.mjs';
const customer='+12025550101',team='+12025550102',account='+12025550103',group='12345@g.us';
function fixture(mode='ok'){
 const env={BELLA_WHATSAPP_PROTOTYPE:'true',BELLA_WHATSAPP_REVIEW_APPROVED:'true',BELLA_WHATSAPP_ACCOUNT_PHONE:account,BELLA_WHATSAPP_TEAM_JSON:JSON.stringify([{name:'Test Staff',phone:team,approved:true}]),BELLA_VOICE_WEBHOOK_SECRET:'mock-only-'.repeat(8)};
 const input={agentId:BELLA_PHONE_AGENT_ID,conversationId:'conv_example123',whatsappPhone:customer,language:'en',facts:{requests:['sample_delivery'],projectSqFt:120,sampleCount:3}};
 const id='lead_bella_'+createHash('sha256').update(input.conversationId).digest('hex');
 let record,paused=false,suppressed=false;const ops=[];
 const ledger={get:async()=>record,isPaused:async()=>paused,isSuppressed:async()=>suppressed,claim:async(i,r)=>{if(record||suppressed)return false;record=r;return true;},claimDispatch:async()=>{if(record.status!=='queued'||suppressed)return false;record.status='creating';return true;},claimIntroduction:async()=>{if(record.status!=='verifying'||suppressed)return false;record.status='sending';return true;},patch:async(i,r)=>Object.assign(record,r),pause:async()=>{paused=true;}};
 const leadStore={getLeadById:async()=>({source:VOICE_SOURCE,voiceCallbackConsent:true,phone:customer,customerName:'Test Customer',projectType:'countertops',material:'quartz'})};
 const provider=mockWacli(async args=>{
  ops.push(args);
  if(args[0]==='account-identity')return {exitCode:0,data:{jid:mode==='wrong-account'?'999@s.whatsapp.net':account.slice(1)+'@s.whatsapp.net'}};
  if(args[1]==='create')return {exitCode:mode==='timeout'?1:0,data:{jid:group}};
  if(args[1]==='info')return {exitCode:0,data:{jid:group,members:[account,customer,...(mode==='missing-member'?[]:[team]),...(mode==='extra-member'?['+12025550104']:[])].map(p=>p.slice(1)+'@s.whatsapp.net')}};
  if(args[1]==='text')return {exitCode:mode==='send-timeout'?1:0,data:{sent:true,messageId:'fixture-message'}};
 });
 const deps={env,ledger,leadStore,provider};
 async function consent(){const offer=await offerWhatsApp(input,deps);assert.equal(offer.available,true);return {...input,consentVersion:offer.consentVersion,rosterVersion:offer.rosterVersion,summaryVersion:offer.summaryVersion,consent:true,detailsConfirmed:true,whatsappPhoneConfirmed:true,directAddAllowed:true,shareProjectAndNumbers:true};}
 return {deps,id,ops,consent,record:()=>record,stop:()=>{suppressed=true;}};
}
test('valid consent queues then creates exactly one group with one bounded intro',async()=>{const f=fixture(),c=await f.consent();assert.equal((await enqueueWhatsApp(c,f.deps)).status,'queued');assert.equal((await enqueueWhatsApp(c,f.deps)).status,'queued');assert.equal((await processWhatsApp(f.id,f.deps)).status,'intro_accepted');assert.equal((await processWhatsApp(f.id,f.deps)).success,false);assert.equal(f.ops.length,4);assert.match(f.ops[3].at(-1),/3 samples.*team to confirm eligibility/);assert.doesNotMatch(f.ops[1].join(' '),/Test Customer/);});
test('direct add consent and changed facts fail before queue',async()=>{const f=fixture(),c=await f.consent();assert.equal((await enqueueWhatsApp({...c,directAddAllowed:false},f.deps)).success,false);assert.equal((await enqueueWhatsApp({...c,facts:{requests:['sample_delivery'],projectSqFt:121}},f.deps)).success,false);assert.equal(f.ops.length,0);});
test('feature disabled by default',async()=>{const f=fixture(),c=await f.consent();delete f.deps.env.BELLA_WHATSAPP_PROTOTYPE;assert.equal((await enqueueWhatsApp(c,f.deps)).success,false);});
for(const mode of ['wrong-account','missing-member','extra-member','timeout','send-timeout'])test(mode+' fails closed, no retries',async()=>{const f=fixture(mode),c=await f.consent();await enqueueWhatsApp(c,f.deps);assert.equal((await processWhatsApp(f.id,f.deps)).success,false);const n=f.ops.length;assert.equal((await processWhatsApp(f.id,f.deps)).success,false);assert.equal(f.ops.length,n);if(mode!=='send-timeout')assert.equal(f.ops.some(x=>x[0]==='send'),false);});
test('suppression after queue blocks dispatch',async()=>{const f=fixture(),c=await f.consent();await enqueueWhatsApp(c,f.deps);f.stop();assert.equal((await processWhatsApp(f.id,f.deps)).success,false);assert.equal(f.ops.length,0);});

