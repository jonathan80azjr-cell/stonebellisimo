// Staged worker factory; no auto-start, scheduler, public endpoint or real dispatch in this branch.
import {createDisabledByDefaultWacliAdapter} from './bella-wacli-adapter.mjs';
import {processWhatsApp} from './bella-whatsapp-prototype.mjs';
import {openSync,closeSync,unlinkSync} from 'node:fs';
import {openWhatsAppLedger} from './bella-whatsapp-ledger.mjs';
export async function openWhatsAppWorker({env,ledgerPath,ledgerKey,simulationProvider,exclusiveOwnerVerified=false}){
 if(env.BELLA_WHATSAPP_PROTOTYPE!=='true'||exclusiveOwnerVerified!==true)return null;
 const simulation=simulationProvider?.simulation===true;
 if(!simulation&&(env.BELLA_WHATSAPP_LIVE_AUTHORIZED!=='true'||env.BELLA_WHATSAPP_DEDICATED_ACCOUNT_VERIFIED!=='true'||env.BELLA_WHATSAPP_TEAM_ACKNOWLEDGED!=='true'||env.BELLA_WHATSAPP_REAL_SCHEMA_VERIFIED!=='true'))return null;
 // Explicit, independent live-activation gate remains disabled for staged code.
 if(!simulation)return null;
 const lockPath=ledgerPath+'.worker-lock';
 let fd,ledger;
 try{fd=openSync(lockPath,'wx',0o600);ledger=openWhatsAppLedger(ledgerPath,ledgerKey);ledger.recoverInterrupted();}
 catch{if(fd!==undefined){try{closeSync(fd);unlinkSync(lockPath);}catch{}}return null;}
 return {ledger,async runOnce(){
  if(ledger.isPaused())return {success:false,reason:'paused'};
  const id=ledger.next();if(!id)return {success:false,reason:'empty'};
  const job=ledger.get(id);
  if(ledger.isSuppressed(job.recipients)){ledger.reviewQueued(id);return {success:false,reason:'opted_out'};}
  const result=await processWhatsApp(id,{env,ledger,provider:simulationProvider});
  if(result.success!==true&&ledger.get(id)?.status==='queued')ledger.reviewQueued(id);
  return result;
 },close:()=>{ledger.close();closeSync(fd);unlinkSync(lockPath);}};
}
// Future live wiring uses the source-reviewed adapter only, after an independently approved release.
// Exporting the builder for code review does not execute it.
export const stagedLiveProviderBuilder=createDisabledByDefaultWacliAdapter;

