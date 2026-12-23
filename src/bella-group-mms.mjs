// Staged-only server module: intentionally not attached to a deployed route.
import { createHash,createHmac,timingSafeEqual } from 'node:crypto';
import { BELLA_PHONE_AGENT_ID,VOICE_SOURCE } from './bella-voice.mjs';
export const BELLA_MMS_SENDER = '+15513139438';
export const CONSENT_VERSION = 'bella-group-mms-v2';
const identity = 'stone-bella';
const digest = s => createHash('sha256').update(String(s)).digest('hex');
const plusOne = s => typeof s==='string' && /^\+1[2-9]\d{9}$/.test(s);
const sid = (s,p) => typeof s==='string' && new RegExp('^'+p+'[a-f0-9]{32}$','i').test(s);
const validDate = s => typeof s==='string' && Number.isFinite(Date.parse(s));
const fail = reason => ({success:false,reason});
const stopWords = /^(stop|stopall|unsubscribe|cancel|end|quit|revoke|opt out|baja|parar|cancelar|salir|alto)$/i;
const helpWords = /^(help|info|ayuda)$/i;
function fixedEqual(a,b) {
 return timingSafeEqual(Buffer.from(digest(a),'hex'),Buffer.from(digest(b),'hex'));
}
export function groupConfig(env,now=new Date()) {
 if(env.BELLA_GROUP_MMS_ENABLED!=='true' || env.BELLA_GROUP_MMS_A2P_REGISTERED!=='true' || env.BELLA_GROUP_MMS_CONSENT_APPROVED!=='true') return null;
 const policyUrls=[env.BELLA_GROUP_MMS_TERMS_URL,env.BELLA_GROUP_MMS_PRIVACY_URL];
 if(policyUrls.some(value=>{try {const u=new URL(value);return u.protocol!=='https:'||!['stonebellisimollc.com','www.stonebellisimollc.com'].includes(u.hostname)||u.pathname==='/';}catch{return true;}}))return null;
 const checked=env.BELLA_GROUP_MMS_REGISTRATION_CHECKED_AT;
 if(!validDate(checked)||!Number.isFinite(now.getTime())||now-Date.parse(checked)<0||now-Date.parse(checked)>86400000) return null;
 if (!sid(env.BELLA_GROUP_MMS_ACCOUNT_SID,'AC') || !sid(env.BELLA_GROUP_MMS_SERVICE_SID,'IS') ||
     !sid(env.BELLA_GROUP_MMS_MESSAGING_SERVICE_SID,'MG') || !sid(env.BELLA_GROUP_MMS_PHONE_SID,'PN') ||
     env.BELLA_GROUP_MMS_CAMPAIGN_SID!=='QE2c6890da8086d771620e9b13fadeba0b' || env.BELLA_GROUP_MMS_OPTOUT_WEBHOOK_VERIFIED!=='true') return null;
 let team;try{team=JSON.parse(env.BELLA_GROUP_MMS_TEAM_JSON || '[]');}catch{return null;}
 // Keep groups intentionally small: caller, Bella, and one to three named staff.
 if(!Array.isArray(team)||team.length<1||team.length>3) return null;
 if(team.some(p=>!p||Object.keys(p).some(k=>!['name','phone','approved'].includes(k))||p.approved!==true||
   typeof p.name!=='string'||!p.name.trim()||p.name.length>60||/[\r\n\x00-\x1f]/.test(p.name)||!plusOne(p.phone)||p.phone===BELLA_MMS_SENDER))return null;
 if(new Set(team.map(p=>p.phone)).size!==team.length || new Set(team.map(p=>p.name.trim().toLowerCase())).size!==team.length)return null;
 const rosterVersion=digest(JSON.stringify(team.map(({name,phone})=>({name,phone}))));
 return {accountSid:env.BELLA_GROUP_MMS_ACCOUNT_SID,serviceSid:env.BELLA_GROUP_MMS_SERVICE_SID,messagingServiceSid:env.BELLA_GROUP_MMS_MESSAGING_SERVICE_SID,
   phoneSid:env.BELLA_GROUP_MMS_PHONE_SID,campaignSid:env.BELLA_GROUP_MMS_CAMPAIGN_SID,team,rosterVersion,termsUrl:policyUrls[0],privacyUrl:policyUrls[1]};
}
export function consentOffer(config,language='en',preview=''){
 if(!config)return {available:false};
 const name=new Intl.ListFormat(language==='es'?'es':'en',{style:'long',type:'conjunction'}).format(config.team.map(p=>p.name.trim()));
 return {available:true,rosterVersion:config.rosterVersion,consentVersion:CONSENT_VERSION,teamName:name,teamNames:config.team.map(p=>p.name.trim()),
  script:language==='es'?`¿Aceptas que Bella cree un chat de texto grupal MMS con ${name} de Stone Bellisimo? Tu número y los de todos los miembros del equipo serán visibles, compartiré tu nombre y este resumen: ${preview || 'los datos del proyecto que confirmaste'}. ¿Confirmas que esos datos son correctos y que podemos compartirlos? Solo será para tu solicitud; la frecuencia varía según el proyecto y pueden aplicar tarifas de mensajes y datos. Los términos y privacidad están en ${config.termsUrl} y ${config.privacyUrl}. Es opcional; STOP para dejar mensajes de Bella y HELP para ayuda. ¿Te parece bien?`:
  `May Bella start a group MMS text with ${name} from Stone Bellisimo? Your phone number and all team members’ phone numbers will be visible; I'll share your name and this summary: ${preview || 'the project details you confirmed'}. Are those details correct and may I share them? This is only for your request; message frequency varies by inquiry and message and data rates may apply. Terms and privacy: ${config.termsUrl} and ${config.privacyUrl}. It's optional; reply STOP to stop Bella's messages or HELP for help. Is that okay?`};
}
const groupLeadId = c => 'lead_bella_'+digest(c);
function cleanFact(s,n){return typeof s==='string'?s.replace(/[\r\n\x00-\x1f]/g,' ').trim().slice(0,n):'';}
const requests={sample_delivery:['sample delivery','entrega de muestras'],showroom_visit:['showroom visit','visita a la tienda'],measurement_estimate:['measurement/estimate','medición/cotización'],material_advice:['material advice','asesoría de material'],installation_timeline:['installation timing','plazo de instalación']};
const projects={countertops:['countertops','encimeras'],'kitchen countertops':['kitchen countertops','encimeras de cocina'],'bathroom vanity':['bathroom vanity','tocador de baño'],'fireplace':['fireplace','chimenea'],'countertop repair':['countertop repair','reparación de encimeras']};
const materials={quartz:'quartz',granite:'granite',marble:'marble',quartzite:'quartzite',soapstone:'soapstone',porcelain:'porcelain'};
const materialEs={quartz:'cuarzo',granite:'granito',marble:'mármol',quartzite:'cuarcita',soapstone:'esteatita',porcelain:'porcelana'};
export function normalizeGroupFacts(facts){
 if(!facts||Array.isArray(facts)||typeof facts!=='object'||Object.keys(facts).some(k=>!['requests','projectSqFt','sampleCount','areaZip'].includes(k)))return null;
 if(!Array.isArray(facts.requests)||facts.requests.length>5||new Set(facts.requests).size!==facts.requests.length||facts.requests.some(x=>typeof x!=='string'||!Object.hasOwn(requests,x)))return null;
 const {projectSqFt,sampleCount,areaZip}=facts;
 if(projectSqFt!==undefined&&(!Number.isInteger(projectSqFt)||projectSqFt<1||projectSqFt>100000))return null;
 if(sampleCount!==undefined&&(!facts.requests.includes('sample_delivery')||![3,4].includes(sampleCount)))return null;
 if(areaZip!==undefined&&(typeof areaZip!=='string'||!/^\d{5}$/.test(areaZip)))return null;
 return {requests:[...facts.requests].sort(),...(projectSqFt===undefined?{}:{projectSqFt}),...(sampleCount===undefined?{}:{sampleCount}),...(areaZip===undefined?{}:{areaZip})};
}
function groupName(lead){const value=cleanFact(lead.customerName||lead.firstName,80);return /^[\p{L}\p{M} .'-]{1,80}$/u.test(value)?value:'';}
export function summarizeGroupFacts(lead,facts,language){
 const es=language==='es', i=es?1:0;
 const projectKey=String(lead.projectType||'').trim().toLowerCase(),materialKey=String(lead.material||'').trim().toLowerCase();
 const project=(Object.hasOwn(projects,projectKey)?projects[projectKey][i]:null)||(es?'proyecto de piedra':'stone project');
 const material=Object.hasOwn(materials,materialKey)?materials[materialKey]:null;
 const parts=[project+(material?' ('+(es?materialEs[material]:material)+')':'')];
 if(facts.projectSqFt!==undefined)parts.push(es?'área indicada por el cliente: '+facts.projectSqFt+' pies cuadrados':'caller-reported area: '+facts.projectSqFt+' sq ft');
 if(facts.areaZip)parts.push((es?'zona ZIP ':'area ZIP ')+facts.areaZip);
 for(const type of facts.requests){
  if(type==='sample_delivery'){
   let phrase=(es?'solicita entrega de muestras':'requests sample delivery');
   if(facts.sampleCount)phrase+=' ('+facts.sampleCount+' '+(es?'muestras':'samples')+')';
   phrase+='; '+(es?'el equipo debe confirmar elegibilidad, disponibilidad y condiciones':'team to confirm eligibility, availability and arrangements');
   parts.push(phrase);
  }else parts.push((es?'solicita ':'requests ')+requests[type][i]);
 }
 return parts.join('; ');
}
export function groupSummaryVersion(secret,id,config,lead,facts,language){
 return createHmac('sha256',secret).update(JSON.stringify([id,config.rosterVersion,lead.phone,groupName(lead),summarizeGroupFacts(lead,facts,language),facts,language])).digest('hex');
}
export function buildIntroduction(lead,config,language,facts={requests:[]}) {
 const name=groupName(lead)||(language==='es'?'cliente':'customer');
 const summary=summarizeGroupFacts(lead,facts,language);
 const staff=new Intl.ListFormat(language==='es'?'es':'en',{style:'long',type:'conjunction'}).format(config.team.map(p=>cleanFact(p.name,60)));
 // No freeform caller transcript, private notes, email or address in group.
 return language==='es'?`Hola, soy Bella, asistente de IA de Stone Bellisimo. ${name}, te presento a ${staff} del equipo para tu consulta: ${summary}. Pueden coordinar los detalles aquí o en la tienda. STOP para mensajes de Bella; HELP para ayuda. La frecuencia varía según la consulta; pueden aplicar tarifas.`:
 `Hi, Bella here, Stone Bellisimo's AI assistant. ${name}, meet ${staff} from our team for your inquiry: ${summary}. You can coordinate details here or in our showroom. Reply STOP to stop Bella's messages or HELP for help. Frequency varies by inquiry; message/data rates may apply.`;
}
// Provider operations are dependency-injected; this module has no live callers.
export async function createGroupHandoff(input, {env,leadStore,ledger,provider,now=()=>new Date()}){
 const config=groupConfig(env,now());
 if(!config)return fail('disabled');
 if(!input||Object.keys(input).some(k=>!['agentId','conversationId','consent','consentVersion','rosterVersion','language','phoneConfirmed','shareProjectAndNumber','detailsConfirmed','facts','summaryVersion'].includes(k))||
    input.agentId!==BELLA_PHONE_AGENT_ID || !/^conv_[A-Za-z0-9_-]{8,120}$/.test(input.conversationId||'')||
    input.consent!==true || input.phoneConfirmed!==true||input.shareProjectAndNumber!==true || input.detailsConfirmed!==true ||
    input.consentVersion!==CONSENT_VERSION||input.rosterVersion!==config.rosterVersion||!['en','es'].includes(input.language))return fail('invalid_consent');
 const id=groupLeadId(input.conversationId);
 const lead=await leadStore.getLeadById(id);
 if(!lead||lead.source!==VOICE_SOURCE||lead.voiceCallbackConsent!==true||!plusOne(lead.phone)||lead.phone===BELLA_MMS_SENDER||config.team.some(p=>p.phone===lead.phone))return fail('invalid_lead');
 const facts=normalizeGroupFacts(input.facts);
 const secret=env.BELLA_VOICE_WEBHOOK_SECRET;
 if(!facts||typeof secret!=='string'||secret.length<32||typeof input.summaryVersion!=='string'||!fixedEqual(input.summaryVersion,groupSummaryVersion(secret,id,config,lead,facts,input.language)))return fail('invalid_summary_consent');
 const parties=[lead.phone,...config.team.map(p=>p.phone)];
 const key=digest(id+'|'+config.rosterVersion+'|'+input.summaryVersion);
 // Separate customer and staff numbers' suppression checked globally, not just on this conversation.
 if(await ledger.isSuppressed(parties))return fail('opted_out');
 const existing=await ledger.get(id);
 if(existing)return existing.status==='intro_accepted' && existing.key===key?{success:true,status:existing.status}:fail('already_attempted_review');
 // Current provider service/campaign/capability verification, plus inspected 24h number-registration report config.
 if(await provider.preflight(config)!==true)return fail('registration_or_mms_unverified');
 const consent={version:CONSENT_VERSION,rosterVersion:config.rosterVersion,teamNames:config.team.map(p=>p.name.trim()),customerPhoneHash:ledger.addressKey(lead.phone),
  partiesHash:parties.map(n=>ledger.addressKey(n)),serverRecordedAt:now().toISOString(),language:input.language,scope:'one_group_intro_project_callback_only',
  phoneConfirmed:true,shareProjectAndNumber:true,detailsConfirmed:true,summaryVersion:input.summaryVersion,confirmedFacts:facts,sharedSummary:summarizeGroupFacts(lead,facts,input.language)};
 if(!await ledger.claim(id,{key,consent,status:'creating',sender:BELLA_MMS_SENDER,createdAt:now().toISOString()},parties))return fail('already_attempted_or_suppressed');
 try{
  const group=await provider.create(config,{uniqueName:'bella-'+digest(id),customer:lead.phone,team:config.team.map(p=>p.phone)});
  if(!sid(group.sid,'CH'))throw Error('unknown conversation');
  await ledger.patch(id,{conversationSid:group.sid,status:'initializing'});
  const active=await provider.waitUntilActive(config,group.sid);
  if(active!==true){await ledger.patch(id,{status:'needs_review'});return fail('group_not_ready_review');}
  // Verify exact participants and projected sender, not merely conversation status.
  if(await provider.verifyParticipants(config,group.sid,lead.phone,config.team.map(p=>p.phone))!==true){await ledger.patch(id,{status:'needs_review'});return fail('participants_unverified');}
  // Claim the sole outbound message transactionally; even timeout/crash leaves it unrepeatable.
  if(!await ledger.claimIntroduction(id,parties))return fail('opted_out_or_review');
  const sent=await provider.sendIntroduction(config,group.sid,buildIntroduction(lead,config,input.language,facts));
  if(!sid(sent.sid,'IM'))throw Error('unknown message');
  await ledger.patch(id,{messageSid:sent.sid,status:'intro_accepted',acceptedAt:now().toISOString()});
  const latest=await ledger.get(id);
  return latest?.status==='intro_accepted'?{success:true,status:'intro_accepted'}:fail('opted_out_or_review');
 }catch{
  // No retries on POST timeout, partial initialization, or uncertain send. Staff reconcile Twilio.
  await ledger.patch(id,{status:'needs_review'}).catch(()=>{});
  return fail('provider_outcome_uncertain_review');
 }
}
export function createTwilioGroupProvider({apiKey,apiSecret,fetchImpl=fetch,sleep=ms=>new Promise(r=>setTimeout(r,ms))}){
 const conv='https://conversations.twilio.com/v1/Services/';
 const messaging='https://messaging.twilio.com/v1/Services/';
 const auth=()=>{if(!sid(apiKey,'SK')||typeof apiSecret!=='string'||apiSecret.length<20)throw Error('credentials unavailable');return 'Basic '+Buffer.from(apiKey+':'+apiSecret).toString('base64');};
 async function request(url,body){
  const res=await fetchImpl(url,{method:body?'POST':'GET',headers:{Authorization:auth(),...(body?{'Content-Type':'application/x-www-form-urlencoded'}:{})},...(body?{body}:{}),signal:AbortSignal.timeout(5000)});
  if(!res.ok)throw Error('provider unavailable');
  return res.json();
 }
 const base=(c,group)=>conv+c.serviceSid+'/Conversations/'+group;
 return {
  async preflight(c){
   try{
    const number=await request(messaging+c.messagingServiceSid+'/PhoneNumbers/'+c.phoneSid);
    const campaign=await request(messaging+c.messagingServiceSid+'/Compliance/Usa2p/'+c.campaignSid);
    return number.account_sid===c.accountSid&&number.service_sid===c.messagingServiceSid&&number.phone_number===BELLA_MMS_SENDER&&
      number.country_code==='US'&&number.capabilities?.includes('MMS')&&campaign.account_sid===c.accountSid&&campaign.messaging_service_sid===c.messagingServiceSid&&campaign.campaign_status==='VERIFIED';
   }catch{return false;}
  },
  create(c,{uniqueName,customer,team}){
   const body=new URLSearchParams({UniqueName:uniqueName,MessagingServiceSid:c.messagingServiceSid});
   for(const item of [{messaging_binding:{address:customer}},...team.map(address=>({messaging_binding:{address}})),{identity,messaging_binding:{projected_address:BELLA_MMS_SENDER}}])body.append('Participant',JSON.stringify(item));
   return request(conv+c.serviceSid+'/ConversationWithParticipants',body);
  },
  async waitUntilActive(c,g){for(let i=0;i<3;i++){const r=await request(base(c,g));if(r.account_sid!==c.accountSid||r.messaging_service_sid!==c.messagingServiceSid||r.chat_service_sid!==c.serviceSid)return false;if(r.state==='active')return true;if(r.state!=='initializing')return false;await sleep(500);}return false;},
  async verifyParticipants(c,g,customer,team){
   const r=await request(base(c,g)+'/Participants');const p=r.participants;
   return Array.isArray(p)&&p.length===2+team.length&&!r.meta?.next_page_url&&
    [customer,...team].every(n=>p.some(x=>x.messaging_binding?.address===n&&!x.messaging_binding?.proxy_address&&!x.identity))&&
    p.some(x=>x.identity===identity&&x.messaging_binding?.projected_address===BELLA_MMS_SENDER);
  },
  sendIntroduction(c,g,body){return request(base(c,g)+'/Messages',new URLSearchParams({Author:identity,Body:body}));},
  async participantPhone(c,g,p){const r=await request(base(c,g)+'/Participants/'+p);return r.messaging_binding?.address||null;}
 };
}
// Webhook scope remains usable even when outbound feature/config expiry disables sending.
export function groupWebhookConfig(env) {
 const config={accountSid:env.BELLA_GROUP_MMS_ACCOUNT_SID,serviceSid:env.BELLA_GROUP_MMS_SERVICE_SID,messagingServiceSid:env.BELLA_GROUP_MMS_MESSAGING_SERVICE_SID};
 return sid(config.accountSid,'AC')&&sid(config.serviceSid,'IS')&&sid(config.messagingServiceSid,'MG')?config:null;
}
// Form-encoded Twilio signatures use externally configured exact webhook URL,
// never request Host/X-Forwarded fields. No content is retained.
export function verifyTwilioWebhook({url,params,signature,authToken}){
 if(!url?.startsWith('https://')||!authToken||typeof signature!=='string'||!signature)return false;
 const keys=[...new Set(params.keys())].sort();
 if(keys.some(k=>params.getAll(k).length!==1))return false;
 const canonical=url+keys.map(k=>k+params.get(k)).join('');
 const expected=createHmac('sha1',authToken).update(canonical).digest('base64');
 return fixedEqual(expected,signature);
}
export async function handleGroupOptOut({url,params,signature,authToken,config,ledger,provider,now=()=>new Date()}){
 if(!verifyTwilioWebhook({url,params,signature,authToken}))return {status:403};
 if(!config||params.get('AccountSid')!==config.accountSid)return {status:403};
 const event=params.get('EventType')||'';
 const keyword=(params.get('Body')||'').trim();
 const stop=params.get('OptOutType')==='STOP'||stopWords.test(keyword);
 const help=params.get('OptOutType')==='HELP'||helpWords.test(keyword);
 if(!stop&&!help)return {status:204};
 const group=params.get('ConversationSid');
 let phone=null;
 if(event==='onMessageAdded'&&sid(group,'CH')&&params.get('ChatServiceSid')===config.serviceSid){
  const p=params.get('ParticipantSid');if(sid(p,'MB'))phone=await provider.participantPhone(config,group,p);
 }else if(params.get('To')===BELLA_MMS_SENDER&&params.get('MessagingServiceSid')===config.messagingServiceSid&&params.get('OptOutType'))phone=params.get('From');
 if(!plusOne(phone))return {status:204};
 if(stop){await ledger.suppress(phone,now().toISOString());if(sid(group,'CH'))await ledger.flagGroup(group,'opted_out');}
 else if(help&&sid(group,'CH'))await ledger.flagGroup(group,'help_requested');
 // Deliberately no auto response; Twilio Advanced Opt-Out and human help are required before activation.
 return {status:204};
}

// Private Firestore-only implementation. Reuse an owner-approved stable, scoped
// secret as hashing pepper; never a browser config. Rotation requires migrating
// suppression keys before enabling again.
export function createGroupLedger(db,pepper){
 if(typeof pepper!=='string'||pepper.length<32)throw Error('ledger unavailable');
 const records=db.collection('bella_group_mms_handoffs'), blocks=db.collection('bella_group_mms_optouts'), groups=db.collection('bella_group_mms_group_claims');
 const addressKey=n=>createHmac('sha256',pepper).update(n).digest('hex');
 const refs=parties=>[...new Set(parties)].map(n=>blocks.doc(addressKey(n)));
 const isBlock=snaps=>snaps.some(s=>s.exists);
 return {
  addressKey,
  async get(id){const s=await records.doc(id).get();return s.exists?s.data():null;},
  async isSuppressed(parties){return isBlock(await db.getAll(...refs(parties)));},
  claim(id,data,parties){return db.runTransaction(async tx=>{
    const doc=records.doc(id),group=groups.doc(digest(parties.map(addressKey).sort().join('|'))),r=await tx.getAll(doc,group,...refs(parties));
    if(isBlock(r))return false;
    tx.create(doc,data);tx.create(group,{leadId:id,createdAt:data.createdAt});return true;
  });},
  claimIntroduction(id,parties){return db.runTransaction(async tx=>{
    const doc=records.doc(id),r=await tx.getAll(doc,...refs(parties));
    if(!r[0].exists||r[0].data().status!=='initializing'||isBlock(r.slice(1)))return false;
    tx.update(doc,{status:'intro_attempted'});return true;
  });},
  patch(id,fields){return db.runTransaction(async tx=>{
    const doc=records.doc(id),snap=await tx.get(doc);
    if(!snap.exists)throw Error('ledger unavailable');
    if(snap.data().status==='opted_out'){const {status,...metadata}=fields;if(Object.keys(metadata).length)tx.update(doc,metadata);return;}
    tx.update(doc,fields);
  });},
  async suppress(n,time){await blocks.doc(addressKey(n)).set({optedOutAt:time,source:'twilio_signed_event'},{merge:true});},
  async flagGroup(group,status){
    const snapshot=await records.where('conversationSid','==',group).limit(2).get();
    if(snapshot.size!==1)return;
    const doc=snapshot.docs[0].ref;
    await db.runTransaction(async tx=>{
      const fresh=await tx.get(doc);if(!fresh.exists)return;
      if(status==='opted_out')tx.update(doc,{status:'opted_out'});
      else if(status==='help_requested')tx.update(doc,{helpRequested:true});
    });
  }
 };
}

// Ready-to-bind server tool handler, deliberately not exported by firebase-functions.mjs.
// No active provider, route or secret binding until owner-approved launch.
export async function handleBellaGroupTool(request,deps){
 const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});
 const secret=deps.env.BELLA_VOICE_WEBHOOK_SECRET;
 if(typeof secret!=='string'||secret.length<32||!fixedEqual(request.headers.get('x-bella-voice-key')||'',secret))return reply(fail('unauthorized'),401);
 if(request.method!=='POST'||!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return reply(fail('invalid_request'),400);
 let body;
 try{
  if(Number(request.headers.get('content-length')||0)>2048||!request.body)throw Error();
  const reader=request.body.getReader(),parts=[];let size=0;
  while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>2048){await reader.cancel();throw Error();}parts.push(Buffer.from(value));}
  body=JSON.parse(Buffer.concat(parts).toString('utf8'));
 }catch{return reply(fail('invalid_request'),400);}
 if(!body||Array.isArray(body)||body.agentId!==BELLA_PHONE_AGENT_ID)return reply(fail('unauthorized'),403);
 const path=new URL(request.url).pathname;
 try{
  if(path.endsWith('/offer')){
   if(Object.keys(body).some(k=>!['agentId','language','conversationId','facts'].includes(k))||!['en','es'].includes(body.language))return reply(fail('invalid_request'),400);
   const config=groupConfig(deps.env,deps.now?.()||new Date());
   if(!config||await deps.provider.preflight(config)!==true)return reply({available:false});
   if(!/^conv_[A-Za-z0-9_-]{8,120}$/.test(body.conversationId||''))return reply(fail('invalid_request'),400);
   const id=groupLeadId(body.conversationId),lead=await deps.leadStore.getLeadById(id),facts=normalizeGroupFacts(body.facts);
   if(!lead||lead.source!==VOICE_SOURCE||lead.voiceCallbackConsent!==true||!plusOne(lead.phone)||!facts)return reply(fail('invalid_lead_or_details'),409);
   const summary=summarizeGroupFacts(lead,facts,body.language);
   return reply({...consentOffer(config,body.language,summary),summary,summaryVersion:groupSummaryVersion(secret,id,config,lead,facts,body.language)});
  }
  if(path.endsWith('/handoff')){const result=await createGroupHandoff(body,deps);return reply(result,result.success?200:409);}
  return reply(fail('not_found'),404);
 }catch{return reply(fail('unavailable'),503);}
}
