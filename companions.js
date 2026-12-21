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
  const factor=({dog:.91,cat:.78,cow:1.5,sheep:1.28,chicken:.71})[key]/Math.max(dim.y,dim.z);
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
 const step=Math.sin(time*9)*walk,tail=Math.sin(time*(happy?14:6))*(.055+happy*.095)*(1-sleep);
 const nod=bite*.64+sleep*.25+.04*Math.sin(time*2.7)+happy*.1*Math.cos(time*6);
 const cs=Math.cos(nod),sn=Math.sin(nod),breath=.015*Math.sin(time*3);
 for(let i=0;i<pos.count;i++){
  const j=i*3,k=i*4,x=base[j],y=base[j+1],z=base[j+2],leg=step*weights[k],head=weights[k+1];
  const a=y-h*.43,b=z-l*.04;
  const Y=y+(a*(cs-1)-b*sn)*head+Math.max(0,leg)*h*.085;
  const Z=z+(a*sn+b*(cs-1))*head+leg*l*.125;
  pos.setXYZ(i,x+weights[k+2]*l*tail+head*h*.034*Math.sin(time*2),
    Math.max(.002,Y*(1+breath)-sleep*h*.165*weights[k+3]),Z+sleep*weights[k]*l*.035)
 }
 pos.needsUpdate=true
}
async function dressAnimal(a,i){
 try{
  const skin=await loadCreature(({1:'chicken',3:'cow',4:'sheep'})[i]);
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
 pets.push({skin,g,el,key,nap,until:performance.now()/1000+(nap?25:3),sleep:+nap,happy:0})
}
function petTick(dt,t){
 for(const p of pets){
  const v=p.g.position;
  if(!passable(v.x,v.z)||floorAt(v.x,v.z)>.1){v.set(0,.03,2.9);p.goal=null}
  if(t>p.until){
   p.nap=!p.nap;p.until=t+(p.nap?18:27);p.goal=null
  }
  if(!p.nap&&!p.goal&&t>(p.rest||0)){p.goal=petDestination(p);p.rest=t+1}
  const walk=p.goal?1:0;
  if(walk){
   const d=p.goal.clone().sub(v),a=Math.atan2(d.x,d.z)-p.g.rotation.y;
   p.g.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*7);
   const next=v.clone().addScaledVector(d.normalize(),dt*.74);
   if(!passable(next.x,next.z)||floorAt(next.x,next.z)>.1||v.distanceTo(p.goal)<.08){
    p.goal=null;p.rest=t+1.5
   }else v.copy(next)
  }
  p.sleep=T.MathUtils.damp(p.sleep,+p.nap,5,dt);
  const happy=+(p.happy>t);
  skinMotion(p.skin,t,walk,0,p.sleep,happy);
  p.g.rotation.z=p.sleep*.075+happy*.065*Math.sin(t*9);
  const emote=happy?'💕':p.nap?'💤':walk?'':'♪';
  p.el.hidden=!emote||!!placement;
  if(p.el.textContent!==emote)p.el.textContent=emote;
  if(!p.el.hidden)project(p.el,v.x,p.skin.h*(1-.3*p.sleep)+.28+.055*Math.sin(t*3),v.z)
 }
}
function petAnimal(p){
 if(placement||gathering)return;
 if(!p.nap){p.happy=performance.now()/1000+2;return note('Chờ bé ngủ rồi chạm để vuốt ve')}
 const {x,z}=p.g.position;
 const port=[[0,.76],[.76,0],[-.76,0],[0,-.76]].map(([a,b])=>[x+a,z+b]).find(([a,b])=>passable(a,b)&&pathTo(a,b).length);
 if(!port)return note('Chưa có lối đến gần');
 p.until=Math.max(p.until,performance.now()/1000+14);
 travel(...port,()=>{
  p.nap=true;p.goal=null;p.until=performance.now()/1000+5;perform('pet_play',x,z);p.happy=performance.now()/1000+3;ping(740);note(p.key==='cat'?'Mèo kêu rừ rừ ♥':'Cún vẫy đuôi ♥')
 },p.key==='cat'?'Vuốt mèo':'Vuốt cún')
}

