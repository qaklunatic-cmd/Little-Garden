'use strict';
// One cached, indexed mesh per crop and growth phase. Dimensions are in plot units.
const makeGardenPlant=(()=>{
 const T=THREE,cache=new Map(),V=T.Vector3,{sin,cos,PI}=Math,tau=2*PI;
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
 function breeze(shader){
  shader.uniforms.gardenWind=windTime;
  shader.vertexShader='uniform float gardenWind;attribute float flutter;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float t=gardenWind*2.1+modelMatrix[3].x*1.3+modelMatrix[3].z;
   transformed.x+=position.y*.023*sin(t)+flutter*.045*sin(t+position.z*4.);
   transformed.y+=flutter*.032*sin(t*1.45+position.x*5.+position.z*2.);
  `)
 }
 mat.onBeforeCompile=depth.onBeforeCompile=breeze;
 function build(kind,stage){
  const xyz=[],colors=[],flow=[],indices=[];
  function put(v,c,f=0){xyz.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b);flow.push(f)}
  function grid(m,n,fn,reverse=false){
   let start=flow.length;
   for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
    fn(i/m,j/n);
    if(i&&j){const a=start+(j-1)*(m+1)+i-1,b=a+1,c=a+m+1,d=c+1;
     if(reverse)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c)}
   }
  }
  const green=0x7eb524,lime=0xa7cf35,deep=0x4b931c,gold=0xffb324;
  function oval(x,y,z,w,h,d,col,tilt=0,taper=0,lobes=0,detail=10){
   const c=new T.Color(col).convertSRGBToLinear();
   grid(detail,Math.ceil(detail*.65),(u,v)=>{
    const a=u*tau,b=(v-.5)*PI,t=sin(b),r=cos(b)*(1+t*taper)*(1+lobes*.048*cos(a*8));
    let dx=r*w*cos(a),dy=h*t;
    put(new V(x+dx*cos(tilt)-dy*sin(tilt),y+dy*cos(tilt)+dx*sin(tilt),z+r*d*sin(a)),c.clone().multiplyScalar(.84+.16*t))
   },true)
  }
  function rod(a,b,r,col=deep,tip=r){
   const axis=b.clone().sub(a).normalize(),side=new V(0,0,1).cross(axis);
   if(side.lengthSq()<.001)side.set(1,0,0);side.normalize();
   const up=axis.clone().cross(side),c=new T.Color(col).convertSRGBToLinear();
   grid(8,1,(u,v)=>{let t=r+(tip-r)*v;put(a.clone().lerp(b,v).addScaledVector(side,t*cos(u*tau)).addScaledVector(up,t*sin(u*tau)),c)})
  }
  // Arched blades with folded midrib, tapered edges and a slightly scalloped silhouette.
  function blade(x,y,z,a,len,width,lift,bend,col,scallop=0){
   const base=new T.Color(col).convertSRGBToLinear(),rib=new T.Color(0xd6e960).convertSRGBToLinear(),ex=cos(a),ez=sin(a);
   grid(8,14,(u,v)=>{
    let side=u*2-1,arc=sin(v*PI),shape=Math.pow(Math.max(0,arc),.66);
    let off=side*width*shape*(1+scallop*.16*sin(7*PI*v))+.085*len*v*sin(v*PI+a);
    const along=len*v+Math.abs(side)*width*.17*arc;
    let height=lift*v+bend*arc-width*arc*(.28*side*side+.12*Math.abs(side))+.09*off*sin(a*4+v*4);
    const c=base.clone().lerp(rib,.15*v+(side===0?.32:.02)).multiplyScalar(.66+.37*v+.1*side);
    put(new V(x+along*ex-off*ez,y+height,z+along*ez+off*ex),c,v*v)
   },true)
  }
  function fan(x,y,z,n,len,w,lift,bend,phase=0,frill=0){
   for(let j=0;j<n;j++){let a=phase+j*tau/n;
    blade(x,y,z,a,len*(.92+.11*cos(3*a)),w,lift+len*.14*sin(a*4),bend,[green,deep,0x85bd2b,0x5f9d20][j%4],frill)}
  }
  function bloom(x,y,z,r,color=0xfff9df){
   for(let j=0;j<5;j++){let a=j*tau/5;oval(x+r*.58*cos(a),y+r*.5*sin(a),z-r*.26*sin(a),r*.47,r*.51,r*.34,color,0,0,0,8)}
   oval(x,y+.02,z+r*.28,.4*r,.4*r,.35*r,0xffae13)
  }
  const stem=(x,h,z)=>rod(new V(0,0,0),new V(x,h,z),.04,0x548e21,.026);
  const mature=stage===5,fruit=stage>=4;
  if(stage===0){
   oval(0,-.033,0,.36,.126,.3,0x9e5528);
   oval(0,.096,0,.092,.052,.061,0xfbbc44,.22);
  }else if(stage===1){
   stem(0,.19,0);for(let j=0;j<2;j++)blade(0,.16,0,j*PI+.18,.24,.106,j?.18:.12,.066,j?lime:green)
  }else if(kind==='carrot'){
   const bunch=fruit?[[-.32,-.13],[.32,-.15],[0,.27]]:[[0,0]];
   for(const [x,z] of bunch){
    const scale=mature?1:stage===4?.78:stage===3?.68:.54;
    const h=.49*scale;
    if(stage>2)oval(x,h*.35,z,.179*scale,h*.66,.175*scale,0xff8315,x*.22,.47,0,18);
    for(let j=0;j<4;j++){
     const a=j*2.4+x*4,dx=.21*cos(a)*scale,dz=.21*sin(a)*scale;
     const end=h+(.358+.065*cos(j*3))*scale;
     rod(new V(x,stage>2?h*.8:0,z),new V(x+dx,end,z+dz),.023,green,.014);
     for(let sign of [-1,1])blade(x+dx*.7,end-.11*scale,z+dz*.7,a+sign*.86,.204*scale,.106*scale,.07*scale,.075*scale,j%2?green:0x86bf27,1);
     blade(x+dx,end,z+dz,a,.19*scale,.112*scale,.076*scale,.083*scale,j%2?lime:green,1)
    }
   }
  }else if(kind==='tomato'){
   let h=stage===2?.62:stage===3?.9:1.23;
   stem(0,h,0);
   for(let j=0;j<3;j++)fan(0,h*(.43+.27*j),0,4,.45,.154,.021,.155,j*1.7,.7);
   if(stage===3){bloom(-.24,.61,.24,.124,0xffca28);bloom(.2,.69,.23,.108,0xffca28)}
   if(fruit){
    for(let sign of [-1,1]){
     const x=sign*.55;
     rod(new V(x,0,-.12),new V(x,1.25,-.12),.046,0xbc7836);
     oval(x,1.25,-.12,.047,.014,.047,0xffda87);
     for(let h of [.52,1.04])for(let n=0;n<3;n++)oval(x,h+n*.027,-.12,.061,.018,.061,0xf6c36b)
    }
    for(let h of [.54,1.07])rod(new V(-.56,h,-.12),new V(.56,h,-.12),.023,0xc68c4c);
    for(let [x,y,z] of [[-.31,.84,.22],[.3,.89,.16],[0,.43,.37],[-.35,.35,-.035],[.34,.38,-.034]]){
     const r=mature?.209:.168;
     rod(new V(0,y+.32,0),new V(x,y+r*.81,z),.017,deep);
     oval(x,y,z,r,r*.91,r,mature?0xf63219:0x96c628,0,.05,.34,20);
     fan(x,y+r*.93,z,5,r*.77,.035,-.07,.026,x*4);
     oval(x-.068,y+r*.46,z+.8*r,.033,.019,.018,mature?0xffa372:0xc6eb60)
    }
   }
  }else if(kind==='straw'){
   const h=stage===2?.29:.55;
   stem(0,h,0);
   fan(0,h*.53,0,8,.55,.193,-.112,.178,.42,1);
   fan(0,h*.85,0,6,.42,.181,.016,.182,.77,1);
   fan(0,h,0,4,.27,.157,.16,.09,.14,.9);
   if(stage===3){bloom(-.19,.59,.31,.146);bloom(.21,.65,.3,.127)}
   if(fruit)for(let [x,y,z] of [[-.35,.417,.305],[.34,.48,.316],[0,.255,.51],[.12,.4,-.4]]){
    rod(new V(0,h,0),new V(x,y+.175,z),.018);
    oval(x,y,z,.168,.211,.163,mature?0xf42128:0x9fc637,0,.36,0,18);
    for(let j=0;j<3;j++)for(let n=0;n<9;n++){
     let a=(n+j*.5)*tau/9,t=(j-1)*.46,r=.17*Math.sqrt(1-t*t)*(1+.36*t);
     oval(x+r*cos(a),y+.21*t,z+r*sin(a),.011,.018,.011,mature?0xffdd88:0xdaeb84,0,0,0,5)
    }
    fan(x,y+.199,z,5,.156,.047,-.057,.03,x*3)
   }
  }else if(kind==='pumpkin'){
   fan(0,.11,0,7,.57,.225,.055,.183,0,.92);
   stem(0,.57,-.19);fan(0,.53,-.18,5,.4,.187,.082,.145,.35,.85);
   if(stage===3)bloom(0,.44,.28,.19,0xffb60e);
   if(fruit){
    for(let j=0;j<9;j++){
     let a=tau*j/9;
     oval(.25*cos(a),.37,.16+.25*sin(a),.204,.349,.197,mature?0xff9010:green,0,0,0,14)
    }
    rod(new V(0,.59,.16),new V(-.08,.84,.12),.074,0x60812e,.039)
   }
  }else if(kind==='corn'){
   const h=stage*.323;stem(0,h,0);
   for(let j=0;j<stage+3;j++)blade(0,h*(.16+.084*j),0,j*2.78,.52,.114,.025,.16+j*.019,j%2?green:0x77ae24);
   if(fruit)for(let n=-2;n<=2;n++)rod(new V(0,h-.12,0),new V(n*.063,h+.14-Math.abs(n)*.04,0),.023,gold,.008);
   if(mature)for(let sign of [-1,1]){
    for(let j=0;j<8;j++)for(let n=0;n<9;n++){
     let a=n*tau/9,r=.091-.0017*(j-2)**2;
     oval(sign*(.182+j*.021)+r*cos(a),.76+j*.066,.16+r*sin(a),.045,.048,.045,(n+j)%3?0xffbf20:0xffda45,0,0,0,6)
    }
    blade(0,.57,.07,sign===1?.38:PI-.38,.49,.137,.46,-.118,green)
   }
  }else if(kind==='wheat'){
   for(let j=0;j<9;j++){
    let a=j*2.4,x=.434*cos(a)*Math.sqrt(j/9),z=.434*sin(a)*Math.sqrt(j/9),h=stage*.205+.112*cos(a*2);
    let c=mature?0xf5ac16:0x9abc23;
    rod(new V(x*.7,0,z*.7),new V(x,h,z),.018,c);
    for(let n of [-1,1])blade(x*.82,h*.31,z*.82,a+n*1.4,.26,.052,.36,.112,mature?0xe7af22:green);
    if(fruit)for(let n=0;n<7;n++){
     let b=n%2?1:-1;
     oval(x+b*.034,h-.19+n*.058,z,.048,.093,.05,mature?0xffbc14:lime,-b*.56,.13,0,8)
    }
   }
  }else{
   const h=.22*stage;stem(0,h,0);
   for(let j=1;j<=3;j++)fan(0,h*j/3,0,4,.43,.16,-.015,.144,j*1.74);
   if(stage===3)bloom(0,.58,.29,.11);
   if(fruit)for(let i=0;i<5;i++){
    const a=i*2.4,x=.39*cos(a),z=.39*sin(a),y=.87-.075*i;
    rod(new V(0,y+.1,0),new V(x,y,z),.017);
    oval(x+.028,y-.126,z,.087,.238,.074,mature?0xeaa123:0x64902a,.21);
    for(let j=0;j<3;j++)oval(x+j*.028,y-.12*j,z,.082,.12,.078,mature?0xf9b92b:0x83b929,.18)
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setAttribute('flutter',new T.Float32BufferAttribute(flow,1));geo.setIndex(indices);geo.computeVertexNormals();
  return geo
 }
 return (name,stage)=>{
  const key=name+stage;
  if(!cache.has(key))cache.set(key,build(name,stage));
  const mesh=new T.Mesh(cache.get(key),mat);
  mesh.customDepthMaterial=depth;mesh.castShadow=mesh.receiveShadow=true;return mesh
 }
})();

