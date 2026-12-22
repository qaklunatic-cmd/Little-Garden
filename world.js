'use strict';
let indoors=false;
const T=THREE, canvas=$('garden'),r=new T.WebGLRenderer({canvas,antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(52,innerWidth/innerHeight,.08,130);
r.outputEncoding=T.sRGBEncoding;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
const light=new T.DirectionalLight(0xffe6c8,1.01);
light.shadow.radius=3.55;light.position.set(-7.7,12,3.8);light.castShadow=true;light.shadow.mapSize.set(2048,2048);
Object.assign(light.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.5,far:38});light.shadow.normalBias=.025;light.shadow.bias=-.00015;
const hemi=new T.HemisphereLight(0xe6f2ff,0xe7baa1,.65);scene.add(light,hemi);
cam.position.set(2,18,17);cam.lookAt(0,0,-.45);cam.updateMatrixWorld();
const cube=new T.BoxGeometry(), peb=new T.DodecahedronGeometry(.5,0),disc=new T.CylinderGeometry(.5,.5,1,20),leaf=new T.IcosahedronGeometry(.5,1);
const batches=new Map(),tmp=new T.Object3D();
let rand=928;
function R(){rand=rand*16807%2147483647;return rand/2147483647}
function shape(g,c,x,y,z,a,b,d,angle=0,tilt=0,spin=0){
 if(!batches.has(g))batches.set(g,[]);
 tmp.position.set(x,y,z);tmp.scale.set(a,b,d);tmp.rotation.set(tilt,angle,spin,'YXZ');tmp.updateMatrix();
 batches.get(g).push([tmp.matrix.clone(),new T.Color(c).convertSRGBToLinear()])
}
const box=(...a)=>shape(cube,...a),ball=(...a)=>shape(peb,...a),round=(...a)=>shape(leaf,...a),disk=(...a)=>shape(disc,...a);
const wood=0x93502c,oat=0xd99b51,bark=0x64372c,cream=0xffedbd;
const cone=new T.ConeGeometry(.5,1,9), trunk=new T.CylinderGeometry(.35,.5,1,9);
const matStatic=new T.MeshLambertMaterial({flatShading:false});
function flush(parent=scene){
 for(const [geo,list] of batches){
  const obj=new T.InstancedMesh(geo,sprayMaterials.get(geo)||(geo===shadowPlane?occlusion:geo.userData.isGrass?grassMat:matStatic),list.length);
  list.forEach(([mx,c],i)=>{obj.setMatrixAt(i,mx);obj.setColorAt(i,c)});
  if(windDepth.has(geo))obj.customDepthMaterial=windDepth.get(geo);obj.castShadow=!geo.userData.distant&&geo!==shadowPlane&&!geo.userData.isGrass;obj.receiveShadow=geo!==shadowPlane;parent.add(obj)
 }
 batches.clear()
}
const lawn=document.createElement('canvas');lawn.width=lawn.height=1024;
const pen=lawn.getContext('2d');pen.fillStyle='#77ae42';pen.fillRect(0,0,1024,1024);
for(let i=0;i<22000;i++){
 let x=R()*1024,y=R()*1024,w=R()**8*35+1;
 pen.fillStyle=i%2?'#487b2d12':'#eaf57914';pen.beginPath();pen.ellipse(x,y,w,w*.55,R()*3,0,6.29);pen.fill()
}
const tex=new T.CanvasTexture(lawn);tex.encoding=T.sRGBEncoding;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(5,5);
let ground=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshLambertMaterial({map:tex}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
function path(x,z,w,d){
 disk(0xdfb474,x,.005,z,w,.024,d);
 for(let j=0;j<7;j++)ball(j%2?0xc1925c:0xf0cf91,x+(R()-.5)*w*.82,.026,z+(R()-.5)*d*.77,R()*.22+.07,.03,.12)
}
// Each crown is assembled from overlapping curved sprays. Paint foliage once, offline.
function painted(size,draw){
 const c=document.createElement('canvas');c.width=c.height=size;
 const ctx=c.getContext('2d');ctx.scale(size/512,size/512);draw(ctx);
 const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.anisotropy=4;return map
}
function petalShape(p,x,y,w,h,a,base,shine){
 p.save();p.translate(x,y);p.rotate(a);
 p.beginPath();p.moveTo(0,0);p.bezierCurveTo(-w,-h*.28,-w*.51,-h*.85,0,-h);
 p.bezierCurveTo(w*.68,-h*.74,w,-h*.27,0,0);
 let g=p.createLinearGradient(0,0,0,-h);g.addColorStop(0,base);g.addColorStop(1,shine);
 p.fillStyle=g;p.fill();p.restore()
}
const hues=[
 ['#164c33','#428238','#79b83e','#a6d451'],
 ['#963a59','#dc6086','#f78dac','#ffc7d5'],
 ['#a54c0c','#e68012','#ffc52e','#ffec75'],
 ['#123d38','#20633f','#399053','#72bb66']
];
function foliageMap(t){
 return painted(512,p=>{
 const pal=hues[t],bloom=t===1;
 let g=p.createRadialGradient(194,155,15,256,256,191);
 g.addColorStop(0,pal[2]);g.addColorStop(.63,pal[1]);g.addColorStop(1,pal[0]);
 p.fillStyle=g;p.beginPath();p.ellipse(256,256,171,169,0,0,7);p.fill();
 const buds=[];
 for(let i=0;i<235;i++){
 let a=R()*6.283,rad=Math.sqrt(R()),x=256+174*rad*Math.cos(a),y=256+170*rad*Math.sin(a);
 buds.push({x,y,a,rad})
 }
 buds.sort((a,b)=>b.y-a.y);
 for(let {x,y,a,rad} of buds){
 let lum=T.MathUtils.clamp(.68+(256-y)/490+(240-x)/940-rad*.26+R()*.26,0,.999);
 let k=Math.floor(lum*2.85);
 for(let j=-1;j<=1;j++){
 let dir=a+1.57+j*.69+(R()-.5)*.65;
 petalShape(p,x,y,16+R()*15,34+R()*36,dir,pal[k],pal[k+1]);
 }
 if(bloom&&R()<.6){
 let l=6+R()*11;
 for(let j=0;j<5;j++){
 let b=j*1.257;
 p.fillStyle=lum>.54?'#ffdbda':'#ffbbca';p.beginPath();p.ellipse(x+Math.sin(b)*l*.58,y+Math.cos(b)*l*.58,l*.42,l*.59,-b,0,7);p.fill()
 }
 p.fillStyle='#ffbd52';p.beginPath();p.arc(x,y,l*.28,0,7);p.fill()
 }
 }
 })
}
const sprayMaterials=new Map();
function spray(map){
 const geo=new T.PlaneGeometry(1,1,6,6),a=geo.attributes.position;
 for(let i=0;i<a.count;i++)a.setZ(i,.18-.49*(a.getX(i)**2+a.getY(i)**2));
 geo.computeVertexNormals();
 sprayMaterials.set(geo,new T.MeshLambertMaterial({map,alphaTest:.42,side:T.DoubleSide,alphaToCoverage:true}));
 return geo
}
const crowns=[0,1,2].map(t=>spray(foliageMap(t)));
const fir=spray(painted(512,p=>{
 for(let j=0;j<35;j++){
 let x=256+(R()-.5)*62,y=68+j*9;
 for(let sign of [-1,1]){
 let len=(.56+R()*.42)*(40+j*4.35);
 for(let n=1;n<16;n++){
 let u=n/16;
 petalShape(p,x+sign*u*len,y+u*u*71,9+R()*7,28+R()*38,sign*(2+R()*.82),j%2?'#1c6043':'#175438',j%4?'#479947':'#85bf58')
 }
 }
 }
}));
const shadowPlane=new T.PlaneGeometry(1,1);
const occlusion=new T.MeshBasicMaterial({map:painted(128,p=>{
 let g=p.createRadialGradient(256,256,0,256,256,255);
 g.addColorStop(0,'#1a2316b0');g.addColorStop(.47,'#24261958');g.addColorStop(1,'#332d1d00');p.fillStyle=g;p.fillRect(0,0,512,512)
}),transparent:true,depthWrite:false});
function shadeAt(x,z,w,d,y=.034){shape(shadowPlane,0xffffff,x,y,z,w,d,1,0,-Math.PI/2)}
// Tapered, curved limbs with a root flare.
function bentWood(bend){
 let geo=new T.CylinderGeometry(.25,.48,1,16,12),a=geo.attributes.position;
 for(let i=0;i<a.count;i++){
 let u=a.getY(i)+.5,s=1+.36*Math.pow(1-u,9);
 a.setX(i,a.getX(i)*s+bend*Math.sin(u*5));a.setZ(i,a.getZ(i)*s+.09*Math.sin(u*6))
 }
 geo.computeVertexNormals();return geo
}
const stem=bentWood(.156),branch=bentWood(.22);
function tree(x,z,h,t){
 const phase=R()*6.28,spread=.82+R()*.44,lean=R()*.18-.09;
 const barkColor=0x74412c;
 shadeAt(x,z,h*.9,h*.69);shadeAt(x,z,h*.4,h*.34);
 shape(stem,barkColor,x,h*.3,z,h*.106,h*.60,h*.106,phase,0,lean);
 function limb(a,b,w){
  let axis=b.clone().sub(a),mid=a.clone().lerp(b,.5);
  tmp.position.copy(mid);tmp.scale.set(w,axis.length()*1.08,w);
  tmp.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());tmp.updateMatrix();
  if(!batches.has(branch))batches.set(branch,[]);
  batches.get(branch).push([tmp.matrix.clone(),new T.Color(barkColor).convertSRGBToLinear()])
 }
 const arms=5+Math.floor(R()*3);
 for(let j=0;j<arms;j++){
  const a=phase+j*2.4+R()*.68,top=j===0;
  const reach=h*spread*(top?.08:.16+R()*.19),dy=top?.87:.47+R()*.29;
  const start=new T.Vector3(x,h*(.31+R()*.19),z);
  
  const tip=new T.Vector3(x+Math.sin(a)*reach-lean*h,h*dy,z+Math.cos(a)*reach);
  let bend=start.clone().lerp(tip,.54);bend.y-=.043*h;bend.z+=Math.sin(a)*.047*h;
  limb(start,bend,h*.058);limb(bend,tip,h*.041);
  let width=h*(.325+R()*.155)*(top?1.1:1);
  shape(crowns[t],0xead7d4,tip.x,tip.y,tip.z,width,width*.84,width,a,-.6,.1);
  shape(crowns[t],0xedd9d1,tip.x,tip.y,tip.z,width*.89,width*.85,width,a+1.57,-.37,-.1);
  for(let n=0;n<6;n++){
   const b=a+n*2.38,rad=n===0?0:width*(.16+R()*.18);
   const size=n===0?width*1.06:width*(.48+R()*.45);
   const y=tip.y+(n===0?.05:R()*.44-.17)*width;
   let tint=y<h*.56?0xd0bcca:y<h*.71?0xeddada:0xfff2ed;
   shape(crowns[t],tint,tip.x+rad*Math.sin(b),y,tip.z+rad*Math.cos(b),size,size*(.74+R()*.53),size,b,-.22-R()*1.2,R()*2-1)
  }
 }
}
function pine(x,z,h){
 shadeAt(x,z,h*.8,h*.61);shape(stem,0x693627,x,h*.42,z,h*.098,h*.84,h*.098);
 const lean=R()*.13-.065;
 for(let i=0;i<43;i++){
 let u=i/43,a=i*2.399+R()*.62,k=(1-u*.84)*h*(.79+R()*.39);
 shape(fir,i<13?0xb1c2d6:0xffffff,x+Math.sin(a)*k*.19+lean*u*h,h*(.28+u*.72),z+Math.cos(a)*k*.19,k*.38,k*.49,k*.39,a,-.32-R()*.77,R()*.62-.31)
 }
}


// A shared gust travels across the lawn and canopy. Apply the same displacement to shadow passes.
const windTime={value:0};
function gardenShader(mat,kind,depth=false){
 mat.customProgramCacheKey=()=>kind+String(depth);
 mat.onBeforeCompile=sh=>{
  sh.uniforms.windTime=windTime;
  if(kind!=='solid'){
   const grass=kind==='grass';
   sh.vertexShader='uniform float windTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 anchor=(modelMatrix*instanceMatrix)[3].xyz;
   float front=windTime*1.92-anchor.x*0.86-anchor.z*0.53;
   float gust=sin(front)+.46*sin(front*1.71+anchor.z)+.31*sin(windTime*4.1+anchor.x*2.4);
   ${grass?`transformed.x+=position.y*position.y*(.48*gust+.34);
   transformed.z+=position.y*position.y*(.37*gust+.28);`:`
   float ripple=sin(front*1.5+position.x*5.+position.y*3.+anchor.y*2.);
   transformed.x+=.041*gust+.024*ripple;
   transformed.y+=.021*ripple+.015*gust;
   transformed.z+=.037*gust+.024*sin(windTime*3.1+position.x*4.+anchor.z);`}
   `);
  }

 }
}
gardenShader(matStatic,'solid');
const windDepth=new Map();
for(const [geo,m] of sprayMaterials){
 gardenShader(m,'leaves');
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:m.map,alphaTest:.42,side:T.DoubleSide});
 gardenShader(depth,'leaves',true);windDepth.set(geo,depth)
}
const bauble=new T.SphereGeometry(.5,10,8),xmasLights=[],XLC=[0xffda5a,0xff6552,0x74fff4,0xfff7ba].map(color=>new T.MeshBasicMaterial({color}));


const XMAS_H=4.15; let xmasGeo=null, xmasBulbs=null;
let xmasMat=null;
function xmasBuild(){ const dec=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer, g=new T.BufferGeometry(), nn=new Int8Array(dec(XMAS_HQ.n)), n=new Float32Array(nn.length);
  for(let i=0;i<nn.length;i++) n[i]=nn[i]/127;
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(dec(XMAS_HQ.p)),3)); g.setAttribute('normal',new T.BufferAttribute(n,3));
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(dec(XMAS_HQ.u)),2)); g.setIndex(new T.BufferAttribute(new Uint16Array(dec(XMAS_HQ.f)),1));
  const tex=new T.TextureLoader().load(XMAS_HQ.t); tex.flipY=true; tex.encoding=T.sRGBEncoding; tex.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy());
  xmasMat=new T.MeshLambertMaterial({map:tex}); return g; }
function makeXmas(){ if(!xmasGeo){ xmasGeo=xmasBuild();
    // bulbs: points on the outside of the branches, spread over the height
    const P=xmasGeo.attributes.position.array; xmasBulbs=[];
    for(let q=0;q<22;q++){ const hy=.22+(q/22)*.56, a=q*2.39996; let best=null, br=0;
      for(let i=0;i<P.length;i+=3){ const y=P[i+1]; if(Math.abs(y-hy)>.05) continue; const ang=Math.atan2(P[i+2],P[i]), da=Math.abs(((((ang-a)%(Math.PI*2))+Math.PI*3)%(Math.PI*2))-Math.PI);
        if(da>.9) continue; const r=Math.hypot(P[i],P[i+2]); if(r>br){ br=r; best=[P[i],y,P[i+2]]; } }
      if(best) xmasBulbs.push(best); } }
  const g=new T.Group(), m=new T.Mesh(xmasGeo,xmasMat); m.scale.setScalar(XMAS_H); m.castShadow=true; m.receiveShadow=true; g.add(m);
  xmasBulbs.forEach((b,i)=>{ const l=new T.Mesh(bauble,XLC[i%4]); l.scale.setScalar(.11); l.position.set(b[0]*XMAS_H*1.04,b[1]*XMAS_H,b[2]*XMAS_H*1.04); g.add(l); xmasLights.push(l); });
  return g; }

scene.background=new T.Color(0xb6e2f6);scene.fog=new T.FogExp2(0xcfe6df,.012);
// Continuous, staggered ridgelines with individual slopes and tree silhouettes.
const ridgeHeight=(a,j)=>4+j*3+2*Math.sin(5*a+j)+1.3*Math.cos(9*a-2*j)+.8*Math.sin(16*a+j)+.35*Math.sin(35*a);
for(let layer=0;layer<3;layer++){
 const verts=[],colors=[],faces=[],n=240;
 for(let row=0;row<=12;row++)for(let i=0;i<=n;i++){
  const a=i/n*2*Math.PI,t=row/12;
  const radius=18+layer*10+t*13+Math.sin(a*7+layer)*1.65+Math.sin(14*a+t*3)*.72;
  const y=-.55+Math.pow(t,1.35)*(ridgeHeight(a,layer)+.5*Math.sin(29*a+t*6))+.22*Math.sin(13*a+row*.78);
  verts.push(Math.cos(a)*radius,y,Math.sin(a)*radius-4);
  const c=new T.Color([0x568b3d,0x427862,0x567d82][layer]).lerp(new T.Color([0xb6cb5f,0x88ad77,0x9bb8ac][layer]),t*.7+.12*Math.cos(11*a)).convertSRGBToLinear();
  colors.push(c.r,c.g,c.b);
  const k=row*(n+1)+i;if(row&&i)faces.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(faces);geo.computeVertexNormals();
 const range=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));scene.add(range)
}

const farFir=new T.PlaneGeometry(1,1,2,2),farTrunk=new T.CylinderGeometry(.29,.5,1,6);sprayMaterials.set(farFir,sprayMaterials.get(fir));farFir.userData.distant=farTrunk.userData.distant=true;
for(let i=0;i<540;i++){
 const a=i*2.4,d=18+R()*10,h=1.4+R()*3.9,x=Math.cos(a)*d,z=Math.sin(a)*d-4;
 if(z>8&&z<19&&Math.abs(x)<10)continue;const y=Math.max(0,Math.pow(Math.max(0,(d-19.6)/13),1.35)*ridgeHeight(a,0)-.65);
 shape(farTrunk,0x624e34,x,y+h*.32,z,.11*h,h*.83,.11*h);
 for(let j=0;j<12;j++){
  const u=j/12,b=j*2.4+a,w=h*(.52-.33*u);
  shape(farFir,j<4?0x819f87:0xd6edbc,x+w*.23*Math.cos(b),y+h*(.25+.72*u),z+w*.23*Math.sin(b),w,w*1.35,w,b,-.35-u*.66,.16)
 }
}


function flower(x,z,c,h=.35){
 box(0x458139,x,h/2,z,.026,h,.026);
 for(let i=0;i<5;i++)ball(c,x+.085*Math.sin(i*1.257),h,z+.085*Math.cos(i*1.257),.145,.125,.145);
 ball(0xffba23,x,h+.055,z,.108,.08,.108)
}
for(let i=-6;i<=6;i++){
 let x=i*2.75;
 if(i%2)pine(x,-23.7,4+R()*2);else tree(x,-23.7,3+R(),i%4?1:0);
 if(i%2)tree(x,Math.abs(x)<10?20:15,3.4,i%3?0:2)
}
for(let sign of [-1,1])for(let j=-8;j<7;j++){
 let z=j*2.77;if(j===4)continue;
 if(j%2)pine(sign*14,z,4+R());else tree(sign*14,z,3.6+R(),j%4?1:0)
}
tree(-11.92,-6.42,4.35,1);flush();const orchardTree=new T.Group();scene.add(orchardTree);tree(0,0,3.9,2);flush(orchardTree);orchardTree.position.set(site(17)[0],0,site(17)[1]);tree(9.74,-8.1,3.7,1);
tree(-6.4,-23.8,3.6,1);tree(-9.85,2.7,3.5,2);tree(9.7,2.67,4.3,1);pine(-10.5,-10.2,4);pine(8.8,-6.7,5);
// Fine meadows, paint clumps into a repeating tile and scatter bent blades in the foreground.
for(let i=0;i<12500;i++){
 let x=R()*1024,y=R()*1024,h=R()*6+2;
 pen.fillStyle=['#386d2a52','#cfe8696c','#e5f5956b','#52822e70'][i%4];
 for(let k=-1;k<=1;k++){
 pen.beginPath();pen.moveTo(x,y);pen.quadraticCurveTo(x+k*2,y-h*.58,x+k*h*.65+2,y-h);
 pen.lineTo(x+1.7,y);pen.fill()
 }
}
const blade=new T.PlaneGeometry(1,1,1,3);
{
 const a=blade.attributes.position;
 for(let i=0;i<a.count;i++){
 let t=a.getY(i)+.5;a.setXYZ(i,a.getX(i)*(1-t*t),t,t*t*.38)
 }
 blade.userData.isGrass=true;blade.computeVertexNormals()
}
const grassMat=new T.MeshLambertMaterial({side:T.DoubleSide});
gardenShader(grassMat,'grass');
function tuft(x,z,h){
 let c=[0x71ac35,0x91c641,0x619d31,0xbedc59][Math.floor(R()*4)];
 for(let i=0;i<5;i++)shape(blade,c,x+R()*.085,0,z+R()*.085,.038+R()*.05,h*(.68+R()*.54),h,i*1.257+R()*.6,R()*.47)
}
for(let i=0;i<3550;i++){
 let x=R()*28-14,z=R()*21-10;
 if(Math.abs(x)<8.6||Math.abs(x)<1.05||Math.abs(z-3)<.63||Math.abs(z+3)<.7||Math.abs(x-6.56)<2.1&&Math.abs(z)<2.25)continue;
 if(Math.abs(x)<8.55&&Math.abs(z)<2.38&&Math.abs(x)<4.03)continue;
 const h=(Math.abs(x)<8.5&&z>-3&&z<8.6)?.14:.27;
 tuft(x,z,h*(.64+R()*.73));
 if(i%12===0&&h>.2)flower(x,z,[0xfff8ec,0xffc139,0xff98bb,0xc4acff][Math.floor(R()*4)],h+.05)
}




// Cream stucco cottage, timber gables and overlapping terracotta tiles.
flush();const cottageGroup=new T.Group();const houseRoot=new T.Group();scene.add(houseRoot);houseRoot.add(cottageGroup);cottageGroup.position.set(4,0,5.69);houseRoot.position.set(site(16)[0],0,site(16)[1]);shadeAt(-3,-4.6,7.65,5.89);
const glassMat=new T.MeshLambertMaterial({color:0x72b5c4,emissive:0xff9124,emissiveIntensity:0});
const lanternMat=new T.MeshLambertMaterial({color:0xffdb83,emissive:0xffbd58,emissiveIntensity:0});
const lightSites=[];
function pane(x,y,z,w,h,d,material=glassMat){
 const m=new T.Mesh(cube,material);m.scale.set(w,h,d);m.position.set(x,y,z);(material===glassMat||z===-3.33?cottageGroup:scene).add(m)
}
const beam=0x86462e,plaster=0xffe4ba;
function cottage(x,z,w,h,depth,rise){
 const front=z+depth/2;
 box(plaster,x,h/2,z,w,h,depth);
 const face=new T.Shape();face.moveTo(-w/2,0);face.lineTo(0,rise);face.lineTo(w/2,0);face.closePath();
 shape(new T.ExtrudeGeometry(face,{depth,bevelEnabled:false}),plaster,x,h,z-depth/2,1,1,1);
 const slope=Math.atan2(rise,w/2),span=w/2+.28,len=span/Math.cos(slope);
 for(let side of [-1,1]){
  box(beam,x+side*(w/2-.06),h/2,z,.152,h+.12,depth+.13);
  box(beam,x+side*span/2,h+rise-span*Math.tan(slope)/2,z,len+.12,.16,depth+.69,0,0,-side*slope);
  for(let row=0;row<8;row++)for(let j=0;j<12;j++){
   let u=(row+.5)*span/8,v=(depth+.72)/12;
   box([0xd55a3e,0xc74b37,0xda6547,0xe56d4d][Math.floor(R()*4)],x+side*u,h+rise-u*Math.tan(slope)+.126,z+(j-5.5)*v,len/8+.085,.119,v-.006,0,0,-side*(slope-.095))
  }
  box(0x934433,x+side*span/2,h+rise-span*Math.tan(slope)/2+.051,front+.393,len+.17,.24,.17,0,0,-side*slope);
  box(0xb87648,x+side*w*.19,h+rise*.28,front+.04,.125,rise*.63,.12,0,0,-side*.62);
 }
 box(beam,x,h,front+.06,w,.155,.152);
 for(let j=0;j<13;j++)disk(0xc55037,x,h+rise+.15,z+(j-6)*(depth+.63)/13,.245,(depth+.7)/13,.245,0,Math.PI/2);
 for(let i=0;i<13;i++)box(i%2?0xc59b76:0xe0b787,x+(i-6)*w/13,.184,front+.03,w/13-.013,.366,.16);
}
function windowBox(x,y,z,w,h){
 box(beam,x,y,z,w+.16,h+.18,.145);
 pane(x,y,z+.087,w,h,.057);
 box(beam,x,y,z+.138,.068,h,.064);box(beam,x,y+.07,z+.138,w,.073,.064);
 box(0xa65d35,x,y-h*.5-.09,z+.09,w+.31,.114,.29);
 for(let n=-3;n<=3;n++)box(0xb47345,x+n*w/6,y+h*.5+.083+.07*Math.cos(n*.5),z+.08,w/6+.027,.125,.15,0,0,-n*.066)
}
cottage(-3,-5.51,4.26,2.5,3.63,1.95);
cottage(-5.96,-6.15,2.34,2.12,2.82,1.36);
windowBox(-5.98,1.24,-4.68,.88,.91);windowBox(-5.96,2.62,-4.68,.53,.63);
windowBox(-3,3.16,-3.63,.79,.88);
for(let side of [-1,1]){
 let x=-3+side*1.51;
 windowBox(x,1.34,-3.62,.66,.9);
 box(wood,x,.72,-3.39,.98,.27,.38);
 for(let k=-3;k<=3;k++){
 round(0x408246,x+k*.127,.94,-3.37,.22,.26,.23);
 round(k%2?0xfa6a7c:0xffce4d,x+k*.126,1+R()*.133,-3.24,.148,.159,.16)
 }
 for(let j=0;j<2;j++){
 let X=-3+side*2.22,Z=-4.65-j*1.64;
 box(beam,X,1.39,Z,.13,1.25,.97);pane(X+side*.081,1.39,Z,.06,1.04,.8);
 box(beam,X+side*.12,1.39,Z,.073,1.06,.064);box(beam,X+side*.12,1.45,Z,.073,.069,.86)
 }
}
function arch(width,height,z,c){
 let a=new T.Shape(),r=width/2;
 a.moveTo(-r,0);a.lineTo(-r,height-r);a.absarc(0,height-r,r,Math.PI,0,true);a.lineTo(r,0);a.closePath();
 shape(new T.ExtrudeGeometry(a,{depth:.088,bevelEnabled:false}),c,-3,.144,z,1,1,1)
}
arch(1.69,2.19,-3.64,beam);arch(1.44,2.06,-3.54,0xb87143);
box(0x60372b,-3,1.135,-3.42,.026,1.951,.035);
for(let side of [-1,1]){
 box(0x54332c,-3+side*.33,1.45,-3.415,.45,.67,.064);
 round(0xffb842,-3+side*.137,.93,-3.368,.127,.125,.095);
 pane(-3+side*.963,1.78,-3.33,.14,.291,.14,lanternMat);
 for(let h of [1.6,1.96])box(beam,-3+side*.963,h,-3.33,.23,.08,.23)
}
for(let i=-6;i<=6;i++)box(0xc04c32,-3+Math.sin(i*.163)*1.15,1.18+Math.cos(i*.163)*1.19,-3.38,.225,.165,.57,0,0,-i*.163);
for(let i=0;i<2;i++)box(0xc59669,-3,.05+i*.08,-3.05-i*.208,1.94,.105,.454);
for(let n=0;n<10;n++)box(n%2?0xe6b490:0xd9a280,-1.83,3.18+n*.192,-5.92,.61,.188,.68);
box(0x9e604c,-1.83,5.02,-5.92,.78,.205,.85);box(0x523632,-1.83,5.14,-5.92,.59,.04,.65);
for(let x of [-4.6,-5.29,-6.1]){
 let z=x< -5?-4.05:-3.13;
 disk(wood,x,.35,z,.57,.7,.57);
 for(let h of [.14,.56])disk(0x513e35,x,h,z,.6,.064,.6)
}


flush(cottageGroup);
// Save slot 15 is retired. The truck lives outside the editable garden.
const stallGroup=new T.Group(),van=new T.Group(),axles=[];
let vanDeparture=-Infinity;
scene.add(van);
{
 const jade=0x178778,dark=0x284347,red=0xe05636,honey=0xffb531;
 box(0xd4a875,0,.011,10.9,31,.025,2.75);
 for(let side of [-1,1]){
  box(0xe1b883,0,.026,10.9+side*.67,31,.012,.32);
  for(let i=0;i<84;i++)disk(i%3?0xc99765:0xf5d399,Math.sin(i*91)*15,.036,10.9+side*(1.28+Math.cos(i*13)*.15),.09+i%5*.055,.015,.12)
 }
 flush();
 shadeAt(0,0,4.9,2.3);
 box(dark,0,.43,0,3.96,.21,1.48);
 box(jade,0,.75,0,4.12,.55,1.68);
 box(cream,-.8,1.53,0,2.42,1.36,1.74);
 box(jade,-.8,2.23,0,2.5,.14,1.83);
 box(jade,1.04,1.21,0,1.27,.57,1.68);
 box(0x46757b,1.04,1.68,0,1.13,.73,1.56);
 box(cream,1.04,2.08,0,1.41,.15,1.87);
 box(jade,1.84,1,0,.49,.44,1.63);
 box(cream,2.09,.53,0,.19,.19,1.8);
 for(let i=0;i<3;i++)box(dark,2.095,.71+i*.104,0,.04,.06,.73);
 for(let sign of [-1,1]){
  for(let x of [.48,1.6])box(jade,x,1.67,sign*.79,.1,.78,.1);
  box(cream,.76,1.19,sign*.85,.21,.058,.05);
  round(0xffeb88,2.08,.96,sign*.61,.19,.32,.32);
  box(red,-2.07,.75,sign*.68,.07,.22,.18);
  for(let j=0;j<11;j++)box(j%2?cream:honey,-1.9+j*.22,1.98,sign*.89,.22,.22,.1);
  for(let j of [-1,1])round(red,-.8+j*.112,1.41,.88*sign,.42,.46,.085,0,0,-j*.23);
  round(0x4d9241,-.72,1.71,.88*sign,.28,.13,.08,0,0,.45);
  box(jade,-.8,1.05,.88*sign,2.4,.08,.04)
 }
 flush(van);
 for(let x of [-1.34,1.35]){
  const wheel=new T.Group();van.add(wheel);axles.push(wheel);wheel.position.set(x,.4,0);
  for(let d of [-1,1]){
   disk(0x382f34,0,0,d*.79,.79,.28,.79,0,Math.PI/2);
   disk(cream,0,0,d*.945,.45,.05,.45,0,Math.PI/2);
   disk(jade,0,0,d*.98,.26,.05,.26,0,Math.PI/2);
   for(let j=0;j<4;j++)ball(honey,.16*Math.sin(j*1.57),.16*Math.cos(j*1.57),d*.976,.055,.055,.055)
  }
  flush(wheel)
 }
}
function driveVan(now){
 const t=Math.max(0,(now-vanDeparture)/1000),left=(s.nextVan-Date.now())/1000;
 van.visible=!visiting&&(left<2.5||t<3);
 if(!van.visible)return;
 const x=2.66+(left<=0?0:t<3?2.6*t*t:-3*left*left);
 if(left<=0&&van.position.x!==x&&!indoors&&Math.abs(farmer.position.x-2.66)<2.32&&Math.abs(farmer.position.z-10.9)<1.12){cancelTrip();farmer.position.set(0,0,10.9)}
 van.position.set(x,0,10.9);for(const a of axles)a.rotation.z=-x/.4
}
function canShip(){return !visiting&&!indoors&&vanHere()&&Math.hypot(farmer.position.x,farmer.position.z-10.9)<.8}
function market(fn){
 if(visiting||indoors||!vanHere())return;
 const arrival=s.nextVan;
 travel(0,10.9,()=>{if(arrival===s.nextVan&&canShip()){farmer.rotation.y=Math.PI/2;fn()}},'Xe nhận hàng')
}


const ornaments=[];
for(let i=7;i<=14;i++){
 const g=ornaments[i]=new T.Group(),[x,z]=site(i);scene.add(g);g.position.set(x,0,z);
 if(i<12){
 disk(0x245044,0,.82,0,.109,1.64,.109);box(0x295446,0,1.65,0,.44,.12,.44);
 const m=new T.Mesh(cube,lanternMat);m.scale.set(.32,.45,.32);m.position.y=1.93;g.add(m);
 shape(cone,0x285546,0,2.29,0,.72,.36,.72)
 }else if(i===12){
 g.rotation.y=Math.PI;for(let b of [-1,1]){
 box(wood,b*.61,.27,0,.1,.54,.53);box(wood,b*.61,.72,-.29,.09,.61,.09);
 box(oat,0,.51,b*.14,1.64,.09,.255);box(oat,0,.835+b*.11,-.24,1.64,.19,.09)
 }
 }else{
 box(0xb36546,0,.17,0,1.1,.34,.48);box(oat,0,.34,0,1.17,.1,.55);
 for(let j=-2;j<=2;j++){round(0x589441,j*.21,.4,0,.35,.34,.4);flower(j*.21,j%2*.1,j%2?cream:i===13?0xf45c74:0xaa83ff,.72+.08*Math.cos(j))}
 }
 flush(g)
}
const duckPond=new T.Group();scene.add(duckPond);duckPond.position.set(site(0)[0],0,site(0)[1]);
// Water lilies and stone bank
shadeAt(0,0,5.1,5.36,.026);
// Local-space pond, with ripples following the ducks even after relocation.
const pondFx={clock:windTime,daylight:{value:1},rainfall:{value:0},ducks:{value:[new T.Vector2(),new T.Vector2()]}};
const waterSurface=new T.Mesh(new T.CircleGeometry(1,96),new T.ShaderMaterial({
 uniforms:pondFx,
 vertexShader:`varying vec2 p;
 void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float clock,daylight,rainfall;
 uniform vec2 ducks[2];varying vec2 p;
 float ring(float x,float width){return 1.-smoothstep(width*.26,width,abs(x));}
 void main(){
 float t=clock;vec2 q=p*vec2(1.98,-2.18);
 vec2 v=q+vec2(.064*sin(q.y*6.+t),.058*cos(q.x*5.-t*.8));
 float waves=sin(v.x*7.+v.y*3.+t*.93)+sin(v.y*11.-t*.84)+cos(v.x*9.-v.y*8.+t*.71);
 float shore=length(p)+.009*waves;
 vec3 col=mix(vec3(.014,.315,.39),vec3(.084,.77,.57),smoothstep(.1,1.,shore));
 col+=vec3(.013,.036,.038)*waves;
 float foam=ring(shore-.906,.016)*smoothstep(-.7,1.,waves)+.66*smoothstep(.92,.99,shore);
 float shine=sin(v.y*32.+v.x*3.+t*1.4)+sin(v.x*12.-t)+sin(v.y*16.+v.x*4.-t);
 foam+=.78*smoothstep(2.37,2.91,shine);
 for(int i=0;i<2;i++){
 float d=length(q-ducks[i]);float r=fract(t*.72+float(i)*.36);
 foam+=ring(d-.135-.32*r,.016)*(1.-r)*.82+.36*ring(d-.16,.024);
 col*=.64+.36*smoothstep(.06,.25,d);
 }
 vec2 cell=q*3.;float k=fract(t*1.48+fract(sin(dot(floor(cell),vec2(54.2,27.5)))*1267.));
 foam+=rainfall*ring(length(fract(cell)-.5)-k*.46,.046)*(1.-k);
 col=mix(col,vec3(.77,1.,.94),clamp(foam,0.,.88));
 gl_FragColor=vec4(col*mix(vec3(.093,.16,.27),vec3(1.),daylight),1.);
 #include <encodings_fragment>
 }`
}));
waterSurface.rotation.x=-Math.PI/2;waterSurface.scale.set(1.98,2.18,1);waterSurface.position.y=.05;duckPond.add(waterSurface);

for(let i=0;i<31;i++){
 let a=i*6.283/31,x=0+Math.cos(a)*1.92,z=Math.sin(a)*2.13;
 round(i%3?0x958e76:0xc2ba9b,x,.085,z,.51+R()*.28,.26+R()*.24,.64,a);
 if(i%3===0)flower(x,z,i%2?0xfaba33:0xe885bb,.49)
}
for(let i=0;i<13;i++){
 let x=0+R()*2.19-1.05,z=R()*2.81-1.37;
 if(i%2)disk(0x639b39,x,.075,z,.6,.04,.46);
 if(i%4===1)flower(x,z,0xffa4c6,.23);
 R();
}
flush(duckPond);
for(let i=0;i<110;i++){
 let x=i%2?-8.94:8.94,z=R()*14-5.8;
 shape(crowns[0],0xb3ceab,x,.25,z,.94,.83,.6,.18,-.86,i);flower(x,z+.11,[cream,0xffaa25,0xff627d,0xa89afa][i%4],.55+R()*.17)
}


for(let i=0;i<70;i++)flower(R()*15-7.5,-18.4+R()*.62,[0xf76682,0xffe0cf,0xb681e4][i%3],.35+R()*.21);

flush();
const petals=new T.InstancedMesh(peb,new T.MeshLambertMaterial({color:0xff91b8}),48);
scene.add(petals);
function drift(now){
 for(let i=0;i<48;i++){
  const age=(now*.00018+i*.618)%1;
  tmp.position.set((i%2?-7:9.7)+Math.sin(i*12.7)+age*1.45,3.14*(1-age),[6.1,-4.87,2.67,2.67][i%2?i%4===1?0:1:2]+Math.sin(i*3.7)+age*.53);
  tmp.scale.set(.115,.036,.095);tmp.rotation.set(i+age*6,age*9,i*2);
  tmp.updateMatrix();petals.setMatrixAt(i,tmp.matrix)
 }
 petals.instanceMatrix.needsUpdate=true
}
const festive=new T.Group();festive.position.set(site(6)[0],0,site(6)[1]);scene.add(festive);festive.visible=!s.stored;
const noel=makeXmas();noel.position.set(0,.065,0);festive.add(noel);gardenShader(xmasMat,'solid');
shadeAt(0,0,4.1,3.7);
disk(0xc59661,0,.02,0,3.34,.079,3.34);
for(let i=0;i<22;i++){
 let a=i*.2856;
 box(i%2?0xcdb797:0xdfcaaa,0+Math.sin(a)*1.61,.08,0+Math.cos(a)*1.61,.438,.126,.23,a)
}
for(let i=0;i<4;i++){
 let x=-.85+i*.5,z=.96+Math.sin(i)*.17,h=.34+(i%3)*.113;
 box([0xb72737,0x23776c,0xe49526,0x94214a][i],x,h*.5+.06,z,.44,h,.41);
 box(cream,x,h*.5+.061,z,.072,h+.014,.42);box(cream,x,h+.063,z,.449,.027,.065);
 for(let side of [-1,1])round(oat,x+side*.058,h+.13,z,.17,.076,.085,0,0,side*.55)
}

flush(festive);

const borders=[],frames=[],timber=[];
const beds=[[-2.325,0],[2.325,0],...zones.map(z=>z.slice(2,4))];
function fence(x,z,X,Z){
 let n=Math.ceil(Math.hypot(X-x,Z-z)/1.62),dx=(X-x)/n,dz=(Z-z)/n;
 for(let i=0;i<=n;i++){
 let a=x+dx*i,b=z+dz*i;
 shadeAt(a,b,.68,.53);disk(wood,a,.46,b,.22,.92,.22);disk(oat,a,.94,b,.23,.06,.23);
 if(i<n)for(let h of [.31,.66])box(0xbc723e,a+dx/2,h,b+dz/2,Math.abs(dx)+.118,.14,Math.abs(dz)+.118)
 }
}
for(let k=0;k<5;k++){
 let f=new T.Group();scene.add(f);borders.push(f);
 const front=4.2;
 fence(-8.6,-19,8.6,-19);fence(8.6,-19,8.6,front);fence(-8.6,-19,-8.6,front);
 if(!k){fence(-8.6,front,-1,front);fence(1,front,8.6,front)}
 else{
 const left=k>=2?-8.6:-4.58,right=k===4?8.6:k>=3?4.58:1;
 if(left>-8.6)fence(-8.6,front,left,front);
 fence(left,front,left,9);fence(left,9,-1,9);
 if(right>1)fence(1,9,right,9);
 fence(right,9,right,front);
 if(right<8.6)fence(right,front,8.6,front)
 }
 flush(f)
}
zones.forEach(([name,cost,x,z,trees],k)=>trees.forEach(([dx,dz],j)=>{
 const g=new T.Group();g.position.set(x+dx,0,z+dz);scene.add(g);
 tree(0,0,k===3?2.18:2.67,j%2?2:0);flush(g);
 timber.push({g,k,j})
}));
const outline=new T.LineLoop(new T.BufferGeometry().setFromPoints([[-1.65,-2.4],[1.65,-2.4],[1.65,2.4],[-1.65,2.4]].map(([x,z])=>new T.Vector3(x,.11,z))),new T.LineBasicMaterial({color:0xffed8f}));scene.add(outline);


const cropBadges=[
 '<svg viewBox="0 0 40 40"><g stroke="#314f4b" stroke-width="1.8" stroke-linejoin="round"><path fill="none" stroke-width="4.8" d="M25 14C39 7 39 30 25 27"/><path fill="#7fe3d4" d="M16 21 6 12 4 16 15 29"/><path fill="#48bcb6" d="M12 14h18l-1 16q-8 4-16 0Z"/><path fill="#a4eee0" d="M11 13q9-4 20 0l-1 3H12Z"/><path fill="#ffce63" d="m3 17 4-7 3 2-4 7Z"/></g><path fill="#fff4c6" d="M21 18q-9 10 0 10 9 0 0-10"/><path fill="#6de2ff" stroke="#267e99" d="M6 21Q0 29 6 29T6 21"/></svg>',
 '<svg viewBox="0 0 40 40"><g stroke="#763e22" stroke-width="1.7" stroke-linejoin="round"><path fill="none" stroke-width="3.6" d="M10 25C5 0 35 0 30 25"/><path fill="#90c63a" d="M16 19Q2 20 5 9q9-1 11 10M24 20q0-12 11-12-1 12-11 12"/><circle fill="#ff6237" cx="17" cy="17" r="6"/><circle fill="#ffc33f" cx="26" cy="17" r="5"/><path fill="#eba04a" d="M6 20h28l-4 12q-10 4-20 0Z"/><path fill="#ffda7a" d="M5 18h30v5H5Z"/><path fill="none" d="m13 24 2 7m5-7v8m7-8-2 7"/></g><path fill="#fffceb" d="m33 1 1.5 5L39 8l-4.5 1L33 14l-2-5-4-1 4-2Z"/></svg>'
];
const dirt=document.createElement('canvas');dirt.width=dirt.height=256;
const brush=dirt.getContext('2d');
brush.fillStyle='#ffeccc';brush.fillRect(0,0,256,256);
for(let i=0;i<1100;i++){
 let x=R()*256,y=R()*256,w=R()**5*12+1;
 brush.fillStyle=i%2?'#78371744':'#fffcdd80';brush.fillRect(x,y,w,w*.7)
}
let shade=brush.createRadialGradient(128,128,50,128,128,168);
shade.addColorStop(0,'#471f0a00');shade.addColorStop(1,'#471f0a66');brush.fillStyle=shade;brush.fillRect(0,0,256,256);
const texture=new T.CanvasTexture(dirt);
const plotGroups=[];const soil=[],plants=[],tags=[],ray=new T.Raycaster();
function addPlots(){
 for(let i=soil.length;i<s.plots.length;i++){
 let m=new T.Mesh(cube,new T.MeshLambertMaterial({map:texture}));
 const [x,z]=site(18+i);
 m.position.set(x,.15,z);const sideLen=i<s.legacy?1.49:1.199;m.scale.set(sideLen,.24,sideLen);m.receiveShadow=true;scene.add(m);soil.push(m);
 const g=new T.Group();plotGroups.push(g);scene.add(g);g.position.set(x,0,z);
 if(i>=s.legacy){g.scale.set(.8,1,.8);for(let n=0;n<6;n++)round(0x995c32,Math.sin(n*17)*.58,.253,Math.cos(n*7)*.57,.08,.055,.073)}else for(let side of [-1,1]){box(oat,.747*side,.16,0,.044,.27,1.52);box(oat,0,.16,.747*side,1.52,.27,.044)}
 flush(g);
 const lines=new T.Group();g.add(lines);g.userData.lines=lines;
 for(let n=-2;n<=2;n++)round(0x72381c,0,.265,n*.255,1.29,.081,.185);
 flush(lines);
 let tag=document.createElement('span');$('markers').append(tag);tags.push(tag)
 }
}

function pin(title,cb){
 let el=document.createElement('button');el.className='pin';el.onclick=cb;el.textContent=title;$('markers').append(el);return el
}
// Small, independent meshes for each working ranch site.
const pens3D=[],stockActors=[],sites=[];
function animal(i){
 let g=new T.Group(),neck=new T.Group(),legs=[];
 g.add(neck);g.userData={neck,legs};
 function joint(y,z){flush(g);neck.position.set(0,y,z);const skull=new T.Group();skull.position.set(0,-y,-z);neck.add(skull);return skull}
 function leg(x,y,z,c,h,w){
 const pivot=new T.Group();g.add(pivot);pivot.position.set(x,y,z);
 disk(c,0,-h*.5,0,w,h,w);round(i===1?0xef9625:0x40292a,0,-h,.035,w*1.12,w*.78,w*1.3);
 flush(pivot);legs.push(pivot)
 }
 let part=g;
 const oval=(color,x,y,z,w,h,d,tilt=0)=>round(color,x,y,z,w,h,d,0,0,tilt);
 const dark=0x34272a,white=0xfff6dc;
 if(!i){
 g.scale.setScalar(.5);
 oval(0xffb829,0,.16,0,.48,.32,.6);oval(0xffdc61,0,.21,-.27,.18,.13,.22);
 for(let k of [-1,1])oval(0xffd453,k*.2,.17,-.04,.135,.19,.37);
 part=joint(.25,.11);oval(0xffd246,0,.36,.16,.36,.36,.36);
 oval(0xf46c18,0,.32,.34,.21,.11,.19);
 for(let k of [-1,1]){oval(dark,k*.118,.404,.287,.063,.075,.06);oval(0xffffff,k*.124,.421,.311,.02,.021,.02)}
 }else if(i===1){
 oval(white,0,.35,0,.52,.56,.61);for(let k of [-1,1])oval(0xf5cd9a,k*.232,.36,-.04,.15,.28,.42);
 part=joint(.4,.11);for(let k of [-1,1])leg(k*.102,.25,0,oat,.2,.087);
 oval(white,0,.64,.19,.41,.42,.4);
 for(let j=0;j<3;j++)oval(0xd92b28,0,.85,.09+j*.086,.115,.17,.125);
 oval(0xff971f,0,.603,.409,.16,.105,.19);
 for(let s of [-1,1]){
 oval(dark,s*.119,.69,.352,.058,.073,.058);
 }
 }else{
 let wool=i===4,pig=i===2,coat=pig?0xf3a39a:white,head=wool?0x58484a:coat;
 oval(coat,0,.56,0,.88,.83,1.24);
 if(wool)for(let n=0;n<21;n++)oval(white,.349*Math.cos(n*2.4),.63+.298*Math.sin(n*2.4),-.42+n*.045,.42,.38,.36);
 if(i===3){oval(dark,-.221,.81,-.212,.49,.39,.54);oval(dark,.311,.684,.11,.34,.49,.47)}
 part=joint(.63,.28);
 for(let k of [-1,1])for(let z of [-.31,.31])leg(k*.245,.5,z,coat,.41,.185);
 oval(head,0,.77,.51,.74,.7,.59);oval(pig?0xe67780:wool?0x483337:0xf5b8a9,0,.66,.784,.51,.281,.22);
 for(let s of [-1,1]){
 oval(dark,s*.096,.669,.89,.055,.077,.028);oval(dark,s*.178,.849,.75,.088,.122,.068);
 oval(0xffffff,s*.181,.873,.78,.025,.028,.018);
 oval(head,s*.33,1,.47,.265,.18,.19,s*.62);
 if(i===3)shape(cone,0xddab65,s*.208,1.164,.44,.164,.31,.168,0,0,-s*.36)
 }
 if(wool)for(let j=-1;j<=1;j++)oval(white,j*.152,1.064,.525,.28,.241,.26)
 }
 flush(part);return g
}
for(let j=0;j<2;j++){let a=animal(0);duckPond.add(a);dressAnimal(a,0);stockActors.push({a,i:0,j})}
function populate(i){
 let [x,z]=site(i),p=pens3D[i];
 if(!p||p.done)return;
 p.done=true;p.empty.visible=false;
 {
 for(let a of [-1,1]){
 for(let b of [-1,1])disk(wood,a*1.32,.374,b*1.29,.17,.748,.17);
 for(let y of [.27,.56]){box(oat,a*1.32,y,0,.105,.121,2.56);box(oat,0,y,a*1.29,2.61,.121,.105)}
 box(wood,a*.96,.72,-.83,.12,1.45,.12);
 box([0,0xcf5030,0x35887d,0x345b7b,0xcc7d37][i],a*.62,1.65,-.83,1.43,.15,1.36,0,0,-a*.423);
 box(cream,a*.62,1.65,-.124,1.43,.111,.089,0,0,-a*.423)
 }
 box(0xca9151,0,.73,-1.24,2.16,1.46,.12);
 for(let j=0;j<6;j++)box(0xa97040,-.9+j*.36,.73,-1.15,.044,1.47,.05);
 box(wood,.747,.25,1.03,.77,.36,.43);box(0xe1bb54,.747,.434,1.03,.64,.056,.359)
 }
 flush(p.g);
 for(let j=0;j<(i===1?3:1);j++){
 let a=animal(i);p.g.add(a);if([1,2,3,4].includes(i))dressAnimal(a,i);stockActors.push({a,i,j})
 }
}
for(let i=1;i<6;i++){
 let [x,z]=site(i),g=new T.Group(),empty=new T.Group();scene.add(g);g.position.set(x,0,z);g.add(empty);
 pens3D[i]={g,empty,button:pin('',()=>visitPen(i))};
 if(isPlaced(i))populate(i)
}

function animateStock(time){
 for(const actor of stockActors){
  const {a,i,j}=actor,{neck,legs}=a.userData, slot=i,fed=s.pens[slot].due>Date.now();
  const t=time-(mealStarted[slot]??-100),water=i===0,bird=i===1;
  const u=time*(water?.68:.88)+j*(i?2.094:Math.PI)+i;
  const eating=fed&&(t<6||Math.sin(time*.56+i)>.52);
  const dt=Math.min(.15,time-(actor.last??time));actor.last=time;
  const k=actor.mix=T.MathUtils.damp(actor.mix??0,+eating,2.25,dt);
  const w=i===0?1.04:bird?.73:.43,h=water?w:bird?.51:.29;
  let x=w*Math.sin(u),z=h*Math.cos(u)+(water?0:bird?.15:.07);
  let tx=water?(j-.7)*.53:bird?.22+j*.36:.65,tz=water?.56:bird?.63:.23;
  const X=T.MathUtils.lerp(x,tx,k),Z=T.MathUtils.lerp(z,tz,k);
  const speed=Math.min(1,Math.hypot(X-a.position.x,Z-a.position.z)/Math.max(.001,dt)*3);
  const facing=k>.65?0:Math.atan2(X-a.position.x,Z-a.position.z);
  let delta=facing-a.rotation.y;
  a.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*7));
  let step=Math.sin(time*(bird?13:8)+j),bite=k*(.76+.24*Math.sin(time*(bird?11:6)+j));
  a.position.set(X,water?.01+.014*Math.sin(u*5)+bite*(i?.07:-.055):.025+Math.abs(step)*speed*.032,Z);
  if(water)pondFx.ducks.value[j].set(X,Z);
  a.rotation.x=water?bite*(i?-.52:.51):.085*bite;
  a.rotation.z=water?.08*Math.cos(u*4):.045*step*speed;
  neck.rotation.x=.065*Math.sin(u*4)+bite*(bird?1.33:i?.78:1.14);
  neck.rotation.y=.18*Math.sin(u*2)*(1-k);
  if(a.userData.skin)playAnimal(a.userData.skin,k>.38?'eat':water?'swim':speed>.12?'walk':'idle',dt);
  legs.forEach((leg,n)=>leg.rotation.x=step*speed*(bird?.61:.38)*((bird?n:n===0||n===3)?1:-1))
 }
}

function siteBox(name,x,y,z,w,h,d,fn){
 let m=new T.Mesh(cube);m.scale.set(w,h,d);m.position.set(x,y,z);m.updateMatrixWorld();m.userData={name,fn};sites.push(m)
}
for(let i=1;i<6;i++){let [x,z]=site(i);siteBox(types[i][1],x,.77,z,2.99,1.74,2.88,()=>visitPen(i))}
siteBox('Ao vịt',site(0)[0],.23,site(0)[1],3.68,.59,3.9,()=>visitPen(0));
siteBox('Xe nhận hàng',2.66,1,10.9,4.2,2.35,1.9,()=>market(vanMenu));
siteBox('Nhà vườn',-3,1.73,-5.44,4.31,3.51,3.73,house);
siteBox('Nhà vườn',-6,1.52,-6.08,2.28,2.97,2.87,house);
function house(){if(!visiting&&!indoors&&!airborne)travel(...localSite(16,1,2.87),enterHome,'Vào nhà')}

function visitTree(){visitSite(6,()=>{panel()},'Thông Noel')}
function visitLand(){
 const z=zones[clearedLand()];if(!z)return landMenu();
 travel(clamp(z[2],-8,8),3.25,landMenu,z[0])
}
let pending=null,idleTime=0;
function perform(name,x,z){endPat();idleTime=0;action={name,angle:Math.atan2(x-farmer.position.x,z-farmer.position.z)}}
function travel(x,z,fn,name,batch=false){if(!batch&&fieldJob)endJob();endPat();
 if(gathering)return;
 standUp();
 if(cutting)return;
 if(modal.open)modal.close();
 pending=null;route=[];action=null;velocity.set(0,0);idleTime=0;
 if(!passable(x,z))return note('Không thể đến vị trí này');
 let far=Math.hypot(x-farmer.position.x,z-farmer.position.z)>.42;
 if(far){route=pathTo(x,z);if(!route.length)return note('Không tìm thấy lối đi')}
 pending={fn,name,x,z};followPlayer()
}
function goPlot(i){if(!isPlaced(i+18))return;
 let v=soil[i].position,dx=farmer.position.x-v.x,dz=farmer.position.z-v.z,a=Math.atan2(dx,dz);
 if(!s.plots[i]&&s.tilled[i]&&!selectedSeed)return seedMenu(i);
 let selected=seed;
 const near=[a,a+Math.PI/2,a-Math.PI/2,a+Math.PI].map(r=>[v.x+.65*Math.sin(r),v.z+.65*Math.cos(r)]).find(p=>passable(...p))||[v.x,v.z];
 travel(...near,()=>{
  const old=seed;seed=selected;act(i);seed=old;ui()
 },s.plots[i]?crops[s.plots[i].k][2]:s.tilled[i]?crops[selected][2]:'Xới đất')
}
function cancelTrip(batch=false){if(!batch&&fieldJob)endJob();endPat();pending=null;if(!cutting)route=[]}
function scenePick(e){
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);
 const benchHit=ray.intersectObject(ornaments[12],true)[0];
 if(benchHit&&(!visiting||social.entered))return sitDown;
 for(const p of pets)if(ray.intersectObject(p.g,true).length)return ()=>petAnimal(p);
 if(visiting)return ()=>guestTap(e);
 for(const [i,g] of groves)if(g.visible&&ray.intersectObject(g,true).length)return ()=>pickTree(i);
 for(let i=7;i<=14;i++)if(i!==12&&ray.intersectObject(ornaments[i],true).length)return null;
 let index=pick(e),hit=ray.intersectObjects(sites.filter((_,k)=>k<5?isPlaced(k+1):k===6?vanHere():k===5||cottageGroup.visible),false)[0];
 let obj=hit?.object.userData;
 let best=hit?.distance??Infinity;
 if(festive.visible){let h=ray.intersectObject(noel,true)[0];if(h&&h.distance<best){obj={name:'Thông Noel',fn:visitTree};best=h.distance}}
 for(const t of timber)if(!t.btn.hidden){let h=ray.intersectObject(t.g,true)[0];if(h&&h.distance<best){obj={name:'Chặt cây',fn:()=>cut(t)};best=h.distance}}
 if(index>=0){
 let ground=ray.intersectObjects([soil[index],plants[index]].filter(Boolean),false)[0];
 if(ground&&ground.distance<best)return ()=>goPlot(index)
 }
 if(obj)return obj.fn;
 let pt=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
 if(pt&&outline.visible&&Math.abs(pt.x-outline.position.x)<1.65&&Math.abs(pt.z-outline.position.z)<2.4)return visitLand;
 return null
}


const sign=pin('',visitLand);
for(const t of timber)t.btn=pin('🪓',()=>cut(t));
let cutting=null,route=[],hover=-1;
function syncMap(){
 addPlots();
 let complete=clearedLand(),goal=zones[complete];
 frames.forEach((f,i)=>f.visible=false);
 borders.forEach((b,i)=>b.visible=i===s.land);
 outline.visible=!!goal;
 if(goal)outline.position.set(goal[2],0,goal[3]);
 sign.hidden=!goal||clearing();
 if(!sign.hidden)sign.textContent='+ '+goal[0]+' · '+goal[1]+' xu';
 for(const t of timber){
 t.g.visible=t.k>=complete&&!(t.k===s.land-1&&s.cuts.includes(t.j));
 t.btn.hidden=!t.g.visible||!clearing()||t.k!==s.land-1;
 t.btn.disabled=!!cutting
 }
}

const particles=new T.BufferGeometry(),points=Float32Array.from({length:1500},()=>R()*22-11);
particles.setAttribute('position',new T.BufferAttribute(points,3));
const rain=new T.Points(particles,new T.PointsMaterial({size:.055,color:0xe4f9ff,transparent:true,opacity:.78}));scene.add(rain);
// Soft flakes share one draw call. Wrap in world space, away from the camera.
const flakeGeo=new T.BufferGeometry();
flakeGeo.setAttribute('position',new T.BufferAttribute(Float32Array.from({length:8500*3},()=>Math.random()),3));
const snowfall=new T.Points(flakeGeo,new T.ShaderMaterial({
 uniforms:{seconds:{value:0},screenScale:{value:1}},
 transparent:true,depthWrite:false,
 vertexShader:`
 uniform float seconds,screenScale;
 varying float alpha;
 void main(){
  float seed=position.x*942.0;
  float size=fract(seed*19.37);
  float t=seconds;
  vec3 p=vec3(mod(position.x*36.+t*.32,36.)-18.,mod(position.y*16.-t*(.78+size*.78),16.),position.z*42.-24.);
  p.x+=.54*sin(t*.91+seed)+.21*sin(t*1.6+seed);
  p.z+=.41*cos(t*.74+seed);
  vec4 v=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*v;
  gl_PointSize=clamp(screenScale*(.035+.075*size)/max(1.,-v.z),1.4,12.);
  alpha=(.62+.36*size)*smoothstep(.02,.42,p.y)*smoothstep(.8,3.,-v.z)*(1.-smoothstep(27.,46.,-v.z));
 }`,
 fragmentShader:`
 varying float alpha;
 void main(){
  float d=length(gl_PointCoord-.5);
  gl_FragColor=vec4(.91,.97,1.,alpha*(1.-smoothstep(.19,.5,d)));
 }`
}));
snowfall.frustumCulled=false;snowfall.visible=false;scene.add(snowfall);

function refresh(){syncMap();
 rain.visible=wetNow();
 soil.forEach((m,i)=>{
 if(plants[i])scene.remove(plants[i]);plants[i]=null;
 let p=s.plots[i],tag=tags[i];m.visible=isPlaced(i+18)||placement?.i===i+18;
 const [x,z]=site(18+i);m.position.set(x,.15,z);plotGroups[i].position.set(x,0,z);plotGroups[i].visible=m.visible;
 plotGroups[i].userData.lines.visible=!p&&!!s.tilled[i];
 m.material.color.set(p?.wet?0x341609:p||s.tilled[i]?0x753418:0xae7641);
 tag.hidden=!m.visible||!p||(visiting&&ripe(p))||(!ripe(p)&&p.wet);tag.innerHTML=tag.hidden?'':cropBadges[+ripe(p)];tag.setAttribute('aria-label',ripe(p)?'Thu hoạch':'Tưới nước');
 if(!p||!m.visible)return;
 let stage=stageOf(p);
 let a=makeGardenPlant(crops[p.k][0],stage);
 if(i>=s.legacy)a.scale.multiplyScalar(.8);if(stage===1)a.scale.multiplyScalar(.68);
 a.position.copy(m.position);a.position.y=.27;a.rotation.y=Math.sin(i*2.4)*.32;scene.add(a);plants[i]=a
 });resize()
}
const clamp=T.MathUtils.clamp;
const farmer=new T.Group();scene.add(farmer);farmer.position.z=1.2;farmer.scale.setScalar(1.22);
let action=null,until=0;
const view={yaw:.22,pitch:.72,dist:13,yawT:.22,pitchT:.72,distT:13,follow:true};
const target=new T.Vector3(0,1,1.2),goalPoint=new T.Vector3(),screenPoint=new T.Vector3();
function project(el,x,y,z){
 const v=screenPoint.set(x,y,z).project(cam);
 el.style.visibility=v.z>1||v.z< -1||Math.abs(v.x)>1||Math.abs(v.y)>1?'hidden':'';
 el.style.left=(v.x+1)*innerWidth/2+'px';el.style.top=(1-v.y)*innerHeight/2+'px'
}
function updateCamera(dt){
 if(indoors)return roomCam();
 const e=1-Math.exp(-dt*9);
 for(let key of ['yaw','pitch','dist'])view[key]+=(view[key+'T']-view[key])*e;
 if(view.follow)goalPoint.set(farmer.position.x,1+Math.max(0,-view.pitch)*5+farmer.position.y*.48,farmer.position.z);
 target.lerp(goalPoint,Math.min(1,dt*12));
 const d=view.dist,flat=d*Math.cos(view.pitch);
 cam.position.set(target.x+flat*Math.sin(view.yaw),target.y+d*Math.sin(view.pitch),target.z+flat*Math.cos(view.yaw));
 cam.position.y=Math.max(.51,cam.position.y);cam.lookAt(target);cam.updateMatrixWorld();
 
 const rear=target.z<site(16)[1]-1.96&&cam.position.z>site(16)[1]-1.51&&view.pitch<1.24;
 cottageGroup.visible=!rear;document.body.classList.toggle('rear',rear);
 $('trip').hidden=!pending;
 if(pending)$('trip').textContent='Đang đến · '+pending.name;
 $('markers').style.setProperty('--badge',Math.max(.47,Math.min(1,innerHeight/d/62)));
 tags.forEach((tag,i)=>{
 if(!tag.hidden){let v=soil[i].position;project(tag,v.x+.51,.43,v.z+.52)}
 });
 const goal=zones[clearedLand()];
 for(let i=1;i<6;i++){
 let b=pens3D[i].button,[x,z]=site(i);
 b.hidden=!isPlaced(i)||!(target.z< -5.1||!view.follow&&view.dist>17);
 if(!b.hidden){
 let txt=types[i][0]+' '+statusOf(i);
 if(b.textContent!==txt)b.textContent=txt;
 project(b,x,2.18,z-.4)
 }
}
 if(!sign.hidden&&goal)project(sign,goal[2],1.06,goal[3]-(s.land===0?1.56:0));
 for(let t of timber)if(!t.btn.hidden)project(t.btn,t.g.position.x,2.35,t.g.position.z)
}
function resize(){
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
 if(canvas.clientWidth!==innerWidth||canvas.clientHeight!==innerHeight){r.setPixelRatio(Math.min(devicePixelRatio,1.6));r.setSize(innerWidth,innerHeight)}
 updateCamera(0)
}
function inspect(x,z,d,yaw,pitch){
 view.follow=false;goalPoint.set(x,.32,z);
 view.distT=d;view.pitchT=pitch;view.yawT=yaw;updateCamera(1)
}
function overview(){inspect(0,s.land?-5:-7,Math.max(39,23/cam.aspect),.025,1.39)}
function focusZone(k){const [x,z]=zones[k].slice(2,4);inspect(x,z,Math.max(9.8,6/cam.aspect),.14,1.1)}
function followPlayer(){
 if(!view.follow){view.distT=Math.min(view.distT,13);view.pitchT=.72}
 view.follow=true
}
function zoomBy(f){if(indoors){if(!roomEdit)roomZoom=clamp(roomZoom*f,.85,2.4);return}view.distT=clamp(view.distT/f,2.2,view.follow?30:Math.max(30,24/cam.aspect))}
addEventListener('resize',()=>{resize();if(placement)return layoutCamera();if(!view.follow&&view.distT>16)overview()});
refresh();updateCamera(1);if(matchMedia('(pointer:fine)').matches)note('WASD để đi · Kéo chuột xoay máy · ? để xem phím');

function pick(e){
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);
 let hit=ray.intersectObjects(soil.filter(m=>m.visible).concat(plants.filter(Boolean)),false)[0];return hit?Math.max(soil.indexOf(hit.object),plants.indexOf(hit.object)):-1
}
function highlight(i){
 if(hover>=0)soil[hover].material.emissive.set(0);
 hover=i;if(i>=0)soil[i].material.emissive.set(0x291405);
 canvas.style.cursor=i>=0?'pointer':'grab';hint(i)
}
const keys=new Set(),stick={x:0,y:0},velocity=new T.Vector2();
let airborne=0,vy=0,level=0;
function passable(x,z){
 if(indoors)return walkHome(x,z);
 if(s.ground[cellKey(x,z)]==="water")return false;
 if(z< -21.55||z>12.6||Math.abs(x)>11.45)return false;
 const ax=Math.abs(x);
 if(!visiting&&vanHere()&&Math.abs(x-2.66)<2.32&&Math.abs(z-10.9)<1.12)return false;
 if(z>9.32||z< -19.32||ax>8.94){
  if([[9.74,-8.1],[-9.85,2.7],[9.7,2.67],[-10.5,-10.2],[8.8,-6.7]].some(([a,b])=>Math.hypot(x-a,z-b)<.48))return false;
  return true
 }
 if(z>3.93&&ax<.7)return true;
 if(z< -18.69||z>8.7||ax>8.32)return false;
 if(z>3.93&&(!s.land||x<(s.land>=2?-8.32:-4.31)||x>(s.land===4?8.32:s.land===3?4.3:.73)))return false;
 
 
 for(let i=108;i<108+s.orchard.length;i++)if(isPlaced(i)&&blocks(i,x,z))return false;
 for(let i=0;i<18;i++)if(isPlaced(i)&&blocks(i,x,z))return false;
 return !timber.some(t=>t.g.visible&&Math.hypot(x-t.g.position.x,z-t.g.position.z)<.45)
}
function floorAt(x,z){
 if(indoors)return .045;
 const k=s.ground[cellKey(x,z)];if(k==="bridge")return .13;if(k==="hill")return .35;
 return soil.some(m=>m.visible&&Math.abs(x-m.position.x)<m.scale.x/2&&Math.abs(z-m.position.z)<m.scale.z/2)?.275:.026
}
// Find a walkable route to a marked tree even from the side yard.
function pathTo(x,z){
 const f=farmer.position,queue=[[f.x,f.z,-1]],seen=new Set();
 for(let i=0;i<queue.length;i++){
 let [a,b]=queue[i];
 if(Math.hypot(x-a,z-b)<.32){
 let path=[[x,z]];
 for(let n=i;n>0;n=queue[n][2])path.push(queue[n].slice(0,2));
 return path.reverse()
 }
 for(let [u,v] of [[.25,0],[-.25,0],[0,.25],[0,-.25],[.25,.25],[-.25,.25],[.25,-.25],[-.25,-.25]]){
 let X=a+u,Z=b+v,k=Math.round(X*4)+','+Math.round(Z*4);
 if(!seen.has(k)&&passable(X,Z)){seen.add(k);queue.push([X,Z,i])}
 }
 }
 return []
}
function movePlayer(dt,now){
 const key=(a,b)=>Number(keys.has(a)||keys.has(b));
 let x=key('d','arrowright')-key('a','arrowleft')+stick.x,z=key('w','arrowup')-key('s','arrowdown')-stick.y;
 if(fieldJob&&Math.hypot(x,z)>.01)cancelTrip();
 if(indoors&&roomEdit||gathering||placement||modal.open||cutting){velocity.set(0,0);return false}
 let mag=Math.hypot(x,z),run=keys.has('shift')||Math.hypot(stick.x,stick.y)>.96;
 if(sitting){velocity.set(0,0);return false}
 if(mag>.01||airborne){followPlayer();cancelTrip();action=null;until=0}
 const speed=(run?3.8:1.8)/Math.max(1,mag),sn=Math.sin(view.yaw),cs=Math.cos(view.yaw);
 velocity.lerp(new T.Vector2((cs*x-sn*z)*speed,(-sn*x-cs*z)*speed),Math.min(1,dt*14));
 let f=farmer.position,n=Math.ceil(dt/.025);
 for(let i=0;i<n;i++){
 let X=f.x+velocity.x*dt/n,Z=f.z+velocity.y*dt/n;
 if(passable(X,f.z))f.x=X;if(passable(f.x,Z))f.z=Z
 }
 const v=velocity.length();
 if(v>.08){
 let angle=Math.atan2(velocity.x,velocity.y)-farmer.rotation.y;
 farmer.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*16)
 }
 if(airborne||vy>0){
 vy-=15*dt;airborne=Math.max(0,airborne+vy*dt);if(!airborne)vy=0
 }
 if(!airborne&&v<.08)return false;
 const clip=airborne?'jump':v>2.6?'run':'walk';
 if(CH)playBase(CH,clip,.14,airborne?1.18:clamp(v/CH.gs[clip],.65,2.4));
 return true
}
function jump(){if(fieldJob)cancelTrip();endPat();
 if(gathering)return;
 if(sitting)return standUp();
 if(!modal.open&&!cutting&&!vy){followPlayer();vy=5.95;airborne=.001}
}
function interact(){
 if(siteDistance(12)<1.65)return sitDown();
 if(visiting)return wave();
 let v=farmer.position;
 for(const t of timber)if(!t.btn.hidden&&v.distanceTo(t.g.position)<2.2)return cut(t);
 if(festive.visible&&siteDistance(6)<2.21)return visitTree();
 if(vanHere()&&Math.hypot(farmer.position.x-2.66,farmer.position.z-10.9)<3.4)return market(vanMenu);
 if(Math.hypot(v.x-localSite(16,1,2)[0],v.z-localSite(16,1,2)[1])<1.46)return house();
 for(let i=0;i<6;i++)if(isPlaced(i)&&siteDistance(i)<(i?2.63:2.91))return visitPen(i);
 let best=2.15,index=-1;
 soil.forEach((m,i)=>{if(!m.visible)return;let dx=m.position.x-v.x,dz=m.position.z-v.z;
 let cost=Math.hypot(dx,dz)-.49*(dx*Math.sin(farmer.rotation.y)+dz*Math.cos(farmer.rotation.y));
 if(cost<best&&Math.hypot(dx,dz)<2.15){best=cost;index=i}});
 if(index>=0)goPlot(index);else note('Đến gần luống, ao hoặc chuồng')
}

addEventListener('keydown',e=>{
 let k=e.key.toLowerCase();
 if(modal.open||e.ctrlKey||e.altKey||e.metaKey)return;
 if([' ','arrowleft','arrowright','arrowdown','arrowup'].includes(k))e.preventDefault();
 if(indoors&&e.repeat&&!["w","s","a","d","arrowleft","arrowright","arrowup","arrowdown"].includes(k))return;
 if(indoors&&!e.repeat&&homeKey(e,k))return;if(indoors&&roomEdit)return;keys.add(k);if(e.repeat)return;
 if(k==='h'||k==='escape'&&document.body.classList.contains('scenic'))return toggleScenic();
 if(k==='q'||k==='r')view.yawT+=(k==='q'?1:-1)*Math.PI/4;
 if(k===' ')jump();
 if((k==='e'||k==='f'||k==='enter')&&!cutting)interact();
 if(k==='Escape'){standUp();cancelTrip()};if(k==='c')followPlayer()
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
addEventListener('blur',()=>{keys.clear();stick.x=stick.y=0;velocity.set(0,0)});
const pad=$('pad');
function steer(e){
 const rect=pad.getBoundingClientRect(),x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2;
 const length=Math.max(34,Math.hypot(x,y));stick.x=x/length;stick.y=y/length;
 pad.firstElementChild.style.transform='translate('+stick.x*32+'px,'+stick.y*32+'px)'
}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);steer(e)};
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))steer(e)};
pad.onlostpointercapture=()=>{stick.x=stick.y=0;pad.firstElementChild.style.transform=''};
function toggleScenic(){if(placement||modal.open)return;document.body.classList.toggle('scenic');$('hideHud').blur();stick.x=stick.y=0}
let drag=null,hold,pinch=null;
const touches=new Map();
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.0012))};
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);
 if(touches.size>1){clearTimeout(hold);drag=null;pinch=gap();return}
 const i=indoors?-1:pick(e);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:view.yawT,pitch:view.pitchT,i,used:e.button!==0};
 if(!document.body.classList.contains("scenic")&&!visiting&&i>=0&&!drag.used)hold=setTimeout(()=>{if(drag&&!drag.moved&&!cutting){drag.used=true;fieldMenu(i)}},500)
};
function gap(){let [a,b]=touches.values();return Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))}
canvas.onpointermove=e=>{
 if(touches.has(e.pointerId))touches.set(e.pointerId,[e.clientX,e.clientY]);
 if(touches.size>1){let dist=gap();zoomBy(dist/pinch);pinch=dist;return}
 if(!drag)return indoors||visiting?undefined:highlight(pick(e));
 if(drag.id!==e.pointerId)return;
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(Math.hypot(dx,dy)<6&&!drag.moved)return;
 if(indoors){
  clearTimeout(hold);
  if(roomEdit){
   if(!drag.moved&&!chosen)homeHit({clientX:drag.x,clientY:drag.y});
   if(chosen)previewPiece(homePoint(e))
  }
  drag.moved=true;return
 }
 drag.moved=true;clearTimeout(hold);highlight(-1);
 view.yawT=drag.yaw-dx*.008;view.pitchT=clamp(drag.pitch+dy*.005,-.19,1.45)
};
canvas.onpointerleave=()=>highlight(-1);
canvas.onpointercancel=e=>{touches.delete(e.pointerId);drag=null;clearTimeout(hold)};
canvas.onpointerup=e=>{
 touches.delete(e.pointerId);
 if(!drag||drag.id!==e.pointerId)return;
 let d=drag;drag=null;clearTimeout(hold);
 if(d.used||d.moved)return;
 if(document.body.classList.contains("scenic"))return toggleScenic();if(cutting)return;
 if(indoors)return homeHit(e);const fn=scenePick(e);if(fn)fn()
};

let avatarRequest=0;
function avatarMenu(){
 show('Nhân vật','<p>Đổi nhân vật tại chỗ, giữ nguyên vườn và kho đồ.</p>'+[['f','Nữ'],['m','Nam'],['u','Unknown']].map(([id,n])=>'<div class="row">'+n+'<button data-person="'+id+'" onclick="loadAvatar(this.dataset.person)">'+(s.avatar===id?'Đang dùng':'Chọn')+'</button></div>').join(''))
}
async function loadAvatar(id,initial=false){
 const request=++avatarRequest;
 if(!initial){modal.close();note('Đang đổi nhân vật…')}
 try{
  let c=CHARS[id];
  if(!c){
   const buf=await b64bufAsync(await charData(id));
   const g=await new Promise((ok,no)=>new T.GLTFLoader().parse(buf,'',ok,no));
   c=CHARS[id]=id==='u'?buildUnknown(g):buildChar(g)
  }
  if(request!==avatarRequest)return;
  if(gathering)return;endPat();if(CH)farmer.remove(CH.root);CH=c;farmer.add(c.root);if(!visiting)s.avatar=id;idleTime=0;ui()
 }catch(err){console.error(err);note('Không tải được nhân vật');if(!CH&&id!=='f')loadAvatar('f',true)}
}
loadAvatar(visiting?localAvatar():s.avatar,true);
setInterval(updateGrowth,1000);

function cut(t){
 if(gathering||cutting||t.btn.hidden||!clearing())return;
 cancelTrip();velocity.set(0,0);cutting=t;t.elapsed=0;syncMap();
 endPat();let v=t.g.position;route=pathTo(v.x-.69,v.z);action={name:'chop',angle:Math.PI/2};
 if(!route.length){cutting=null;syncMap();note('Hãy đến gần cây hơn');action=null}
}
function animateFarmer(i,name){
 let bubble=tags[i].cloneNode(false);bubble.hidden=false;bubble.className='burst';
 bubble.textContent=name==='dig'?'⛏':name==='water'?'💦':name==='plant'?'🌱':'✨';
 $('markers').append(bubble);setTimeout(()=>bubble.remove(),800);
 let v=soil[i].position;action={name,angle:Math.atan2(v.x-farmer.position.x,v.z-farmer.position.z)}
}
const atmosphere={
  zenith:{value:new T.Color()}, horizon:{value:scene.fog.color}, solar:{value:new T.Vector3()},
  daylight:{value:1}, cover:{value:0}, twilight:{value:0}, drift:{value:0}, pulse:{value:0}, low:{value:false}
};
const dome=new T.Mesh(new T.SphereGeometry(105,32,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:atmosphere,
  vertexShader:`
    varying vec3 ray;
    void main(){ ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`
    varying vec3 ray;
    uniform vec3 zenith,horizon,solar;
    uniform float daylight,cover,twilight,drift,pulse;
    uniform bool low;
    float hash(vec2 p){
      vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float noise2d(vec2 p){
      vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                 mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      vec3 d=normalize(ray);
      float y=max(d.y,0.), a=dot(d,solar), sunward=max(a,0.), moonward=max(-a,0.);
      vec3 col=mix(horizon,zenith,1.-exp(-3.8*y));
      col+=twilight*vec3(.68,.19,.042)*pow(sunward,6.)*exp(-4.*y);
      float clear=1.-cover*.92;
      col+=clear*daylight*vec3(1.,.72,.38)*(.37*pow(sunward,75.)+2.*smoothstep(.9986,.9991,a));
      col+=clear*(1.-daylight)*vec3(.68,.78,1.)*(.14*pow(moonward,80.)+smoothstep(.9981,.9987,-a));
      if(y>.001){
        vec2 st=d.xz/(y+1.)*171.;
        float star=step(.987,hash(floor(st)))*(1.-smoothstep(.015,.19,length(fract(st)-.5)));
        col+=vec3(star*clear*(1.-daylight)*smoothstep(.02,.22,y));
        vec2 p=d.xz/(y+.09)*2.1+vec2(drift,.26*drift);
        float v=.6*noise2d(p)+.27*noise2d(p*2.17+9.);
        v+=low?.065:.13*noise2d(p*5.3);
        float cloud=smoothstep(.6-.54*cover,.83-.52*cover,v)*smoothstep(0.,.14,y);
        vec3 vapour=mix(vec3(.037,.055,.105),vec3(1.,.98,.93),daylight);
        vapour*=1.13-.47*v-.48*cover;
        vapour+=vec3(.55,.18,.05)*twilight*sunward;
        col=mix(col,vapour,cloud*.94);
      }
      gl_FragColor=vec4(col+vec3(.48,.63,1.)*pulse,1.);
      #include <encodings_fragment>
    }`
}));
dome.renderOrder=-1000; dome.frustumCulled=false; scene.add(dome);

const haloMap=painted(128,p=>{
 let g=p.createRadialGradient(256,256,1,256,256,256);
 for(let [d,c] of [[0,'#fff'],[.14,'#ffedbaac'],[.4,'#ffb14b45'],[1,'#ff923000']])g.addColorStop(d,c);
 p.fillStyle=g;p.fillRect(0,0,512,512)
});
const glows=[];
function halo(parent,x,y,z,size){
 let m=new T.Sprite(new T.SpriteMaterial({map:haloMap,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
 m.position.set(x,y,z);m.scale.setScalar(size);parent.add(m);glows.push(m);return m
}
function warm(x,y,z,strength,reach,isTree=false){
 let l=new T.PointLight(0xffa749,0,reach,1.65);l.position.set(x,y,z);scene.add(l);lightSites.push({l,strength,isTree})
}
for(let i=7;i<=11;i++){
 warm(0,1.79,0,2.6,4.8);ornaments[i].add(lightSites.at(-1).l);halo(ornaments[i],0,1.95,.18,1.82)
}
for(let x of [-4.51,-1.49]){warm(x,1.46,-3.04,1.45,3.14);cottageGroup.add(lightSites.at(-1).l);halo(cottageGroup,x,1.4,-3.34,1.49)}
warm(-6,1.55,-4.1,1.1,3.35);cottageGroup.add(lightSites.at(-1).l);
for(let l of xmasLights)halo(l,0,0,0,3.4);
const starGlow=halo(noel,0,3.86,.114,.86);
const starLit={value:0};
const setupXmas=xmasMat.onBeforeCompile;
xmasMat.onBeforeCompile=sh=>{
 setupXmas(sh);sh.uniforms.starLit=starLit;
 sh.vertexShader='varying float treeY;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntreeY=position.y;');
 sh.fragmentShader='uniform float starLit; varying float treeY;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.58,.074)*starLit*smoothstep(.872,.89,treeY);');
};
xmasMat.customProgramCacheKey=()=>'treeStar';
const skyColor=n=>new T.Color(n).convertSRGBToLinear();
const shades=[0x101b48,0x389bea,0xfe9370,0x323e70,0xffefd2,0xff9964,0x64849b,0xb8c8cf,0x95adff,0xffeed1,0xffa567].map(skyColor);
let weatherCover=.15,mist=0,skyStamp=-1;
const skyMix=(a,b,t)=>a+(b-a)*t;
function skyTick(dt,now){
 if(!visiting&&Date.now()>=s.nextWeather){setClimate(pickClimate());refresh();ui();note(wetNow()?'Mưa đang tưới vườn':climate[s.weather])}
 const h=hour(),phase=(h-6)*Math.PI/12;
 const f=T.MathUtils.smoothstep(Math.sin(phase),-.27,.27),tw=4*f*(1-f),dark=1-f;
 pondFx.daylight.value=f;pondFx.rainfall.value=wetNow()?1:0;
 const w=s.weather,storm=w==='storm';
 weatherCover=skyMix(weatherCover,({clear:.105,cloudy:.59,rain:.81,storm:.98,fog:.51,snow:.66})[w],Math.min(1,dt*.85));
 mist=skyMix(mist,w==='fog'?1:w==='snow'?.24:0,Math.min(1,dt*.8));
 const cover=weatherCover,flash=storm?Math.pow(Math.max(0,Math.sin(now*.00072)),160)*.34:0;
 const a=atmosphere;
 dome.position.copy(cam.position);
 a.zenith.value.copy(shades[0]).lerp(shades[1],f).lerp(shades[2],tw*.6).lerp(shades[6],cover*f*.74);
 a.horizon.value.copy(shades[3]).lerp(shades[4],f).lerp(shades[5],tw*.83).lerp(shades[7],cover*f);
 a.daylight.value=f;a.twilight.value=tw;a.cover.value=cover;a.drift.value=now*.000073;a.pulse.value=flash;
 a.solar.value.set(-Math.cos(phase),Math.sin(phase),-.36).normalize();
 light.position.set(-11*Math.cos(phase)*(h>18||h<6?-1:1),6+9*Math.abs(Math.sin(phase)),4.4);
 light.color.copy(shades[8]).lerp(shades[9],f).lerp(shades[10],tw);
 light.intensity=(.29+f*.85)*(1-cover*.88)+flash;
 hemi.color.copy(shades[8]).lerp(skyColor(0xe8f4ff),f);hemi.groundColor.copy(shades[0]).lerp(skyColor(0xe7bdab),f);
 hemi.intensity=.34+f*.31+flash;
 scene.fog.density=Math.min(.011+mist*.076+cover*.009,(.23+mist*.64)/view.dist);
 const glow=T.MathUtils.smoothstep(dark,.06,.87);
 for(let {l,strength,isTree} of lightSites)l.intensity=isTree&&s.stored?0:strength*glow;
 glassMat.emissiveIntensity=glow*1.82;lanternMat.emissiveIntensity=glow*2.4;
 starLit.value=glow*1.29;
 for(let g of glows)g.material.opacity=(!cottageGroup.visible&&g.parent===scene&&g.position.z===-3.34)?0:glow*.69;
 if(Math.floor(now/500)!==skyStamp){skyStamp=Math.floor(now/500);clockLabel()}
}


// Keep the walking anchor in the aisle. Blend the model back onto the seat.
let sitting=false,seatBlend=0;
function standUp(){if(sitting&&view.follow)view.distT=10;document.body.classList.remove('seated');sitting=false;$('stand').hidden=true}
function sitDown(){
 if(sitting)return standUp();
 const [x,z]=site(12);
 travel(...localSite(12,0,.82),()=>{
  sitting=true;document.body.classList.add('seated');farmer.rotation.y=turnAngle(12);const [sx,sz]=localSite(12,0,.82);farmer.position.set(sx,0,sz);velocity.set(0,0);idleTime=0;until=0;
  $('stand').hidden=false;view.yawT=view.yaw+Math.atan2(Math.sin(turnAngle(12)+.36-view.yaw),Math.cos(turnAngle(12)+.36-view.yaw));view.pitchT=.39;view.distT=5.15;
  if(CH)playBase(CH,'idle',.2)
 },'Ghế gỗ')
}
function poseSeat(c,amount,time){
 const root=c.root;
 root.position.set(0,0,0);root.rotation.x=0;
 if(amount<=0)return;
 const t=amount*amount*(3-2*amount),b=c.bones;
 if(!b.Hips){
  root.position.set(0,((indoors?.58:.441)+.009*Math.sin(time*2))*t,-(indoors?chairShift||.54:.54)*t);
  root.rotation.x=-.11*t;return
 }
 const saved=[];
 c.restoreSeat=()=>{for(const [bone,q] of saved)bone.quaternion.copy(q)};
 const pos=o=>root.parent.worldToLocal(o.getWorldPosition(new T.Vector3()));
 function aim(name,end,x,y,z){
  const from=b[name],to=b[end];if(!from||!to)return;
  saved.push([from,from.quaternion.clone()]);const a=pos(from),d=pos(to).sub(a).normalize(),goal=new T.Vector3(x,y,z).normalize();
  const frame=root.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(from.parent.getWorldQuaternion(new T.Quaternion())).invert();
  const q=new T.Quaternion().setFromUnitVectors(d.applyQuaternion(frame),goal.applyQuaternion(frame));
  from.quaternion.premultiply(new T.Quaternion().slerp(q,t))
 }
 for(const side of ['Left','Right']){
  const sign=side==='Left'?1:-1;
  aim(side+'UpLeg',side+'Leg',sign*.16,-.08,1);
  aim(side+'Leg',side+'Foot',0,-1,.14+.11*Math.sin(time*2+sign));
  aim(side+'Arm',side+'ForeArm',sign*.17,-1,.23);
  aim(side+'ForeArm',side+'Hand',-sign*.25,-.53,.88);
 }
 const hip=pos(b.Hips);
 root.position.set(-hip.x*t,((indoors?.68:.56)-hip.y)*t,(-(indoors?chairShift||.64:.64)-hip.z)*t)
}
// Sparse terrain overrides on a 0.75 m grid. Paths, grass and flowers are paintable.
const terrainLayer=new T.Group();scene.add(terrainLayer);
const cellKey=(x,z)=>Math.round(x/.75)+','+Math.round(z/.75);
function terrainAt(x,z){
 const override=(placement?.draft||s.ground)[cellKey(x,z)];
 if(override)return override;
 return (Math.abs(x)<.61&&z>=-6&&z<10.6||Math.abs(z-3)<.36&&Math.abs(x)<8.5||Math.abs(z+3)<.36&&x>=-7.6&&x<5.5||Math.abs(z+9)<.36&&x>=-6.6&&x<=0)?'road':'grass'
}
let surfaceKey='';
function renderGround(){
 const key=JSON.stringify(placement?.draft||s.ground);
 if(key===surfaceKey)return;surfaceKey=key;
 for(const m of terrainLayer.children)m.dispose?.();
 terrainLayer.clear();const old=rand;rand=1721;
 for(let i=-11;i<=11;i++)for(let j=-25;j<=14;j++){
  const x=i*.75,z=j*.75,kind=terrainAt(x,z);
  if(kind==='water'||kind==='bridge'){
   box((i+j)%2?0x38b6bc:0x40bec0,x,.008,z,.754,.028,.754);
   for(let n=0;n<2;n++)box(0x9be9dd,x+R()*.28-.14,.027,z+R()*.55-.28,.12+.15*R(),.008,.023);
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(!['water','bridge'].includes(terrainAt(x+dx*.75,z+dz*.75)))box(0x94dfba,x+dx*.35,.025,z+dz*.35,dx?.055:.754,.02,dz?.055:.754);
   if(kind==='bridge'){
    const cross=['bridge','water'].includes(terrainAt(x,z+.75))||['bridge','water'].includes(terrainAt(x,z-.75));
    for(let n=-2;n<=2;n++)box(n%2?0xa46238:0xc4824b,x+(cross?n*.15:0),.074,z+(cross?0:n*.15),cross?.144:.75,.085,cross?.75:.144);
    for(let k of [-1,1])box(0x76462c,x+(cross?0:k*.32),.124,z+(cross?k*.32:0),cross?.75:.043,.05,cross?.043:.75)
   }
  }else if(kind==='hill'){
   box(0x947143,x,.14,z,.751,.28,.751);box(0x8ec749,x,.303,z,.755,.094,.755);
   for(let j=0;j<3;j++)round(0xb5d956,x+R()*.5-.25,.35,z+R()*.5-.25,.09,.048,.12)
  }else if(kind==='road'){
   box(0xdfb474,x,.006,z,.759,.022,.759);
   path(x,z,.96,.96)
  }else if((placement?.draft||s.ground)[cellKey(x,z)]){
   for(let n=0;n<6;n++)tuft(x+R()*.68-.34,z+R()*.68-.34,.12+R()*.12);
   if(kind==='flowers')for(let n=0;n<3;n++)flower(x+R()*.58-.29,z+R()*.58-.29,[0xffce39,0xfff7e5,0xfa859e][n],.23+R()*.12)
  }
 }
 flush(terrainLayer);rand=old
}
function withinGarden(x,z,w=0,h=0){
 if(Math.abs(x)+w>8.69||z-h< -18.9)return false;
 if(z+h<=4.04)return true;
 const k=clearedLand();
 return k>0&&z+h<=8.75&&x-w>=(k>=2?-8.6:-4.3)&&x+w<=(k===4?8.6:k===3?4.3:.73)
}
function paintMode(kind){
 startLayout(12);if(!placement)return;
 document.body.dataset.tool=kind;placement.paint=kind;$('rotateBtn').hidden=true;placement.draft={...s.ground};stamp.visible=false;
 $('itemName').textContent=({road:'Lát đường',grass:'Trồng cỏ',flowers:'Cỏ hoa',water:'Kênh nước',bridge:'Cầu gỗ',hill:'Nâng đất'})[kind];
 $('locationHint').textContent='Kéo để vẽ · Hủy để hoàn tác';$('placeBtn').disabled=false;$('placeBtn').textContent='Lưu'
}
function brushAt(v){
 if(placement.last&&v){const p=placement.last,n=Math.ceil(p.distanceTo(v)/.32);for(let j=1;j<n;j++)brushCell(p.clone().lerp(v,j/n))}
 placement.last=v;brushCell(v);renderGround()
}
function brushCell(v){
 if(!v)return;
 const x=Math.round(v.x/.75)*.75,z=Math.round(v.z/.75)*.75;
 if(!withinGarden(x,z))return;
 const kind=placement.paint;
 if(['water','bridge','hill'].includes(kind)){
  if(Math.abs(x)<.75&&z>=1||Math.hypot(x-farmer.position.x,z-farmer.position.z)<.7)return;
  for(let i=0;i<108+s.orchard.length;i++)if(isPlaced(i)){
   const [a,b]=site(i),[w,h]=sizeOf(i);
   if(Math.abs(x-a)<w+.37&&Math.abs(z-b)<h+.37)return
  }
  if(kind==='bridge'&&!['bridge','water'].includes(terrainAt(x,z))){$('locationHint').textContent='Tô cầu lên kênh nước';return}
 }
 const k=cellKey(x,z);if(placement.draft[k]===placement.paint)return;
 placement.draft[k]=placement.paint
}
function plotOrigin(i){
 const [x,z]=beds[bedOf(i)],row=i<12?Math.floor(i/4):Math.floor(i%6/2);
 return [x+(i%2-.5)*1.55,z+1.55*(row-1)]
}
function turnAngle(i){return (s.turns[i]||0)*Math.PI/2+(i===12?Math.PI:0)}
function localSite(i,x,z){let a=turnAngle(i),[u,v]=site(i);return [u+x*Math.cos(a)+z*Math.sin(a),v+z*Math.cos(a)-x*Math.sin(a)]}
function syncHouse(){
 for(const [n,dx,dz] of [[7,1,.25],[8,-2,-.39]]){
  const [x,z]=localSite(16,dx,dz);sites[n].rotation.y=turnAngle(16);sites[n].position.set(x,sites[n].position.y,z);sites[n].updateMatrixWorld()
 }
}


function syncFurniture(){
 syncHouse();renderGround();orchardTree.visible=isPlaced(17);

 const key=JSON.stringify([s.layout,s.turns,s.packed,s.ground,s.plots.length])+s.pens.map(p=>+p.built).join('')+s.stored;
 if(meadow.userData.key===key)return;
 meadow.userData.key=key;
 for(const m of meadow.children)m.dispose?.();
 meadow.clear();const old=rand;rand=75294;
 for(let j=0;j<900;j++){
  const x=R()*27-13.5,z=9.45+R()*5;if(Math.abs(z-10.9)<1.42)continue;
  if(Math.abs(x)<.93)continue;
  tuft(x,z,.13+R()*.17);if(j%12===0)flower(x,z,j%2?cream:0xffbc39,.32)
 }
 for(let j=0;j<3650;j++){
  const x=R()*26-13,z=-8.9-R()*14;
  if(s.ground[cellKey(x,z)]||terrainAt(x,z)==='road')continue;
  tuft(x,z,(.14+.16*R())*(1+.17*Math.sin(x*2+z)));
  if(j%13===0)flower(x,z,[0xffc645,0xfff6d2,0xff99ac,0xc096ff][j%4],.24+.15*R())
 }
 for(let j=0;j<1880;j++){const x=R()*17-8.5,z=R()*18-9;if(!s.ground[cellKey(x,z)]&&terrainAt(x,z)!=='road'){tuft(x,z,.14+R()*.09);if(j%25===0)flower(x,z,j%2?cream:0xffbd2a,.25)}}
 flush(meadow);rand=old;
 for(const mesh of meadow.children){
  for(let j=0;j<mesh.count;j++){
   mesh.getMatrixAt(j,tmp.matrix);const e=tmp.matrix.elements;
   for(let i=0;i<108+s.orchard.length;i++)if(isPlaced(i)&&blocks(i,e[12],e[14])){
    mesh.setMatrixAt(j,new T.Matrix4().makeTranslation(0,-5,0));break
   }
  }
  mesh.instanceMatrix.needsUpdate=true
 }
}
const meadow=new T.Group();scene.add(meadow);


for(let i=0;i<18;i++)if(i!==5)(i===0?duckPond:i<6?pens3D[i].g:i===6?festive:i===15?stallGroup:i===16?houseRoot:i===17?orchardTree:ornaments[i]).rotation.y=turnAngle(i);syncFurniture();let prev=performance.now();
const winter=makeWinter();
function tick(now){driveVan(now);
 let idleDelta=Math.max(0,(now-prev)/1000),dt=Math.min(idleDelta,.12);prev=now;
 if(!indoors){petTick(dt,now/1000);drift(now);animateStock(now*.001)}remoteTick(dt);
 if(sitting&&[...keys].some(k=>['a','d','s','w','arrowleft','arrowright','arrowup','arrowdown'].includes(k))||sitting&&Math.hypot(stick.x,stick.y)>.05)standUp();
 seatBlend=clamp(seatBlend+(sitting?1:-1)*dt*2.45,0,1);
 const moving=movePlayer(dt,now);if(!moving&&fieldJob&&!modal.open&&!placement)advanceJob();if(moving||route.length||action||cutting||pending||modal.open||now<until)idleTime=0;
 if(!moving){if(modal.open&&!cutting&&!action){if(CH&&now>until)playBase(CH,'idle')}
 else if(route.length){
 let v=farmer.position;
 let distance=dt*4.35;
 while(route.length&&distance>0){
 const [tx,tz]=route[0],ax=tx-v.x,az=tz-v.z,len=Math.hypot(ax,az);
 if(len>.001)farmer.rotation.y=Math.atan2(ax,az);
 if(len<=distance){v.x=tx;v.z=tz;route.shift();distance-=len}
 else{v.x+=ax/len*distance;v.z+=az/len*distance;break}
 }
 if(CH)playBase(CH,'run',.1,1.75)
 }else if(pending){
 const job=pending;pending=null;
 if(Math.hypot(job.x-farmer.position.x,job.z-farmer.position.z)<.45)job.fn()
 }else if(petting){patLoop(dt)
 }else if(action){
 farmer.rotation.y=action.angle;
 if(CH){if(CH.base===action.name){CH.clips[action.name].a.reset().play();CH.clips[action.name].s.reset().play()}playBase(CH,action.name,.12,cutting?1.55:1.68)}
 until=now+(CH?.clips[action.name]?.dur||1)*590;action=null
 }else if(cutting){
 let t=cutting;t.elapsed+=dt;
 if(t.elapsed>.34){
 if(!t.hit){ping(160);t.hit=true}
 let f=Math.min(1,(t.elapsed-.34)/.55);t.g.rotation.z=-1.48*f*f;t.g.scale.setScalar(1-f**4);
 if(f===1){
 cutting=null;finishCut(t.k,t.j)
 }
 }
 }else if(now>until&&CH){idleTime+=idleDelta;playBase(CH,!sitting&&idleTime>20&&CH.clips.dance?'dance':'idle',.4);}
 }level+=(floorAt(farmer.position.x,farmer.position.z)-level)*Math.min(1,dt*15);
 farmer.position.y=(1-seatBlend)*level+airborne;
 windTime.value=now*.001;
 xmasLights.forEach((l,i)=>l.scale.setScalar(.093+.023*Math.sin(now*.003+i*2.1)));
 if(CH){if(CH.restoreSeat){CH.restoreSeat();CH.restoreSeat=null}CH.mixer.update(dt);CH.updateHands?.(dt);poseSeat(CH,seatBlend,now*.001)}updateCamera(dt);
 winter.tick(Math.min(idleDelta,1),now,moving);
 if(indoors){r.render(cabin,lens);requestAnimationFrame(tick);return}
 if(rain.visible){for(let i=1;i<points.length;i+=3){points[i]-=dt*8;if(points[i]<0)points[i]+=11}particles.attributes.position.needsUpdate=true}
 plants.forEach((p,i)=>{if(p)p.rotation.z=.032*Math.sin(now*.002+i)});
 skyTick(dt,now);
 snowfall.visible=s.weather==='snow';
 if(snowfall.visible){
  snowfall.material.uniforms.seconds.value=now*.001;
  snowfall.material.uniforms.screenScale.value=canvas.height
 }
 r.render(scene,cam);requestAnimationFrame(tick)
}
requestAnimationFrame(tick)















