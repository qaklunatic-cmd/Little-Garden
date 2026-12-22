'use strict';
// Cottage coordinates are independent of outdoor plots. Each grid unit is half a metre.
const rooms=[['Nhà nhỏ',8,6,0],['Nhà vườn',10,8,150],['Nhà rộng',12,10,360]];
const pieces=[
 ['🛏️','Giường hoa cúc',2,3,45],['🪴','Chậu lá ngọc',1,1,8],['📚','Kệ sách',2,1,25],
 ['🛋️','Sô pha bạc hà',3,1.5,38],['☕','Bàn trà',1.5,1,16],['💡','Đèn đọc sách',1,1,12],
 ['🧶','Thảm dệt',3.5,2.5,14],['🧸','Gấu bông',1,1,18],['🔥','Lò sưởi',2,1,65],
 ['🌷','Bình tulip',1,1,10],['📻','Máy hát',1,1,24],['🧺','Giỏ táo',1,1,9],
 ['🪑','Ghế đệm',1,1,12],['🪵','Tủ ngăn kéo',2,1,28],['🍳','Bàn bếp',2,1,0]
];
const styles=[['Mật ong',0xffe6ab,0xc78550,0x519584],['Hồng đào',0xffc8be,0xb47055,0xbc5658],['Sương mai',0xbcdfdb,0x9a6950,0x5378a4],['Hoa tử đằng',0xe1cdeb,0xc0966d,0x806194]];
const houseItems=[[0,-2.5,-1,0],[2,2.5,-2.5,0],[3,3,0,3],[4,1,0,0],[6,1,0,0],[1,-3.5,1.5,0],[5,3,2,0],[9,0,-2.5,0]];
s.home??={level:0,wall:0,floor:0,items:houseItems};
const cabin=new T.Scene(),lens=new T.OrthographicCamera(-6,6,5,-5,.1,100);
let chairShift=null,houseView=null,roomEdit=false,chosen=null,roomZoom=1,roomYaw=Math.PI/4,roomHistory=[],roomModels=[];
const shadeRoom=new T.HemisphereLight(0xfff7e9,0xffcda2,.85),sunRoom=new T.DirectionalLight(0xffe1af,.87);
sunRoom.position.set(-3,10,5);sunRoom.castShadow=true;sunRoom.shadow.mapSize.set(1536,1536);
Object.assign(sunRoom.shadow.camera,{left:-10,right:10,bottom:-10,top:10,near:.1,far:35});sunRoom.shadow.bias=-.0002;sunRoom.shadow.normalBias=.02;
const firelight=new T.PointLight(0xffae55,1.5,7);
cabin.add(shadeRoom,sunRoom,firelight);
const roomRoot=new T.Group();cabin.add(roomRoot);
const rugColors=[0x963f39,0xe39752,0xffe5ae,0x3c8075];
const chest=0x703c2b,plank=0xb56837,silk=0xffebc5,teal=0x368475,rose=0xd96755,gold=0xe4ac46;
function roomPlant(x,y,z,tulip){
 disk(tulip?0x538d98:0xb04d32,x,y+.18,z,.48,.36,.48);disk(silk,x,y+.32,z,.53,.08,.53);
 disk(chest,x,y+.37,z,.42,.04,.42);
 for(let j=0;j<8;j++){
  const a=2.4*j,b=.2*Math.cos(a),c=.2*Math.sin(a),h=.34+(j%3)*.12;
  round(j%2?0x59943f:0x82b44a,x+b,y+.49+h*.27,z+c,.19,h+.18,.26,-a,0,-.78);
  if(tulip){disk(0x4c8339,x+b,y+.4+h*.45,z+c,.026,h,.026);round([rose,0xffbd32,0xff849e][j%3],x+b,y+.42+h,z+c,.21,.27,.21)}
 }
}
function roomPiece(k){
 const g=new T.Group();
 const legs=(w,d,h)=>{for(const x of [-w,w])for(const z of [-d,d])box(chest,x,h/2,z,.12,h,.12)};
 const cushion=(x,y,z,w,h,d,c)=>{box(c,x,y,z,w*.93,h,d*.92);for(let a of [-1,1])round(c,x+a*w*.44,y,z,w*.21,h,d)};
 switch(k){
 case 14:
  legs(.81,.34,.28);box(teal,0,.57,0,1.9,.82,.88);box(oat,0,1,0,2,.13,1);
  box(chest,-.38,.54,.45,.89,.52,.06);box(0x463337,-.38,.52,.49,.72,.34,.04);
  box(gold,-.38,.81,.52,.78,.065,.08);
  for(let j=0;j<3;j++){box(plank,.53,.33+j*.25,.45,.74,.21,.05);ball(gold,.53,.33+j*.25,.51,.12,.12,.09)}
  disk(chest,-.39,1.1,0,.77,.08,.77);disk(rose,-.39,1.29,0,.66,.36,.66);disk(silk,-.39,1.49,0,.72,.08,.72);
  round(gold,-.39,1.58,0,.18,.14,.18);
  for(let x of [-.77,-.01])box(chest,x,1.34,0,.27,.09,.1);
  disk(silk,.53,1.09,0,.68,.07,.68);
  for(let j=0;j<3;j++)round([rose,gold,teal][j],.53+.15*Math.cos(j*2),1.22,.15*Math.sin(j*2),.28,.26,.28);
  break;
 case 0:
  legs(.81,1.28,.49);box(plank,0,.37,0,1.92,.26,2.89);box(chest,0,.81,-1.38,1.97,1.11,.15);
  for(let a of [-1,1]){disk(plank,a*.88,.8,-1.38,.16,1.43,.16);round(gold,a*.88,1.55,-1.38,.22,.22,.22)}
  cushion(0,.59,0,1.76,.32,2.79,silk);cushion(0,.77,.54,1.82,.24,1.84,teal);
  for(let a of [-1,1])round(silk,a*.43,.85,-.91,1,.38,.73);
  box(0x8bc7a1,0,.911,-.23,1.78,.06,.25);
  for(let j=0;j<5;j++){const a=j*1.257;round(silk,.19*Math.cos(a),.9,.6+.19*Math.sin(a),.25,.05,.25)}
  round(gold,0,.924,.6,.25,.05,.25);break;
 case 1:case 9:roomPlant(0,0,0,k===9);break;
 case 2:case 13:{
  const h=k===2?2.22:1.13;
  box(chest,0,h/2,-.39,1.92,h,.11);
  for(let a of [-1,1])box(plank,a*.91,h/2,0,.13,h,.9);
  for(let j=0;j<=3;j++){
   box(oat,0,.08+j*h/3,0,2,.105,.97);
   if(j===3)break;
   if(k===2)for(let n=0;n<8;n++){
    const H=.36+((n*7+j)%5)*.049,x=-.721+n*.204;
    box([teal,gold,rose,0x405568,silk][(n+j*2)%5],x,.14+H/2+j*h/3,.07,.18,H,.54);box(gold,x,.23+j*h/3,.35,.15,.036,.02)
   }else{box(plank,0,.27+j*h/3,.07,1.7,.29,.79);for(let a of [-1,1])round(gold,a*.42,.27+j*h/3,.49,.1,.1,.1)}
  }break}
 case 3:
  legs(1.23,.48,.34);cushion(0,.39,0,2.71,.33,1.42,0x21584f);
  cushion(0,.96,-.52,2.65,1.01,.42,teal);
  for(let a of [-1,1]){cushion(a*.61,.62,.1,1.17,.27,1.03,0x78be9c);round(teal,a*1.3,.71,0,.42,.69,1.45);box(a>0?gold:silk,a*.84,1,-.19,.56,.55,.24,0,-.24,.17*a)}
  break;
 case 4:
  legs(.54,.32,.5);box(plank,0,.49,0,1.46,.13,.96);box(oat,0,.57,0,1.5,.05,1);
  box(teal,-.31,.64,.08,.51,.09,.37,.2);disk(silk,.29,.68,-.07,.23,.18,.23);disk(chest,.29,.78,-.07,.18,.01,.18);break;
 case 5:case 10:
  disk(chest,0,.08,0,.64,.14,.64);disk(gold,0,.84,0,.056,1.5,.056);
  if(k===5){shape(trunk,0xffbf5c,0,1.69,0,.82,.59,.82);disk(silk,0,1.42,0,.84,.076,.84);round(0xffdb7b,0,1.37,0,.25,.24,.25);
   const bulb=new T.PointLight(0xffb14c,1.25,3.2);bulb.position.y=1.24;g.add(bulb)}
  else{box(plank,0,.44,0,.84,.81,.71);disk(0x253132,0,.88,0,.67,.07,.67);disk(rose,0,.92,0,.2,.02,.2);shape(trunk,gold,0,1.44,0,.85,.78,.85,0,-2.2)}
  break;
 case 6:
  rugColors.forEach((c,i)=>box(c,0,.012+i*.006,0,3.46-i*.23,.012,2.46-i*.23));
  for(let a of [-1,1])for(let i=-7;i<=7;i++)box(silk,i*.21,.019,a*1.24,.07,.015,.12);
  for(let a of [-1,0,1])box(silk,a*.73,.04,0,.38,.01,.38,.785);break;
 case 7:
  round(oat,0,.42,0,.73,.82,.62);round(oat,0,.92,0,.85,.76,.72);round(silk,0,.85,.31,.42,.31,.17);round(chest,0,.91,.41,.14,.1,.08);
  for(const a of [-1,1]){round(plank,.31*a,1.19,0,.33,.34,.26);round(0x352323,.18*a,1,.314,.081,.1,.08);round(plank,.27*a,.18,.22,.36,.34,.41);round(oat,.35*a,.48,0,.24,.42,.24)}
  disk(rose,0,.64,0,.67,.13,.6);break;
 case 8:
  box(0x814031,0,.72,-.3,1.83,1.41,.31);box(0x402529,0,.55,.02,1.56,1.04,.18);
  for(let a of [-1,1])for(let n=0;n<5;n++)box(n%2?0xc36c4d:0xb85640,a*.8,n*.24+.14,.08,.34,.214,.79);
  box(chest,0,1.37,0,2,.19,.98);box(0xc96544,0,1.2,0,1.92,.2,.82);
  for(let n=-2;n<=2;n++)round(n%2?0xffb525:0xf95c1f,n*.21,.32,.32,.31,.46+.19*Math.cos(n*3),.25);
  const flame=new T.PointLight(0xff8322,1.85,4);flame.position.set(0,.55,.65);g.add(flame);break;
 case 11:
  disk(oat,0,.24,0,.92,.47,.92);for(let h of [.1,.34,.47])disk(chest,0,h,0,.94,.044,.94);
  for(let j=0;j<7;j++)round(j%2?rose:0xb72f21,.28*Math.sin(j*2.4),.55+(j%2)*.08,.28*Math.cos(j*2.4),.35,.34,.35);break;
 case 12:
  legs(.33,.33,.55);box(plank,0,.52,0,.9,.12,.9);box(plank,0,.94,-.37,.86,.72,.14);cushion(0,.64,.05,.82,.19,.79,rose);break
 }
 flush(g);return g
}


const roomSize=()=>rooms[s.home.level];
function drawHouse(){
 roomRoot.traverse(m=>{if(m.isInstancedMesh||m.isLight)m.dispose?.()});roomRoot.clear();
 const [,w,d]=roomSize(),[,wall,,trim]=styles[s.home.wall],floor=styles[s.home.floor][2],z=-d/2;
 box(chest,0,-.24,0,w+.38,.38,d+.36);
 box(0x462d25,0,-.46,0,w+.18,.11,d+.18);
 for(let a of [-1,1])for(let b of [-1,1])box(gold,a*(w/2-.08),-.23,b*(d/2+.187),.24,.24,.018);
 for(let j=0;j<d*2;j++)for(let i=-w/2;i<w/2;i+=2){
  const start=i-(j%2),end=Math.min(w/2,start+2),x=Math.max(-w/2,start);
  box(floor+((j*7+i+20)%3)*0x030302,(x+end)/2,-.04,z+.25+j*.5,end-x-.012,.08,.492);
  if(end-x>1){
   const q=Math.sin(j*3+i*7)*.13;
   round(0x864831,(x+end)/2+q,-.001,z+.25+j*.5+q,.32,.006,.033);
   round(floor,(x+end)/2+q,-.0002,z+.25+j*.5+q,.18,.006,.018)
  }
  if(j%2&&i===w/2-2)box(floor,w/2-.5,-.04,z+.25+j*.5,.986,.08,.492)
 }
 box(wall,0,1.65,z-.09,w,.15+3.15,.18);
 for(let i=-w;i<=w;i++)box(0xe6ad73,i/2,1.98,z+.008,.018,2.48,.016);
 box(plank,0,.35,z,w,.69,.12);box(oat,0,.71,z,w,.09,.2);box(chest,0,3.33,z,w+.41,.17,.31);
 for(let a of [-1,1]){
  box(chest,a*w/2,1.65,z,.22,3.4,.26);if(roomEdit||a*roomYaw<0){box(plank,a*w/2,.42,0,.15,.84,d);box(oat,a*w/2,.89,0,.22,.12,d);
  box(wall,a*w/2,1.86,z+.91,.16,2,1.87);box(chest,a*w/2,2.93,z+.91,.22,.12,1.95);
  box(plank,a*w/2,1.42,z+1.89,.2,2.95,.18);
  }else box(oat,a*w/2,.045,0,.16,.09,d);
  const X=a*(w/2-1.86);
  box(chest,X,1.97,z+.05,2.16,2.07,.13);
  box(0x9edbe6,X,2,z+.135,1.93,1.83,.05);
  for(let i=-3;i<=3;i++)round(i%2?0x75a941:0xb2d663,X+i*.26,1.3+.12*Math.cos(i),z+.17,.4,.45,.062);
  for(let i of [-1,0,1])box(silk,X+.94*i,2,z+.21,.066,1.87,.06);
  box(silk,X,1.99,z+.21,1.98,.07,.06);box(oat,X,1,z+.22,2.33,.13,.47);
  for(let i of [-1,1])for(let j=0;j<3;j++)round(j%2?trim:0xffecbe,X+i*(.82+.13*j),2,z+.27,.29,2.22,.22,0,0,.04*i);
  box(trim,X,3,z+.21,2.52,.2,.26)
 }
 box(chest,0,2.11,z+.04,1.44,1.27,.17);box(silk,0,2.11,z+.15,1.25,1.1,.07);
 disk(gold,0,2.15,z+.23,.28,.05,.28,0,Math.PI/2);
 for(let i=0;i<8;i++)round(rose,.31*Math.sin(i*.785),2.15+.31*Math.cos(i*.785),z+.212,.21,.32,.08,0,0,-i*.785);
 box(teal,0,.01,d/2-.33,1.72,.02,.63);
 for(let a of [-1,1])box(silk,a*.12,.029,d/2-.28,.39,.02,.07,-a*.63);
 flush(roomRoot);
 roomModels=s.home.items.map(item=>{
  if(item[1]==null)return null;
  const g=roomPiece(item[0]);roomRoot.add(g);placeModel(g,item);return g
 });
 firelight.position.set(0,2.5,1);
 if(roomEdit){
  for(let i=-w;i<=w;i++)box(0xffda8d,i*.5,.047,0,.014,.008,d);
  for(let i=-d;i<=d;i++)box(0xffda8d,0,.047,i*.5,w,.008,.014);
  flush(roomRoot)
 }
 roomRoot.updateMatrixWorld(true);homeBar()
}
function placeModel(g,[k,x,z,t]){g.position.set(x,0,z);g.rotation.y=t*Math.PI/2;g.updateMatrixWorld(true)}
function flipRoom(){
 if(!indoors||roomEdit)return;
 roomYaw=-roomYaw;drawHouse();roomCam()
}
function roomCam(){
 const [,w,d]=roomSize(),aspect=innerWidth/innerHeight;
 const pitch=roomEdit?Math.PI/2-.0001:Math.atan(1/Math.sqrt(2)),yaw=roomEdit?0:roomYaw;
 view.yaw=view.yawT=yaw;
 const span=(w+d)/Math.sqrt(2);
 const width=roomEdit?w:span;
 const height=roomEdit?d:span*Math.sin(pitch)+3.95*Math.cos(pitch);
 const hidden=document.body.classList.contains('scenic');
 const top=hidden?0:$('homeHead').getBoundingClientRect().bottom;
 const bottom=hidden?0:innerHeight-$('homeBottom').getBoundingClientRect().top;
 const H=Math.max((width+.85)/aspect,(height+.6)*innerHeight/Math.max(130,innerHeight-top-bottom))/roomZoom;
 const center=new T.Vector3(0,roomEdit?0:1.45,0);
 if(roomZoom>1){
  const focus=farmer.position.clone();focus.y=.8;
  center.lerp(focus,Math.min(1,roomZoom-1))
 }
 const offset=(top-bottom)*H/(2*innerHeight);
 lens.left=-H*aspect/2;lens.right=-lens.left;lens.top=H/2+offset;lens.bottom=-H/2+offset;lens.updateProjectionMatrix();
 lens.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(25).add(center);
 lens.lookAt(center);lens.updateMatrixWorld();

 const night=hour()<6||hour()>18;
 cabin.background=new T.Color(night?0x263847:0x537669);firelight.intensity=night?2.6:1.1;shadeRoom.intensity=night?.46:.85;
 sunRoom.intensity=night?.32:.92
}
function enterHome(){
 if(indoors||visiting)return;
 houseView={position:farmer.position.clone(),angle:farmer.rotation.y,view:{...view},goal:goalPoint.clone()};
 indoors=true;cancelTrip();standUp();keys.clear();velocity.set(0,0);seatBlend=airborne=vy=level=0;
 cabin.add(farmer);farmer.position.set(0,.02,roomSize()[2]/2-.85);farmer.rotation.y=Math.PI;
 document.body.classList.add('indoors');roomZoom=1;roomYaw=Math.PI/4;roomEdit=false;roomHistory=[];grantKitchen();drawHouse();roomCam()
}
function leaveHome(){
 if(!indoors)return;
 modal.close();standUp();seatBlend=0;cancelTrip();cancelPiece();roomEdit=indoors=false;keys.clear();velocity.set(0,0);stick.x=stick.y=airborne=vy=0;
 scene.add(farmer);farmer.position.copy(houseView.position);farmer.rotation.y=turnAngle(16);
 Object.assign(view,houseView.view);goalPoint.copy(houseView.goal);document.body.classList.remove('indoors','furnishing','scenic');updateCamera(1);ui()
}
function dimensions(item){
 const p=pieces[item[0]];return item[3]%2?[p[3],p[2]]:[p[2],p[3]]
}
function boundsHit(item,x,z,pad=.19){
 const [w,d]=dimensions(item);return Math.abs(item[1]-x)<w/2+pad&&Math.abs(item[2]-z)<d/2+pad
}
function walkHome(x,z){
 const [,w,d]=roomSize();
 return Math.abs(x)<=w/2-.21&&Math.abs(z)<=d/2-.21&&!s.home.items.some(a=>a[1]!=null&&a[0]!==6&&boundsHit(a,x,z))
}
function shopHome(){
 cancelPiece();
 const stored=s.home.items.map((a,i)=>a[1]==null?'<div class="row">'+pieces[a[0]].slice(0,2).join(' ')+'<button onclick="pickPiece('+i+')">Đặt lại</button></div>':'').join('');
 show('Nội thất · '+s.cash+' xu',(stored?'<h3>Trong kho</h3>'+stored:'')+'<p>Chọn món để đặt thử. Chỉ trừ xu sau khi xác nhận.</p><div class="seedList">'+pieces.slice(0,14).map(([icon,name,w,d,cost],k)=>'<button '+(cost>s.cash||s.home.items.length>=80?'disabled':'')+' onclick="pickPiece(-1,'+k+')">'+icon+' '+name+'<small>'+cost+' xu · '+w+' × '+d+'</small></button>').join('')+'</div>')
}
function homeOptions(){
 const [name,w,d]=roomSize(),next=rooms[s.home.level+1];
 show('Nhà của bạn','<p>'+name+' · '+w+' × '+d+' · '+s.cash+' xu</p>'+(next?'<button class="primary" onclick="expandHome()" '+(s.cash<next[3]?'disabled':'')+'>Mở rộng '+next[1]+' × '+next[2]+' · '+next[3]+' xu</button>':'<p>Đã mở rộng tối đa.</p>')+['Tường & rèm','Sàn gỗ'].map((label,j)=>'<h3>'+label+'</h3><div class="jump">'+styles.map(([n],i)=>'<button onclick="paintHome('+j+','+i+')" class="'+(s.home[j?'floor':'wall']===i?'primary':'')+'">'+n+'</button>').join('')+'</div>').join('')+'<p>Đổi màu miễn phí. Mở rộng giữ nguyên đồ đã đặt.</p>')
}
function paintHome(j,i){s.home[j?'floor':'wall']=i;updatePorch();drawHouse();ui();homeOptions()}
function expandHome(){
 const n=rooms[s.home.level+1];if(!n||s.cash<n[3])return;
 s.cash-=n[3];s.home.level++;updatePorch();roomHistory=[];modal.close();drawHouse();ui();ping(810);note('Đã nâng cấp · '+n[0])
}


const homeMark=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,opacity:.42,depthTest:false}));
homeMark.rotation.x=-Math.PI/2;homeMark.visible=false;homeMark.renderOrder=999;cabin.add(homeMark);
function homeBar(){
 if(!indoors)return;
 $('flipRoom').hidden=roomEdit;
 const [,w,d]=roomSize();
 $('homeTitle').textContent=rooms[s.home.level][0]+' · '+w+' × '+d+'  ·  '+s.cash+' xu';
 $('homeTools').innerHTML=chosen?
 '<button onclick="rotatePiece()">↻ 90°</button>'+(chosen.i>=0?'<button onclick="storePiece()">Cất kho</button>':'')+'<button onclick="cancelPiece()">Hủy</button><button class="primary" id="placeHome" onclick="commitPiece()">'+(chosen.i<0?'Mua · '+pieces[chosen.item[0]][4]+' xu':'Đặt')+'</button>':
 roomEdit?'<button onclick="shopHome()">Kho & mua</button><button onclick="undoHome()" '+(roomHistory.length?'':'disabled')+'>↶ Hoàn tác</button><button class="primary" onclick="editHome(false)">Xong</button>':
 '<button id="cookLabel" onclick="kitchenMenu()">Bếp</button><button onclick="editHome(true)">Sắp xếp</button><button onclick="shopHome()">Nội thất</button><button onclick="homeOptions()">Nâng cấp</button><button class="primary" onclick="leaveHome()">Ra vườn</button>';
 $('homeHint').textContent=roomEdit?'Chọn đồ để dời · R để xoay':'Chạm sàn để đi · Chạm ghế để ngồi'
}
function editHome(on){
 standUp();seatBlend=0;cancelTrip();keys.clear();velocity.set(0,0);stick.x=stick.y=0;roomZoom=1;roomEdit=on;document.body.classList.toggle('furnishing',on);
 drawHouse();roomCam()
}
function furnitureError(item,i){
 const [k,x,z]=item,[w,d]=dimensions(item),[,W,D]=roomSize();
 if(Math.abs(x)+w/2>W/2||Math.abs(z)+d/2>D/2)return 'Ngoài phòng';
 if(Math.abs(x)<w/2+.89&&z+d/2>D/2-1.38)return 'Chừa lối ra vườn';
 if(k!==6&&boundsHit(item,farmer.position.x,farmer.position.z,.24))return 'Vướng nhân vật';
 for(const [j,a] of s.home.items.entries()){
  if(i===j||a[1]==null||(k===6)!==(a[0]===6))continue;
  const [u,v]=dimensions(a);if(Math.abs(a[1]-x)<(w+u)/2&&Math.abs(a[2]-z)<(d+v)/2)return 'Vướng '+pieces[a[0]][1]
 }
 return ''
}
function pickPiece(i,k){
 modal.close();if(!roomEdit)editHome(true);
 const item=i>=0?[...s.home.items[i]]:[k,null,null,0];
 if(item[1]==null){
  const [,W,D]=roomSize();item[1]=item[2]=0;
  search:for(let b=-D/2+.5;b<D/2;b+=.5)for(let a=-W/2+.5;a<W/2;a+=.5){
   if(!furnitureError([item[0],a,b,item[3]],i)){item[1]=a;item[2]=b;break search}
  }
 }
 const model=roomModels[i]||roomPiece(item[0]);roomRoot.add(model);chosen={i,item,model};homeBar();previewPiece()
}
function previewPiece(v){
 if(!chosen)return;
 const {model,item,i}=chosen;
 if(v){item[1]=Math.round(v.x*2)/2;item[2]=Math.round(v.z*2)/2}
 placeModel(model,item);const [w,d]=dimensions(item);
 homeMark.visible=true;homeMark.scale.set(w,d,1);homeMark.position.set(item[1],.06,item[2]);
 const err=furnitureError(item,i);homeMark.material.color.set(err?0xff4335:0x67edb1);
 $('homeHint').textContent=err||pieces[item[0]][1]+' · Chạm điểm đến';$('placeHome').disabled=!!err
}
function rotatePiece(){if(chosen){chosen.item[3]=(chosen.item[3]+1)%4;previewPiece()}}
function cancelPiece(){if(!chosen)return;chosen=null;homeMark.visible=false;drawHouse()}
function rememberHome(){roomHistory.push(JSON.stringify(s.home.items));if(roomHistory.length>24)roomHistory.shift()}
function commitPiece(){
 if(!chosen)return;
 const {item,i}=chosen;if(furnitureError(item,i))return;
 const items=s.home.items,old=items[i],cost=pieces[item[0]][4];
 if(i<0&&(s.cash<cost||items.length>=80))return;
 if(i<0)items.push(item);else items[i]=item;
 const reached=pathTo(0,roomSize()[2]/2-.85).length;
 if(i<0)items.pop();else items[i]=old;
 if(!reached){$('homeHint').textContent='Không còn đường ra cửa';return}
 if(i<0){items.push(item);s.cash-=cost;roomHistory=[]}
 else{rememberHome();items[i]=item}
 cancelPiece();ui();ping(760)
}
function storePiece(){
 if(!chosen||chosen.i<0)return;
 rememberHome();s.home.items[chosen.i][1]=null;cancelPiece();ui();ping(580)
}
function undoHome(){
 if(!roomHistory.length)return;
 const before=s.home.items;s.home.items=JSON.parse(roomHistory.at(-1));
 if(!walkHome(farmer.position.x,farmer.position.z)||!pathTo(0,roomSize()[2]/2-.85).length){
  s.home.items=before;$('homeHint').textContent='Di chuyển nhân vật trước khi hoàn tác';return
 }
 roomHistory.pop();drawHouse();ui()
}
function homePoint(e){
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},lens);
 return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3())
}
function homeHit(e){
 const v=homePoint(e);
 if(chosen)return previewPiece(v);
 const i=roomModels.map((g,i)=>[i,g?ray.intersectObject(g,true)[0]?.distance??Infinity:Infinity]).sort((a,b)=>a[1]-b[1])[0];
 if(roomEdit){if(i&&i[1]<Infinity)pickPiece(i[0]);return}
 if(Math.abs(v.x)<.92&&v.z>roomSize()[2]/2-.7)return travel(0,roomSize()[2]/2-.85,leaveHome,'Ra vườn');
 if(i&&i[1]<Infinity&&s.home.items[i[0]][0]!==6){
  const a=s.home.items[i[0]],[w,d]=dimensions(a),[,x,z]=a;
  const pt=[[x,z+d/2+.35],[x+w/2+.35,z],[x-w/2-.35,z],[x,z-d/2-.35]].find(([x,z])=>walkHome(x,z)&&pathTo(x,z).length);
  if(a[0]===3||a[0]===12){
   if(sitting)return standUp();
   const angle=a[3]*Math.PI/2,dist=a[0]===3?1.05:.84,dx=Math.sin(angle),dz=Math.cos(angle);
   const seats=(a[0]===3?[0,-.68,.68]:[0]).map(u=>[x+dist*dx+u*dz,z+dist*dz-u*dx]);
   const at=seats.find(b=>walkHome(...b)&&pathTo(...b).length);
   if(!at)return note('Hãy để trống phía trước ghế');
   return travel(...at,()=>{
    farmer.position.set(at[0],.045,at[1]);velocity.set(0,0);farmer.rotation.y=angle;
    chairShift=(dist-.14)/farmer.scale.x;sitting=true;idleTime=until=0;
    document.body.classList.add('seated');$('stand').hidden=false;
    if(CH)playBase(CH,'idle',.24)
   },'Ngồi ghế')
  }
  if(pt)return travel(...pt,()=>{farmer.rotation.y=Math.atan2(x-farmer.position.x,z-farmer.position.z);a[0]===14?kitchenMenu():note(pieces[a[0]][1])},pieces[a[0]][1])
 }
 if(walkHome(v.x,v.z))travel(v.x,v.z,()=>{},'Trong nhà')
}
function homeKey(e,k){
 if(k==='escape'){if(document.body.classList.contains('scenic'))toggleScenic();else if(chosen)cancelPiece();else if(roomEdit)editHome(false);else leaveHome();return true}
 if(roomEdit){
  if(k==='r')rotatePiece();if(k==='enter')commitPiece();if(k==='z'&&!chosen)undoHome();return true
 }
 if(k==='q'||k==='r'){if((k==='q')!==(roomYaw>0))flipRoom();return true}
 if(['e','f','enter'].includes(k)){travel(0,roomSize()[2]/2-.85,leaveHome,'Ra vườn');return true}
 return false
}


const porch=new T.Group();cottageGroup.add(porch);
function updatePorch(){
 porch.traverse(o=>{if(o.isInstancedMesh)o.dispose?.()});porch.clear();
 if(!s.home.level)return;
 const tint=styles[s.home.wall][3];
 for(const x of [-6.65,-5.31,-3.59,-2.41]){
  box(tint,x,x<-5?1.24:3.16,x<-5?-4.58:-3.52,.29,.97,.072);
  for(let j=-2;j<=2;j++)box(0x355644,x,(x<-5?1.24:3.16)+j*.16,x<-5?-4.53:-3.47,.26,.032,.036)
 }
 if(s.home.level===2){
  for(let j=-4;j<=4;j++){
   box(j%2?silk:tint,-3+j*.223,2.60,-3.28,.222,.085,.89,0,.22);
   round(j%2?silk:tint,-3+j*.223,2.445,-2.857,.23,.26,.092)
  }
  for(let a of [-1,1])box(wood,-3+a*.92,2.33,-3.25,.077,.078,.75,0,-.58)
 }
 flush(porch)
}
updatePorch()

