'use strict';
// A private recovery code never appears in an invitation or a published snapshot.
const gardenConfig={
 apiKey:"AIzaSyA6QyrDKSKbLbYGluwaU6u3VM0KsGsjZjg",authDomain:"little-island-fc90e.firebaseapp.com",
 projectId:"little-island-fc90e",storageBucket:"little-island-fc90e.firebasestorage.app",messagingSenderId:"782065928829",
 appId:"1:782065928829:web:47dcd73fd65c799478ff14",databaseURL:"https://little-island-fc90e-default-rtdb.asia-southeast1.firebasedatabase.app"
};
const visitCode=(location.hash.match(/^#visit=([A-Z0-9]{12})$/i)?.[1]||'').toUpperCase(),visiting=!!visitCode;
document.body.classList.toggle('visiting',visiting);
const readLocal=(k,fallback='')=>{try{return localStorage.getItem('lg17.'+k)||fallback}catch{return fallback}};
const keepLocal=(k,v)=>localStorage.setItem('lg17.'+k,v);
const localAvatar=()=>{try{return JSON.parse(localStorage.getItem(KEY))?.avatar||'f'}catch{return 'f'}};
const profileName=()=>cleanName(readLocal('name'))||'Mầm nhỏ';
const social={key:readLocal('key'),rev:+readLocal('rev','0'),base:readLocal('base'),room:readLocal('room'),status:'Đang lưu trên máy',players:new Map(),active:false};
const secretOk=k=>/^[a-f0-9]{48}$/.test(k);
const randomCode=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('');
const stampServer=()=>firebase.database.ServerValue.TIMESTAMP;
const inviteURL=code=>'https://little-garden-fc90e.web.app/#visit='+code;
function cloudStatus(text,dirty=false){
 social.status=text;
 const btn=$('onlineBtn');btn.classList.toggle('dirty',dirty);btn.title=text;
 btn.textContent=(dirty?'☁ …':social.key?'☁ ✓':'☁')+' Bạn bè';
 if($('cloudState'))$('cloudState').textContent=text
}
function problem(err){
 const msg=String(err?.code||err?.message||'');
 const text=msg.startsWith('!')?msg.slice(1):/permission/i.test(msg)?'Không có quyền hoặc bản lưu đã thay đổi. Hãy kết nối lại.':/auth/i.test(msg)?'Chưa kết nối được Firebase ẩn danh.':'Chưa kết nối được. Hãy thử lại khi có mạng.';
 cloudStatus(text,true);note(text);if(visiting&&!social.entered)$('gardenName').textContent=text
}
function timed(p,ms=16000){
 let timer;return Promise.race([p,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('timeout')),ms))]).finally(()=>clearTimeout(timer))
}
async function network(){
 if(!social.connection)social.connection=(async()=>{
  const app=firebase.apps.length?firebase.app():firebase.initializeApp(gardenConfig);
  const auth=app.auth();
  const u=await new Promise((ok,no)=>{const off=auth.onAuthStateChanged(x=>{off();ok(x)},no)});
  social.uid=(u||(await auth.signInAnonymously()).user).uid;
  social.db=app.database();social.root=social.db.ref('garden17');
  social.db.ref('.info/connected').on('value',snap=>{
   social.connected=!!snap.val();
   if(!social.connected&&social.key&&!visiting)cloudStatus('Đang ngoại tuyến · tiến độ vẫn lưu trên máy',true);
   if(social.connected){if(social.me)registerPresence();if(social.watching&&social.key&&!visiting)queueSave()}
  })
 })().catch(e=>{social.connection=null;throw e});
 return timed(social.connection)
}
function upgradeBeds(v){
 if(v.legacy==null){
  v.legacy=v.plots.length;
  const id=n=>+n>=54?+n+36:+n;
  v.layout=Object.fromEntries(Object.entries(v.layout||{}).map(([i,p])=>[id(i),p]));
  v.packed=(v.packed||[]).map(id)
 }
 if(!v.squareBeds){
  const id=n=>+n>=90?+n+18:+n;
  v.layout=Object.fromEntries(Object.entries(v.layout||{}).map(([i,p])=>[id(i),p]));
  v.packed=(v.packed||[]).map(id);v.squareBeds=true
 }
 v.turns??={};return v
}
function decodeGarden(body,guest=false){
 const v=upgradeBeds(JSON.parse(body));
 const check=x=>{if(!x)throw Error('!Bản vườn không đúng định dạng')};
 const int=(x,max=1e15)=>Number.isSafeInteger(x)&&x>=0&&x<=max;
 check(v&&typeof v.stored==='boolean'&&int(v.land,4)&&Array.isArray(v.plots)&&[0,12,18,24,30,36].includes(v.legacy)&&v.plots.length>=Math.max(9,v.legacy)&&v.plots.length<=90&&(v.plots.length-v.legacy)%9===0&&Object.entries(v.turns).every(([i,n])=>/^(?:[0-9]|1[0-7])$/.test(i)&&int(n,3))&&Array.isArray(v.pens)&&v.pens.length===7);
 v.orchard??=[];v.fruit??=[0,0,0];
 check(Array.isArray(v.orchard)&&v.orchard.length<=12&&v.orchard.every((o,j)=>int(o.k,2)&&int(o.start)&&int(o.due)&&o.due>o.start&&v.layout[108+j]));
 check(Array.isArray(v.fruit)&&v.fruit.length===3&&v.fruit.every(n=>int(n)));
 check(v.plots.every((_,j)=>j<v.legacy||Array.isArray(v.layout[j+18])));
 v.packed??=[];
 check(Array.isArray(v.packed)&&v.packed.length<=103&&new Set(v.packed).size===v.packed.length&&v.packed.every(i=>int(i,119)&&((i>=17&&i<18+v.plots.length)||(i>=108&&i<108+v.orchard.length))));
 v.ground??={};v.tilled??=v.plots.map(Boolean);
 check(Array.isArray(v.tilled)&&v.tilled.length<=90&&Object.entries(v.ground).every(([k,t])=>/^-?[0-9]{1,2},-?[0-9]{1,2}$/.test(k)&&['road','grass','flowers','water','bridge','hill'].includes(t)));
 check(Array.isArray(v.cuts)&&v.cuts.every(k=>int(k,2))&&typeof v.weather==='string'&&Object.hasOwn(climate,v.weather)&&int(v.skyStart)&&Number.isFinite(v.nextWeather)&&int(v.day)&&int(v.dayStart));
 check(v.layout&&Object.entries(v.layout).every(([i,p])=>/^([0-9]|[1-9][0-9]|1[01][0-9])$/.test(i)&&Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<9&&p[1]>=-19&&p[1]<=9));
 for(const p of v.plots)if(p!==null)check(p&&int(p.k,6)&&Number.isFinite(p.total)&&p.total>0&&Number.isFinite(p.left)&&(p.finish==null||Number.isFinite(p.finish)));
 for(const p of v.pens)check(p&&typeof p.built==='boolean'&&int(p.due)&&int(p.stock));
 if(!guest){
  if(v.tripNo!=null)check(int(v.tripNo));
  if(v.trip!=null){
   const t=v.trip;
   check(int(v.nextVan)&&int(t.until)&&t.until>v.nextVan&&Array.isArray(t.done)&&[3,4].includes(t.done.length)&&t.done.every(b=>typeof b==='boolean'))
   if(t.cards==null)check(int(t.veg,7)&&int(t.pen,4)&&int(t.crop,6));
   else check(Array.isArray(t.cards)&&t.cards.length===t.done.length&&t.cards.every(a=>Array.isArray(a)&&a.length===3&&['bag','fruit','pen','dish'].includes(a[0])&&int(a[1],{bag:6,fruit:2,pen:4,dish:3}[a[0]])&&int(a[2],5)&&a[2]>0))
  }
  if(v.nextVan!=null)check(int(v.nextVan));
  if(v.cook!=null){
   const c=v.cook;
   check(Array.isArray(c.stock)&&c.stock.length===4&&c.stock.every(n=>int(n))&&int(c.xp)&&typeof c.earned==='boolean');
   if(c.batch!=null)check(int(c.batch.i,3)&&int(c.batch.due))
  }
  if(v.home!=null){
   const h=v.home;
   check(int(h.level,2)&&int(h.wall,3)&&int(h.floor,3)&&Array.isArray(h.items)&&h.items.length<=80);
   for(const a of h.items)check(Array.isArray(a)&&a.length===4&&int(a[0],14)&&(a[1]===null||Number.isFinite(a[1])&&Math.abs(a[1])<=6)&&Number.isFinite(a[2])&&Math.abs(a[2])<=5&&int(a[3],3))
  }
  check(['m','u','f'].includes(v.avatar)&&Array.isArray(v.bag)&&v.bag.length===7&&v.bag.every(n=>int(n))&&Array.isArray(v.gear)&&v.gear.length===3);
  check(['cash','feed','orders','shipments'].every(k=>int(v[k]))&&int(v.contract,5))
 }
 return v
}
function publicBody(){
 const {land,cuts,stored,ground,tilled,layout,weather,skyStart,nextWeather,day,dayStart,plots,pens}=s;
 return JSON.stringify({squareBeds:true,ticket:social.ticket,rations:s.feed,turns:s.turns,legacy:s.legacy,packed:s.packed,orchard:s.orchard,ground,tilled,land,cuts,stored,layout,weather,skyStart,nextWeather,day,dayStart,plots,pens:pens.map(({built,due})=>({built,due,stock:0}))})
}
function remember(key,rev,body){
 keepLocal('key',key);keepLocal('rev',rev);keepLocal('base',body);
 Object.assign(social,{key,rev,base:body})
}
function gardenChanged(raw){
 if(visiting||!social.active||social.leaving)return;
 if(social.key&&raw!==social.base)queueSave();
 if(social.host){clearTimeout(social.publishTimer);social.publishTimer=setTimeout(()=>publishView().catch(problem),400)}
}
function queueSave(){
 if(social.conflict||!social.active||social.leaving||!social.watching)return;
 clearTimeout(social.timer);
 if(JSON.stringify(s)!==social.base)cloudStatus('Đang chờ lưu lên Firebase…',true);
 social.timer=setTimeout(()=>saveCloud().catch(problem),650)
}
function saveRef(key=social.key){return social.root.child('saves/'+key)}
async function saveCloud(){
 if(visiting||!social.key||social.conflict||social.leaving)return;
 if(social.writing)return social.writing;
 const body=JSON.stringify(s),rev=social.rev+1,key=social.key;
 if(body===social.base){if(social.connected)cloudStatus('Đã đồng bộ · bản '+social.rev);return}
 if(!social.connected){cloudStatus('Đang chờ mạng · đã lưu trên máy',true);return}
 social.writing=(async()=>{
  try{
   await saveRef(key).set({rev,body,time:stampServer()});
   remember(key,rev,body);cloudStatus('Đã đồng bộ · bản '+rev)
  }catch(e){
   social.deferred=null;const doc=(await timed(saveRef(key).get())).val();
   if(doc&&doc.rev>social.rev)social.deferred=doc;else{social.deferred=null;throw e}
  }finally{
   social.writing=null;
   if(social.deferred){const latest=social.deferred;social.deferred=null;receiveSave(latest)}
   if(social.base===body&&body!==JSON.stringify(s))queueSave()
  }
 })();return social.writing
}
function receiveSave(doc){
 if(!doc||doc.rev<=social.rev||social.leaving)return;
 if(social.writing){social.deferred=doc;return}
 decodeGarden(doc.body);
 const local=JSON.stringify(s);
 if(local===doc.body){remember(social.key,doc.rev,doc.body);cloudStatus('Đã đồng bộ · bản '+doc.rev);return}
 if(local===social.base&&!placement&&!cutting&&!pending&&!modal.open){useSave(social.key,doc);return}
 social.conflict=doc;cloudStatus('Có bản mới từ thiết bị khác · chọn bản muốn giữ',true);
 if(!modal.open&&!placement)onlineMenu();else if($('cloudState'))onlineMenu('sync')
}
function useSave(key,doc){
 decodeGarden(doc.body);
 if(social.writing)throw Error('!Chờ lưu xong rồi thử lại');
 keepLocal('backup',JSON.stringify({key:social.key,body:JSON.stringify(s),rev:social.rev,base:social.base}));
 social.leaving=true;remember(key,doc.rev,doc.body);localStorage.setItem(KEY,doc.body);
 location.reload()
}
function watchSave(){
 if(social.watching)return;social.watching=true;
 saveRef().on('value',snap=>{try{receiveSave(snap.val())}catch(e){problem(e)}},problem)
}
async function enableCloud(){
 if(social.key||visiting||social.enabling)return;
 social.enabling=true;cloudStatus('Đang tạo bản lưu riêng…',true);
 try{
  await network();const key=randomCode(24),body=JSON.stringify(s);decodeGarden(body);
  await timed(saveRef(key).set({body,rev:1,time:stampServer()}));
  remember(key,1,body);watchSave();cloudStatus('Đã đồng bộ · bản 1');queueSave();onlineMenu('private')
 }catch(e){problem(e)}finally{social.enabling=false}
}
async function importGarden(){
 const key=$('importKey').value.replace(/[\s-]/g,'').toLowerCase();
 if(!secretOk(key))return note('Mã đồng bộ riêng gồm 48 ký tự');
 try{
  await network();const doc=(await timed(saveRef(key).get())).val();
  if(!doc)throw Error('!Không tìm thấy vườn này');
  const v=decodeGarden(doc.body);social.imported={key,doc};
  show('Mở vườn đã lưu','<p>Ngày '+v.day+' · '+v.cash+' xu · '+v.plots.length+' ô đất</p><p>Thay vườn trên máy này bằng bản Firebase? Bản hiện tại sẽ được sao lưu trên máy.</p><div class="jump"><button onclick="onlineMenu()">Hủy</button><button class="primary" onclick="acceptImport()">Mở vườn</button></div>')
 }catch(e){problem(e)}
}
function acceptImport(){if(social.room&&social.imported.key!==social.key){onlineMenu();return $('cloudState').textContent='Đóng vườn đang mời bạn bè trước khi đổi vườn.'}try{useSave(social.imported.key,social.imported.doc)}catch(e){problem(e)}}
function restoreUpdate(){
 if(visiting||social.room||social.writing)return note('Đóng vườn mời bạn và chờ lưu xong');
 try{
  const body=readLocal('preUpdate'),v=decodeGarden(body);
  if(confirm('Khôi phục trước cập nhật · Ngày '+v.day+' · '+v.cash+' xu · '+v.plots.length+' ô? Vườn hiện tại sẽ được sao lưu trên máy và tạm ngắt đồng bộ.'))useSave('',{body,rev:0})
 }catch(e){problem(e)}
}
function restoreLocal(){
 if(social.room){onlineMenu();return $('cloudState').textContent='Đóng vườn đang mời bạn bè trước khi khôi phục.'}
 if(!confirm('Khôi phục vườn trước trên máy và tạm ngắt đồng bộ?'))return;
 const previous=JSON.parse(readLocal('backup'));decodeGarden(previous.body);
 social.leaving=true;localStorage.setItem(KEY,previous.body);remember('',0,'');location.reload()
}
async function resolveChoice(remote){
 const doc=social.conflict;if(!doc)return;
 if(remote)return useSave(social.key,doc);
 if(!confirm('Dùng vườn máy này thay bản trên Firebase?'))return;
 keepLocal('backup',JSON.stringify(doc));remember(social.key,doc.rev,doc.body);social.conflict=null;modal.close();
 await saveCloud().catch(problem)
}
function onlineMenu(tab='friends'){
 if(visiting)return;
 let text='<div class="net"><div class="tabs"><button onclick="onlineMenu()" class="'+(tab==='friends'?'primary':'')+'">Bạn bè</button><button onclick="onlineMenu(\'sync\')" class="'+(tab!=='friends'?'primary':'')+'">☁ Đồng bộ</button></div><div id="cloudState"></div>';
 if(social.conflict)text+='<p>Vườn trên Firebase vừa thay đổi. Chọn bản để tiếp tục.</p><div class="jump"><button class="primary" onclick="resolveChoice(true)">Mở bản Firebase</button><button onclick="resolveChoice(false)">Giữ máy này</button></div>';
 else if(tab==='friends'){
  text+='<h3>Tên trong vườn</h3><div class="row"><input id="nickname" maxlength="16" aria-label="Tên trong vườn"><button onclick="changeName()">Lưu tên</button></div>';
  if(social.host)text+='<h3>Vườn đang mở · '+social.room+'</h3><div class="row"><input id="invite" readonly value="'+inviteURL(social.room)+'"><button onclick="copyField(\'invite\')">Chép link</button></div><div class="jump"><button onclick="wave()">👋 Vẫy tay</button><button onclick="closeGarden()">Đóng vườn</button></div>';
  else text+='<h3>Mời bạn tới chơi</h3><p>Khi bạn online, khách có thể tưới cây và cho ăn bằng cám của vườn. Chỉ bạn được thu hoạch và tiêu xu.</p><button class="primary" onclick="openGarden()">Mở vườn & tạo link</button>';
  text+='<h3>Ghé vườn bạn</h3><div class="row"><input id="friendCode" placeholder="Mã mời hoặc đường dẫn" autocomplete="off"><button onclick="enterGarden()">Ghé thăm</button></div>'
 }else{
  if(!social.key)text+='<p>Chơi ngay trên máy hoặc bật Firebase để dùng cùng một vườn trên nhiều thiết bị.</p><button class="primary" onclick="enableCloud()">Bật lưu Firebase</button>';
  else{
   text+='<p>Tiến độ tự lưu sau mỗi thay đổi. Trên máy khác, mở Đồng bộ và nhập mã riêng của bạn.</p>';
   if(tab==='private')text+='<div class="private"><b class="danger">Giữ bí mật mã này</b><p>Ai có mã đều có thể sửa vườn. Chỉ gửi link ở thẻ Bạn bè để mời khách.</p><div class="row"><input id="recovery" readonly type="text" autocomplete="off"><button onclick="copyField(\'recovery\')">Chép mã</button></div></div>';
   else text+='<button onclick="onlineMenu(\'private\')">Xem mã đồng bộ riêng</button>';
   text+='<button onclick="syncNow()">Đồng bộ ngay</button>'
  }
  text+='<h3>Mở vườn từ thiết bị khác</h3><div class="row"><input id="importKey" type="password" autocomplete="off" placeholder="Dán mã đồng bộ riêng"><button onclick="importGarden()">Kiểm tra</button></div>';
  if(readLocal('preUpdate'))text+='<button onclick="restoreUpdate()">Khôi phục trước cập nhật</button>';
  if(readLocal('backup'))text+='<button onclick="restoreLocal()">Khôi phục bản trước trên máy</button>'
 }
 show('Hẹn nhau trong vườn',text+'</div>');$('cloudState').textContent=social.status;
 if($('nickname'))$('nickname').value=profileName();
 if($('recovery'))$('recovery').value=social.key
}
async function copyField(id){
 const el=$(id);el.select();try{await navigator.clipboard.writeText(el.value);el.blur();$('cloudState').textContent='Đã sao chép'}catch{document.execCommand('copy')}
}
function changeName(){
 keepLocal('name',cleanName($('nickname').value));if(social.host)publishView().catch(problem);social.lastSent='';onlineMenu()
}
async function syncNow(){
 try{await network();const doc=(await timed(saveRef().get())).val();watchSave();receiveSave(doc);if(social.conflict)return onlineMenu('sync');await timed(saveCloud())}catch(e){problem(e)}
}


// Invitations expose only scenery. Each participant may write their own pose.
function roomRef(code){return social.root.child('rooms/'+code)}
function enterGarden(){
 const code=$('friendCode').value.trim().split('#visit=').pop().toUpperCase();
 if(!/^[A-F0-9]{12}$/.test(code))return $('cloudState').textContent='Kiểm tra mã mời 12 ký tự';
 if($('nickname'))keepLocal('name',cleanName($('nickname').value));
 if(code===social.room)return $('cloudState').textContent='Đây là vườn của bạn';
 location.hash='visit='+code
}
function goHome(){location.hash=''}
addEventListener('hashchange',()=>location.reload());
function walkToGuestPoint(e){
 if(!social.entered)return;
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);
 const v=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
 if(v&&passable(v.x,v.z))travel(v.x,v.z,()=>{},'Dạo vườn')
}
function wave(){
 if(modal.open)modal.close();
 social.wave=Date.now()+1800;social.lastSent='';note('👋 Xin chào!');
 if(CH?.clips.emote_wave){playBase(CH,'emote_wave');until=performance.now()+1400}
}
async function publishView(){
 if(!social.host)return;
 const garden=publicBody(),name=profileName();
 if(social.lastView===garden+name)return;
 await timed(roomRef(social.room).child('view').set({owner:social.uid,garden,name}));
 social.lastView=garden+name
}
async function openGarden(){
 if(social.opening||visiting)return;
 social.opening=true;
 try{
  cloudStatus('Đang mở vườn…');await network();
  if($('nickname'))keepLocal('name',cleanName($('nickname').value));
  if(!social.room)social.room=randomCode(6).toUpperCase();
  social.ticket=randomCode(8);social.host=true;await publishView();keepLocal('room',social.room);
  listenRoom(social.room);cloudStatus('Vườn đang mở · gửi link mời cho bạn bè');onlineMenu()
 }catch(e){social.host=false;problem(e)}finally{social.opening=false}
}
async function closeGarden(){
 if(!social.host)return;
 try{
  clearTimeout(social.publishTimer);social.host=false;
  await timed(social.me.remove());await timed(roomRef(social.room).child('view').remove());
  keepLocal('room','');location.reload()
 }catch(e){social.host=true;problem(e)}
}
function applyVisit(data){
 if(!data){
  $('gardenName').textContent='Vườn đã đóng hoặc mã không đúng';
  if(social.entered){social.entered=false;setTimeout(goHome,1800)}
  return
 }
 const v=decodeGarden(data.garden,true);
 social.owner=data.owner;social.ticket=v.ticket;social.rations=v.rations;
 v.pens[5].built=false;
 for(let j=0;j<5;j++)if(!s.pens[j].due&&v.pens[j].due>Date.now())mealStarted[j]=performance.now()/1000;
 if(social.help){
  const code=social.help.split(':')[1],j=Number(code.slice(1));
  if(code[0]==='w'?v.plots[j]?.wet:v.pens[j]?.due){social.help=null;note('Đã giúp bạn chăm vườn!');ping(810)}
 }
 // Assign only allowed fields; never load a visitor's wallet, inventory or settings.
 for(const k of ['turns','legacy','packed','orchard','land','cuts','stored','ground','tilled','layout','weather','skyStart','nextWeather','day','dayStart','plots','pens'])s[k]=v[k];
 $('gardenName').textContent='Vườn của '+cleanName(data.name);
 for(let i=0;i<18;i++){
  const [x,z]=site(i),g=objectAt(i);
  if(i>0&&i<6&&isPlaced(i))populate(i);
  g.position.set(x,0,z);g.visible=isPlaced(i);g.rotation.y=turnAngle(i);
  if(i<6){let hit=sites[i?i-1:5];hit.position.set(x,hit.position.y,z);hit.updateMatrixWorld()}
 }
 refreshOrchard();syncFurniture();if(sitting&&siteDistance(12)>1.2)standUp();refresh();ui();
 if(!passable(farmer.position.x,farmer.position.z)){cancelTrip();farmer.position.set(0,0,1)}
 if(!social.entered){social.entered=true;farmer.position.set(0,0,2.8);listenRoom(visitCode);note('Chạm cây để tưới · Chạm chuồng hoặc ao để cho ăn')}
}
async function registerPresence(){
 try{await social.me.onDisconnect().remove();social.lastSent='';sendPose()}catch(e){if(social.host||social.entered)problem(e)}
}
function sendPose(){
 if(!social.me||!social.connected||!(social.host||social.entered))return;
 const f=typeof indoors!=="undefined"&&indoors?houseView.position:farmer.position,round=n=>Math.round(n*100)/100;
 const data={x:round(f.x),y:round(f.y),z:round(f.z),a:round(farmer.rotation.y%(2*Math.PI)),avatar:s.avatar,name:(sitting?'🪑 ':social.wave>Date.now()?'👋 ':'')+profileName()};
 if(visiting&&social.help)data.help=social.help;
 const body=JSON.stringify(data);
 if(body===social.lastSent&&Date.now()-social.lastTime<25000)return;
 social.lastSent=body;social.lastTime=Date.now();
 social.me.set({...data,time:stampServer()}).catch(()=>{})
}
function listenRoom(code){
 const users=roomRef(code).child('people');
 social.me=users.child(social.uid);registerPresence();
 users.on('value',snap=>{
  const list=snap.val()||{};
  delete list[social.uid];
  const ids=Object.keys(list).filter(k=>Date.now()-list[k].time<90000).slice(0,5);
  for(let [id,p] of social.players)if(!ids.includes(id)){scene.remove(p.group);social.players.delete(id)}
  for(const id of ids){
   const data=list[id];if(data.help&&social.players.get(id)?.data?.help!==data.help)applyHelp(data);let player=social.players.get(id);
   if(!player){
    const group=new T.Group();scene.add(group);group.position.set(data.x,data.y,data.z);group.scale.setScalar(1.22);
    player={group};social.players.set(id,player);note(cleanName(data.name)+' vừa vào vườn')
   }
   player.data=data;
   if(player.avatar!==data.avatar)remoteModel(player,data.avatar).catch(()=>{player.avatar=null})
  }
  $('company').hidden=!ids.length;$('company').textContent='🌿 '+ids.map(id=>cleanName(list[id].name)).join(' · ')
 },()=>{if(visiting)$('company').hidden=true});
 setInterval(sendPose,200)
}
async function remoteModel(p,id){
 p.avatar=id;
 const bytes=await b64bufAsync(await charData(id));
 const g=await new Promise((ok,no)=>new T.GLTFLoader().parse(bytes,'',ok,no));
 if(p.avatar!==id)return;
 if(p.c)p.group.remove(p.c.root);
 p.c=id==='u'?buildUnknown(g):buildChar(g);p.group.add(p.c.root)
}
function remoteTick(dt){
 for(const {group:g,c,data:d} of social.players.values()){
  if(!c)continue;
  const dist=Math.hypot(g.position.x-d.x,g.position.z-d.z),k=1-Math.exp(-dt*10);
  g.position.x+=(d.x-g.position.x)*k;g.position.z+=(d.z-g.position.z)*k;g.position.y+=(d.y-g.position.y)*k;
  const angle=d.a-g.rotation.y;g.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*k;
  playBase(c,d.name.startsWith('👋')&&c.clips.emote_wave?'emote_wave':dist>.52?'run':dist>.06?'walk':'idle',.15);
  c.mixer.update(dt);c.updateHands?.(dt);groupSeat(c,d,dt)
 }
}
async function connectGarden(){
 social.active=true;
 if(visiting){
  try{
   await network();
   const viewRef=roomRef(visitCode).child('view');
   viewRef.on('value',snap=>{try{applyVisit(snap.val())}catch(e){problem(e)}},problem)
  }catch(e){problem(e)}
  return
 }
 if(!social.key&&!social.room)return;
 try{
  cloudStatus('Đang kết nối…',true);await network();
  if(secretOk(social.key)){
   const doc=(await timed(saveRef().get())).val();
   if(!doc)throw Error('!Không tìm thấy bản lưu');
   receiveSave(doc);if(social.leaving)return;
   watchSave();queueSave()
  }
  if(social.room){
   const doc=(await timed(roomRef(social.room).child('view').get())).val();
   if(doc?.owner===social.uid){
    social.ticket=randomCode(8);social.host=true;await publishView();listenRoom(social.room);
    if(!social.key)cloudStatus('Vườn đang mở · lưu trên máy')
   }else{social.room='';keepLocal('room','')}
  }
 }catch(e){problem(e)}
}


addEventListener('online',()=>{
 if(!visiting&&social.key&&!social.watching)connectGarden();
 else if(!visiting&&social.watching)queueSave()
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&!visiting&&social.watching)saveCloud().catch(problem)
});
// A visitor submits a target only. The host validates it and changes their own game.
function guestTap(e){
 if(!social.entered)return;
 const i=pick(e),hits=ray.intersectObjects(sites.slice(0,6).filter((_,n)=>n===5||isPlaced(n+1)),false);
 const hit=hits[0],crop=i>=0&&ray.intersectObjects([soil[i],plants[i]].filter(Boolean),false)[0];
 if(!hit&&!crop)return walkToGuestPoint(e);
 if(!social.connected||!social.players.has(social.owner)||!social.ticket)return note('Chủ vườn cần online để nhận giúp đỡ');
 if(hit&&(!crop||hit.distance<crop.distance)){
  const j=(sites.indexOf(hit.object)+1)%6;
  if(s.pens[j].due)return note('Đàn này đã được ăn');
  if(social.rations<types[j][3])return note('Vườn chưa đủ cám');
  return visitSite(j,()=>offerHelp('f',j),types[j][1])
 }
 const p=s.plots[i];
 if(!isPlaced(i+18)||!p||p.wet||ripe(p))return note('Ô này không cần tưới');
 const v=soil[i].position;
 travel(v.x,v.z+.45,()=>offerHelp('w',i),'Tưới giúp')
}
function offerHelp(kind,i){
 if(!social.connected||!social.ticket)return note('Chưa kết nối');
 const pos=kind==='w'?soil[i].position:null;
 if(pos)animateFarmer(i,'water');else perform('feed',...site(i));
 social.help=social.ticket+':'+kind+i;sendPose();note('Đang gửi trợ giúp…');
 clearTimeout(social.waitHelp);social.waitHelp=setTimeout(()=>{if(social.help){social.help=null;note('Chưa được xác nhận · kiểm tra lại vườn')}},5000)
}
function applyHelp(data){
 if(!social.host||social.conflict||!data.help||!data.help.startsWith(social.ticket+':'))return;
 const code=data.help.split(':')[1],i=Number(code.slice(1)),p=s.plots[i];
 if(code[0]==='w'){
  if(!p||p.wet||ripe(p))return;
  water(p)
 }else{
  if(i>=5||!isPlaced(i)||s.pens[i].due||s.feed<types[i][3])return;
  s.feed-=types[i][3];s.pens[i].due=Date.now()+types[i][4]*60000;mealStarted[i]=performance.now()/1000
 }
 refresh();ui();note(cleanName(data.name)+(code[0]==='w'?' đã tưới cây':' đã cho ăn'));ping(720)
}


function groupSeat(c,d,dt){
 c.seated=T.MathUtils.clamp((c.seated||0)+(d.name.startsWith('🪑')?1:-1)*dt*2.45,0,1);
 poseSeat(c,c.seated,performance.now()*.001)
}
