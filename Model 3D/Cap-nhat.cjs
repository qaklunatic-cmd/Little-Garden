const fs=require('node:fs'),path=require('node:path');
const src=path.resolve(__dirname,'../models'),rows=[];
for(const f of fs.readdirSync(src).filter(n=>n.endsWith('.js'))){
 const m=fs.readFileSync(path.join(src,f),'utf8').match(/['"](Z2xURg[A-Za-z0-9+/=]+)['"]/);
 if(!m){if(f!=='noel.js')console.warn('Kiểm tra định dạng:',f);continue}
 const b=Buffer.from(m[1],'base64'),n=f.slice(0,-3)+'.glb';
 if(b.toString('ascii',0,4)!=='glTF'||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length)throw Error(f);
 const j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
 if(!j.meshes.length)throw Error(n);
 fs.writeFileSync(path.join(__dirname,n),b);
 rows.push('| ['+n+']('+n+') | '+j.meshes.length+' | '+(j.animations?.length||0)+' |')
}
fs.copyFileSync(path.join(src,'noel.js'),path.join(__dirname,'noel.js'));
fs.writeFileSync(path.join(__dirname,'Danh-sach.md'),['# Model Little Garden','','| GLB | Mesh | Clip trong tệp |','|---|---:|---:|',...rows,'','[Thông Noel](noel.js) dùng dữ liệu XMAS_HQ, dựng bởi xmasBuild trong world.js.',''].join('\n'));
console.log(rows.join('\n'))
