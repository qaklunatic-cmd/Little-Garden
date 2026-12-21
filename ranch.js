'use strict';
// Each entry defines a type, construction price, ration, production time and output.
const types=[
 ['🐥','Ao vịt',0,1,5,'Trứng vịt',10,'🥚'],
 ['🐔','Chuồng gà',35,1,1,'Trứng gà',13,'🥚'],
 ['🐷','Chuồng heo',90,2,2,'Nấm truffle',39,'🍄'],
 ['🐮','Chuồng bò',125,2,1,'Sữa bò',25,'🥛'],
 ['🐑','Chuồng cừu',110,1,2,'Len cừu',34,'🧶'],
 ['','',0,0,0,'',0,'']
];
s.pens??=types.map((_,i)=>({built:i===0,due:0,stock:0}));
s.feed??=2;s.shipments??=0;s.contract??=0;
const meal=[1,3,4,7,2,3,4];
s.layout??={};
const origins=[[6.56,0],...Array.from({length:5},(_,i)=>[(i-2)*3.22,-11.24]),[-6.65,0],[-7.82,-3.3],[5.47,-3.25],[-4.58,3.56],[4.52,3.56],[8.1,-8.8],[-6,-8.55],[-7.55,-8.55],[-4.45,-8.55],[3.25,-4.35],[-4,-5.69],[6.76,-4.6]];
const site=i=>s.layout[i]||(i>=108?[((i-108)%5-2)*3,-15]:i>=18?plotOrigin(i-18):origins[i]),isPlaced=i=>i===15?false:s.packed.includes(i)?false:i>=108?i-108<s.orchard.length:i>=18?i-18<s.plots.length:i===5?false:i<6?s.pens[i].built:i!==6||!s.stored;
const sizeOf=i=>{const wh=baseSize(i);return i<18&&s.turns[i]%2?wh.reverse():wh};
const baseSize=i=>i>=108?[1.06,1.06]:i>=18+s.legacy?[.598,.598]:i>=18?[.745,.745]:i===17?[.65,.65]:i===16?[3.45,2.17]:i===15?[1.72,1.07]:i===0?[2.12,2.29]:i===5?[1.6,1.6]:i<6?[1.45,1.52]:i===6?[1.59,1.59]:i<12?[.29,.29]:i===12?[.83,.33]:[.6,.3];
const siteDistance=i=>Math.hypot(farmer.position.x-site(i)[0],farmer.position.z-site(i)[1]);
function blocks(i,x,z){
 let [a,b]=site(i),[w,h]=sizeOf(i);
 return Math.abs(x-a)<w+.15&&Math.abs(z-b)<h+.15
}
let placement=null;
const mealStarted=Array(7).fill(-100);
s.pens[6]??={built:true,due:0,stock:0};
const herdTypes=types.slice(0,5);
// Keep the old indices so previously saved furniture layouts never shift.
if(s.pens[5].built||s.pens[5].stock||s.pens[5].due||s.pens[6].due){
 s.cash+=(s.pens[5].built?75:0)+28*s.pens[5].stock;
 for(let i of [5,6]){if(s.pens[i].due){if(s.pens[i].due<=Date.now())s.cash+=28;else s.feed++}}
}
for(let i of [5,6])s.pens[i]={built:false,due:0,stock:0};
if(s.contract===5)s.contract=0;
for(const p of s.pens)if(p.due&&p.due<1e10)p.due=Date.now()+Math.max(0,p.due-s.day)*60000;
const ripePen=i=>s.pens[i].due>0&&s.pens[i].due<=Date.now();
const statusOf=i=>!s.pens[i].built?'Chưa xây':ripePen(i)?'Sẵn sàng thu':s.pens[i].due?'Còn '+timeLabel(s.pens[i].due-Date.now()):'Cần ăn';
function mill(i){
 if(!s.bag[i])return;
 s.bag[i]--;s.feed+=meal[i];ping(690);ui();ranchMenu('feed')
}
function mixed(){
 let i=s.contract,k=s.shipments%crops.length;
 return {i,k,pay:types[i][6]+crops[k][5]+14,ok:s.pens[i].stock>0&&s.bag[k]>0}
}
function shipMixed(){if(!canShip())return;
 let {i,k,pay,ok}=mixed();if(!ok)return;
 s.bag[k]--;s.pens[i].stock--;s.cash+=pay;s.shipments++;sendVan();
 for(let n=1;n<=types.length;n++){let j=(i+n)%types.length;if(s.pens[j].built){s.contract=j;break}}
 ui();ping(940);note('Giao giỏ nông trại • +'+pay+' xu')
}
function sellProduct(i){
 if(!s.pens[i].stock)return;s.pens[i].stock--;s.cash+=types[i][6];ping();ui();ranchMenu('store')
}
function ranchMenu(tab='pens'){
 const tabs=[['pens','Vật nuôi'],['build','Xây dựng'],['feed','Xay cám'],['store','Sản phẩm']];
 let html='<div class="tabs">'+tabs.map(([key,n])=>'<button class="'+(tab===key?'primary':'')+'" onclick="ranchMenu(\''+key+'\')">'+n+'</button>').join('')+'</div><div class="balance">🌾 '+s.feed+' phần cám &nbsp; · &nbsp; 🪙 '+s.cash+' xu</div>';
 if(tab==='feed')html+='<p>Dùng 1 nông sản để xay cám. Lúa mì luôn miễn phí khi gieo.</p>'+crops.map((c,i)=>'<div class="row">'+c[1]+' '+c[2]+' × '+s.bag[i]+'<button onclick="mill('+i+')" '+(!s.bag[i]?'disabled':'')+'>Xay · +'+meal[i]+' cám</button></div>').join('');
 else if(tab==='store')html+=herdTypes.map((t,i)=>'<div class="row">'+t[7]+' '+t[5]+' × '+s.pens[i].stock+'<button onclick="sellProduct('+i+')" '+(!s.pens[i].stock?'disabled':'')+'>Bán · '+t[6]+' xu</button></div>').join('')+'<button class="primary" onclick="modal.close();orderTab=1;ui()">Xem giỏ nông trại</button>';
 else {
 let build=tab==='build';
 html+=build?'<p>Chọn chỗ trống trong vườn hoặc bãi cỏ sau nhà. Giá đã gồm con giống. Xu chỉ trừ khi nhân vật đến nơi.</p>':'<p>Cho ăn rồi chờ đồng hồ đếm hết. Khi có sản phẩm, đến thu và xay thêm cám cho lứa kế tiếp.</p>';
 herdTypes.forEach((t,i)=>{
 let p=s.pens[i];if(!build&&!p.built)return;
 html+='<div class="row"><span>'+t[0]+' '+t[1]+'<small>'+t[5]+' · '+t[3]+' cám / '+t[4]+' phút</small></span>'+(build?(p.built?'<button onclick="layoutMenu()">Di chuyển</button>':'<button onclick="startLayout('+i+')" '+(s.cash<t[2]?'disabled':'')+'>Xây · '+t[2]+' xu</button>'):'<button data-due="'+i+'" onclick="visitPen('+i+')">'+statusOf(i)+' ›</button>')+'</div>'
 });
 html+='<button onclick="layoutMenu()">✥ Bố trí vườn & trang trí</button>';
 if(!build)html+='<button class="primary" onclick="ranchMenu(\'build\')">＋ Xây chuồng hoặc ao</button>'
 }
 show('Chăn nuôi',html)
}
function visitPen(i){
 if(i>=5)return;
 const j=i,t=types[j],[x,z]=site(j);
 if(!s.pens[j].built)return ranchMenu('build');
 modal.close();
 visitSite(j,()=>{
  farmer.rotation.y=Math.atan2(x-farmer.position.x,z-farmer.position.z);
  const controls=k=>{
   let p=s.pens[k],v=herdTypes[k],busy=p.due&&!ripePen(k);
   let prompt=ripePen(k)?'Thu '+v[5].toLowerCase():busy?statusOf(k):'Cho ăn · '+v[3]+' cám';
   return '<div class="row"><span>'+v[0]+' '+v[5]+'<small>'+v[4]+' phút · '+v[6]+' xu</small></span><button class="primary" onclick="tend('+k+')" '+(busy?'data-collect="1" data-due="'+k+'" disabled':!p.due&&s.feed<v[3]?'disabled':'')+'>'+prompt+'</button></div>'
  };
  show(t[0]+' '+(j?t[1]:'Ao vịt'),'<p>🌾 Còn '+s.feed+' phần cám</p>'+controls(j)+'<div class="jump"><button onclick="ranchMenu(\'feed\')">Xay cám</button><button onclick="layoutMenu()">Di chuyển</button></div>')
 },t[1])
}
function tend(i){
 if(i>=5)return;
 const j=i,p=s.pens[i],t=herdTypes[i],[x,z]=site(j);
 if(!p.built||siteDistance(j)>3.12)return;
 if(ripePen(i)){s.pens[i].stock++;if(i<2)s.cook.earned=true;p.due=0;perform('pickup',x,z);note('+1 '+t[5]);ping(890)}
 else if(!p.due&&s.feed>=t[3]){mealStarted[i]=performance.now()/1000;s.feed-=t[3];p.due=Date.now()+60000*t[4];perform('feed',x,z);note(t[5]+' sau '+t[4]+' phút');ping(630)}
 else return;
 modal.close();ui()
}
let orderTab=0;
function drawOrders(){
 const {i,k,ok,pay}=mixed();
 const line=(name,n,need)=>'<div class="row"><span>'+name+'</span><b class="'+(n>=need?'done':'')+'">'+n+'/'+need+'</b></div>';
 $('order').innerHTML='<div class="tabs"><button class="'+(!orderTab?'primary':'')+'" onclick="orderTab=0;ui()">Rau quả</button><button class="'+(orderTab?'primary':'')+'" onclick="orderTab=1;ui()">Nông trại'+(ok?' •':'')+'</button></div>'+
 (orderTab?'<label>GIỎ NÔNG TRẠI #'+(s.shipments+1)+'</label>'+line(crops[k][1]+' '+crops[k][2],s.bag[k],1)+line(types[i][7]+' '+types[i][5],s.pens[i].stock,1)+'<button onclick="market(shipMixed)" '+(ok?'':'disabled')+'>Giao · +'+pay+' xu</button>':'<label>ĐƠN RAU #'+(s.orders+1)+'</label>'+needs().map((n,j)=>n?line(crops[j][1]+' '+crops[j][2],s.bag[j],n):'').join('')+'<button onclick="market(deliver)" '+(ready()?'':'disabled')+'>Giao · +'+reward()+' xu</button>');
 orderExtras();$('herd').textContent='Chăn nuôi'+(herdTypes.some((_,j)=>ripePen(j))?' •':'');
 $('feedCount').textContent=s.feed+' cám'
}
// Upgrade each six-cell bed once, preserving crop objects, stored flags and newer 3x3 beds.
function expandOldFields(){
 const L=s.legacy;if(!L||visiting)return;
 const old=s.plots,tilled=s.tilled,packed=s.packed,layout=s.layout;
 const next={...layout},out=[],flags=[],stored=packed.filter(i=>i<18||i>=108);
 const taken=[];
 for(let i=0;i<108+s.orchard.length;i++)if(isPlaced(i)&&(i<18||i>=18+L)){
  taken.push([...site(i),...sizeOf(i)])
 }
 const land=clearedLand();
 function clear(x,z){
  if(Math.abs(x)>6.86||z< -17.08||z>6.94)return false;
  if(z>2.23&&(!land||x<(land>=2?-6.8:-2.5)||x>(land===4?6.8:land===3?2.5:-1.07)))return false;
  if(Math.abs(x)<2.25&&z>-.7&&z<5.55)return false;
  if(taken.some(([u,v,w,h])=>Math.abs(x-u)<1.799+w&&Math.abs(z-v)<1.799+h))return false;
  for(let u=Math.ceil((x-2.17)/.75);u<=(x+2.17)/.75;u++)for(let v=Math.ceil((z-2.17)/.75);v<=(z+2.17)/.75;v++)
   if(['water','bridge','hill'].includes(s.ground[u+','+v]))return false;
  return true
 }
 function put(j,pos,hide){
  const n=18+out.length;out.push(old[j]??null);flags.push(!!tilled[j]);next[n]=pos;if(hide)stored.push(n)
 }
 for(let b=0;b<L/6;b++){
  const ids=Array.from({length:6},(_,k)=>b<2?b*2+Math.floor(k/2)*4+k%2:b*6+k);
  const def=b<2?[b?2.5:-2.5,0]:zones[b-2].slice(2,4);
  const pts=ids.map(j=>layout[j+18]).filter(Boolean);
  const [cx,cz]=pts.length?[0,1].map(k=>pts.reduce((a,p)=>a+p[k],0)/pts.length):def;
  const hidden=ids.every(j=>packed.includes(j+18));
  let best=Infinity,at=def;
  for(let z=-17;z<=6.9;z+=.25)for(let x=-6.75;x<=6.75;x+=.25){
   const cost=(x-cx)**2+(z-cz)**2;
   if(cost<best&&clear(x,z)){best=cost;at=[x,z]}
  }
  if(!hidden&&isFinite(best))taken.push([...at,1.8,1.8]);
  for(let k=0;k<9;k++){
   const j=k%3===2?-1:ids[Math.floor(k/3)*2+k%3];
   put(j,[at[0]+(k%3-1)*1.2,at[1]+(Math.floor(k/3)-1)*1.2],hidden||!isFinite(best)||j>=0&&packed.includes(j+18))
  }
 }
 for(let i=L;i<old.length;i++)put(i,layout[18+i],packed.includes(i+18));
 Object.assign(s,{legacy:0,layout:next,plots:out,tilled:flags,packed:stored})
}
expandOldFields();


ui()
