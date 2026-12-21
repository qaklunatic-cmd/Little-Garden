'use strict';
const $=id=>document.getElementById(id), modal=$('modal'), KEY='littleGarden.offline.v1';
const crops=[
 ['carrot','🥕','Cà rốt',1,20,7],
 ['tomato','🍅','Cà chua',3,30,14],
 ['straw','🍓','Dâu tây',5,45,18],
 ['pumpkin','🎃','Bí ngô',8,60,32],['wheat','🌾','Lúa mì',0,15,4],['corn','🌽','Ngô',3,25,12],['soy','🫛','Đậu nành',4,35,16]
];
const offers=[[3,0,0,0],[2,2,0,0],[0,2,2,0],[2,0,0,2],[0,0,3,3],[0,0,0,0,3,1,0],[1,0,0,0,0,1,2],[2,2,2,2]];
const upgrades=[['Bình tưới đôi','Tưới cả hai ô liền kề trong cùng luống.',40],['Phân hữu cơ','Giảm 25% thời gian trồng, tối thiểu 15 phút.',105],['Giỏ lớn','Mỗi ô cho thêm một nông sản.',185]];
let s={day:1,cash:18,orders:0,bag:[0,0,0,0],gear:[false,false,false],plots:[0,0,1,1,0,0,2,2,null,null,null,null].map((k,i)=>k===null?null:{k,age:[1,1,1,2,0,0,2,1][i],wet:i===5})};
s.legacy=0;s.plots.push(...Array(6).fill(null));s.layout={};
for(let i=0;i<18;i++)s.layout[18+i]=[(i<9?-2.5:2.5)+1.2*(i%3-1),1.2*(Math.floor(i%9/3)-1)];
let saved=true;
try{if(!visiting)s=JSON.parse(localStorage.getItem(KEY))||s}catch{saved=false}
upgradeBeds(s);
// The sky runs independently of the player's farming turns.
s.skyStart??=Date.now()-450000;
s.weather??=(s.day%4===0?'rain':'clear');
s.nextWeather??=Date.now()+300000;
s.stored??=false;s.packed??=[];
const climate={clear:'☀ Nắng',cloudy:'⛅ Nhiều mây',rain:'🌧 Mưa',storm:'⛈ Giông',fog:'🌫 Sương'};
const wetNow=()=>['rain','storm'].includes(s.weather);
function hour(){
 const sec=((Date.now()-s.skyStart)%2400000+2400000)%2400000/1000;
 return sec<1800?6+sec/150:(18+(sec-1800)/50)%24
}
function clockLabel(){
 let h=hour(),time=String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor(h%1*60)).padStart(2,'0');
 let weather=s.weather==='clear'&&(h>=18.5||h<5.5)?'🌙 Quang':climate[s.weather];
 let txt=time+' · '+weather+' · Ngày '+s.day;
 if($('date').textContent!==txt)$('date').textContent=txt
}
function pickClimate(){
 let a=['clear','clear','clear','cloudy','cloudy','rain','storm','fog'].filter(k=>k!==s.weather);
 return a[Math.floor(Math.random()*a.length)]
}
function setClimate(k){
 s.weather=k;s.nextWeather=Date.now()+(k==='storm'?150000:240000)+Math.floor(Math.random()*160000);
 if(wetNow())s.plots.forEach((p,i)=>{if(p&&!s.packed.includes(18+i))water(p)})
}
function skyMenu(){
 show('Bầu trời & thời tiết','<p>Đổi giờ ngắm vườn. Đồng hồ tiếp tục chạy từ giờ đã chọn. Đổi giờ chỉ thay đổi ánh sáng. Cây và vật nuôi tính theo phút thực.</p><div class="jump">'+[[6,'Bình minh'],[10,'Buổi sáng'],[18,'Hoàng hôn'],[21,'Ban đêm']].map(([n,t])=>'<button onclick="setHour('+n+')">'+t+'</button>').join('')+'</div><h3>Thời tiết</h3><div class="jump">'+Object.entries(climate).map(([k,t])=>'<button data-sky="'+k+'" onclick="chooseWeather(this.dataset.sky)">'+t+'</button>').join('')+'</div><small>Thời tiết tự đổi sau vài phút. Mưa và giông tưới cả vườn. Kéo chuột lên để nhìn trời.</small>')
}
function setHour(h){s.skyStart=Date.now()-(h<18?(h-6)*150:1800+(h-18)*50)*1000;modal.close();ui()}
function chooseWeather(k){setClimate(k);modal.close();refresh();ui();if(wetNow())note('Mưa đã tưới cả vườn')}
function toggleNoel(){
 if(s.stored)return startLayout(6);
 modal.close();visitSite(6,()=>{s.stored=true;festive.visible=false;ui();note('Đã cất thông Noel vào kho')},'Thông Noel')
}

s.orchard??=[];s.fruit??=[0,0,0];s.ground??={};s.tilled??=s.plots.map(Boolean);
const harvestClip=k=>[0,3].includes(k)?'pick_fruit_low':k>=7?'pick_fruit_high':'pick_fruit_med';
let seed=4,timer,audio;
const duration=k=>Math.max(900000,crops[k][4]*60000*(s.gear[1]?.75:1));
const ripe=p=>!!p&&p.finish!=null&&Date.now()>=p.finish;
const remaining=p=>Math.max(0,p.finish==null?p.left:p.finish-Date.now());
const timeLabel=ms=>{let n=Math.ceil(ms/1000);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};
function water(p){if(p.finish==null)p.finish=Date.now()+p.left;p.wet=true}
s.avatar??='f';s.dayStart??=Date.now();
while(s.bag.length<crops.length)s.bag.push(0);
for(const p of s.plots)if(p&&p.left==null){
 const old=[1,2,2,3][p.k]-(s.gear[1]&&p.k>=2?1:0);
 p.left=duration(p.k)*Math.max(0,1-p.age/old);p.total=duration(p.k);
 if(p.wet||!p.left||wetNow())water(p)
}
function stageOf(p){return !p?-1:ripe(p)?5:Math.min(4,Math.floor(5*(1-remaining(p)/p.total)+.00001))}
function seedMenu(plot=-1){
 show('Trồng cây','<button class="primary" onclick="fruitMenu()">🌳 Cây ăn quả & kho trái cây</button><p>Xới đất trước khi gieo, sau đó tưới một lần. Cây tự lớn kể cả khi đóng game.</p><div class="seedList">'+crops.map((c,k)=>[...c,k]).sort((a,b)=>a[3]-b[3]||a[4]-b[4]).map(([key,icon,name,cost,,,k])=>'<button onclick="choose('+k+','+plot+')" '+(cost>s.cash?'disabled':'')+'>'+icon+' '+name+'<small>'+(cost?cost+' xu':'Miễn phí')+' · '+timeLabel(duration(k))+'</small></button>').join('')+'</div><small>Thời gian tính theo phút và giây · 🪙 '+s.cash+' xu</small>')
}
const needs=()=>offers[s.orders%offers.length],ready=()=>needs().every((n,k)=>s.bag[k]>=n);
const reward=()=>10+needs().reduce((v,n,k)=>v+n*(crops[k][5]+2),0);
function note(t){$('toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',2200)}
function ping(f=520){
 if(s.muted||!window.AudioContext)return;
 audio??=new AudioContext();let o=audio.createOscillator(),g=audio.createGain();
 o.frequency.value=f;o.connect(g);g.connect(audio.destination);g.gain.setValueAtTime(.07,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.26);o.start();o.stop(audio.currentTime+.27)
}
function mute(){s.muted=!s.muted;ping();ui()}
function ui(){
 try{if(!visiting){const raw=JSON.stringify(s);localStorage.setItem(KEY,raw);gardenChanged(raw)}}catch{saved=false}
 clockLabel();
 $('money').textContent='🪙 '+s.cash;$('sound').textContent=s.muted?'×♫':'♫';
 $('seeds').innerHTML='<button onclick="seedMenu()"><i>'+crops[seed][1]+'</i>Trồng cây ▴<small>'+crops[seed][2]+' · '+timeLabel(duration(seed))+'</small></button>';
 drawOrders();
 $('land').textContent=clearing()?'🪓 Dọn đất':s.land===4?'🌿 Đất vườn':'🌿 Mở vườn';
 if(vanHere()&&!orderTab&&s.plots.length>=24){
 let ok=needs().every((n,k)=>2*n<=s.bag[k]);
 $('order').innerHTML+='<button class="bulk" onclick="s.bulk&&needs().every((n,k)=>2*n<=s.bag[k])?market(wholesale):wholesale()">'+(s.bulk?(ok?'Giao sỉ +'+(reward()*2-10):'Đóng đơn sỉ'):'Xem đơn sỉ')+'</button>'+(s.bulk?'<small>'+needs().map((n,k)=>n?crops[k][1]+' '+s.bag[k]+'/'+n*2:'').join(' ')+' · '+(reward()*2-10)+' xu</small>':'')
 }
 hint();if(!saved)date.textContent+=' · ⚠ Chưa lưu';
}
let selectedSeed=false;
function choose(k,plot=-1){seed=k;selectedSeed=true;modal.close();ping(420+60*k);ui();if(plot>=0)goPlot(plot)}
function hint(i=-1){
 if(visiting)return;
 let p=s.plots[i], t=vanHere()&&ready()&&orderTab===0?'Đủ hàng rồi! Bấm Giao để nhận xu.':s.plots.some((p,j)=>isPlaced(j+18)&&ripe(p))?'Bấm cây có giỏ để thu hoạch':s.plots.some((p,j)=>isPlaced(j+18)&&p&&!p.wet)?'Bấm ô có bình tưới để tưới':s.plots.some((p,j)=>isPlaced(j+18)&&!p)?'Bấm đất trống để xới, rồi gieo hạt':'Cây đang lớn';
 if(herdTypes.some((_,j)=>ripePen(j)))t='Vật nuôi đã có sản phẩm • Mở Chăn nuôi';if(clearing())t='Chạm 🪓 để chặt cây và mở luống mới';
 if(i>=0)t=p?crops[p.k][2]+' • '+(ripe(p)?'Thu hoạch':(p.wet?'Đã tưới':'Bấm để tưới')+' · còn '+timeLabel(remaining(p))) :!s.tilled[i]?'Xới đất':!selectedSeed?'Trồng cây': 'Gieo '+crops[seed][2]+' · '+crops[seed][3]+' xu';
 $('hint').textContent=t
}
let gathering=null;
function beginHarvest(i,p,b=null){
 if(gathering||!CH)return note('Đợi nhân vật sẵn sàng');
 const clip=b&&b.kind!=='harvest'?b.kind:i>=108?'pick_fruit_high':harvestClip(p.k),track=CH.clips[clip];
 if(!track){if(b)endJob();return note('Thiếu động tác '+clip)}
 const v=i>=108?groves.get(i).position:soil[i].position;
 farmer.rotation.y=Math.atan2(v.x-farmer.position.x,v.z-farmer.position.z);
 action=null;cancelTrip(!!b);velocity.set(0,0);
 gathering={i,p};until=Infinity;
 const actor=CH;
 playBase(actor,clip,.1,Math.max(1,track.dur/2.15));
 track.a.reset().setLoop(T.LoopOnce,1).play();track.a.clampWhenFinished=true;
 track.s.reset().setLoop(T.LoopOnce,1).play();track.s.clampWhenFinished=true;
 function done(e){
  if(e.action!==track.a)return;
  actor.mixer.removeEventListener('finished',done);
  gathering=null;until=0;
  if(b&&b.kind!=='harvest')finishCell(i,b);else if(i>=108)receiveFruit(i,p);else if(s.plots[i]===p&&ripe(p)){
   const n=s.gear[2]?2:1;
   if(b)b.done++;s.bag[p.k]+=n;s.plots[i]=null;s.tilled[i]=false;
   note('+'+n+' '+crops[p.k][1]+' vào kho');ping(850);refresh();ui()
  }
  playBase(actor,'idle',.14)
 }
 actor.mixer.addEventListener('finished',done)
}


function act(i){
 if(gathering)return;
 const p=s.plots[i];let clip='plant';
 if(!p){
  if(!s.tilled[i]){s.tilled[i]=true;animateFarmer(i,'dig');refresh();ui();note('Đất đã xới · chọn hạt để gieo');return}
  if(s.cash<crops[seed][3])return note('Thiếu xu • Lúa mì luôn miễn phí');
  s.cash-=crops[seed][3];s.plots[i]={k:seed,left:duration(seed),total:duration(seed),wet:false};if(wetNow())water(s.plots[i]);ping(390)
 }else if(ripe(p)){
  return beginHarvest(i,p)
 }else if(!p.wet){
  water(p);clip='water';if(s.gear[0]){
   const v=soil[i].position,j=s.plots.findIndex((p,j)=>isPlaced(j+18)&&p&&!p.wet&&!ripe(p)&&soil[j].position.distanceTo(v)<1.7);
   if(j>=0)water(s.plots[j])
  };ping(620)
 }else return note('Còn '+timeLabel(remaining(p))+' để thu hoạch');
 animateFarmer(i,clip);refresh();ui();hint(i)
}
function deliver(){
 if(!canShip()||!ready())return;
 let gain=reward();needs().forEach((n,k)=>s.bag[k]-=n);s.cash+=gain;s.bulk=false;s.orders++;sendVan();ui();ping(990);note('Giao thành công • +'+gain+' xu')
}
let lastGrowth='';
function updateGrowth(){kitchenTick();
 const now=Date.now(),cycles=Math.floor((now-s.dayStart)/2400000);
 if(cycles>0){s.day+=cycles;s.dayStart+=cycles*2400000}
 const key=s.plots.map(stageOf).join('')+'-'+s.pens.map((_,i)=>+ripePen(i)).join('')+'-'+s.day;
 if(!placement&&key!==lastGrowth){lastGrowth=key;refresh();ui()}
 if(hover>=0)hint(hover);
 const active=s.plots.filter(p=>p?.wet&&!ripe(p)).sort((a,b)=>a.finish-b.finish);
 const clock=$('growing');if(clock){clock.hidden=!active.length;clock.textContent=active.length?crops[active[0].k][1]+' '+timeLabel(remaining(active[0])):''}
 for(const b of document.querySelectorAll('[data-due]')){
  const i=+b.dataset.due;b.textContent=statusOf(i);
  if(ripePen(i)){b.disabled=false;if(b.dataset.collect)b.textContent='Thu '+herdTypes[i][5].toLowerCase()}
 }
}
function show(title,html){if(gathering)return;if(typeof cancelTrip==='function'&&!cutting)cancelTrip();
 modal.innerHTML='<button class="close" onclick="modal.close()">×</button><h2>'+title+'</h2>'+html;if(!modal.open)modal.showModal()
}
function panel(mode){
 if(mode==='help')return show('Chăm vườn','<p>Thu trứng để nhận bếp. Nấu và nhận món trong nhà, sau đó chọn Bếp ở bảng đơn để giao cho xe ngoài cổng. Bấm căn nhà để đi vào. Chọn Nội thất để mua, Sắp xếp để di dời và Nâng cấp để đổi màu hoặc mở rộng. Chạm chó hoặc mèo để vuốt ve liên tục. Đi tiếp để dừng. Trong Xây dựng, chọn ruộng hoặc cây rồi Cất kho. Đặt lại qua Kho đồ. Bấm Xây dựng để vẽ lối đi, trồng cỏ, di chuyển nhà, ô ruộng, ao và đồ trang trí. Chạm ghế để ngồi. Chọn Đứng dậy hoặc đi tiếp để rời ghế. Xay nông sản làm cám, cho ăn rồi chờ đồng hồ đếm hết để thu sản phẩm. Giao giỏ ở thẻ Nông trại. Đi bộ hoặc Esc để hủy đường đi.</p><p><b>WASD / phím mũi tên</b> để đi, Shift để chạy, Space để nhảy. Q / R xoay 45°. E / F thao tác gần bạn.</p><p><b>⌂</b> xem toàn vườn, <b>◎</b> hoặc C theo nhân vật. Trên màn hình cảm ứng, dùng cần trái, vuốt để xoay, chụm hai ngón để thu phóng. Bấm đồng hồ để đổi giờ và thời tiết. Mở Kho để cất hoặc đặt lại thông Noel.</p><p>1. Xem đơn hàng. Bấm ô trống để xới, chọn hạt rồi bấm ô đã xới để gieo. Giá hạt được trừ khi gieo.</p><p>2. Bấm ô có bình tưới để tưới. Cây tự lớn theo phút sau khi tưới. Mưa và giông tự tưới cây.</p><p>3. Bấm ô có giỏ để thu hoạch. Giao đơn được thưởng thêm xu. Bán hàng dư trong kho để mua nâng cấp.</p><p>Bấm Mở vườn để mua đất. Chạm 🪓 để chặt cây trên đất đã mua. Kéo chuột để xoay và nghiêng, cuộn để thu phóng. Giữ ô nửa giây hoặc chọn Cả luống để tự xới, gieo, tưới hay thu hoạch từng ô. Từ 24 vị trí gieo có đơn sỉ. Mở đất không kèm ruộng. Chọn Xây dựng → + Xây → Ruộng 3×3 để mua thêm.</p><small>'+(saved?'Tự lưu trên trình duyệt này.':'Trình duyệt đang chặn lưu tiến độ.')+'</small>');
 show('Kho • '+s.cash+' xu','<div class="jump"><button onclick="ranchMenu(&quot;store&quot;)">Sản phẩm</button><button onclick="ranchMenu(&quot;feed&quot;)">Xay cám</button></div><div class="row"><span>🎄 Thông Noel<small>'+(s.stored?'Trong kho':'Trong vườn')+'</small></span><button onclick="toggleNoel()">'+(s.stored?'Đặt lại':'Cất vào kho')+'</button></div>'+storedList()+crops.map((c,k)=>'<div class="row"><span>'+c[1]+' '+c[2]+' × '+s.bag[k]+'</span><button onclick="sell('+k+')" '+(s.bag[k]?'':'disabled')+'>Bán 1 · '+c[5]+' xu</button></div>').join('')+'<h3>'+(s.gear.every(Boolean)?'🏆 Vườn đã nâng cấp tối đa':'Nâng cấp vườn')+'</h3>'+upgrades.map(([name,desc,cost],i)=>'<div class="row"><span>'+name+'<small>'+desc+'</small></span><button style="white-space:nowrap" onclick="buy('+i+')" '+(s.gear[i]||s.cash<cost?'disabled':'')+'>'+(s.gear[i]?'✓':cost+' xu')+'</button></div>').join(''))
}
function sell(k){if(s.bag[k]){s.bag[k]--;s.cash+=crops[k][5];ping();ui();panel()}}
function buy(i){let cost=upgrades[i][2];if(!s.gear[i]&&s.cash>=cost){if(i===1)for(const p of s.plots)if(p&&!ripe(p)){const ratio=Math.min(1,Math.max(.75,900000/p.total));p.total*=ratio;p.left=remaining(p)*ratio;if(p.wet)p.finish=Date.now()+p.left} s.gear[i]=true;s.cash-=cost;ping(960);refresh();ui();panel()}}
// Plot indices 0–11 stay in the original row order for existing saves.
const zones=[
 ['Bãi cỏ',80,-2.325,6,[]],
 ['Bìa cây',160,-6.75,6,[[0,0]]],
 ['Vạt nắng',280,2.325,6,[[-.55,-1],[.5,1]]],
 ['Ven ao',450,6.75,6,[[.45,-1.45],[-.76,0],[.55,1.55]]]
];
s.land??=0;s.cuts??=[];s.bulk??=false;
const clearing=()=>s.land>0&&s.cuts.length<zones[s.land-1][4].length;
const clearedLand=()=>s.land-Number(clearing());
const bedOf=i=>i>=s.legacy?6+Math.floor((i-s.legacy)/9):i<12?Math.floor(i%4/2):Math.floor((i-12)/6)+2;
function landMenu(){
 let pending=clearing(),k=s.land-Number(pending),z=zones[k];
 let rows=zones.map(([name,cost,x,y,trees],j)=>'<div class="row"><span>'+String.fromCharCode(65+j)+' · '+name+'<small>'+(trees.length?trees.length+' cây':'Đất trống')+'</small></span><b>'+(j<k?'✓ Đã mở':j===k&&pending?'🪓 '+s.cuts.length+'/'+trees.length:cost+' xu')+'</b></div>').join('');
 let cta=!z?'<p>🏆 Đã mở hết đất!</p>':pending?'<p>Chạm dấu rìu trên từng cây để dọn đất. Rìu được tặng miễn phí.</p>':'<p>'+z[0]+' · '+(s.cash>=z[1]?'Sau khi mua còn '+(s.cash-z[1])+' xu.':'Còn thiếu '+(z[1]-s.cash)+' xu.')+'</p><button class="primary" onclick="purchase('+k+')" '+(s.cash<z[1]?'disabled':'')+'>Mua · '+z[1]+' xu</button> ';
 show('Đất & ruộng · '+s.plots.length+' chỗ gieo','<p>Mở đất chỉ tăng diện tích. Mua riêng một luống 3×3 để gieo thêm 9 hạt.</p><button class="primary" onclick="newField()">＋ Ruộng 3×3 · 60 xu</button>'+rows+cta+(z?'<button onclick="modal.close();focusZone('+k+')">Xem đất</button>':''))
}
function purchase(k){
 const z=zones[k];if(!z||k!==s.land||clearing()||s.cash<z[1])return;
 s.cash-=z[1];s.land++;s.cuts=[];modal.close();
 if(!clearing())return openBed();
 ui();refresh();focusZone(k);note('Đã mua '+z[0]+' • Chạm 🪓 để chặt cây');ping(790)
}
function openBed(){
 syncFurniture();ui();refresh();overview();ping(950);
 note('Mở '+zones[s.land-1][0]+' • Đất đã sẵn sàng')
}
function finishCut(k,j){
 if(!clearing()||s.land!==k+1||s.cuts.includes(j))return;
 s.cuts.push(j);
 if(!clearing())openBed();else{ui();refresh();note('Còn '+(zones[k][4].length-s.cuts.length)+' cây')}
}

// Only the next cell is reserved. Recheck its state after walking, including rain and visitor help.
let fieldJob=null;
const jobs={dig:'Xới đất',plant:'Gieo hạt',water:'Tưới nước',harvest:'Thu hoạch'};
function validCell(i,kind){
 const p=s.plots[i];
 if(!isPlaced(18+i))return false;
 return kind==='dig'?!p&&!s.tilled[i]:kind==='plant'?!p&&s.tilled[i]:kind==='water'?p&&!p.wet&&!ripe(p):ripe(p)
}
function fieldCells(i){return s.plots.flatMap((_,n)=>isPlaced(18+n)&&bedOf(n)===bedOf(i)?[n]:[])}
function fieldList(){
 if(visiting||gathering||placement)return;
 const rows=new Map();
 s.plots.forEach((_,i)=>{if(isPlaced(18+i)&&!rows.has(bedOf(i)))rows.set(bedOf(i),i)});
 show('Chăm cả luống','<p>Giữ một ô trên bản đồ để chọn nhanh luống đó.</p>'+([...rows.values()].map(i=>{
  const ids=fieldCells(i),[x,z]=site(18+i),ready=ids.filter(n=>validCell(n,'harvest')).length;
  return '<div class="row"><span>Luống '+fieldNo(i)+' · '+ids.length+' ô<small>'+(x<0?'Trái':'Phải')+' · '+(z< -3?'Sau nhà':z>3?'Gần cổng':'Sân vườn')+' · '+ready+' chín</small></span><button onclick="fieldMenu('+i+')">Chọn</button></div>'
 }).join('')||'<p>Hãy đặt ruộng từ Kho đồ.</p>'))
}
function fieldNo(i){return i<s.legacy?bedOf(i)+1:s.legacy/6+bedOf(i)-5}
function fieldMenu(i){
 if(visiting||placement||gathering||cutting||airborne||!CH)return;
 const ids=fieldCells(i);if(!ids.length)return;
 const v=soil[i].position;inspect(v.x,v.z,8,0,1.1);
 show('Luống '+fieldNo(i)+' · '+ids.length+' ô','<p>Nhân vật đi từng ô, bỏ qua ô chưa phù hợp.</p><div class="seedList">'+Object.entries(jobs).map(([k,title],n)=>{
  const count=ids.filter(j=>validCell(j,k)).length;
  return '<button '+(count?'':'disabled')+' onclick="'+(k==='plant'?'bedSeeds('+i+')':'startJob('+i+',&quot;'+k+'&quot;)')+'">'+['⛏️','🌱','💧','🧺'][n]+' '+title+'<small>'+count+' ô</small></button>'
 }).join('')+'</div><p><button onclick="fieldList()">Đổi luống</button></p>')
}
function bedSeeds(i){
 const n=fieldCells(i).filter(j=>validCell(j,'plant')).length;
 show('Gieo cả luống','<p>'+n+' ô đã xới · '+s.cash+' xu. Chỉ trừ xu khi gieo xong từng ô.</p><div class="seedList">'+crops.map((c,k)=>[c,k]).sort(([a],[b])=>a[3]-b[3]||a[4]-b[4]).map(([c,k])=>{
  const qty=c[3]?Math.min(n,Math.floor(s.cash/c[3])):n;
  return '<button '+(!qty?'disabled':'')+' onclick="startJob('+i+',&quot;plant&quot;,'+k+')">'+c[1]+' '+c[2]+'<small>'+qty+'/'+n+' ô · '+(qty*c[3])+' xu</small></button>'
 }).join('')+'</div>')
}
function startJob(i,kind,k=seed){
 if(visiting||placement||gathering||airborne||cutting||!CH)return;
 cancelTrip();standUp();modal.close();
 let todo=fieldCells(i).filter(j=>validCell(j,kind));
 if(kind==='plant'){seed=k;selectedSeed=true;if(crops[k][3])todo=todo.slice(0,Math.floor(s.cash/crops[k][3]));ui()}
 if(!todo.length)return note('Chưa có ô phù hợp');
 fieldJob={kind,k,todo,total:todo.length,done:0};
 $('stopJob').hidden=false;advanceJob()
}
function endJob(){
 fieldJob=null;$('stopJob').hidden=true
}
function advanceJob(){
 const b=fieldJob;if(!b||gathering||pending||route.length)return;
 const f=farmer.position,d=i=>Math.hypot(f.x-soil[i].position.x,f.z-soil[i].position.z);
 b.todo.sort((i,j)=>d(i)-d(j));
 while(b.todo.length){
  const i=b.todo.shift();
  if(!validCell(i,b.kind))continue;
  if(b.kind==='plant'&&s.cash<crops[b.k][3])break;
  const v=soil[i].position,a=Math.atan2(f.x-v.x,f.z-v.z);
  const port=[0,1,-1,2].map(n=>[v.x+.64*Math.sin(a+n*Math.PI/2),v.z+.64*Math.cos(a+n*Math.PI/2)]).concat([[v.x,v.z]]).find(pt=>passable(...pt)&&pathTo(...pt).length);
  if(!port)continue;
  const title=jobs[b.kind]+' · '+(b.done+1)+'/'+b.total;
  $('stopJob').textContent=title+'  × Dừng';
  travel(...port,()=>{
   if(fieldJob===b&&validCell(i,b.kind))beginHarvest(i,s.plots[i],b)
  },title,true);
  return
 }
 endJob();note(jobs[b.kind]+' · Đã làm '+b.done+'/'+b.total+' ô')
}
function finishCell(i,b){
 if(!validCell(i,b.kind))return;
 if(b.kind==='dig')s.tilled[i]=true;
 if(b.kind==='plant'){
  if(s.cash<crops[b.k][3])return;
  s.cash-=crops[b.k][3];const t=duration(b.k);
  s.plots[i]={k:b.k,left:t,total:t,wet:false};if(wetNow())water(s.plots[i])
 }
 if(b.kind==='water')water(s.plots[i]);
 b.done++;ping(620);refresh();ui()
}


function wholesale(){if(!vanHere())return;
 let qty=needs().map(n=>2*n),pay=2*reward()-10;
 if(s.bulk&&qty.every((n,k)=>n<=s.bag[k])){
 if(!canShip())return;qty.forEach((n,k)=>s.bag[k]-=n);s.cash+=pay;s.orders++;sendVan();s.bulk=false;ping(990);note('Giao sỉ • +'+pay+' xu')
 }else s.bulk=!s.bulk;
 ui()
}

