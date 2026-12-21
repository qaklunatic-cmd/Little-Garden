/* Unknown has a single continuous body. A rigid body bone drives its pose,
   while two independent spherical hands follow procedural animation clips. */
function buildUnknown(g){
  const root=new T.Group(), rig=new T.Bone();
  rig.name='UnknownBodyRig'; rig.position.y=.48; root.add(rig);
  let original=null;
  g.scene.traverse(o=>{ if(o.isMesh && !original) original=o; });
  if(!original) throw Error('Unknown không có lưới');
  const geo=original.geometry.clone(), count=geo.attributes.position.count;
  const weights=new Float32Array(count*4), joints=new Uint16Array(count*4);
  for(let i=0;i<count;i++) weights[i*4]=1;
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  // Paint in bind space so the edge stays continuous across UV islands.
  const charcoal=new T.Color().setRGB(64/255,61/255,58/255).convertSRGBToLinear();
  // Broad, subdued highlights follow the curved surface and the moving key light.
  const finish={specular:new T.Color().setRGB(.005,.005,.005),shininess:10};
  const matte=new T.MeshPhongMaterial({...finish,map:original.material.map});
  matte.onBeforeCompile=shader=>{
    shader.uniforms.charcoal={value:charcoal};
    shader.vertexShader='varying vec3 localPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nlocalPoint=position;');
    shader.fragmentShader='uniform vec3 charcoal;\nvarying vec3 localPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 q=abs((localPoint.xy-vec2(0.,.69))/vec2(.190,.239));
      float edge=pow(q.x,2.35)+pow(q.y,2.35);
      float maskArea=(1.-smoothstep(.985,1.015,edge))*step(.075,localPoint.z);
      vec3 ivory=mix(diffuseColor.rgb,vec3(.855,.78,.695),smoothstep(.68,.80,edge));
      diffuseColor.rgb=mix(charcoal,ivory,maskArea);
    `);
  };
  const body=new T.SkinnedMesh(geo,matte);
  body.castShadow=true; body.receiveShadow=true; body.frustumCulled=false;
  root.add(body); root.updateMatrixWorld(true);
  body.bind(new T.Skeleton([rig]));
  const hands=[];
  const handMat=new T.MeshPhongMaterial({...finish,color:charcoal});
  for(const side of [-1,1]){
    const hand=new T.Group();
    hand.name=side<0?'UnknownRightHand':'UnknownLeftHand';
    hand.position.set(side*.39,.06,.13);
    const ball=new T.Mesh(new T.SphereGeometry(.065,16,12),handMat);
    ball.castShadow=true; ball.receiveShadow=true; ball.visible=false; hand.add(ball); rig.add(hand); hands.push(hand);
  }
  const holder=new T.Group(); hands[0].add(holder);
  root.scale.setScalar(CHAR_H/1.12);
  holder.scale.setScalar(1/root.scale.x);
  const mixer=new T.AnimationMixer(root), clips={};
  const actions=['idle','walk','run','jump','dance','chop','build','dig','harvest','pick_fruit_low','pick_fruit_med','pick_fruit_high','pickup','plant','water','feed','pet_play',
    'emote_wave','emote_happy','emote_clap','emote_surprised','emote_think','emote_sad','emote_angry','emote_tired','swim','tread'];
  for(const name of actions){
    const duration=name==='run'?.48:name==='walk'?.75:name==='swim'?1.5:name==='tread'?1.6:name==='idle'?2.4:name==='jump'?.8:1.15;
    const times=[], rotations=[], positions=[], right=[], left=[];
    for(let i=0;i<=16;i++){
      const u=i/16, phase=u*Math.PI*2, s=Math.sin(phase), pulse=(1-Math.cos(phase))/2;
      let tilt=0, lean=0, bob=0, r=[-.39,.06,.13], l=[.39,.06,.13];
      if(name==='walk'||name==='run'){
        const power=name==='run'?1.5:1;
        bob=.025*power*Math.abs(s); lean=.07*power; tilt=.055*s;
        r[2]+=.14*power*s; l[2]-=.14*power*s;
        r[1]+=.035*s; l[1]-=.035*s;
      } else if(name==='swim'){
        lean=.95; tilt=.07*s; bob=.012*s;                 // body lies forward on the water, the two hands paddle in turns
        r[2]+=.2*s; l[2]-=.2*s; r[1]-=.1*pulse; l[1]-=.1*(1-pulse); r[0]-=.05; l[0]+=.05;
      } else if(name==='tread'){
        lean=.04; bob=.025*s; tilt=.03*s;                 // upright, bobbing, hands sculling at the sides
        r[1]-=.12+.05*s; l[1]-=.12-.05*s; r[0]-=.07+.05*Math.cos(phase); l[0]+=.07+.05*Math.cos(phase);
      } else if(name==='idle'){
        bob=.006*s; tilt=.015*s; r[1]+=.015*s; l[1]-=.015*s;
      } else if(name==='jump'){
        lean=-.09*pulse; r[1]+=.15*pulse; l[1]+=.15*pulse;
      } else if(name==='emote_wave'){
        r[1]+=.34*pulse; r[0]-=.08*pulse+.035*s*pulse;
      } else if(name==='emote_clap'){
        r[0]+=.30*pulse; l[0]-=.30*pulse; r[2]+=.19*pulse; l[2]+=.19*pulse;
      } else if(name==='emote_surprised'||name==='emote_happy'||name==='dance'){
        bob=.025*pulse; tilt=.10*s; r[1]+=.17*pulse; l[1]+=.17*pulse;
      } else if(name==='emote_think'){
        r[1]+=.18*pulse; r[0]+=.14*pulse; r[2]+=.13*pulse;
      } else if(name==='emote_sad'||name==='emote_tired'){
        lean=.08*pulse; r[1]-=.06*pulse; l[1]-=.06*pulse;
      } else if(name==='emote_angry'){
        tilt=.04*s; r[2]+=.08*pulse; l[2]+=.08*pulse;
      } else {
        lean=.12*pulse; r[2]+=.25*pulse; r[1]+=.13*s;
        l[2]+=.09*pulse;
      }
      if(name.startsWith('pick_fruit_')){
       const low=name.endsWith('low'),high=name.endsWith('high');
       lean=(low?.69:high?-.12:.28)*pulse;bob=(low?-.18:high?.14:-.04)*pulse;
       r=[-.29,.06+(low?-.35:high?.65:.04)*pulse,.13+.43*pulse]
      }
      if(name==='pet_play'){lean=.29*pulse;bob=-.035*pulse;r=[-.12,.06+.229*pulse,.13+(.57+.092*Math.sin(phase*3))*pulse];l=[.34,.09,.32]} times.push(u*duration); positions.push(0,.48+bob,0);
      const q=new T.Quaternion().setFromEuler(new T.Euler(lean,0,tilt));
      rotations.push(q.x,q.y,q.z,q.w); right.push(...r); left.push(...l);
    }
    const tracks=[
      new T.VectorKeyframeTrack('UnknownBodyRig.position',times,positions),
      new T.QuaternionKeyframeTrack('UnknownBodyRig.quaternion',times,rotations),
      new T.VectorKeyframeTrack('UnknownRightHand.position',times,right),
      new T.VectorKeyframeTrack('UnknownLeftHand.position',times,left)
    ];
    const clip=new T.AnimationClip(name,duration,tracks);
    clips[name]={dur:duration,a:mixer.clipAction(clip),s:mixer.clipAction(new T.AnimationClip(name+'#sw',duration,[]))};
  }
  const c={root,mixer,clips,holder,bones:{},base:null,act:null,actEnd:0,sw:null,gs:{walk:.8,run:1.9}};
  // Hands are only shown for gestures and interactions that use them.
  const both=new Set(['swim','tread','emote_clap','emote_happy','emote_surprised','dance','feed','pet_play','water','plant']);
  const right=new Set(['emote_wave','emote_think','chop','build','dig','harvest','pick_fruit_low','pick_fruit_med','pick_fruit_high','pickup']);
  const amounts=[0,0];
  c.updateHands=(dt,showTool)=>{
    const action=c.act||c.base;
    if(action==='pet_play'&&petting){
      const pet=petting,t=pet.patTime,hand=hands[0];
      const point=pet.g.localToWorld(new T.Vector3(.035,pet.skin.h*(.97-.25*pet.sleep)+.035,pet.skin.l*(.24+.105*Math.sin(4*t))));
      hand.position.lerp(rig.worldToLocal(point),T.MathUtils.smoothstep(t,0,.62))
    }
    for(let i=0;i<2;i++){
      const wanted=both.has(action)||(i===0&&(right.has(action)||!!showTool));
      amounts[i]=Math.max(0,Math.min(1,amounts[i]+(wanted?1:-1)*dt*10));
      const ball=hands[i].children[0];
      ball.visible=amounts[i]>.01;
      ball.scale.setScalar(Math.max(.001,amounts[i]));
    }
  };
  playBase(c,'idle',0); return c;
}

