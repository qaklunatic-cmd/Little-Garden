'use strict';
const furnishingNames=[...types.map(t=>t[0]+' '+t[1]),'🎄 Thông Noel',...Array.from({length:5},(_,j)=>'🏮 Đèn vườn '+(j+1)),'🪑 Ghế gỗ','🌺 Bồn hoa hồng','🪻 Bồn hoa tím','⛱ Quầy nông sản','🏡 Nhà vườn','🌳 Cây bóng mát',...Array.from({length:90},(_,i)=>'Ô ruộng '+(i+1))];
const objectAt=i=>i>=108?groves.get(i):i>=18?plotGroups[i-18]:i===17?orchardTree:i===16?houseRoot:i===15?stallGroup:i===0?duckPond:i<6?pens3D[i].g:i===6?festive:ornaments[i];
function layoutMenu(){if(!gathering&&!placement)chooseFurniture()}
function editorTool(tool){
 if(placement?.paint){
  if(['road','grass','flowers','water','bridge','hill'].includes(tool)){
   placement.paint=tool;document.body.dataset.tool=tool;$('buildTray').hidden=true;
   $('itemName').textContent=({road:'Lát đường',grass:'Trồng cỏ',flowers:'Cỏ hoa',water:'Kênh nước',bridge:'Cầu gỗ',hill:'Nâng đất'})[tool];
   $('locationHint').textContent=tool==='bridge'?'Tô cầu lên kênh nước':'Kéo để vẽ · ↶ lùi một nét';return
  }
  const old=s.ground;s.ground=placement.draft;
  const ok=checkLayout(12,...site(12));s.ground=old;
  if(!ok){$('locationHint').textContent=placement.blocked||'Lối đi bị chặn · Thêm cầu hoặc hoàn tác';return}
  remember();s.ground=placement.draft;syncFurniture();ui()
 }
 if(tool==='fruit'){stopLayout();fruitMenu();return}
 if(tool==='build'){if(placement?.paint){stopLayout();chooseFurniture()}
  const tray=$('buildTray');
  tray.innerHTML=types.slice(1,5).map((t,j)=>s.pens[j+1].built?'':'<button onclick="stopLayout();startLayout('+(j+1)+')" '+(s.cash<t[2]?'disabled':'')+'>'+t[0]+' '+t[1]+' · '+t[2]+' xu</button>').join('')+(s.stored?'<button onclick="stopLayout();startLayout(6)">🎄 Đặt thông</button>':'')||'Đã xây đủ chuồng';
  tray.hidden=false;tray.dataset.mode='pens';return
 }
 if(!placement)return;
 
 stopLayout();
 if(tool==='move')chooseFurniture();
 
 else if(tool==='exit')return;
 else paintMode(tool);
}
function ports(i){
 const [x,z]=site(i),[w,h]=sizeOf(i);
 if((i>=1&&i<=4||i===15)&&s.turns[i]!=null){
  const d=baseSize(i)[1]+.38;
  return [0,.72,-.72].map(dx=>localSite(i,dx,d))
 }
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
 for(let u=Math.ceil((x-w-.37)/.75);u<=(x+w+.37)/.75;u++)for(let v=Math.ceil((z-h-.37)/.75);v<=(z+h+.37)/.75;v++)
  if(['bridge','water','hill'].includes(s.ground[u+','+v]))return 'Cần nền phẳng · Tô cỏ trước';
 if(!withinGarden(x,z,w,h))return 'Cần đất đã mở';
 if((i<18||i>=108)&&(over(0,1.85,.42,1.37)||over(farmer.position.x,farmer.position.z,.27,.27)))return 'Chừa chỗ đứng và lối vào';
 if((i<18||i>=108)&&over(0,3.25,8.5,.24))return 'Chừa lối mở vườn';
 for(let j=0;j<108+s.orchard.length;j++)if(i!==j&&!placement?.cells?.some(c=>c[0]===j)&&isPlaced(j)&&over(...site(j),...sizeOf(j)))return 'Vướng '+furnishingNames[j];
 return ''
}
function previewAt(x,z){
 if(placement.cells)return fieldPreview(x,z);
 const i=placement.i,old=s.turns;
 if(i<18)s.turns={...old,[i]:placement.turn};
 try{const [w,h]=sizeOf(i);stamp.scale.set(w*2,h*2,1);previewOne(x,z)}finally{s.turns=old}
}
function previewOne(x,z){
 const p=placement,{i}=p,g=objectAt(i);
 p.x=x;p.z=z;g.position.set(x,0,z);
 if(i>=18&&i<108){soil[i-18].position.set(x,.15,z);plants[i-18]?.position.set(x,.27,z)}
 stamp.position.set(x,.3,z);p.error=locationError(i,x,z);
 stamp.material.color.set(p.error?0xff3737:0x4cee92);
 $('locationHint').textContent=p.error||'Chạm hoặc kéo để đổi vị trí';
 $('placeBtn').disabled=!!p.error
}
let editorFocus=null;
const fingers=new Map();let pinchEdit=null,blockedTouch=false;
function layoutCamera(){
 const max=Math.max(36*innerHeight/Math.max(120,innerHeight-90),20/cam.aspect);
 editorFocus??={x:0,z:-4.35,d:max};
 editorFocus.d=clamp(editorFocus.d,6,max*1.12);
 inspect(editorFocus.x,editorFocus.z,editorFocus.d,0,1.555)
}
function mapPoint(x,y){
 ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam);
 return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3())
}
function mapZoom(x,y,ratio,px=x,py=y){
 const p=mapPoint(px,py);editorFocus.d*=ratio;layoutCamera();
 const q=mapPoint(x,y);
 editorFocus.x=clamp(editorFocus.x+p.x-q.x,-8,8);editorFocus.z=clamp(editorFocus.z+p.z-q.z,-18,8);
 layoutCamera()
}
function handleEdit(e){
 if(!placement||e.target!==canvas)return;
 e.stopImmediatePropagation();
 if(e.pointerType!=='touch')return placePointer(e);
 if(e.type==='pointerdown'){canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,start:e})}
 const t=fingers.get(e.pointerId);if(!t)return;
 t.x=e.clientX;t.y=e.clientY;
 if(fingers.size>1){
  const [a,b]=fingers.values(),x=(a.x+b.x)/2,y=(a.y+b.y)/2,d=Math.max(5,Math.hypot(a.x-b.x,a.y-b.y));
  if(pinchEdit)mapZoom(x,y,pinchEdit.d/d,pinchEdit.x,pinchEdit.y);
  pinchEdit={x,y,d};blockedTouch=true
 }
 if(!blockedTouch&&e.type!=='pointercancel'){
  if(t.start&&(e.type==='pointerup'||Math.hypot(t.x-t.start.clientX,t.y-t.start.clientY)>9)){placePointer(t.start);t.start=null}
  if(!t.start)placePointer(e)
 }
 if(e.type==='pointerup'||e.type==='pointercancel'){
  fingers.delete(e.pointerId);pinchEdit=null;if(!fingers.size)blockedTouch=false
 }
}

function startLayout(i){
 if(gathering||i===5||visiting)return;standUp();
 if(cutting||airborne)return note('Hãy đợi nhân vật dừng lại');
 modal.close();cancelTrip();keys.clear();stick.x=stick.y=0;
 document.body.dataset.tool='move';placement={i,turn:s.turns[i]||0,view:{...view},goal:goalPoint.clone()};
 if(i>0&&i<6)populate(i);
 objectAt(i).visible=true;
 $('rotateBtn').hidden=i>=18;$('singleBtn').hidden=true;
 $('packBtn').hidden=!(i===6||i>=17)||!isPlaced(i);
 if(i>=18&&i<108&&!isPlaced(i))refresh();
 document.body.classList.add('editing');$('designer').hidden=false;
 $('itemName').textContent=furnishingNames[i]+(i<6&&!isPlaced(i)?' · '+types[i][2]+' xu':'');
 stamp.visible=true;const [w,h]=sizeOf(i);stamp.scale.set(w*2,h*2,1);
 layoutCamera();previewAt(...site(i));$('cancelMove').hidden=false;
}
function stopLayout(){
 if(!placement)return;
 $('packBtn').hidden=true;$('rotateBtn').hidden=true;$('singleBtn').hidden=true;
 for(const m of fieldGhost.children)m.material.dispose();fieldGhost.clear();
 if(placement.i<18)objectAt(placement.i).rotation.y=turnAngle(placement.i);
 $('buildTray').hidden=true;
 const {i,view:v,goal}=placement,[x,z]=site(i),g=objectAt(i);
 g.position.set(x,0,z);g.visible=isPlaced(i);
 stamp.visible=false;placement=null;queueMicrotask(()=>{if(!placement){editorFocus=null;fingers.clear();blockedTouch=false;pinchEdit=null}});$('placeBtn').hidden=false;document.body.classList.remove('editing');$('designer').hidden=true;
 renderGround();if(i>=18&&i<108)refresh();$('placeBtn').textContent='Đặt ở đây';Object.assign(view,v);goalPoint.copy(goal);updateCamera(1)
}
// Validate all service points on the proposed map before committing a change.
function checkLayout(i,x,z){
 const packed=s.packed,layout=s.layout,stored=s.stored,built=i<6&&s.pens[i].built;
 try{
  s.packed=packed.filter(n=>n!==i);s.layout={...layout,[i]:[x,z]};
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
  const blocked=i=>{if(placement)placement.blocked='Không còn lối tới '+i;return false};
  if(placement)placement.blocked='';
  if(!reach([0,1.25])||!reach([0,3.25])||!reach([farmer.position.x,farmer.position.z]))return blocked('cổng vườn');
  if(!reach(localSite(16,1,2.87)))return blocked('cửa nhà');
  if(!ports(15).some(reach))return blocked('quầy');
  if(!reach(localSite(12,0,.82)))return blocked('ghế');
  for(let j=0;j<=6;j++)if(isPlaced(j)&&!ports(j).some(reach))return blocked(furnishingNames[j]);
  for(let j=108;j<108+s.orchard.length;j++)if(isPlaced(j)&&!ports(j).some(reach))return blocked(furnishingNames[j]);
  if(i>=108&&!ports(i).some(reach))return false;
  if((placement?.buy||placement?.restore)&&placement.cells.some(([id])=>!reach(site(id))))return false;
  if(s.plots.some((_,j)=>isPlaced(j+18)&&!reach(site(j+18))))return false;return i>6||ports(i).filter(reach)
 }finally{s.packed=packed;s.layout=layout;s.stored=stored;if(i<6)s.pens[i].built=built}
}
function confirmLayout(){
 if(placement?.paint)return editorTool('move')
 if(!placement||placement.selecting||placement.error)return;
 if(placement.cells)return placeField();
 const {i,x,z,turn}=placement,prior=s.turns;
 if(i<18)s.turns={...prior,[i]:turn};
 let options;try{options=checkLayout(i,x,z)}finally{s.turns=prior}
 if(!options){$('locationHint').textContent=placement.blocked||'Cần chừa lối đi rộng hơn';return}
 const plantTree=i===108+s.orchard.length,kind=sapling,build=i<6&&!isPlaced(i);
 function commit(){
  if(plantTree||build)changes.length=0;else remember();
  if(i<18){s.turns[i]=turn;objectAt(i).rotation.y=turnAngle(i)}
  if(plantTree){
   const c=varieties[kind];if(s.cash<c[2]||i!==108+s.orchard.length)return note('Chưa thể trồng');
   s.cash-=c[2];const start=Date.now();s.orchard.push({k:kind,start,due:start+c[3]*60000,again:false});perform('plant',x,z)
  }
  if(build){if(s.cash<types[i][2])return note('Chưa đủ xu');s.cash-=types[i][2];s.pens[i].built=true;perform('build',x,z)}
  if(i===6)s.stored=false;
  s.packed=s.packed.filter(n=>n!==i);s.layout[i]=[x,z];let g=objectAt(i);g.position.set(x,0,z);g.visible=true;
  if(i<6){let box=sites[i?i-1:5];box.position.set(x,box.position.y,z);box.updateMatrixWorld()}
  syncFurniture();refresh();ui();ping(840);note('Đã đặt '+furnishingNames[i])
 }
 stopLayout();
 if(plantTree){
  const port=[[x,z+1.42],[x-1.42,z],[x+1.42,z],[x,z-1.42]].find(([a,b])=>passable(a,b)&&pathTo(a,b).length);
  if(port)travel(...port,commit,varieties[kind][1]);else note('Hãy chừa lối đi')
 }else if(build){let p=options.find(([a,b])=>passable(a,b)&&pathTo(a,b).length);if(p)travel(...p,commit,types[i][1]);else note('Không có lối đi')}
 else{commit();chooseFurniture()}
}
function placePointer(e){
 if(!placement||e.target!==canvas)return;
 e.stopImmediatePropagation();
 if(e.type==='pointerdown'&&e.pointerType!=='touch')canvas.setPointerCapture(e.pointerId);
 if(e.type==='pointermove'&&!e.buttons)return;
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);
 let v=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
 if(placement.multi)return drawSelection(e,v);
 if(placement.paint){if(e.type==='pointerdown'){placement.last=null;(placement.strokes??=[]).push({...placement.draft})}brushAt(v);return}
 if(placement.selecting){
  if(e.type==='pointerdown'){
   const hitPlot=ray.intersectObjects(soil.filter(m=>m.visible),false)[0];if(hitPlot){const n=soil.indexOf(hitPlot.object);selectCells([18+n,...soil.flatMap((m,j)=>j!==n&&m.visible&&bedOf(j)===bedOf(n)?[18+j]:[])]);placement.origin=[e.clientX,e.clientY];return}
   const items=furnishingNames.map((_,i)=>i).filter(i=>isPlaced(i));
   const hits=items.map(i=>[i,ray.intersectObject(objectAt(i),true)[0]?.distance??Infinity]).sort((a,b)=>a[1]-b[1]);
   const i=hits[0][1]<Infinity?hits[0][0]:items.find(j=>blocks(j,v.x,v.z));
   if(i!==undefined){stopLayout();startLayout(i);placement.origin=[e.clientX,e.clientY]}
  }
  return
 }
 if(placement.origin){
  const [x,y]=placement.origin;
  if(Math.hypot(e.clientX-x,e.clientY-y)<5){if(e.type==='pointerup')placement.origin=null;return}
  placement.origin=null
 }
 if(v)previewAt(Math.round(v.x*4)/4,Math.round(v.z*4)/4)
}
for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])window.addEventListener(type,handleEdit,true);
window.addEventListener('wheel',e=>{if(!placement)return;e.stopImmediatePropagation();e.preventDefault();mapZoom(e.clientX,e.clientY,Math.exp(clamp(e.deltaY*.0014,-.6,.6)))},{capture:true,passive:false});
window.addEventListener('resize',()=>{if(placement)layoutCamera()});
window.addEventListener('keydown',e=>{
 if(!placement)return;
 e.stopImmediatePropagation();if(e.key==='Escape')stopLayout();else if(e.key.toLowerCase()==='r')rotateItem();else if(e.ctrlKey&&e.key.toLowerCase()==='z'){e.preventDefault();undoChange()}
 else if(e.key==='Enter'){e.preventDefault();confirmLayout()}
 else if(!placement.paint&&!placement.selecting&&e.key.startsWith('Arrow')){e.preventDefault();previewAt(placement.x+.25*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),placement.z+.25*((e.key==='ArrowDown')-(e.key==='ArrowUp')))}
},true);


function chooseFurniture(){
 startLayout(12);if(!placement)return;
 $('rotateBtn').hidden=true;$('cancelMove').hidden=true;placement.selecting=true;stamp.visible=false;$('placeBtn').hidden=true;
 $('itemName').textContent='Sắp xếp vườn';$('locationHint').textContent='Chọn vật để dời · Lăn chuột hoặc chụm để zoom'
}
function packItem(){
 if(!placement||placement.restore||placement.buy||placement.selecting||placement.paint||visiting)return;
 const i=placement.i;
 if((i!==6&&i<17)||!isPlaced(i))return;
 remember();if(i===6)s.stored=true;else s.packed.push(...(placement.cells?.map(c=>c[0])||[i]));
 stopLayout();syncFurniture();refresh();refreshOrchard();ui();chooseFurniture()
}
function storedList(){
 const ids=s.packed.slice().sort((a,b)=>a-b);
 const groups=[...new Set(ids.filter(n=>n>=18+s.legacy&&n<108).map(n=>bedOf(n-18)))];
 const full=groups.filter(b=>ids.filter(n=>n>=18&&n<108&&bedOf(n-18)===b).length===9);
 return '<h3>Ruộng và cây · '+ids.length+'</h3><p>Chọn trong Xây dựng rồi bấm Cất kho. Cây đã tưới và cây ăn quả vẫn lớn trong kho.</p>'+full.map(b=>'<button class="primary" onclick="restoreField('+b+')">Đặt cả luống '+(b-5)+' · 9 ô</button>').join('')+ids.map(i=>{
 const p=i>=18&&i<108?s.plots[i-18]:null;
 const label=p?crops[p.k][1]+" "+crops[p.k][2]+(ripe(p)?' · Đã chín':p.wet?' · Đang lớn':' · Cần tưới'):i>=108?(fruitStage(s.orchard[i-108])===4?'Đã chín':'Đang lớn'):i===17?'Trang trí':s.tilled[i-18]?'Đã xới':'Đất trống';
 return '<div class="row"><span>'+furnishingNames[i]+'<small>'+label+'</small></span><button onclick="startLayout('+i+')">Đặt lại</button></div>'
 }).join('')
}

// A preview only moves meshes. The save changes once all nine destinations pass validation.
const changes=[],fieldGhost=new T.Group();scene.add(fieldGhost);
const fieldPrice=60;
function remember(){
 changes.push(JSON.stringify({ground:s.ground,layout:s.layout,packed:s.packed,turns:s.turns,stored:s.stored}));
 if(changes.length>24)changes.shift()
}
function syncEditor(){
 for(let i=0;i<18;i++)if(i!==5){
  const g=objectAt(i),[x,z]=site(i);g.position.set(x,0,z);g.rotation.y=turnAngle(i);g.visible=isPlaced(i);
  if(i<6){const box=sites[i?i-1:5];box.position.set(x,box.position.y,z);box.updateMatrixWorld()}
 }
 syncFurniture();refresh();refreshOrchard();ui()
}
function undoChange(){
 if(!placement)return;
 if(placement.paint&&placement.strokes?.length){
  placement.draft=placement.strokes.pop();renderGround();return
 }
 if(!changes.length){$('locationHint').textContent='Chưa có thay đổi để hoàn tác';return}
 stopLayout();const before={layout:s.layout,packed:s.packed,stored:s.stored,turns:s.turns,ground:s.ground};
 Object.assign(s,JSON.parse(changes.at(-1)));
 if(!checkLayout(12,...site(12))){Object.assign(s,before);chooseFurniture();$('locationHint').textContent='Rời vị trí đang chắn trước khi hoàn tác';return}
 changes.pop();syncEditor();chooseFurniture()
}
function newField(){
 if(visiting||gathering||cutting||airborne)return;
 const msg=s.plots.length+9>90?'Không đủ chỗ trong giới hạn 90 vị trí gieo':s.cash<fieldPrice?'Cần thêm '+(fieldPrice-s.cash)+' xu để mua ruộng':'';
 if(msg){
  if(modal.open)show('Ruộng 3×3','<p>'+msg+'</p>');
  else $('locationHint').textContent=msg;
  return
 }
 if(placement?.paint){editorTool("move");if(placement?.paint)return}
 if(placement)stopLayout();startLayout(12);if(!placement)return;
 const first=18+s.plots.length;
 placement.buy=true;placement.cells=Array.from({length:9},(_,j)=>[first+j,(j%3-1)*1.2,(Math.floor(j/3)-1)*1.2]);
 $('itemName').textContent='Ruộng 3×3 · 9 hạt';
 $('placeBtn').textContent='Mua · 60 xu';$('rotateBtn').hidden=true;
 let at=[0,-15];
 outer:for(let z=-15;z<7;z+=.5)for(let x=-6;x<=6;x+=.5)if(placement.cells.every(([i,a,b])=>!locationError(i,x+a,z+b))){at=[x,z];break outer}
 previewAt(...at)
}
function selectCells(ids){
 const i=ids[0];stopLayout();startLayout(i);if(!placement)return;
 const points=ids.map(site),center=[0,1].map(k=>{const v=points.map(p=>p[k]);return (Math.min(...v)+Math.max(...v))/2});
 placement.cells=ids.map((n,j)=>[n,points[j][0]-center[0],points[j][1]-center[1]]);
 $('itemName').textContent='Nhóm · '+ids.length+' vị trí';
 $('rotateBtn').hidden=ids.length<2;
 $('singleBtn').hidden=ids.length<2;
 previewAt(...center)
}
function singleCell(){
 const i=placement.i;stopLayout();startLayout(i)
}
function fieldPreview(x,z){
 const p=placement;p.x=x;p.z=z;p.error='';stamp.visible=false;
 if(!fieldGhost.children.length)for(const _ of p.cells){
  const m=new T.Mesh(stamp.geometry,stamp.material.clone());m.rotation.x=-Math.PI/2;m.renderOrder=502;fieldGhost.add(m)
 }
 p.cells.forEach(([i,a,b],j)=>{
  const X=x+a,Z=z+b,m=fieldGhost.children[j],w=sizeOf(i)[0]*2;
  const err=locationError(i,X,Z);p.error||=err;
  m.position.set(X,.34,Z);m.scale.set(w-.044,w-.044,1);m.material.opacity=p.buy?.8:.47;m.material.color.set(err?0xff3c26:p.buy?0xffcc61:0x6ffab2);
  if(!p.buy&&!p.restore){objectAt(i).position.set(X,0,Z);soil[i-18].position.set(X,.15,Z);plants[i-18]?.position.set(X,.27,Z)}
 });
 $('locationHint').textContent=p.error||'Kéo để đặt · Mỗi ô gieo 1 hạt';$('placeBtn').disabled=!!p.error
}
function restoreField(b){
 const ids=s.packed.filter(n=>n>=18+s.legacy&&n<108&&bedOf(n-18)===b).sort((a,b)=>a-b);
 if(ids.length!==9)return;
 selectCells(ids);if(!placement)return;
 placement.restore=true;placement.cells=ids.map((id,j)=>[id,(j%3-1)*1.2,(Math.floor(j/3)-1)*1.2]);
 $('singleBtn').hidden=true;$('itemName').textContent='Đặt lại luống 3×3';
 previewAt(...site(ids[4]))
}
function placeField(){
 const p=placement;
 if(p.buy&&(s.cash<fieldPrice||p.cells[0][0]!==18+s.plots.length))return;
 const next={...s.layout};
 for(const [i,a,b] of p.cells)next[i]=[p.x+a,p.z+b];
 const before=s.layout;s.layout=next;
 let ok;
 try{ok=checkLayout(12,...site(12))&&p.cells.every(([i])=>passable(...site(i)))}finally{s.layout=before}
 if(!ok){$('locationHint').textContent='Cần chừa đường tới ruộng';return}
 stopLayout();
 if(p.buy){changes.length=0;s.cash-=fieldPrice;s.plots.push(...Array(9).fill(null));s.tilled.push(...Array(9).fill(false))}
 else remember();
 if(p.restore)s.packed=s.packed.filter(n=>!p.cells.some(([id])=>id===n));
 s.layout=next;syncEditor();chooseFurniture();ping(740)
}
function rotateItem(){
 const p=placement;if(!p||p.paint||p.selecting||p.buy)return;
 if(p.cells)p.cells=p.cells.map(([i,a,b])=>[i,b,-a]);
 else if(p.i<18){
  p.turn=(p.turn+1)%4;objectAt(p.i).rotation.y=p.turn*Math.PI/2+(p.i===12?Math.PI:0)
 }
 previewAt(p.x,p.z)
}
function drawSelection(e,v){
 const p=placement;
 if(e.type==='pointerdown')p.anchor=v;
 if(!v||!p.anchor)return;
 const a=p.anchor;stamp.visible=true;stamp.material.color.set(0xffda67);
 stamp.position.set((a.x+v.x)/2,.36,(a.z+v.z)/2);stamp.scale.set(Math.abs(a.x-v.x)+.1,Math.abs(a.z-v.z)+.1,1);
 if(e.type==='pointerup'){
  const ids=soil.flatMap((m,j)=>m.visible&&(m.position.x-a.x)*(m.position.x-v.x)<=0&&(m.position.z-a.z)*(m.position.z-v.z)<=0?[j+18]:[]);
  stamp.visible=false;p.anchor=null;
  if(ids.length)selectCells(ids);else $('locationHint').textContent='Kéo khung qua tâm các ô ruộng'
 }
}
function trayMode(mode){
 const t=$('buildTray');
 if(!t.hidden&&t.dataset.mode===mode){t.hidden=true;return}
 t.dataset.mode=mode;t.hidden=false;
 t.innerHTML=mode==='ground'?['road','grass','flowers','water','bridge','hill'].map((k,j)=>'<button onclick="editorTool(\''+k+'\')">'+['Lối đi','Cỏ / Hạ','Hoa','Kênh','Cầu','Nâng đất'][j]+'</button>').join(''):
 '<button onclick="newField()">Ruộng 3×3 · 60 xu</button><button onclick="editorTool(\'fruit\')">Cây quả</button><button onclick="editorTool(\'build\')">Chuồng</button><button onclick="if(placement.paint)confirmLayout();if(!placement.paint){stopLayout();panel()}">Kho đồ</button>'
}
function multiSelect(){editorTool('move');if(!placement?.selecting)return;placement.multi=true;$('itemName').textContent='Chọn nhóm';$('locationHint').textContent='Kéo khung qua các ô ruộng'}



