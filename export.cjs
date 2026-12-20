// Run with Node from any directory. The exported HTML needs no server.
const fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
.replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>{
 const code=(file==='actor.js'?['female_anim','male_anim','unknown'].map(n=>read('models/Island_'+n+'.js')).join('\n')+'\n':'')+read(file);
 return '<script>\n'+code.replace(/<\/script/ig,'<\\/script')+'\n</script>'
});
fs.writeFileSync(path.join(__dirname,'Little-Garden-Play.html'),html);

