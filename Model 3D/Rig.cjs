const fs=require('fs'),path=require('path');
const smooth=(a,b,x)=>{let t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
for(const name of ['dog','cat','pig','cow','sheep','duck','chicken']){
 const file=path.join(__dirname,name+'.glb'),b=fs.readFileSync(file),len=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+len));
 if(j.animations?.length)continue;
 const bin=b.subarray(28+len),parts=[bin];let size=bin.length;
 function add(values,n,byte=false){
  const data=Buffer.from((byte?new Uint8Array(values):new Float32Array(values)).buffer);
  const a={bufferView:j.bufferViews.length,componentType:byte?5121:5126,count:values.length/n,type:({1:'SCALAR',3:'VEC3',4:'VEC4',16:'MAT4'})[n]};
  if(n===1){a.min=[0];a.max=[Math.fround(values.at(-1))]}
  j.bufferViews.push({buffer:0,byteOffset:size,byteLength:data.length});parts.push(data);size+=data.length;
  return j.accessors.push(a)-1
 }
 const attr=j.meshes[0].primitives[0].attributes,a=j.accessors[attr.POSITION],v=j.bufferViews[a.bufferView],h=a.max[1],l=a.max[0]-a.min[0];
 const pivots=[[0,0,0],[.07*l,.42*h,0],[-.32*l,.38*h,0],...[1,-1].flatMap(x=>[1,-1].map(z=>[x*l*.21,h*.28,z*.14]))];
 const names=['Body','Head','Tail','Fore_L','Fore_R','Hind_L','Hind_R'],weights=[],joints=[],bind=[];
 for(let i=0;i<a.count;i++){
  const [x,y,z]=[0,1,2].map(k=>bin.readFloatLE((v.byteOffset||0)+(a.byteOffset||0)+(v.byteStride||12)*i+4*k));
  const f=smooth(-.075,.075,x/l),s=smooth(-.05,.05,z),g=1-smooth(.09,.39,y/h);
  const head=smooth(.015,.235,x/l)*smooth(.22,.57,y/h),tail=(1-smooth(-.42,-.27,x/l))*smooth(.22,.42,y/h);
  const w=[(1-g)*(1-head-tail),head*(1-g),tail*(1-g),g*f*s,g*f*(1-s),g*(1-f)*s,g*(1-f)*(1-s)];
  const top=w.map((q,k)=>[q,k]).sort((a,b)=>b[0]-a[0]).slice(0,4),sum=top.reduce((s,t)=>s+t[0],0);
  for(const [q,k] of top){joints.push(k);weights.push(q/sum)}
 }
 attr.JOINTS_0=add(joints,4,true);attr.WEIGHTS_0=add(weights,4);
 j.nodes[0].skin=0;j.nodes[0].name=name;j.scenes[0].nodes.push(1);
 pivots.forEach(([x,y,z],i)=>{
  j.nodes.push({name:names[i],translation:[x,y,z],...(i?{}:{children:[2,3,4,5,6,7]})});
  bind.push(1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1)
 });
 j.skins=[{name:name+'_Rig',inverseBindMatrices:add(bind,16),joints:[1,2,3,4,5,6,7],skeleton:1}];
 j.animations=[];
 for(const [clip,dur] of Object.entries({idle:3.2,walk:1,run:.62,rest:2,relax:4,happy:1.5,eat:2.1,sleep:4,wake:1.5,...(['cat','dog'].includes(name)?{jump:.72}:{}),...(name==='duck'?{swim:2}:{})})){
  const frames=Array.from({length:33},(_,i)=>i/32),input=add(frames.map(u=>u*dur),1);
  const anim={name:clip,samplers:[],channels:[]};
  const jump=clip==='jump',run=clip==='run',walk=run||clip==='walk',joy=clip==='happy',eat=clip==='eat',swim=clip==='swim';
  pivots.forEach(([x,y,z],i)=>{
   const xyz=[],rot=[];
   for(const u of frames){
    const t=u*Math.PI*2,d=clip==='rest'?smooth(.04,.95,u):clip==='wake'?1-smooth(.05,.96,u):+['relax','sleep'].includes(clip);
    const flight=jump?Math.max(0,1-((u-.5)/.38)**2):0;
    const stride=Math.sin(t+(run?(i>=5?Math.PI:0)+.43*(i%2):[3,6].includes(i)?Math.PI:0));
    if(!i)xyz.push(0,h*(.39*flight-.193*d+(joy?.085:walk?run?.061:.028:.009)*(1-Math.cos((joy?3:walk?2:1)*t))),0);
    else if(i<3)xyz.push(x,y,z);
    else xyz.push(x+d*l*(i<5?.05:-.025),y+h*(.09*flight+.11*d+(walk?.092*Math.max(0,stride):swim?.04*stride:0)),z);
    const angle=i===0?(jump?.14*Math.sin(t):walk?.038*Math.sin(t*2):joy?.065*Math.sin(3*t):-.045*d):
    i===1?-.24*d+(eat?-.52*(1-Math.cos(t*3))*.5:joy?.165*Math.sin(3*t):clip==='relax'?.11*Math.sin(t):.042*Math.sin(t)):
    i===2?(joy?.62:walk?.32:.165)*(1-.75*d)*Math.sin((joy?5:walk?2:1)*t):
    (jump?flight*(i<5?-.6:.61):walk?(run?.62:.405)*stride:swim?.4*stride:0)+d*(i<5?.87:-.78);
    const s=Math.sin(angle/2),c=Math.cos(angle/2);
    rot.push(0,i===2?s:0,i===2?0:s,c)
   }
   for(const [path,out,n] of [['translation',xyz,3],['rotation',rot,4]]){
    anim.channels.push({sampler:anim.samplers.length,target:{node:i+1,path}});
    anim.samplers.push({input,output:add(out,n),interpolation:'LINEAR'})
   }
  });
  j.animations.push(anim)
 }
 j.buffers[0].byteLength=size;
 let json=Buffer.from(JSON.stringify(j));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
 const header=Buffer.from(b.subarray(0,20)),chunk=Buffer.from(b.subarray(20+len,28+len));
 header.writeUInt32LE(28+json.length+size,8);header.writeUInt32LE(json.length,12);chunk.writeUInt32LE(size,0);
 const result=Buffer.concat([header,json,chunk,...parts]);fs.writeFileSync(file,result);
 fs.writeFileSync(path.resolve(__dirname,'../models/'+name+'.js'),"window.stockFiles=window.stockFiles||{};window.stockFiles."+name+"='"+result.toString('base64')+"';");
}
