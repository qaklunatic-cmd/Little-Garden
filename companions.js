'use strict';
const pets=[],animalCache=new Map();
// A separate scene per actor keeps bone transforms and clip clocks independent.
async function loadCreature(key){
 if(!animalCache.has(key))animalCache.set(key,b64bufAsync(window.stockFiles[key]));
 const bytes=await animalCache.get(key);
 const {scene:rig,animations}=await new Promise((ok,no)=>new THREE.GLTFLoader().parse(bytes,'',ok,no));
 let mesh;rig.traverse(o=>{if(o.isSkinnedMesh)mesh=o});
 if(!mesh)throw Error('Missing rig: '+key);
 const geometry=mesh.geometry;
 geometry.computeBoundingBox();
 const dim=geometry.boundingBox.getSize(new THREE.Vector3());
 const factor=({duck:.87,pig:1.18,dog:.91,cat:.78,cow:1.5,sheep:1.28,chicken:.71})[key]/Math.max(dim.y,dim.x);
 const m=new THREE.Group();m.rotation.y=-Math.PI/2;m.scale.setScalar(factor);m.add(rig);
 mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
 mesh.material=new THREE.MeshLambertMaterial({map:mesh.material.map,side:THREE.DoubleSide});
 mesh.material.skinning=true;
 const mixer=new THREE.AnimationMixer(rig),actions={};
 for(const clip of animations){
  const a=actions[clip.name]=mixer.clipAction(clip);
  if(['rest','wake','jump'].includes(clip.name)){a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true}
 }
 // Keep the resting body and legs in place while the happy head and tail play.
 if(key==='dog'||key==='cat'){
  const happy=animations.find(c=>c.name==='happy');
  const tracks=happy.tracks.filter(t=>/Head|Tail/.test(t.name));
  if(tracks.length)actions.pat=mixer.clipAction(new THREE.AnimationClip('pat',happy.duration,tracks));
 }
 m.updateMatrixWorld(true);
 const base=geometry.attributes.position.array.slice();
 for(let j=0;j<base.length;j+=3){
  const x=base[j];base[j]=-base[j+2]*factor;base[j+1]*=factor;base[j+2]=x*factor
 }
 return {m,mesh,base,h:dim.y*factor,l:dim.x*factor,key,mixer,actions}
}
function playAnimal(skin,next,dt,joy=0){
 const {actions,mixer}=skin;
 if(!actions[next])next='idle';
 if(next!==skin.state){
  const a=actions[next];a.reset().play();
  if(!skin.state)a.weight=1;else a.weight=0;
  skin.state=next
 }
 for(const [name,a] of Object.entries(actions)){
  if(!a.isScheduled()||name==='pat')continue;
  const goal=+(name===next);
  a.weight=THREE.MathUtils.damp(a.weight,goal,9,dt);
  if(!goal&&a.weight<.001)a.stop()
 }
 if(actions.pat&&joy>.001){
  const a=actions.pat;if(!a.isScheduled())a.reset().play();
  a.weight=joy*1.8
 }else if(actions.pat?.isScheduled())actions.pat.stop()
 mixer.update(dt)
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
 pets.push({...facialPose(skin.mesh,skin.base,skin.h,skin.l,key),skin,g,el,key,nap,until:performance.now()/1000+(nap?19:28),sleep:+nap,happy:0})
}
function petTick(dt,t){
 for(const p of pets){
  const v=p.g.position;
  if(!passable(v.x,v.z)||floorAt(v.x,v.z)>.1){if(p===petting||p===waitingPet)cancelTrip();v.set(0,.03,2.9);p.goal=null}
  if(p!==petting&&p!==waitingPet&&t>p.until){
   p.nap=!p.nap;p.until=t+(p.nap?15:25);p.goal=null;p.rest=t+(p.nap?0:1.6);p.modeTime=0
  }
  if(p!==waitingPet&&!p.nap&&!p.goal&&t>(p.rest||0)){p.goal=petDestination(p);p.rest=t+1;p.run=(p.trips=(p.trips||0)+1)%2===0;p.hop=p.run&&p.goal?.distanceTo(v)>1.5?-.32:null;p.speed=0}
  const walk=p.goal?1:0;
  if(walk){
   const d=p.goal.clone().sub(v),a=Math.atan2(d.x,d.z)-p.g.rotation.y;
   p.g.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*7);
   p.speed=T.MathUtils.damp(p.speed,Math.min(p.run?1.62:.74,d.length()*4)*Math.max(.12,Math.cos(a)),9,dt);const step=Math.min(d.length(),dt*p.speed);const next=v.clone().addScaledVector(d.normalize(),step);
   if(!passable(next.x,next.z)||floorAt(next.x,next.z)>.1||v.distanceTo(p.goal)<.08){
    p.goal=null;p.rest=t+1.5
   }else v.copy(next)
  }
  p.sleep=T.MathUtils.damp(p.sleep,+p.nap,3.6,dt);
  const happy=p.joy.value=T.MathUtils.damp(p.joy.value,+(p===petting),5,dt);
  p.blink.value=T.MathUtils.smoothstep(p.sleep,.40,.95);
  if(p===petting||p===waitingPet){
   const a=Math.atan2(farmer.position.x-v.x,farmer.position.z-v.z)-p.g.rotation.y;
   p.g.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*6)
  }
  p.modeTime=(p.modeTime||0)+dt;
  if(p.wasNap!==p.nap){p.waking=p.wasNap===true&&!p.nap;p.modeTime=0;p.wasNap=p.nap}
  if(p.hop!=null){p.hop+=dt;if(p.hop>=.72||!walk)p.hop=null}
  const clip=p.nap?(p.modeTime<1.9?'rest':p.modeTime<5?'relax':'sleep'):walk?(p.hop!=null&&p.hop>=0?'jump':p.run?'run':'walk'):p.waking&&p.modeTime<1.45&&p.rest>t?'wake':p.trips&&p.trips%4===0&&p.rest>t?'happy':'idle';
  playAnimal(p.skin,clip,dt,p===petting?happy:clip==='idle'&&p.trips%4===0?.6:0);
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


