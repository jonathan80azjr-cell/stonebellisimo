import {createHash,createHmac,timingSafeEqual} from 'node:crypto';
import {BELLA_PHONE_AGENT_ID,VOICE_SOURCE} from './bella-voice.mjs';
import {normalizeGroupFacts,summarizeGroupFacts} from './bella-group-mms.mjs';
// Deliberately disconnected. No real subprocess, credentials, network or Firebase routes.
const version='bella-whatsapp-v1';
const hash=s=>createHash('sha256').update(s).digest('hex');
const phone=s=>typeof s==='string'&&/^\+[1-9]\d{7,14}$/.test(s);
const fail=reason=>({success:false,reason});
const idOf=c=>'lead_bella_'+hash(c);
const jid=p=>p.slice(1)+'@s.whatsapp.net';
const validGroup=s=>typeof s==='string'&&/^\d+(?:-\d+)?@g\.us$/.test(s);
const equal=(a,b)=>typeof a==='string'&&timingSafeEqual(Buffer.from(hash(a),'hex'),Buffer.from(hash(b),'hex'));
function configOf(env){
 if(env.BELLA_WHATSAPP_PROTOTYPE!=='true'||env.BELLA_WHATSAPP_REVIEW_APPROVED!=='true'||!phone(env.BELLA_WHATSAPP_ACCOUNT_PHONE))return null;
 let team;try{team=JSON.parse(env.BELLA_WHATSAPP_TEAM_JSON||'[]');}catch{return null;}
 if(!Array.isArray(team)||team.length<1||team.length>3||team.some(p=>!p||p.approved!==true||!phone(p.phone)||!/^\p{L}[\p{L}\p{M} .'-]{0,59}$/u.test(p.name)))return null;
 if(new Set([env.BELLA_WHATSAPP_ACCOUNT_PHONE,...team.map(p=>p.phone)]).size!==team.length+1)return null;
 return {account:env.BELLA_WHATSAPP_ACCOUNT_PHONE,team,rosterVersion:hash(JSON.stringify(team.map(({name,phone})=>({name,phone}))))};
}
function intent(input,lead,config,env){
 if(!lead||lead.source!==VOICE_SOURCE||lead.voiceCallbackConsent!==true||!phone(input.whatsappPhone)||!phone(lead.phone)||!['en','es'].includes(input.language))return null;
 if([config.account,...config.team.map(p=>p.phone)].includes(input.whatsappPhone))return null;
 const facts=normalizeGroupFacts(input.facts);
 if(!facts||typeof env.BELLA_VOICE_WEBHOOK_SECRET!=='string'||env.BELLA_VOICE_WEBHOOK_SECRET.length<32)return null;
 const name=String(lead.customerName||lead.firstName||'').trim();
 if(!/^[\p{L}\p{M} .'-]{1,80}$/u.test(name))return null;
 const summary=summarizeGroupFacts(lead,facts,input.language);
 const summaryVersion=createHmac('sha256',env.BELLA_VOICE_WEBHOOK_SECRET).update(JSON.stringify([version,idOf(input.conversationId),config.rosterVersion,config.account,input.whatsappPhone,name,summary,facts,input.language])).digest('hex');
 return {facts,name,summary,summaryVersion};
}
export async function offerWhatsApp(input,{env,leadStore}){
 const config=configOf(env);
 if(!config||input?.agentId!==BELLA_PHONE_AGENT_ID||!/^conv_[\w-]{8,120}$/.test(input.conversationId||''))return {available:false};
 const data=intent(input,await leadStore.getLeadById(idOf(input.conversationId)),config,env);
 if(!data)return {available:false};
 const names=config.team.map(p=>p.name).join(', ');
 return {available:true,consentVersion:version,rosterVersion:config.rosterVersion,summaryVersion:data.summaryVersion,
 script:input.language==='es'? `¿Confirmas que tu número de WhatsApp es ${input.whatsappPhone}, que tu configuración permite agregarte directamente, y que Bella puede crear un grupo de WhatsApp con ${names}? Todos podrán ver los números y compartiré tu nombre y este resumen: ${data.summary}. Solo para esta consulta, sin publicidad. Es opcional y puedes salir del grupo. ¿Aceptas?`:
 `Is ${input.whatsappPhone} your WhatsApp number, and does your privacy setting permit adding you directly? May Bella create a WhatsApp group with ${names}? Everyone can see the phone numbers; I will share your name and this summary: ${data.summary}. Only for this inquiry, no marketing. Optional; you can leave the group. Do you agree?`};
}
export async function enqueueWhatsApp(input,{env,leadStore,ledger,now=()=>new Date()}){
 const config=configOf(env);
 if(!config||input?.agentId!==BELLA_PHONE_AGENT_ID||!/^conv_[\w-]{8,120}$/.test(input.conversationId||''))return fail('disabled_or_invalid');
 if(input.consentVersion!==version||input.rosterVersion!==config.rosterVersion||['consent','detailsConfirmed','whatsappPhoneConfirmed','directAddAllowed','shareProjectAndNumbers'].some(k=>input[k]!==true))return fail('invalid_consent');
 const id=idOf(input.conversationId);
 const data=intent(input,await leadStore.getLeadById(id),config,env);
 if(!data||!equal(data.summaryVersion,input.summaryVersion))return fail('invalid_summary');
 const recipients=[input.whatsappPhone,...config.team.map(p=>p.phone)];
 if(await ledger.isSuppressed(recipients))return fail('opted_out');
 const old=await ledger.get(id);
 if(old)return old.key===data.summaryVersion?{success:true,status:old.status}:fail('already_queued_review');
 // Durable ledger must implement atomic claim with suppressions; never log contents.
 const record={status:'queued',key:data.summaryVersion,rosterVersion:config.rosterVersion,customer:input.whatsappPhone,recipients,account:config.account,language:input.language,teamNames:config.team.map(p=>p.name),name:data.name,summary:data.summary,confirmedFacts:data.facts,consent:{version,explicit:true,directAddAllowed:true,detailsConfirmed:true,scope:'one_whatsapp_group_intro_no_marketing',recordedAt:now().toISOString()}};
 return await ledger.claim(id,record,recipients)?{success:true,status:'queued'}:fail('already_queued_or_suppressed');
}
// Simulated executor contract only: deliberately cannot dispatch to an actual CLI.
export function mockWacli(invoke){
 const run=async(args)=>{const reply=await invoke(args);if(!reply||reply.exitCode!==0||reply.restricted===true)throw Error('uncertain');return reply.data;};
 return {simulation:true,identity:()=>run(['account-identity','fixture-only']),create:(title,recipients)=>run(['groups','create','--name',title,...recipients.flatMap(p=>['--user',p])]),info:group=>run(['groups','info','--jid',group]),send:(group,message)=>run(['send','text','--to',group,'--message',message])};
}
export async function processWhatsApp(id,{env,ledger,provider}){
 const config=configOf(env);
 if(!config||provider?.simulation!==true||await ledger.isPaused())return fail('disabled_or_paused');
 const job=await ledger.get(id);
 if(!job||job.status!=='queued'||job.rosterVersion!==config.rosterVersion||job.account!==config.account||job.consent?.version!==version)return fail('not_queued');
 const recipients=[job.customer,...config.team.map(p=>p.phone)];
 if(JSON.stringify(job.recipients)!==JSON.stringify(recipients)||await ledger.isSuppressed(recipients))return fail('recipient_or_optout_review');
 if(!await ledger.claimDispatch(id,recipients))return fail('already_attempted');
 try{
  const actor=await provider.identity();
  if(actor?.jid!==jid(config.account))throw Error('identity_unverified');
  const created=await provider.create('Stone inquiry '+hash(id).slice(0,10),recipients);
  if(!validGroup(created?.jid))throw Error('unknown_group');
  await ledger.patch(id,{groupId:created.jid,status:'verifying'});
  const info=await provider.info(created.jid);
  const expected=[jid(config.account),...recipients.map(jid)].sort();
  if(info?.jid!==created.jid||!Array.isArray(info.members)||JSON.stringify([...info.members].sort())!==JSON.stringify(expected)){
   await ledger.patch(id,{status:'manual_review'});return fail('members_unverified_manual');
  }
  if(!await ledger.claimIntroduction(id,recipients))return fail('optout_or_already_attempted');
  const message=job.language==='es'? `Hola, soy Bella, asistente de IA de Stone Bellisimo. ${job.name}, te presento a ${job.teamNames.join(', ')}. Tu consulta: ${job.summary}. El equipo confirmará los detalles. Puedes salir cuando quieras.`:
  `Hi, Bella here, Stone Bellisimo's AI assistant. ${job.name}, meet ${job.teamNames.join(', ')}. Your inquiry: ${job.summary}. The team will confirm the details. You may leave the group at any time.`;
  const sent=await provider.send(created.jid,message);
  if(sent?.sent!==true||typeof sent.messageId!=='string'||!sent.messageId)throw Error('unknown_message');
  await ledger.patch(id,{status:'intro_accepted',messageId:sent.messageId});
  return {success:true,status:'intro_accepted'};
 }catch{
  await ledger.pause('provider_uncertain').catch(()=>{});
  await ledger.patch(id,{status:'manual_review'}).catch(()=>{});
  return fail('provider_uncertain_manual');
 }
}

