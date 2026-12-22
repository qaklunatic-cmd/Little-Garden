'use strict';
function makeWinter(){
 const depth={value:0},density={value:0};
 const powder=new T.MeshLambertMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 powder.onBeforeCompile=sh=>{
  sh.uniforms.depthSnow=depth;
  sh.vertexShader='varying vec2 snowXZ;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n snowXZ=(instanceMatrix*vec4(position,1.)).xz;');
  sh.fragmentShader='varying vec2 snowXZ; uniform float depthSnow;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
   vec2 p=snowXZ;
   float n=.12*sin(p.x*1.7+sin(p.y*2.))+.10*cos(p.y*2.4+p.x)+.046*sin(p.y*7.+p.x*5.)+.026*cos(p.x*19.-p.y*14.);
   float cover=smoothstep(.01,.62,depthSnow+n);
   diffuseColor=vec4(mix(vec3(.58,.78,.93),vec3(1.),.58+n),cover*.96);
   if(diffuseColor.a<.02)discard;
  `)
 };
 const sheet=new T.InstancedMesh(new T.PlaneGeometry(.751,.751),powder,6600);
 sheet.receiveShadow=true;sheet.frustumCulled=false;sheet.renderOrder=1;scene.add(sheet);
 const obj=new T.Object3D();
 let surface=null;
 function fill(){
  let n=0;
  obj.rotation.set(-Math.PI/2,0,0);obj.scale.setScalar(1);
  for(let i=-36;i<=36;i++)for(let j=-46;j<=32;j++){
   const x=i*.75,z=j*.75,k=terrainAt(x,z);
   if(k==='water'||k==='bridge')continue;
   obj.position.set(x,k==='hill'?.36:.044,z);obj.updateMatrix();sheet.setMatrixAt(n++,obj.matrix)
  }
  sheet.count=n;sheet.instanceMatrix.needsUpdate=true;surface=surfaceKey
 }
 const oldGrass=grassMat.onBeforeCompile;
 grassMat.onBeforeCompile=sh=>{
  oldGrass(sh);sh.uniforms.depthSnow=depth;
  sh.fragmentShader='uniform float depthSnow;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.84,.93),depthSnow*.92);')
 };
 const tracks=new T.InstancedMesh(new T.CircleGeometry(.5,12),new T.MeshBasicMaterial({color:0x6285aa,transparent:true,opacity:.68,depthWrite:false}),192);
 tracks.count=0;tracks.renderOrder=2;tracks.frustumCulled=false;scene.add(tracks);
 const trail=[],last=new T.Vector3();let side=1,elapsed=0;
 function walk(dt,moving){
  const p=farmer.position;
  if(depth.value<.16||indoors||placement){trail.length=0;tracks.count=0;last.copy(p);return}
  const dist=Math.hypot(p.x-last.x,p.z-last.z);
  if(!moving||airborne||dist>1)last.copy(p);
  else if(dist>.34){
   const yaw=Math.atan2(p.x-last.x,p.z-last.z),x=p.x+.099*side*Math.cos(yaw),z=p.z-.099*side*Math.sin(yaw);
   if(floorAt(x,z)===.026&&!['bridge','water'].includes(terrainAt(x,z))){
    trail.push({x,z,yaw:yaw+side*.09,life:1});if(trail.length>96)trail.shift();side*=-1
   }
   last.copy(p)
  }
  let count=0;
  for(const a of trail){
   a.life-=dt*(.042+.10*density.value);
   if(a.life<=0)continue;
   for(const offset of [-.07,.04]){
    const scale=Math.min(1,a.life*3)*(offset<0?.76:1);
    obj.position.set(a.x+Math.sin(a.yaw)*offset,.052,a.z+Math.cos(a.yaw)*offset);
    obj.rotation.set(-Math.PI/2,a.yaw,0,'YXZ');obj.scale.set(.13*scale,.16*scale,1);obj.updateMatrix();tracks.setMatrixAt(count++,obj.matrix)
   }
  }
  while(trail[0]?.life<=0)trail.shift();
  tracks.count=count;if(count)tracks.instanceMatrix.needsUpdate=true
 }
 const friend=new T.Group();scene.add(friend);friend.visible=false;
 const ice=0xf5fcff,coal=0x382e3e,berry=0xc12c40;
 round(ice,0,.4,0,.97,.91,.97);round(ice,0,1.04,0,.72,.71,.72);
 disk(berry,0,.773,0,.81,.145,.81);box(berry,.19,.62,.388,.147,.36,.082,0,0,.2);
 for(const a of [-1,1]){
  round(coal,a*.127,1.088,.317,.072,.086,.072);
  disk(wood,a*.535,.646,0,.047,.59,.047,0,0,-a*.97);
  disk(wood,a*.672,.815,0,.038,.22,.038,0,0,-a*.18)
 }
 for(let j=-2;j<=2;j++)round(coal,j*.057,.918+.011*j*j,.327,.032,.032,.032);
 for(let j=0;j<3;j++)round(coal,0,.24+j*.165,.472-Math.abs(j-1)*.032,.073,.073,.073);
 shape(cone,0xff8133,0,1,.466,.135,.31,.135,0,Math.PI/2);
 disk(0x185958,0,1.445,0,.58,.295,.58);disk(berry,0,1.31,0,.68,.126,.68);round(ice,0,1.65,0,.21,.21,.21);
 flush(friend);
 const ballFx=new T.Mesh(new T.SphereGeometry(.125,14,12),new T.MeshLambertMaterial({color:ice}));
 ballFx.visible=false;scene.add(ballFx);
 const dust=new T.InstancedMesh(ballFx.geometry,ballFx.material,26);dust.visible=false;scene.add(dust);
 let shot=null,born=0;
 function menu(){
  if(indoors||visiting||placement||cutting||fieldJob||sitting||gathering)return note('Dừng thao tác trước khi chơi tuyết');
  show('❄ Chơi tuyết','<p>'+ (density.value>.62?'Tuyết đang rơi dày':s.weather==='snow'?'Tuyết đang rơi':'Tuyết đang tan')+' · Độ phủ '+Math.round(depth.value*100)+'%</p><p>Quay mặt về phía muốn chơi. Để đắp người tuyết, đứng trước một khoảng đất trống.</p><div class="jump"><button class="primary" onclick="winter.play(0)">Ném bóng tuyết</button><button onclick="winter.play(1)">'+(friend.visible?'Đắp lại':'Đắp người tuyết')+'</button>'+(friend.visible?'<button onclick="winter.play(2)">Dỡ người tuyết</button>':'')+'</div>')
 }
 function play(kind){
  modal.close();
  if(indoors||visiting||placement||depth.value<.16)return note('Chờ tuyết phủ dày hơn một chút');
  const p=farmer.position,a=farmer.rotation.y,dx=Math.sin(a),dz=Math.cos(a);
  if(kind===2){friend.visible=false;return}
  if(kind){
   const x=p.x+dx*1.23,z=p.z+dz*1.23;
   for(let i=0;i<9;i++){
    const X=x+(i===8?0:.5*Math.sin(i*Math.PI/4)),Z=z+(i===8?0:.5*Math.cos(i*Math.PI/4));
    if(!passable(X,Z)||floorAt(X,Z)!==.026||Z>9.3)return note('Cần khoảng đất trống phía trước')
   }
   friend.position.set(x,.04,z);friend.rotation.y=a+Math.PI;friend.visible=true;born=elapsed;
   perform('pickup',x,z);ping(710)
  }else if(!shot){
   shot={x:p.x,z:p.z,y:p.y+.94,dx,dz,t:0};perform('feed',p.x+dx,p.z+dz);ping(480)
  }
 }
 function tick(dt,now,moving){
  elapsed+=dt;
  const snow=s.weather==='snow',phase=(s.nextWeather-Date.now())*.001;
  density.value=snow?.28+.72*T.MathUtils.smoothstep(Math.sin(phase*.119)+.29*Math.cos(phase*.235),-.35,.66):0;
  flakeGeo.setDrawRange(0,Math.round(8500*density.value));
  depth.value=clamp(depth.value+dt*(snow?.021+.072*density.value:wetNow()?-.08:-.018),0,1);
  sheet.visible=depth.value>.015&&!placement;
  if(sheet.visible&&surface!==surfaceKey)fill();
  $('snowPlay').hidden=visiting||depth.value<.16;
  walk(dt,moving);
  if(depth.value<.12)friend.visible=false;
  if(friend.visible)friend.scale.setScalar(Math.min(1,(elapsed-born)*1.7,depth.value*3));
  if(!shot)return;
  const b=shot,t=b.t+=dt,u=Math.min(1,t/.83);
  ballFx.visible=u<1;dust.visible=u===1;
  ballFx.position.set(b.x+b.dx*(.39+u*3.9),.12+b.y*(1-u)+5.8*u*(1-u),b.z+b.dz*(.39+u*3.9));
  if(u===1){
   const v=(t-.83)/.52;
   for(let j=0;j<26;j++){
    const h=.45+(j%5)*.12;
    obj.position.copy(ballFx.position);obj.position.x+=Math.sin(j*2.4)*v*h;obj.position.z+=Math.cos(j*2.4)*v*h;
    obj.position.y+=2.65*h*v*(1-v);obj.scale.setScalar(.58*Math.max(0,1-v));obj.updateMatrix();dust.setMatrixAt(j,obj.matrix)
   }
   dust.instanceMatrix.needsUpdate=true;
   if(v>=1){shot=null;dust.visible=false}
  }
 }
 return {tick,menu,play,depth,density,friend,tracks,sheet,ballFx,dust}
}

