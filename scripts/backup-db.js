/*
 * Manual MongoDB backup. Run on your own computer, never expose as an HTTP route.
 * Requires MongoDB Database Tools (mongodump), existing MONGODB_URI and BACKUP_PASSWORD.
 * The encrypted output is stored outside the project. Keep the password separately.
 */
require('dotenv').config();
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {spawn}=require('node:child_process');
const {pipeline}=require('node:stream/promises');
async function main(){
 const uri=process.env.MONGODB_URI,pass=process.env.BACKUP_PASSWORD;
 if(!uri||!pass||pass.length<12)throw Error('Set MONGODB_URI and BACKUP_PASSWORD (12+ characters) locally.');
 const base=path.join(os.homedir(),'QORIX-backups');fs.mkdirSync(base,{recursive:true,mode:0o700});
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'qorix-dump-'));
 const config=path.join(temp,'mongodump.yml');
 const output=path.join(base,'qorix-'+new Date().toISOString().replace(/[:.]/g,'-')+'.archive.gz.enc');
 const salt=crypto.randomBytes(16),iv=crypto.randomBytes(12),key=crypto.scryptSync(pass,salt,32,{N:16384});
 let child,stream;
 try{
  // YAML supports JSON quoted strings; credentials do not enter command history or command arguments.
  fs.writeFileSync(config,'uri: '+JSON.stringify(uri)+'\n',{mode:0o600});
  stream=fs.createWriteStream(output,{flags:'wx',mode:0o600});
  stream.write(Buffer.concat([Buffer.from('QXBACKUP1'),salt,iv]));
  const cipher=crypto.createCipheriv('aes-256-gcm',key,iv);
  child=spawn('mongodump',['--config',config,'--archive','--gzip'],{stdio:['ignore','pipe','ignore']});
  const finished=new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',code=>code===0?resolve():reject(Error('mongodump failed; verify tools, access and database URI.')))});
  await Promise.all([pipeline(child.stdout,cipher,stream,{end:false}),finished]);
  await new Promise((resolve,reject)=>{stream.once('error',reject);stream.end(cipher.getAuthTag(),resolve)});
  console.log('Encrypted backup saved:',output);
 }catch(e){child?.kill();stream?.destroy();try{fs.unlinkSync(output)}catch{}throw e}
 finally{key.fill(0);fs.rmSync(temp,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
