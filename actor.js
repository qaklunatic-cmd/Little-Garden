const PC={sex:null,name:''};                       // saved as pc:{sex,name}
const CHAR_H=1.6;                                  // shown 1.6 blocks tall
const pcName=()=>PC.name||'Momo';
const cleanName=s=>String(s||'').replace(/[<>&"'`\\]/g,'').replace(/\s+/g,' ').trim().slice(0,16);
const CHAR_FILE={m:'Island_male_anim',f:'Island_female_anim',u:'Island_unknown'};
const CHARS={}, CHAR_WAIT={}; let CH=null;
function b64buf(s){ const bin=atob(s), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); return u.buffer; }
/* decoding an 8–11 MB model string on the main thread froze the game for a moment (most of all when a co-op friend joined);
   the browser decodes a data: URL off the main thread, so use that and fall back to the old way if it is refused */
function b64bufAsync(s){ return fetch('data:application/octet-stream;base64,'+s).then(r=>r.arrayBuffer()).catch(()=>b64buf(s)); }
/* model data comes as models/<name>.js (base64), so the game also runs when index.html is opened straight from disk */
function charData(sex){ const key=CHAR_FILE[sex]; window.LI_GLB=window.LI_GLB||{};
  if(window.LI_GLB[key]) return Promise.resolve(window.LI_GLB[key]);
  return new Promise((ok,no)=>{ const sc=document.createElement('script'); sc.src='models/'+key+'.js';
    sc.onload=()=>window.LI_GLB[key]?ok(window.LI_GLB[key]):no(Error('file trống')); sc.onerror=()=>no(Error('không tải được models/'+key+'.js')); document.head.appendChild(sc); }); }
/* a switch track turns a face layer or a prop on/off by bone scale: it must jump, never fade */
const isSwitch=tr=>/^(Face_|Prop_|Tool_R)/.test(tr.name) && tr.name.endsWith('.scale');
function buildChar(g){ const root=new T.Group(), sc=g.scene; root.add(sc);
  let body=null, bones={};
  sc.traverse(o=>{ if(o.isBone) bones[o.name.replace('mixamorig','').replace(/^:/,'')]=o;
    if(o.isMesh){ o.frustumCulled=false; const face=/^Face_/.test(o.name)||/^Face_/.test(o.material&&o.material.name||'');
      o.castShadow=!face; o.receiveShadow=!face; if(face){ o.renderOrder=2; if(o.material) o.material.depthWrite=false; }
      if(o.isSkinnedMesh && (!body || o.geometry.attributes.position.count>body.geometry.attributes.position.count)) body=o; } });
  sc.updateMatrixWorld(true);
  sc.updateMatrixWorld(true); const bb=new T.Box3(), vt=new T.Vector3(), nV=body.geometry.attributes.position.count; const pa=body.geometry.attributes.position; for(let i=0;i<nV;i+=7){ vt.fromBufferAttribute(pa,i); body.boneTransform(i,vt); bb.expandByPoint(vt); } const h=(bb.max.y-bb.min.y)||1;   // real (skinned) size: compressed meshes store their scale in the bones, not the raw positions
  root.scale.setScalar(CHAR_H/h/1.12);                       // momo group is already scaled 1.12
  const mixer=new T.AnimationMixer(sc), clips={};
  for(const c of g.animations){ const bodyT=c.tracks.filter(t=>!isSwitch(t)), sw=c.tracks.filter(isSwitch);
    clips[c.name]={dur:c.duration, a:mixer.clipAction(new T.AnimationClip(c.name,c.duration,bodyT)), s:mixer.clipAction(new T.AnimationClip(c.name+'#sw',c.duration,sw))}; }
  /* the fishing rod (a game tool) sits in the right hand; the clips carry their own axe, hoe, hammer… */
  const holder=new T.Group(), hand=bones.RightHand;
  if(hand){ const hq=new T.Quaternion(); hand.getWorldQuaternion(hq); const r0=new T.Quaternion(); root.getWorldQuaternion(r0); hq.premultiply(r0.invert());
    const down=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),72*Math.PI/180), want=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2);
    holder.quaternion.copy(down.multiply(hq).invert().multiply(want)); holder.position.set(0,.045,0); hand.add(holder);
    root.updateMatrixWorld(true); const ws=new T.Vector3(); hand.getWorldScale(ws); holder.scale.setScalar(1/ws.x); }   // tools keep their Momo-era size
  const c={root,mixer,clips,holder,bones,base:null,act:null,actEnd:0,sw:null};
  c.gs={walk:groundSpeed(c,'walk',sc),run:groundSpeed(c,'run',sc)};   // how fast the feet push the ground, in blocks per second
  playBase(c,'idle',0); return c; }
/* measure the planted foot's speed in a walk/run clip, so playback speed can match the real movement (no sliding) */
function groundSpeed(c,name,sc){ const k=c.clips[name], feet=[c.bones.LeftFoot,c.bones.RightFoot]; if(!k||!feet[0]||!feet[1]) return name==='run'?1.9:.8;
  const n=96, dt=k.dur/n, v=new T.Vector3(), Y=[[],[]], Z=[[],[]]; k.a.reset().play(); k.a.setEffectiveWeight(1);
  for(let i=0;i<=n;i++){ k.a.time=k.dur*i/n; c.mixer.update(0); c.root.updateMatrixWorld(true);
    feet.forEach((b,j)=>{ b.getWorldPosition(v); c.root.worldToLocal(v); Y[j].push(v.y); Z[j].push(v.z); }); }
  k.a.stop();
  /* a foot is planted while it is at (almost) its lowest; then it slides back exactly as fast as the body moves forward */
  const sp=[];
  for(let j=0;j<2;j++){ const lo=Math.min(...Y[j]), hi=Math.max(...Y[j]), lim=lo+(hi-lo)*.12;
    for(let i=1;i<=n;i++) if(Y[j][i]<=lim && Y[j][i-1]<=lim){ const d=(Z[j][i-1]-Z[j][i])/dt; if(d>0) sp.push(d); } }
  sp.sort((a,b)=>a-b); const m=sp.length?sp[Math.floor(sp.length*.6)]:0;
  const s=m*c.root.scale.x*1.12;   // model units → blocks
  return s>.05 ? s : (name==='run'?1.9:.8); }
/* ---- playing clips ---- */
function swOnly(c,name){ const k=c.clips[name]; if(!k || c.sw===name) return; if(c.sw && c.clips[c.sw]) c.clips[c.sw].s.stop(); k.s.reset().play(); c.sw=name; }
function playBase(c,name,fade=.22,ts=1){ const k=c.clips[name]; if(!k) return; if(c.base===name){ k.a.timeScale=ts; return; }
  const old=c.base && c.clips[c.base]; k.a.reset(); k.a.timeScale=ts; k.a.setLoop(T.LoopRepeat); k.a.enabled=true; k.a.setEffectiveWeight(1); k.a.play();
  if(old && fade>0) k.a.crossFadeFrom(old.a,fade,false); else if(old) old.a.stop();
  c.base=name; if(!c.act) swOnly(c,name); }
