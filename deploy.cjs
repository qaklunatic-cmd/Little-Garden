// Only allow the Little Garden site and runtime assets. Never deploy database rules here.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
process.chdir(__dirname);
const site='little-garden-fc90e',project='little-island-fc90e';
const config=JSON.parse(fs.readFileSync('firebase.json','utf8').replace(/^\uFEFF/,''));
if(config.hosting.site!==site)throw Error('Unexpected hosting site');
const page=fs.readFileSync('index.html','utf8');
const files=['index.html','style.css',...Array.from(page.matchAll(/<script src="([^"]+)"/g),m=>m[1]),
 'models/Island_female_anim.js','models/Island_male_anim.js','models/Island_unknown.js',
 'vendor/FIREBASE-LICENSE.txt','vendor/THREE-LICENSE.txt'];
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'little-garden-build-'));
try{
for(const f of files){
 if(!/^(?:(?:models|vendor)\/)?[\w.-]+\.(?:js|html|css|txt)$/.test(f))throw Error('Unexpected asset '+f);
 if(f.endsWith('.js'))execFileSync(process.execPath,['--check',f],{stdio:'inherit'});
 const dest=path.join(folder,'public',f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(f,dest);
}
fs.writeFileSync(path.join(folder,'firebase.json'),JSON.stringify({hosting:{site,public:'public',headers:config.hosting.headers}}));
require('./export.cjs');
console.log('Built Little-Garden-Play.html and '+files.length+' public assets.');
if(!process.argv.includes('--check')){
 const options={cwd:folder,stdio:'inherit'};
 if(process.platform==='win32')execFileSync('cmd.exe',['/d','/c','firebase.cmd deploy --only hosting --project little-island-fc90e --non-interactive'],options);
 else execFileSync('firebase',['deploy','--only','hosting','--project',project,'--non-interactive'],options);
}


}finally{
 // This directory was created by this run, outside the user's game directory.
 if(path.dirname(folder)===path.resolve(os.tmpdir())&&path.basename(folder).startsWith('little-garden-build-')){
  fs.rmSync(folder,{recursive:true,force:true})
 }
}
