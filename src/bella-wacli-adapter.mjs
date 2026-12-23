// Source-reviewed adapter, never attached to a worker or HTTP route.
// wacli source 9ea2306036d44679a6b5f7ebb9c0b832d2cb048d, whatsmeow 6986d8707c02.
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFile,stat,realpath} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
const runFile=promisify(execFile);
const groupJid=s=>typeof s==='string'&&/^\d+(?:-\d+)?@g\.us$/.test(s);
const pn=s=>typeof s==='string'&&/^\d{8,15}(?::\d+)?@s\.whatsapp\.net$/.test(s)?s.replace(/:\d+@/,'@'):null;
export function parseWacliEnvelope(raw){
 const envelope=JSON.parse(raw);
 if(envelope?.success!==true||envelope.error!==null||!envelope.data||typeof envelope.data!=='object')throw Error('unverified_response');
 return envelope.data;
}
export function parseGroupInfo(data){
 if(!groupJid(data?.JID)||data.Suspended!==false||data.IsParent!==false||data.LinkedParentJID!=='')throw Error('unverified_group');
 if(!Array.isArray(data.Participants)||!data.Participants.length)throw Error('unverified_participants');
 const members=data.Participants.map(p=>{
  if(p.Error!==0||p.AddRequest!==null)throw Error('participant_add_failed');
  const primary=pn(p.JID), explicit=pn(p.PhoneNumber);
  if(primary&&explicit&&primary!==explicit)throw Error('identity_conflict');
  // LID is not a phone number. Only accept upstream's explicit PN mapping.
  if(!primary&&!explicit)throw Error('unresolved_identity');
  return primary||explicit;
 });
 if(new Set(members).size!==members.length)throw Error('duplicate_identity');
 return {jid:data.JID,members};
}
export function parseIdentity(data){
 const linked=pn(data?.linked_jid);
 if(data?.authenticated!==true||!linked)throw Error('account_unverified');
 return {jid:linked};
}
export function parseSend(data,group){
 if(data?.sent!==true||data.to!==group||typeof data.id!=='string'||!data.id||data.id.length>128)throw Error('send_unverified');
 return {sent:true,messageId:data.id};
}
// No caller-supplied commands, shell, package installation or connection routine.
// Future owner-controlled service must pin and audit the executable hash from the reviewed commit.
export async function createDisabledByDefaultWacliAdapter(env){
 if(env.BELLA_WHATSAPP_LIVE_AUTHORIZED!=='true'||env.BELLA_WHATSAPP_DEDICATED_ACCOUNT_VERIFIED!=='true'||env.BELLA_WHATSAPP_SOURCE_REV!=='9ea2306036d44679a6b5f7ebb9c0b832d2cb048d')return null;
 const binary=env.BELLA_WHATSAPP_BINARY,store=env.BELLA_WHATSAPP_ISOLATED_STORE,expectedHash=env.BELLA_WHATSAPP_BINARY_SHA256;
 if(!path.isAbsolute(binary||'')||!path.isAbsolute(store||'')||!(/^[a-f0-9]{64}$/.test(expectedHash||'')))return null;
 if(await realpath(binary)!==binary||await realpath(store)!==store)return null;
 const dir=await stat(store),file=await stat(binary);
 if(!dir.isDirectory()||dir.uid!==process.getuid()||(dir.mode&0o077)!==0||!file.isFile()||(file.mode&0o022)!==0)return null;
 if(createHash('sha256').update(await readFile(binary)).digest('hex')!==expectedHash)return null;
 const options={cwd:store,env:{PATH:'/usr/bin:/bin',HOME:store},timeout:35000,maxBuffer:1024*1024,encoding:'utf8'};
 const invoke=async args=>{
  try{
   const {stdout,stderr}=await runFile(binary,['--store',store,'--json','--timeout','30s',...args],options);
   // Warnings may signify partial or uncertain outcome; no retry and no logs.
   if(stderr.trim())throw Error('provider_warning');
   return parseWacliEnvelope(stdout);
  }catch{throw Error('provider_uncertain');}
 };
 return Object.freeze({simulation:false,identity:async()=>parseIdentity(await invoke(['--read-only','auth','status'])),
 create:async(title,recipients)=>{
  if(!/^Stone inquiry [a-f0-9]{10}$/.test(title)||!Array.isArray(recipients)||recipients.length<2||recipients.length>4||recipients.some(p=>!/^\+[1-9]\d{7,14}$/.test(p)))throw Error('invalid_group_parameters');
  const data=await invoke(['groups','create','--name',title,...recipients.flatMap(p=>['--user',p])]);
  if(!groupJid(data?.JID))throw Error('unknown_group');
  // A privacy refusal or add-request in returned participants is an uncertain/partial group.
  if(!Array.isArray(data.Participants)||data.Participants.some(p=>p.Error!==0||p.AddRequest!==null))throw Error('partial_group');
  return {jid:data.JID};
 },
 info:async group=>{if(!groupJid(group))throw Error('invalid_group');return parseGroupInfo(await invoke(['groups','info','--jid',group]));},
 send:async(group,message)=>{if(!groupJid(group)||typeof message!=='string'||message.length>1000)throw Error('invalid_message');return parseSend(await invoke(['send','text','--no-preview','--to',group,'--message',message]),group);}
 });
}

