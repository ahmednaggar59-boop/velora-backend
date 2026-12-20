// Offline restore preparation only. Never writes to a database.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pipeline}=require('node:stream/promises');
async function main(){
 const input=process.argv[2],output=process.argv[3],pass=process.env.BACKUP_PASSWORD;
 if(!input||!output||!pass)throw Error('Usage: node scripts/decrypt-backup.js <encrypted-file> <new-archive-file>; set BACKUP_PASSWORD locally.');
 const size=fs.statSync(input).size;if(size<=53)throw Error('Invalid encrypted backup.');
 const fd=fs.openSync(input,'r'),head=Buffer.alloc(37),tag=Buffer.alloc(16);
 try{fs.readSync(fd,head,0,37,0);fs.readSync(fd,tag,0,16,size-16)}finally{fs.closeSync(fd)}
 if(head.subarray(0,9).toString()!=='QXBACKUP1')throw Error('Invalid backup format.');
 const key=crypto.scryptSync(pass,head.subarray(9,25),32,{N:16384});
 const decipher=crypto.createDecipheriv('aes-256-gcm',key,head.subarray(25,37));decipher.setAuthTag(tag);
 const fdOut=fs.openSync(output,'wx',0o600);
 try{await pipeline(fs.createReadStream(input,{start:37,end:size-17}),decipher,fs.createWriteStream(output,{fd:fdOut}));console.log('Archive verified and decrypted. Test restoration into a SEPARATE database.')}
 catch(e){try{fs.unlinkSync(output)}catch{}throw e}finally{key.fill(0)}
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
