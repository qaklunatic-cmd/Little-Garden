'use strict';
const varieties=[
 ['🍎','Táo',12,30,20,5,0xe82e26],
 ['🍊','Cam',20,45,30,8,0xff9613],
 ['🥭','Xoài',30,60,40,12,0xffc323]
];
const groves=new Map();
let sapling=0;
function fruitMenu(){
 show('Vườn cây ăn quả','<p>Trồng một lần, thu 3 quả mỗi lứa. Cây tự lớn và ra quả lại, kể cả khi bạn đóng game.</p>'+varieties.map(([icon,n,cost,first,again,value],k)=>
 '<div class="row"><span>'+icon+' '+n+'<small>Lứa đầu '+first+' phút · Sau đó '+again+' phút</small></span><button onclick="selectTree('+k+')" '+(cost>s.cash||s.orchard.length>=12?'disabled':'')+'>Trồng · '+cost+' xu</button></div>').join('')+
 '<h3>Kho trái cây · '+s.orchard.length+'/12 cây</h3>'+varieties.map(([icon,n,c,f,a,v],k)=>'<div class="row">'+icon+' '+n+' × '+s.fruit[k]+'<button onclick="sellFruit('+k+')" '+(s.fruit[k]?'':'disabled')+'>Bán hết · '+s.fruit[k]*v+' xu</button></div>').join(''))
}
function sellFruit(k){s.cash+=s.fruit[k]*varieties[k][5];s.fruit[k]=0;ui();fruitMenu()}
function selectTree(k){
 if(visiting||gathering||airborne||cutting)return note("Đợi nhân vật dừng lại");
 sapling=k;const i=s.orchard.length+108;
 if(i>=120)return;
 if(placement)stopLayout();
 growModel(i,k,0);startLayout(i)
}
function growModel(i,k,stage){
 const prev=groves.get(i);
 if(prev?.userData.phase===k*10+stage)return;
 if(prev){scene.remove(prev);prev.children.forEach(m=>m.dispose?.())}
 const g=new T.Group();groves.set(i,g);g.userData.phase=k*10+stage;
 const seed=rand;rand=409+i*137;
 shadeAt(0,0,1.95,1.6);
 shape(stem,bark,0,.76,0,.27,1.52,.27);
 for(let j=0;j<7;j++){
  const a=j*2.4,r=j?.51:0,x=r*Math.cos(a),z=r*Math.sin(a),y=j?1.52+.28*Math.sin(j*4):2.03;
  const axis=new T.Vector3(x,y-.77,z);
  tmp.position.set(x*.5,.77+axis.y*.5,z*.5);tmp.scale.set(.11,axis.length(),.11);
  tmp.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());tmp.updateMatrix();
  if(!batches.has(branch))batches.set(branch,[]);
  batches.get(branch).push([tmp.matrix.clone(),new T.Color(bark).convertSRGBToLinear()]);
  for(let n=0;n<9;n++){
   let b=n*2.4,d=R()*.32,w=.62+R()*.45;
   shape(crowns[0],j%2?0xd7f2b8:0xb9e2a8,x+d*Math.cos(b),y+R()*.36,z+d*Math.sin(b),w,w*.94,w,b,-.27-R()*1.15,n)
  }
 }
 if(stage>=2)for(let j=0;j<13;j++){
  let a=j*2.4,r=.87+.08*Math.sin(j*3),x=r*Math.cos(a),z=r*Math.sin(a),y=1.46+.34*Math.sin(j*4);
  if(stage===2){
   for(let b=0;b<5;b++)round(0xfff1dd,x+.061*Math.cos(b*1.257),y+.06*Math.sin(b*1.257),z,.094,.1,.096);
   round(0xffbd20,x,y,z,.08,.08,.11);continue
  }
  const w=stage===3?.17:.294;
  round(stage===3?0x95c13c:varieties[k][6],x,y,z,w,k===2?w*1.43:w,w,a,.08,k===2?.46:0);
  round(0x529432,x+.054,y+w*.53,z,.206,.065,.114,a,.2,.45)
 }
 flush(g);rand=seed;g.scale.setScalar([.29,.62,1,1,1][stage]);scene.add(g);
 g.position.set(site(i)[0],0,site(i)[1]);furnishingNames[i]=varieties[k][0]+' '+varieties[k][1]
}
function fruitStage(o){
 const pct=(Date.now()-o.start)/(o.due-o.start);
 return pct>=1?4:o.again?(pct<.48?2:3):Math.max(0,Math.floor(pct*4))
}
function refreshOrchard(){
 for(const [i,g] of groves)if(i>=108+s.orchard.length&&placement?.i!==i)g.visible=false;
 s.orchard.forEach((o,j)=>{
  let i=108+j;if(placement?.i===i)return;
  growModel(i,o.k,fruitStage(o));const g=groves.get(i);g.visible=isPlaced(i);g.position.set(site(i)[0],0,site(i)[1])
 })
}
function pickTree(i){
 const o=s.orchard[i-108];if(!o||!isPlaced(i)||visiting)return;
 visitSite(i,()=>{
  if(Date.now()<o.due)return note(varieties[o.k][1]+' · Còn '+timeLabel(o.due-Date.now()));
  beginHarvest(i,o)
 },varieties[o.k][1])
}
function receiveFruit(i,o){
 if(s.orchard[i-108]!==o||Date.now()<o.due)return;
 s.fruit[o.k]+=3;o.start=Date.now();o.due=o.start+varieties[o.k][4]*60000;o.again=true;
 refreshOrchard();ui();note('+3 '+varieties[o.k][0]+' · Bán tại Cây quả');ping(850)
}
refreshOrchard();setInterval(refreshOrchard,1000);

spawnPet('dog',0,-2.6).catch(console.error);spawnPet('cat',-.1,2.85).catch(console.error);
