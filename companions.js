'use strict';
const pets=[],animalCache=new Map();
// Canonical local space: +Z looks forward, paws at Y=0. Blend leg, head and tail motion by height.
async function loadCreature(key){
 if(!animalCache.has(key))animalCache.set(key,(async()=>{
  const data=await b64bufAsync(window.stockFiles[key]);
  const gltf=await new Promise((ok,no)=>new THREE.GLTFLoader().parse(data,'',ok,no));
  let mesh;gltf.scene.updateMatrixWorld(true);gltf.scene.traverse(o=>{if(o.isMesh&&!mesh)mesh=o});
  const geometry=mesh.geometry.clone();geometry.applyMatrix4(mesh.matrixWorld);
  geometry.rotateY(-Math.PI/2);geometry.computeBoundingBox();
  const box=geometry.boundingBox,c=box.getCenter(new THREE.Vector3()),dim=box.getSize(new THREE.Vector3());
  geometry.translate(-c.x,-box.min.y,-c.z);
  const factor=({duck:.87,pig:1.18,dog:.91,cat:.78,cow:1.5,sheep:1.28,chicken:.71})[key]/Math.max(dim.y,dim.z);
  geometry.scale(factor,factor,factor);
  const material=new THREE.MeshLambertMaterial({map:mesh.material.map,color:0xffffff,side:THREE.DoubleSide});
  if(material.map){material.map.encoding=THREE.sRGBEncoding;material.map.needsUpdate=true}
  return {geometry,material,h:dim.y*factor,l:dim.z*factor}
 })());
 const {geometry,material,h,l}=await animalCache.get(key);
 const m=new THREE.Mesh(geometry.clone(),material);m.castShadow=m.receiveShadow=true;
 const pos=m.geometry.attributes.position,base=pos.array.slice(),weights=new Float32Array(pos.count*4);
 const smooth=THREE.MathUtils.smoothstep;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i)/h,z=pos.getZ(i)/l;
  weights[i*4]=(1-smooth(y,.09,.36))*Math.sign(x||1)*(z>0?1:-1);
  weights[i*4+1]=smooth(z,.01,.225)*smooth(y,.22,.56);
  weights[i*4+2]=(1-smooth(z,-.41,-.28))*smooth(y,.22,.39);
  weights[i*4+3]=smooth(y,0,.37)
 }
 return {m,pos,base,weights,h,l,key}
}
function skinMotion(skin,time,walk,bite,sleep,happy=0){
 const {pos,base,weights,h,l,key}=skin;
 const step=Math.sin(time*9)*walk*(1-sleep),tail=Math.sin(time*(happy>.25?14:6))*(.055+happy*.095)*(1-sleep+happy*.68);
 const nod=bite*.64+sleep*.19+.04*Math.sin(time*2.7)+happy*.062*Math.cos(time*6);
 const cs=Math.cos(nod),sn=Math.sin(nod),breath=.015*Math.sin(time*3);
 for(let i=0;i<pos.count;i++){
  const j=i*3,k=i*4,x=base[j],y=base[j+1],z=base[j+2],leg=step*weights[k],head=weights[k+1];
  const a=y-h*.43,b=z-l*.04;
  const Y=y+(a*(cs-1)-b*sn)*head+Math.max(0,leg)*h*.085;
  const Z=z+(a*sn+b*(cs-1))*head+leg*l*.125;
  pos.setXYZ(i,x+weights[k+2]*l*tail+head*h*.034*Math.sin(time*2),
    Math.max(.002,Y*(1+breath)-sleep*h*.224*THREE.MathUtils.smoothstep(y/h,0,.31)),Z+sleep*Math.max(0,1-y/(h*.32))*l*(z>0?.18:-.09))
 }
 pos.needsUpdate=true
}
async function dressAnimal(a,i){
 try{
  const skin=await loadCreature(({0:'duck',2:'pig',1:'chicken',3:'cow',4:'sheep'})[i]);
  a.children.forEach(m=>m.visible=false);a.add(skin.m);a.userData.skin=skin
 }catch(e){console.error('Không tải được vật nuôi',i,e.message)}
}
function petDestination(p){
 for(let i=0;i<36;i++){
  const x=p.g.position.x+Math.random()*7-3.5,z=p.g.position.z+Math.random()*6-3;
  if(Math.abs(x)>7.95||z>3.45||z< -17.9)continue;
  if(Math.hypot(x-p.g.position.x,z-p.g.position.z)<1)continue;
  let clear=true;
  for(let j=1;j<=20;j++){
   const X=p.g.position.x+(x-p.g.position.x)*j/20,Z=p.g.position.z+(z-p.g.position.z)*j/20;
   if(!passable(X,Z)||floorAt(X,Z)>.1){clear=false;break}
  }
  if(clear)return new T.Vector3(x,.03,z)
 }
 return null
}
async function spawnPet(key,x,z){
 const skin=await loadCreature(key),g=new T.Group();g.add(skin.m);scene.add(g);g.position.set(x,.03,z);
 const el=document.createElement('span');el.className='petMood';document.body.append(el);
 const nap=key==='cat';
 pets.push({...facialPose(skin.m,skin.base,skin.h,skin.l,key),skin,g,el,key,nap,until:performance.now()/1000+(nap?25:3),sleep:+nap,happy:0})
}
function petTick(dt,t){
 for(const p of pets){
  const v=p.g.position;
  if(!passable(v.x,v.z)||floorAt(v.x,v.z)>.1){if(p===petting||p===waitingPet)cancelTrip();v.set(0,.03,2.9);p.goal=null}
  if(p!==petting&&p!==waitingPet&&t>p.until){
   p.nap=!p.nap;p.until=t+(p.nap?18:27);p.goal=null
  }
  if(p!==waitingPet&&!p.nap&&!p.goal&&t>(p.rest||0)){p.goal=petDestination(p);p.rest=t+1}
  const walk=p.goal?1:0;
  if(walk){
   const d=p.goal.clone().sub(v),a=Math.atan2(d.x,d.z)-p.g.rotation.y;
   p.g.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*7);
   const next=v.clone().addScaledVector(d.normalize(),dt*.74);
   if(!passable(next.x,next.z)||floorAt(next.x,next.z)>.1||v.distanceTo(p.goal)<.08){
    p.goal=null;p.rest=t+1.5
   }else v.copy(next)
  }
  p.sleep=T.MathUtils.damp(p.sleep,+p.nap,3.6,dt);
  const happy=p.joy.value=T.MathUtils.damp(p.joy.value,+(p===petting),5,dt);
  p.blink.value=T.MathUtils.smoothstep(p.sleep,.23,.7);
  if(p===petting||p===waitingPet){
   const a=Math.atan2(farmer.position.x-v.x,farmer.position.z-v.z)-p.g.rotation.y;
   p.g.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*6)
  }
  skinMotion(p.skin,t,walk,0,p.sleep,happy);
  p.g.rotation.z=p.sleep*.046+happy*.065*Math.sin(t*9);
  const emote=happy>.3?'💕':p.nap?'💤':walk?'':'♪';
  p.el.hidden=!emote||!!placement;
  if(p.el.textContent!==emote)p.el.textContent=emote;
  if(!p.el.hidden)project(p.el,v.x,p.skin.h*(1-.32*p.sleep)+.28+.055*Math.sin(t*3),v.z)
 }
}
let petting=null,waitingPet=null;
function endPat(){
 if(petting){
  const p=petting;p.nap=true;p.until=performance.now()/1000+3;p.goal=null;
  if(CH?.clips.pet_play)CH.clips.pet_play.a.paused=false;
  petting=null;until=0
 }
 waitingPet=null
}
function petAnimal(p){
 if(placement||gathering||airborne||cutting||!CH||petting===p)return;
 const {x,z}=p.g.position;
 const reach=CH.bones.Hips ? .79:1.045;
 const port=Array.from({length:12},(_,i)=>[x+reach*Math.sin(i*Math.PI/6),z+reach*Math.cos(i*Math.PI/6)])
 .filter(([a,b])=>passable(a,b)&&floorAt(a,b)<.12&&pathTo(a,b).length)
 .sort(([a,b],[c,d])=>Math.hypot(a-farmer.position.x,b-farmer.position.z)-Math.hypot(c-farmer.position.x,d-farmer.position.z))[0];
 if(!port)return note('Chưa có lối đến gần');
 travel(...port,()=>{
  if(waitingPet!==p)return;
  waitingPet=null;petting=p;p.goal=null;p.nap=true;p.patTime=0;
  farmer.rotation.y=Math.atan2(x-farmer.position.x,z-farmer.position.z);
  until=Infinity;idleTime=0;ping(740);note('♥ Đang vuốt ve · Di chuyển để dừng')
 },p.key==='cat'?'Vuốt mèo':'Vuốt cún');
 if(pending){waitingPet=p;p.goal=null}
}
function patLoop(dt){
 const p=petting;p.patTime+=dt;
 const track=CH.clips.pet_play;
 playBase(CH,'pet_play',.45,1);
 // Ease into the crouch, then stroke across the middle of the clip without standing up.
 const u=Math.min(p.patTime/.82,1),ease=u*u*(3-2*u);
 track.a.paused=true;track.a.time=track.dur*ease*(.49+.128*Math.sin(p.patTime*3.6))
}
function facialPose(m,base,h,l,key){
 const blink={value:0},joy={value:0},cat=key==='cat';
 const a=new Float32Array(base.length);
 for(let i=0;i<a.length;i+=3){a[i]=base[i]/h;a[i+1]=base[i+1]/h;a[i+2]=base[i+2]/l}
 m.geometry.setAttribute('restFace',new T.BufferAttribute(a,3));
 m.material.customProgramCacheKey=()=>key;
 m.material.onBeforeCompile=shader=>{
  shader.uniforms.lids=blink;shader.uniforms.joy=joy;
  shader.vertexShader='attribute vec3 restFace; varying vec3 facePt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfacePt=restFace;');
  shader.fragmentShader='varying vec3 facePt;uniform float lids,joy;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   if(facePt.z>.31){
    vec2 e=vec2(abs(facePt.x),facePt.y)-vec2(${cat?'.145,.644':'.137,.614'});
    float area=1.-smoothstep(.076,.099,length(e));
    vec3 fur=mix(vec3(.99,.844,.644),${cat?'vec3(.42,.32,.31)':'vec3(.97,.398,.082)'},smoothstep(-.095,.025,e.y+.21*e.x));
    float line=abs(e.y+(.012-3.8*e.x*e.x)*(1.-2.*joy));
    float lid=(1.-smoothstep(.006,.014,line))*(1.-smoothstep(.042,.061,abs(e.x)));
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(fur,vec3(.034,.012,.008),lid),area*lids);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.21,.19),joy*.68*(1.-smoothstep(.016,.064,length((e-vec2(.04,-.071))*vec2(1.,1.62)))));
   }`)
 };
 return {blink,joy}
}

