'use strict';
s.cook??={stock:[0,0,0,0],batch:null,earned:false,xp:0};
s.nextVan??=0;
const vanHere=()=>Date.now()>=s.nextVan;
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
 const b=s.cook.batch,btn=$('cookClock'),wait=$('vanClock');
 if(b&&btn){btn.disabled=b.due>Date.now();btn.textContent=btn.disabled?cookTimeLeft(b.due):'Nhận món'}
 if($('cookLabel'))$('cookLabel').textContent=b?'Bếp '+(b.due>Date.now()?cookTimeLeft(b.due):'✓'):'Bếp';
 if(wait){if(vanHere()){ui();note('Xe nhận hàng đã tới cổng!')}else wait.textContent=cookTimeLeft(s.nextVan)}
}
function sendVan(){
 s.bulk=false;s.nextVan=Date.now()+600000+Math.floor(Math.random()*1200001);
 vanDeparture=performance.now();orderTab=0
}
function shipDish(i){
 if(!canShip()||!s.cook.stock[i])return;
 const pay=dishValue(i)+10;s.cash+=pay;s.cook.stock[i]--;s.cook.xp++;sendVan();ui();ping(940);note('+'+pay+' xu · +1 điểm bếp')
}
function orderExtras(){
 if(!vanHere()){$('order').innerHTML='<label>🚚 XE TIẾP THEO</label><b id="vanClock">'+cookTimeLeft(s.nextVan)+'</b>';return}
 const tabs=$('order').querySelector('.tabs');
 tabs.children[0].textContent='Rau';tabs.children[1].textContent='Trại';
 tabs.children[1].classList.toggle('primary',orderTab===1);
 tabs.insertAdjacentHTML('beforeend','<button class="'+(orderTab===2?'primary':'')+'" onclick="orderTab=2;ui()">Bếp'+(s.cook.stock.some(Boolean)?' •':'')+'</button>');
 if(orderTab===2){
  $('order').innerHTML=tabs.outerHTML+'<label>GIAO MỘT MÓN</label>'+(s.cook.stock.some(Boolean)?s.cook.stock.map((n,i)=>n?'<button onclick="market(()=>shipDish('+i+'))">'+dishes[i][0]+' +'+(dishValue(i)+10)+'</button>':'').join(''):'<small>Vào nhà nấu và nhận món trước khi giao.</small>')
 }
}
function vanMenu(){
 if(!canShip())return;
 const m=mixed();
 show('🚚 Chọn một đơn','<p>Giao xong, xe tiếp theo sẽ đến sau 10–30 phút.</p>'+[
 ['Rau · '+needs().map((n,i)=>n?n+' '+crops[i][2]:'').filter(Boolean).join(', '),ready(),reward(),'deliver()'],
 ['1 '+crops[m.k][2]+' + 1 '+types[m.i][5],m.ok,m.pay,'shipMixed()'],
 ...dishes.map(([name],i)=>[name,s.cook.stock[i],dishValue(i)+10,'shipDish('+i+')'])
 ].map(([name,ok,pay,fn])=>'<div class="row">'+name+'<button '+(ok?'':'disabled')+' onclick="modal.close();'+fn+'">Giao +'+pay+'</button></div>').join(''))
}

