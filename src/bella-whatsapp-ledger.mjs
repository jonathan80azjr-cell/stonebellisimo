// Staged local encrypted ledger. No credentials, database or network created on import.
import {DatabaseSync} from 'node:sqlite';
import {createCipheriv,createDecipheriv,createHmac,randomBytes} from 'node:crypto';
import {statSync,existsSync,closeSync,openSync,realpathSync} from 'node:fs';
import path from 'node:path';
const idOK=id=>typeof id==='string'&&/^lead_bella_[a-f0-9]{64}$/.test(id);
export function openWhatsAppLedger(filename,key,{now=()=>new Date()}={}){
 if(!Buffer.isBuffer(key)||key.length!==32||!path.isAbsolute(filename))throw Error('invalid_ledger_config');
 const dir=path.dirname(filename),parent=statSync(dir);
 if(realpathSync(dir)!==dir||!parent.isDirectory()||parent.uid!==process.getuid()||(parent.mode&0o077))throw Error('ledger_directory_unverified');
 if(!existsSync(filename))closeSync(openSync(filename,'wx',0o600));
 const file=statSync(filename);
 if(realpathSync(filename)!==filename||!file.isFile()||file.uid!==process.getuid()||(file.mode&0o077))throw Error('ledger_file_unverified');
 const db=new DatabaseSync(filename);
 db.exec('PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,status TEXT NOT NULL,payload TEXT NOT NULL); CREATE TABLE IF NOT EXISTS suppression(address TEXT PRIMARY KEY); CREATE TABLE IF NOT EXISTS control(name TEXT PRIMARY KEY,value TEXT NOT NULL)');
 const addr=n=>createHmac('sha256',key).update('address:'+n).digest('hex');
 function encrypt(id,obj){const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(Buffer.from(id));const bytes=Buffer.concat([cipher.update(JSON.stringify(obj)),cipher.final()]);return Buffer.concat([iv,cipher.getAuthTag(),bytes]).toString('base64');}
 function decrypt(id,payload){const b=Buffer.from(payload,'base64'),decipher=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));decipher.setAAD(Buffer.from(id));decipher.setAuthTag(b.subarray(12,28));return JSON.parse(Buffer.concat([decipher.update(b.subarray(28)),decipher.final()]).toString());}
 function transaction(fn){db.exec('BEGIN IMMEDIATE');try{const value=fn();db.exec('COMMIT');return value;}catch(e){db.exec('ROLLBACK');throw e;}}
 function get(id){if(!idOK(id))throw Error('invalid_id');const r=db.prepare('SELECT status,payload FROM jobs WHERE id=?').get(id);if(!r)return undefined;const data=decrypt(id,r.payload);if(data.status!==r.status)throw Error('ledger_integrity');return data;}
 function put(id,obj){db.prepare('INSERT INTO jobs VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status,payload=excluded.payload').run(id,obj.status,encrypt(id,obj));}
 function suppressed(parties){return !Array.isArray(parties)||parties.length<2||parties.some(p=>db.prepare('SELECT address FROM suppression WHERE address=?').get(addr(p)));}
 function paused(){return !!db.prepare("SELECT value FROM control WHERE name='pause'").get();}
 function pause(reason){db.prepare("INSERT INTO control VALUES('pause',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value").run(reason==='provider_uncertain'?'provider_uncertain':'manual_review');}
 function validJob(id,parties,state){const job=get(id);return job&&job.status===state&&JSON.stringify(job.recipients)===JSON.stringify(parties)&&!paused()&&!suppressed(parties)?job:null;}
 function claimDispatch(id,parties){return transaction(()=>{const job=validJob(id,parties,'queued');if(!job)return false;if(!Number.isFinite(Date.parse(job.consent?.recordedAt))||now()-Date.parse(job.consent.recordedAt)>86400000||now()-Date.parse(job.consent.recordedAt)<0){put(id,{...job,status:'manual_review'});return false;}
 // At most one worker may operate on this account at a time; a prior interruption requires review.
 if(db.prepare("SELECT id FROM jobs WHERE status IN ('creating','verifying','sending') LIMIT 1").get())return false;
 put(id,{...job,status:'creating'});return true;});}
 function claimIntroduction(id,parties){return transaction(()=>{const job=validJob(id,parties,'verifying');if(!job)return false;put(id,{...job,status:'sending'});return true;});}
 function patch(id,changes){return transaction(()=>{const job=get(id);if(!job)throw Error('job_missing');
 const allowed={creating:['verifying','manual_review'],verifying:['manual_review'],sending:['intro_accepted','manual_review']};
 if(!Object.hasOwn(allowed,job.status)||!allowed[job.status].includes(changes.status))throw Error('invalid_state_transition');
 put(id,{...job,...changes});});}
 return {get,isSuppressed:suppressed,isPaused:paused,pause,claimDispatch,claimIntroduction,patch,
 claim:(id,record,parties)=>transaction(()=>{if(!idOK(id)||get(id)||record.status!=='queued'||paused()||suppressed(parties)||JSON.stringify(record.recipients)!==JSON.stringify(parties))return false;put(id,record);return true;}),
 // Staff-recorded opt out, no outbound action. In-flight provider calls cannot be undone.
 suppress:phone=>transaction(()=>{if(!/^\+[1-9]\d{7,14}$/.test(phone))throw Error('invalid_number');db.prepare('INSERT OR IGNORE INTO suppression VALUES(?)').run(addr(phone));}),
 reviewQueued:id=>transaction(()=>{const job=get(id);if(job?.status==='queued')put(id,{...job,status:'manual_review'});}),
 next:()=>db.prepare("SELECT id FROM jobs WHERE status='queued' ORDER BY rowid LIMIT 1").get()?.id,
 recoverInterrupted:()=>transaction(()=>{const rows=db.prepare("SELECT id FROM jobs WHERE status IN ('creating','verifying','sending')").all();if(rows.length){pause('manual_review');for(const {id} of rows)put(id,{...get(id),status:'manual_review'});}return rows.length;}),
 close:()=>db.close()};
}

