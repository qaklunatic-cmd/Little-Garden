'use strict';
const furnishingNames=[...types.map(t=>t[0]+' '+t[1]),'🎄 Thông Noel',...Array.from({length:5},(_,j)=>'🏮 Đèn vườn '+(j+1)),'🪑 Ghế gỗ','🌺 Bồn hoa hồng','🪻 Bồn hoa tím','⛱ Quầy nông sản','🏡 Nhà vườn','🌳 Cây bóng mát',...Array.from({length:36},(_,i)=>'Ô ruộng '+(i+1))];
const objectAt=i=>i>=18?plotGroups[i-18]:i===17?orchardTree:i===16?houseRoot:i===15?stallGroup:i===0?duckPond:i<6?pens3D[i].g:i===6?festive:ornaments[i];
function layoutMenu(){
 show('Xây dựng & sắp xếp','<div class="jump"><button onclick="paintMode(&quot;grass&quot;)">🌱 Cỏ</button><button onclick="paintMode(&quot;flowers&quot;)">🌼 Hoa</button><button onclick="paintMode(&quot;road&quot;)">Lối đi</button><button onclick="ranchMenu(&quot;build&quot;)">Xây chuồng</button></div><p>Chọn trên bản đồ hoặc chọn tên bên dưới. Mỗi ô ruộng giữ nguyên cây khi di chuyển.</p><button class="primary" onclick="chooseFurniture()">Chọn trực tiếp trên bản đồ</button>'+furnishingNames.map((n,i)=>!isPlaced(i)&&i!==6?'':'<div class="row">'+n+'<button onclick="startLayout('+i+')">'+(isPlaced(i)?'Di chuyển':'Đặt lại')+'</button></div>').join(''))
}
function ports(i){
 const [x,z]=site(i),[w,h]=sizeOf(i);
 return [[x,z+h+.38],[x-w-.38,z],[x+w+.38,z],[x,z-h-.38]]
}
function visitSite(i,fn,title){
 const f=farmer.position;
 let p=ports(i).sort(([x,z],[a,b])=>Math.hypot(x-f.x,z-f.z)-Math.hypot(a-f.x,b-f.z)).find(([x,z])=>passable(x,z)&&pathTo(x,z).length);
 if(p)travel(...p,fn,title);else note('Hãy chừa lối đi cạnh công trình')
}
const stamp=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,opacity:.46,depthTest:false,depthWrite:false}));
stamp.rotation.x=-Math.PI/2;stamp.renderOrder=500;stamp.visible=false;scene.add(stamp);
const frameLine=new T.LineSegments(new T.EdgesGeometry(stamp.geometry),new T.LineBasicMaterial({color:0xffffff,transparent:true,depthTest:false}));
frameLine.renderOrder=501;stamp.add(frameLine);
function locationError(i,x,z){
 const [w,h]=sizeOf(i),over=(a,b,c,d)=>Math.abs(x-a)<w+c&&Math.abs(z-b)<h+d;
 if(!withinGarden(x,z,w,h))return 'Cần đất đã mở';
 if(i<18&&(over(0,1.85,.42,1.37)||over(farmer.position.x,farmer.position.z,.27,.27)))return 'Chừa chỗ đứng và lối vào';
 if(i<18&&over(0,3.25,8.5,.24))return 'Chừa lối mở vườn';
 for(let j=0;j<18+s.plots.length;j++)if(i!==j&&isPlaced(j)&&over(...site(j),...sizeOf(j)))return 'Vướng '+furnishingNames[j];
 return ''
}
function previewAt(x,z){
 const p=placement,{i}=p,g=objectAt(i);
 p.x=x;p.z=z;g.position.set(x,0,z);
 if(i>=18){soil[i-18].position.set(x,.15,z);plants[i-18]?.position.set(x,.27,z)}
 stamp.position.set(x,.3,z);p.error=locationError(i,x,z);
 stamp.material.color.set(p.error?0xff3737:0x4cee92);
 $('locationHint').textContent=p.error||'Chạm hoặc kéo để đổi vị trí';
 $('placeBtn').disabled=!!p.error
}
function layoutCamera(){inspect(0,-4.35,Math.max(36*innerHeight/Math.max(120,innerHeight-90),20/cam.aspect),0,1.555)}
function startLayout(i){
 if(i===5||visiting)return;standUp();
 if(cutting||airborne)return note('Hãy đợi nhân vật dừng lại');
 modal.close();cancelTrip();keys.clear();stick.x=stick.y=0;
 placement={i,view:{...view},goal:goalPoint.clone()};
 if(i>0&&i<6)populate(i);
 objectAt(i).visible=true;
 document.body.classList.add('editing');$('designer').hidden=false;
 $('itemName').textContent=furnishingNames[i]+(i<6&&!isPlaced(i)?' · '+types[i][2]+' xu':'');
 stamp.visible=true;const [w,h]=sizeOf(i);stamp.scale.set(w*2,h*2,1);
 layoutCamera();previewAt(...site(i))
}
function stopLayout(){
 if(!placement)return;
 const {i,view:v,goal}=placement,[x,z]=site(i),g=objectAt(i);
 g.position.set(x,0,z);g.visible=isPlaced(i);
 stamp.visible=false;placement=null;$('placeBtn').hidden=false;document.body.classList.remove('editing');$('designer').hidden=true;
 renderGround();if(i>=18)refresh();$('placeBtn').textContent='Đặt ở đây';Object.assign(view,v);goalPoint.copy(goal);updateCamera(1)
}
// Validate all service points on the proposed map before committing a change.
function checkLayout(i,x,z){
 const layout=s.layout,stored=s.stored,built=i<6&&s.pens[i].built;
 try{
  s.layout={...layout,[i]:[x,z]};
  if(i<6)s.pens[i].built=true;if(i===6)s.stored=false;
  const seen=new Set(),q=[[0,1.25]];
  for(let k=0;k<q.length;k++){
   const [a,b]=q[k];
   for(const [u,v] of [[a+.25,b],[a-.25,b],[a,b+.25],[a,b-.25]]){
    let id=u*512+v;
    if(!seen.has(id)&&passable(u,v)){seen.add(id);q.push([u,v])}
   }
  }
  const reach=([a,b])=>passable(a,b)&&seen.has(Math.round(a*4)*128+Math.round(b*4)/4);
  if(!reach([farmer.position.x,farmer.position.z])||!reach([site(16)[0]+1,site(16)[1]+2.87])||!ports(15).some(reach)||!reach([site(12)[0],site(12)[1]-.82]))return false;
  for(let j=0;j<=6;j++)if(isPlaced(j)&&!ports(j).some(reach))return false;
  if(s.plots.some((_,j)=>!reach(site(j+18))))return false;return i>6||ports(i).filter(reach)
 }finally{s.layout=layout;s.stored=stored;if(i<6)s.pens[i].built=built}
}
function confirmLayout(){
 if(placement?.paint){s.ground=placement.draft;stopLayout();syncFurniture();ui();note('Đã lưu mặt vườn');return}
 if(!placement||placement.selecting||placement.error)return;
 const {i,x,z}=placement,options=checkLayout(i,x,z);
 if(!options){$('locationHint').textContent='Cần chừa lối đi rộng hơn';return}
 const build=i<6&&!isPlaced(i);
 function commit(){
  if(build){if(s.cash<types[i][2])return note('Chưa đủ xu');s.cash-=types[i][2];s.pens[i].built=true;perform('build',x,z)}
  if(i===6)s.stored=false;
  s.layout[i]=[x,z];let g=objectAt(i);g.position.set(x,0,z);g.visible=true;
  if(i<6){let box=sites[i?i-1:5];box.position.set(x,box.position.y,z);box.updateMatrixWorld()}
  syncFurniture();refresh();ui();ping(840);note('Đã đặt '+furnishingNames[i])
 }
 stopLayout();
 if(build){let p=options.find(([a,b])=>passable(a,b)&&pathTo(a,b).length);if(p)travel(...p,commit,types[i][1]);else note('Không có lối đi')}
 else commit()
}
function placePointer(e){
 if(!placement||e.target!==canvas)return;
 e.stopImmediatePropagation();
 if(e.type==='pointerdown')canvas.setPointerCapture(e.pointerId);
 if(e.type==='pointermove'&&!e.buttons)return;
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);
 let v=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
 if(placement.paint){brushAt(v);return}
 if(placement.selecting){
  if(e.type==='pointerup'){
   const hitPlot=ray.intersectObjects(soil,false)[0];if(hitPlot){const n=soil.indexOf(hitPlot.object);stopLayout();startLayout(n+18);return}
   const items=furnishingNames.map((_,i)=>i).filter(i=>isPlaced(i));
   const hits=items.map(i=>[i,ray.intersectObject(objectAt(i),true)[0]?.distance??Infinity]).sort((a,b)=>a[1]-b[1]);
   const i=hits[0][1]<Infinity?hits[0][0]:items.find(j=>blocks(j,v.x,v.z));
   if(i!==undefined){stopLayout();startLayout(i)}
  }
  return
 }
 if(v)previewAt(Math.round(v.x*4)/4,Math.round(v.z*4)/4)
}
for(const type of ['pointerdown','pointermove','pointerup'])window.addEventListener(type,placePointer,true);
window.addEventListener('wheel',e=>{if(placement)e.stopImmediatePropagation()},true);
window.addEventListener('resize',()=>{if(placement)layoutCamera()});
window.addEventListener('keydown',e=>{
 if(!placement)return;
 e.stopImmediatePropagation();if(e.key==='Escape')stopLayout();
 else if(e.key==='Enter'){e.preventDefault();confirmLayout()}
 else if(!placement.paint&&!placement.selecting&&e.key.startsWith('Arrow')){e.preventDefault();previewAt(placement.x+.25*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),placement.z+.25*((e.key==='ArrowDown')-(e.key==='ArrowUp')))}
},true);


function chooseFurniture(){
 startLayout(12);if(!placement)return;
 placement.selecting=true;stamp.visible=false;$('placeBtn').hidden=true;
 $('itemName').textContent='Sắp xếp vườn';$('locationHint').textContent='Chạm ô ruộng, nhà, cây hoặc đồ vật'
}
