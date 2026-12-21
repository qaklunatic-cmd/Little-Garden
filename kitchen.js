'use strict';
s.cook??={stock:[0,0,0,0],batch:null,earned:false,xp:0};
s.nextVan??=0;
const vanHere=()=>!!s.trip&&Date.now()>=s.nextVan&&Date.now()<s.trip.until;
const varieties=[
 ['🍎','Táo',12,30,20,5,0xe82e26],
 ['🍊','Cam',20,45,30,8,0xff9613],
 ['🥭','Xoài',30,60,40,12,0xffc323]
];
const dishes=[
 ['🥧 Bánh trứng vịt',4,[['bag',4,2],['egg',0,1]]],
 ['🍓 Mứt dâu táo',6,[['bag',2,2],['fruit',0,1]]],
 ['🍲 Súp bí cà rốt',8,[['bag',3,1],['bag',0,2]]],
 ['🥧 Bánh trứng gà',4,[['bag',4,2],['egg',1,1]]]
];
function ingredients(i){
 return dishes[i][2].map(([key,k,n])=>{
  const [store,id,name,value]=key==='egg'?[s.pens[k],'stock',types[k][5],types[k][6]]:
   key==='fruit'?[s.fruit,k,varieties[k][1],varieties[k][5]]:[s.bag,k,crops[k][2],crops[k][5]];
  return {store,id,name,n,value}
 })
}
const dishValue=i=>Math.ceil(ingredients(i).reduce((a,b)=>a+b.n*b.value,0)*1.2);
const cookTimeLeft=t=>{let n=Math.max(0,Math.ceil((t-Date.now())/1000));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};
function grantKitchen(){
 if(!s.cook.earned&&!s.pens.slice(0,2).some(p=>p.stock)&&!s.shipments)return;
 if(s.home.items.some(a=>a[0]===14)||s.home.items.length>=80)return;
 const a=[14,-2,2,0];
 if(furnitureError(a,-1))a[1]=null;
 s.home.items.push(a);s.cook.earned=true;ui();note(a[1]==null?'Bàn bếp mới trong kho Nội thất':'Bạn nhận được bàn bếp!')
}
function kitchenMenu(){
 if(!indoors||visiting||roomEdit)return;
 const stove=s.home.items.find(a=>a[0]===14);
 if(!stove)return show('Quà nhà bếp',s.home.items.length>=80?'Nội thất đã đầy.':'Thu một quả trứng ở ao vịt hoặc chuồng gà để nhận bàn bếp miễn phí.');
 if(stove[1]==null)return show('Bàn bếp trong kho','<button onclick="shopHome()">Đặt lại bàn bếp</button>');
 const {batch,stock,xp}=s.cook;
 let html='<p>🪙 '+s.cash+' xu · '+xp+' điểm bếp · Một mẻ mỗi lần</p>';
 if(batch)html+='<div class="row">'+dishes[batch.i][0]+'<button id="cookClock" class="primary" onclick="finishDish()">Nhận món</button></div>';
 html+='<h3>Sổ công thức</h3>'+dishes.map(([name,m],i)=>{
  const list=ingredients(i);
  return '<div class="row"><span>'+name+'<small>'+list.map(a=>a.name+' '+a.store[a.id]+'/'+a.n).join(' · ')+'</small><small>'+m+' phút · Bán '+dishValue(i)+' xu</small></span><button class="primary" onclick="cookDish('+i+')" '+(batch||list.some(a=>a.store[a.id]<a.n)?'disabled':'')+'>Nấu</button></div>'
 }).join('');
 html+='<h3>Kho món ăn</h3>'+(stock.some(Boolean)?stock.map((n,i)=>n?'<div class="row">'+dishes[i][0]+' × '+n+'<button onclick="sellDish('+i+')">Bán 1 · '+dishValue(i)+' xu</button></div>':'').join(''):'Chưa có món nào.');
 show('Bếp vườn',html+'<p>Giữ món để giao tại xe ngoài cổng. Mỗi món giao thêm 10 xu và 1 điểm bếp.</p>');kitchenTick()
}
function cookDish(i){
 if(!indoors||visiting||s.cook.batch||!s.home.items.some(a=>a[0]===14&&a[1]!=null))return;
 const list=ingredients(i);
 if(list.some(a=>a.store[a.id]<a.n))return;
 for(const a of list)a.store[a.id]-=a.n;
 s.cook.batch={i,due:Date.now()+60000*dishes[i][1]};ui();kitchenMenu()
}
function finishDish(){
 const b=s.cook.batch;if(!indoors||visiting||!b||Date.now()<b.due)return;
 s.cook.stock[b.i]++;s.cook.batch=null;ui();homeBar();kitchenMenu();ping(880)
}
function sellDish(i){
 if(!indoors||visiting||!s.cook.stock[i])return;
 s.cook.stock[i]--;s.cash+=dishValue(i);ui();homeBar();kitchenMenu();ping()
}
function kitchenTick(){
 const b=s.cook.batch,btn=$('cookClock');
 if(b&&btn){btn.disabled=b.due>Date.now();btn.textContent=btn.disabled?cookTimeLeft(b.due):'Nhận món'}
 if($('cookLabel'))$('cookLabel').textContent=b?'Bếp '+(b.due>Date.now()?cookTimeLeft(b.due):'✓'):'Bếp';
 updateVan()
}
// Arrival identifies the trip, including callbacks queued before the farmer reaches the gate.
const minutesBetween=(lo,hi)=>60000*lo+Math.floor(Math.random()*((hi-lo)*60000+1));
// Freeze the requested goods at arrival. Inventory is checked again on handoff.
function rollGoods(until){
 const one=a=>a[Math.floor(Math.random()*a.length)];
 const available=[],pens=[],recipes=[];
 crops.forEach((c,k)=>{
  if(s.bag[k]||s.plots.some(p=>p?.k===k)||c[3]<=s.cash)available.push(['bag',k])
 });
 s.fruit.forEach((n,k)=>{if(n||s.orchard.some(o=>o.k===k))available.push(['fruit',k])});
 for(let k=0;k<5;k++)if(s.pens[k].built)pens.push(k);
 const stove=s.home?.items?.some(a=>a[0]===14)||s.cook.earned&&(!s.home||s.home.items.length<80);
 dishes.forEach((d,k)=>{
  if(s.cook.stock[k]||s.cook.batch?.i===k||stove&&d[2].every(([key,i,n])=>
    key==='egg'?pens.includes(i):available.some(([a,b])=>a===key&&b===i)))recipes.push(k)
 });
 const used=new Set();
 function produce(n){
  const unused=available.filter(a=>!used.has(a));
  const pool=unused.length?unused:available;
  const quick=pool.filter(([key,k])=>s[key][k]>=n||(key==='bag'?crops[k][4]*60000<=until-s.nextVan:s.orchard.some(o=>o.k===k&&o.due<=until)));
  const chosen=one(quick.length&&Math.random()<.75?quick:pool);
  used.add(chosen);
  return [...chosen,n]
 }
 const cards=[produce(2+Math.floor(Math.random()*2)),pens.length?['pen',one(pens),1]:produce(1),recipes.length?['dish',one(recipes),1]:produce(1)];
 if(s.plots.length>=24)cards.push(produce(4+Math.floor(Math.random()*2)));
 return cards
}
function startTrip(){
 s.tripNo=(s.tripNo??s.orders+s.shipments)+1;
 const until=s.nextVan+minutesBetween(30,45),cards=rollGoods(until);
 s.trip={until,cards,done:cards.map(()=>false)};
 orderTab=0
}
function cardType(j){
 return s.trip.cards?.[j]?.[0]??['bag','pen','dish','bag'][j]
}
function cardLabel(j,long=false){
 if(j===3)return long?'Đơn sỉ':'Sỉ';
 const names={bag:['Rau','Nông sản'],fruit:['Quả','Trái cây'],pen:['Trại','Nông trại'],dish:['Bếp','Món ăn']};
 const type=cardType(j);
 return names[type][+long]+(j===2&&type==='bag'?' II':'')
}
function tripBonus(){return s.trip.done.length*10}

function closeTrip(at,animate){
 s.trip=null;s.nextVan=at+minutesBetween(10,30);orderTab=0;
 if(animate)vanDeparture=performance.now();
 if($('tripSheet')&&modal.open)modal.close()
}
function advanceSchedule(now,animate){
 if(visiting)return false;
 let changed=false;
 if(!s.nextVan)s.nextVan=now;
 while(s.nextVan<=now){
  if(!s.trip){startTrip();changed=true}
  if(s.trip.until>now)break;
  closeTrip(s.trip.until,animate&&now-s.trip.until<3000);
  changed=true;
  // Skip very long absences without replaying years of empty visits.
  if(now-s.nextVan>604800000)s.nextVan=now
 }
 return changed
}
function updateVan(){
 if(visiting)return;
 if(advanceSchedule(Date.now(),true)){
  ui();note(vanHere()?'Xe mới đã tới cổng!':'Xe đã rời cổng. Hàng chưa giao vẫn ở trong kho.')
 }
 for(const id of ['vanClock','sheetClock'])if($(id))$(id).textContent=cookTimeLeft(s.trip?.until??s.nextVan)
}

function orderInfo(j,dish=-1){
 const {veg,pen,crop}=s.trip;
 const items=[];
 let pay=10;
 function add(store,id,name,n,price){
  items.push({store,id,name,n});pay+=n*price
 }
 if(s.trip.cards){
  const [kind,k,n]=s.trip.cards[j];
  if(kind==='bag')add(s.bag,k,crops[k][2],n,crops[k][5]+2);
  if(kind==='fruit')add(s.fruit,k,varieties[k][1],n,varieties[k][5]+2);
  if(kind==='pen')add(s.pens[k],'stock',types[k][5],n,types[k][6]+2);
  if(kind==='dish')add(s.cook.stock,k,dishes[k][0],n,dishValue(k))
 }else if(j===2){
  if(dish<0)return {items,ok:s.cook.stock.some(Boolean)};
  add(s.cook.stock,dish,dishes[dish][0],1,dishValue(dish))
 }else if(j===1){
  add(s.bag,crop,crops[crop][2],1,crops[crop][5]+2);
  add(s.pens[pen],'stock',types[pen][5],1,types[pen][6]+2)
 }else offers[veg].forEach((n,i)=>{if(n)add(s.bag,i,crops[i][2],n*(j===3?2:1),crops[i][5]+2)});
 return {items,pay,ok:items.every(a=>a.store[a.id]>=a.n)}
}
function submitOrder(id,j,dish=-1){
 if(!vanHere()||s.nextVan!==id||s.trip.done[j]!==false||!s.trip.cards&&j===2&&!dishes[dish])return;
 const {ok,items,pay}=orderInfo(j,dish);
 if(!ok)return;
 if(!canShip())return market(()=>submitOrder(id,j,dish));
 const sheet=modal.open&&$('tripSheet');
 for(const a of items)a.store[a.id]-=a.n;
 s.cash+=pay;s.trip.done[j]=true;
 const cooked=cardType(j)==='dish';if(cooked)s.cook.xp++;else if(cardType(j)==='pen')s.shipments++;else s.orders++;
 const complete=s.trip.done.every(Boolean);
 const bonus=complete?tripBonus():0;
 if(complete){s.cash+=bonus;closeTrip(Date.now(),true)}
 else orderTab=s.trip.done.findIndex(v=>!v);
 ui();if(sheet&&!complete)vanMenu();ping(940);
 note('+'+pay+' xu'+(complete?' · Giao đủ! Thưởng +'+bonus+' xu':cooked?' · +1 điểm bếp':' · Giao thành công'))
}
function orderBody(j){
 if(s.trip.done[j])return '<small>✓ Đã giao</small>';
 const button=i=>{
  const {pay,ok}=orderInfo(j,i);
  return '<button onclick="submitOrder('+s.nextVan+','+j+','+i+')" '+(ok?'':'disabled')+'>Giao +'+pay+' xu</button>'
 };
 if(!s.trip.cards&&j===2)return s.cook.stock.some(Boolean)?s.cook.stock.map((n,i)=>n?'<div class="row">'+dishes[i][0]+button(i)+'</div>':'').join(''):'<small>Giao 1 món bất kỳ. Thu trứng để mở bếp trong nhà.</small>';
 return orderInfo(j).items.map(({store,id,name,n})=>'<div class="row"><span>'+name+'</span><b class="'+(store[id]>=n?'done':'')+'">'+store[id]+'/'+n+'</b></div>').join('')+button(-1)
}
function tripStatus(id){
 const a=s.trip.done;
 return '<small>🚚 '+a.filter(Boolean).length+'/'+a.length+' · Rời sau <b id="'+id+'">'+cookTimeLeft(s.trip.until)+'</b> · 🎁 +'+tripBonus()+'</small>'
}
function drawVan(){
 if(!vanHere()){$('order').innerHTML='<small>🚚 Xe đến sau <b id="vanClock">'+cookTimeLeft(s.nextVan)+'</b></small>';return}
 $('order').innerHTML=tripStatus('vanClock')+'<div class="tabs">'+s.trip.done.map((done,j)=>'<button class="'+(orderTab===j?'primary':'')+'" onclick="orderTab='+j+';ui()">'+cardLabel(j)+(done?' ✓':orderInfo(j).ok?' •':'')+'</button>').join('')+'</div>'+orderBody(orderTab)
}
function vanMenu(){
 if(!canShip())return;
 show('Xe nhận hàng','<div id="tripSheet">'+tripStatus('sheetClock')+'<p>Giao đủ cả chuyến để nhận thêm '+tripBonus()+' xu. Xe sẽ rời cổng ngay.</p>'+s.trip.done.map((_,j)=>'<h3>'+cardLabel(j,true)+'</h3>'+orderBody(j)).join('')+'</div>')
}
