// Real-time 3D match footage. If anything here fails to load, scene.js keeps drawing the simple version.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
const MODELS='https://raw.githubusercontent.com/mrdoob/three.js/r170/examples/models/gltf/';
const LIGHT='https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/lilienstein_2k.hdr';
const FRAMES=28,P='mixamorig';

export async function load3D(){
  const gl=document.createElement('canvas'),R=new T.WebGLRenderer({canvas:gl,antialias:true,powerPreference:'high-performance'});
  R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.02;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.setPixelRatio(1);
  const L=new GLTFLoader(),[girl,mover,hdr]=await Promise.all([L.loadAsync(MODELS+'Michelle.glb'),L.loadAsync(MODELS+'Xbot.glb'),new RGBELoader().loadAsync(LIGHT)]);
  await document.fonts.load('90px Graduate');
  const S=new T.Scene();hdr.mapping=T.EquirectangularReflectionMapping;S.background=S.environment=hdr;S.backgroundBlurriness=.012;S.environmentIntensity=.8;S.backgroundIntensity=1.05;
  S.fog=new T.Fog('#7d8a4a',22,75);
  const cam=new T.PerspectiveCamera(26,1,.1,400);

  girl.scene.updateMatrixWorld(true);const rest={};{rest.head=girl.scene.getObjectByName(P+'Head').matrixWorld.clone()}
  /* movement: copy the run from one skeleton to the other as world-space turns */
  const motion=(()=>{
    const src=mover.scene,dst=girl.scene,clip=mover.animations.find(a=>a.name==='run'),mx=new T.AnimationMixer(src);
    src.updateMatrixWorld(true);dst.updateMatrixWorld(true);
    const names=[];dst.traverse(b=>{if(b.isBone&&src.getObjectByName(b.name)&&!/Hand.+\d|_End|Eye/.test(b.name))names.push(b.name)});
    const wq=o=>o.getWorldQuaternion(new T.Quaternion()),s0={},d0={};for(const n of names){s0[n]=wq(src.getObjectByName(n)).invert();d0[n]=wq(dst.getObjectByName(n))}
    const hs=src.getObjectByName(P+'Hips'),y0=hs.getWorldPosition(new T.Vector3()).y,hd=dst.getObjectByName(P+'Hips'),hp=hd.position.clone(),up=hd.parent.getWorldScale(new T.Vector3()).y,pq=wq(hd.parent).invert();
    mx.clipAction(clip).play();const rows=[];
    for(let f=0;f<FRAMES;f++){
      mx.setTime(clip.duration*f/FRAMES);src.updateMatrixWorld(true);const row={};
      for(const n of names){const b=dst.getObjectByName(n),w=wq(src.getObjectByName(n)).multiply(s0[n]).multiply(d0[n]);b.quaternion.copy(wq(b.parent).invert().multiply(w));b.updateMatrixWorld(true);row[n]=b.quaternion.clone()}
      row.p=hp.clone().add(new T.Vector3(0,hs.getWorldPosition(new T.Vector3()).y-y0,0).applyQuaternion(pq).divideScalar(up));rows.push(row);
    }
    return{names,rows,time:clip.duration};
  })();

  /* kit: painted and shaped on the body from its resting pose */
  const numberTex=n=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');if(n){g.font='150px Graduate,serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.save();g.translate(128,136);g.scale(n>9?.92:1.05,1.25);g.fillText(n,0,0);g.restore()}const t=new T.CanvasTexture(c);t.anisotropy=8;return t};
  let body;girl.scene.traverse(o=>{if(o.isMesh)body=o});
  const base=body.material;
  function kit(o){
    const m=new T.MeshStandardMaterial({map:base.map,normalMap:base.normalMap,normalScale:new T.Vector2(.55,.55),roughness:.82,metalness:0,envMapIntensity:1});
    const u={uShirt:{value:new T.Color(o.shirt)},uTrim:{value:new T.Color(o.trim)},uShorts:{value:new T.Color(o.shorts)},uSock:{value:new T.Color(o.sock)},uSkin:{value:new T.Color(o.skin)},uHair:{value:new T.Color(o.hair)},uNum:{value:numberTex(o.num)},uT:{value:0}};
    const shape=`
      vB=position;float ax=abs(position.x),y=position.y;
      float shirt=step(.925,y)*step(y,1.315)*step(ax,.285)*(1.-step(1.305,y)*step(ax,.06));
      float shorts=step(.665,y)*step(y,.925);
      vec3 on=normalize(vec3(normal.x,normal.y*.25,normal.z));
      float flutter=sin(position.y*34.+position.x*21.+uT*15.)*.0045;
      if(shirt>.5){float waist=exp(-pow((y-1.07)/.085,2.));float slv=smoothstep(.12,.28,ax);transformed+=mix(on,normal,slv)*(.017+.046*waist*(1.-slv)+.02*(1.-smoothstep(.925,1.02,y))+.024*slv+flutter*(waist+slv));}
      else if(shorts>.5){transformed+=on*(.004+.03*(1.-smoothstep(.665,.82,y))+flutter);}
      else if(y<.665&&y>.105){transformed+=on*mix(.008,-.034*(1.-.35*smoothstep(.4,.62,y)),smoothstep(.13,.27,y));}`;
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vB;varying vec3 vBN;uniform float uT;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBN=normal;'+shape);
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vB;varying vec3 vBN;uniform vec3 uShirt,uTrim,uShorts,uSock,uSkin,uHair;uniform sampler2D uNum;')
      .replace('#include <map_fragment>',`#include <map_fragment>
        float ax=abs(vB.x),y=vB.y,lum=dot(diffuseColor.rgb,vec3(.3,.6,.1));
        if(y>1.325&&(ax>.058||y>1.52))discard;
        float weave=.965+.035*sin(vB.x*1500.)*sin(vB.y*1500.);
        vec3 skin=uSkin*(.86+.5*clamp(lum,0.,.3));
        vec3 col=skin;
        if(y>1.345)col=uHair;
        if(y>.925&&y<1.315&&ax<.285&&!(y>1.302&&ax<.06)){col=uShirt*weave;
          if(ax>.268||(y>1.288&&ax<.085))col=uTrim;
          if(ax<.128&&y<1.2&&abs(ax-.118)<.0035)col=mix(col,uTrim,.8);
          if(vBN.z<0.&&ax<.112){vec2 q=vec2(.5-vB.x/.224,(vB.y-1.012)/.224);if(q.y>0.&&q.y<1.)col=mix(col,vec3(.96),texture2D(uNum,q).a);}
        }else if(y>.665&&y<=.925){col=uShorts*weave;if(abs(vB.z)<.012)col=mix(col,uTrim,.75);}
        else if(y>.13&&y<.5){col=uSock*(.97+.03*sin(y*900.));if(y>.455&&y<.485)col=uTrim;}
        else if(y<=.115)col=mix(vec3(.02),vec3(.75,.85,.08),step(y,.022));
        diffuseColor.rgb=col;`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness;if(diffuseColor.rgb==skin)roughnessFactor=.52;');};
    m.userData.u=u;return m;
  }
  function person(o){
    const g=new T.Group(),q=clone(girl.scene),m=kit(o),bones={};q.traverse(b=>{if(b.isMesh){b.material=m;b.castShadow=true;b.receiveShadow=true;b.frustumCulled=false}if(b.isBone)bones[b.name]=b});
    g.add(q);S.add(g);
    // hair: a cap plus strands tied back, fixed to the head
    const head=bones[P+'Head'],hm=new T.MeshStandardMaterial({color:o.hair,roughness:.46,metalness:.05}),hc=document.createElement('canvas');hc.width=256;hc.height=8;{const c=hc.getContext('2d');for(let i=0;i<256;i++){const v=80+Math.random()*175|0;c.fillStyle=`rgb(${v},${v},${v})`;c.fillRect(i,0,1,8)}}
    const ht=new T.CanvasTexture(hc);ht.wrapS=ht.wrapT=T.RepeatWrapping;ht.repeat.set(2,1);hm.map=ht;hm.bumpMap=ht;hm.bumpScale=1.4;hm.color.multiplyScalar(1.5);
    girl.scene.updateMatrixWorld(true);const hold=new T.Group(),inv=rest.head.clone().invert();hold.applyMatrix4(inv);head.add(hold);
    const cap=new T.Mesh(new T.SphereGeometry(1,40,28),hm);cap.scale.set(.099,.122,.116);cap.position.set(0,1.482,-.012);cap.rotation.x=.12;hold.add(cap);
    const band=new T.Mesh(new T.TorusGeometry(.02,.008,8,20),new T.MeshStandardMaterial({color:o.trim,roughness:.7}));band.position.set(0,1.515,-.128);band.rotation.x=-.5;hold.add(band);
    const tail=new T.Group();tail.position.set(0,1.515,-.13);hold.add(tail);
    if(o.tail==='bun'){const b=new T.Mesh(new T.SphereGeometry(.047,24,18),hm);b.position.z=-.022;tail.add(b)}
    else{const n=o.tail==='braid'?15:22,parts=[];for(let i=0;i<n;i++){const a=i/(n-1),b=new T.Object3D(),w=o.tail==='braid'?.026*(1-a*.45):.036*Math.sin(Math.PI*(.24+a*.68));b.scale.set(o.tail==='braid'?w*(i%2?1:.86):w,.024,w*.85);b.position.set(0,-a*.2,-.018-.045*Math.sin(a*2.4));b.updateMatrix();parts.push(new T.SphereGeometry(1,12,8).applyMatrix4(b.matrix))}tail.add(new T.Mesh(mergeGeometries(parts),hm))}
    hold.traverse(b=>{b.castShadow=true;b.frustumCulled=false});
    const sc=o.size||.95;g.scale.setScalar(sc);
    return{g,bones,m,tail,cheerQ:null,set(x,z,ph,t,cheer=0,yaw=0){
      g.position.set(x,0,z);g.rotation.y=yaw;const f=((ph%1)+1)%1*FRAMES,a=Math.floor(f)%FRAMES,b=(a+1)%FRAMES,k=f-Math.floor(f),A=motion.rows[a],B=motion.rows[b];
      for(const n of motion.names)bones[n].quaternion.slerpQuaternions(A[n],B[n],k);bones[P+'Hips'].position.lerpVectors(A.p,B.p,k);
      if(cheer>0){g.updateMatrixWorld(true);for(const[s,d]of[['Left',1],['Right',-1]]){aim(bones[P+s+'Arm'],bones[P+s+'ForeArm'],v1.set(d*.45,1,.05),cheer);aim(bones[P+s+'ForeArm'],bones[P+s+'Hand'],v1.set(d*.12,1,.05),cheer)}}
      tail.rotation.set(.5+Math.sin(ph*Math.PI*4)*.16,0,Math.sin(ph*Math.PI*2-.6)*.42);m.userData.u.uT.value=t;
    }};
  }
  const v1=new T.Vector3(),v2=new T.Vector3(),v3=new T.Vector3(),q1=new T.Quaternion(),q2=new T.Quaternion();
  function aim(b,child,dir,k){b.getWorldPosition(v2);child.getWorldPosition(v3).sub(v2).normalize();q1.setFromUnitVectors(v3,dir.normalize());q2.identity().slerp(q1,k);const w=b.getWorldQuaternion(q1.clone()).premultiply(q2);b.quaternion.copy(b.parent.getWorldQuaternion(q1).invert().multiply(w));b.updateMatrixWorld(true)}

  const HOMEK={shirt:'#c42c08',trim:'#f3efe6',shorts:'#10151b',sock:'#c42c08'},AWAYK={shirt:'#e9e6dc',trim:'#1b3a78',shorts:'#1b3a78',sock:'#e9e6dc'};
  const cast={};for(const n of Object.keys(LOOK))cast[n]=person({...HOMEK,...LOOK[n],num:+n,size:.93+(+n%5)*.012});
  const rival=person({...AWAYK,hair:'#3a2415',skin:'#c98f68',tail:'pony',num:0,size:.96}),far=[person({...AWAYK,hair:'#20150f',skin:'#a86f49',tail:'bun',num:0}),person({...HOMEK,hair:'#7a4a22',skin:'#e2ad86',tail:'pony',num:0}),person({...AWAYK,hair:'#a8743c',skin:'#eebf9b',tail:'braid',num:0})];
  for(const p of far)p.g.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh)o.castShadow=false});

  /* light */
  const sun=new T.DirectionalLight('#fff0d6',3.4);sun.position.set(5.5,7,-4.5);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.radius=3;sun.shadow.bias=-.0004;sun.shadow.normalBias=.012;Object.assign(sun.shadow.camera,{left:-6,right:6,top:7,bottom:-5,near:1,far:26});S.add(sun);

  /* grass: a mown ground plus real blades near the camera */
  const uD={value:0},gc=document.createElement('canvas');gc.width=gc.height=512;{const g=gc.getContext('2d');g.fillStyle='#4f6a26';g.fillRect(0,0,512,512);for(let i=0;i<26000;i++){const l=24+Math.random()*22;g.strokeStyle=`hsla(${72+Math.random()*26},${38+Math.random()*18}%,${l}%,.55)`;const x=Math.random()*512,y=Math.random()*512,a=Math.random()*6.3;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*6,y+Math.sin(a)*6);g.stroke()}}
  const gt=new T.CanvasTexture(gc);gt.wrapS=gt.wrapT=T.RepeatWrapping;gt.repeat.set(110,110);gt.colorSpace=T.SRGBColorSpace;gt.anisotropy=16;
  const stripe='float bz=(vW.z+uD)/3.;float mow=smoothstep(.46,.54,abs(fract(bz)*2.-1.));';
  const gm=new T.MeshStandardMaterial({map:gt,roughness:1});gm.onBeforeCompile=s=>{s.uniforms.uD=uD;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform float uD;').replace('#include <map_fragment>',stripe+'vec2 guv=vW.xz*.55+vec2(0.,uD*.55);diffuseColor.rgb*=texture2D(map,guv).rgb*mix(.86,1.16,mow);')};
  const ground=new T.Mesh(new T.PlaneGeometry(220,220),gm);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;S.add(ground);
  const N=30000,bg=new T.BufferGeometry();bg.setAttribute('position',new T.BufferAttribute(new Float32Array([-.004,0,0,.004,0,0,-.0025,.55,0,.0025,.55,0,0,1,0]),3));bg.setIndex([0,1,2,2,1,3,2,3,4]);bg.setAttribute('normal',new T.BufferAttribute(new Float32Array([0,1,0,0,1,0,0,1,0,0,1,0,0,1,0]),3));
  const ig=new T.InstancedBufferGeometry().copy(bg);const at=new Float32Array(N*4);for(let i=0;i<N;i++){at[i*4]=(Math.random()-.5)*11;at[i*4+1]=Math.random()*13;at[i*4+2]=Math.random();at[i*4+3]=Math.random()*6.28}ig.setAttribute('aI',new T.InstancedBufferAttribute(at,4));ig.instanceCount=N;
  const bm=new T.MeshStandardMaterial({color:'#fff',roughness:.75,side:T.DoubleSide});bm.onBeforeCompile=s=>{s.uniforms.uD=uD;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aI;uniform float uD;varying float vR;varying float vY;varying vec3 vW;').replace('#include <begin_vertex>',`float zz=mod(aI.y-uD,13.)-4.6;float h=(.016+.024*aI.z)*(1.-smoothstep(4.2,8.2,zz))*(1.-smoothstep(4.,5.6,abs(aI.x)));vec3 transformed=vec3(position.x*(1.2+aI.z),position.y*h,0.);transformed.z+=position.y*position.y*h*.7;float ca=cos(aI.w),sa=sin(aI.w);transformed=vec3(transformed.x*ca+transformed.z*sa,transformed.y,transformed.z*ca-transformed.x*sa);
    transformed.x+=aI.x;transformed.z+=zz;vR=aI.z;vY=position.y;vW=transformed;`);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vR;varying float vY;varying vec3 vW;uniform float uD;').replace('#include <map_fragment>',stripe+'diffuseColor.rgb=mix(vec3(.055,.105,.018),mix(vec3(.16,.26,.045),vec3(.27,.33,.08),vR),vY)*mix(.86,1.16,mow);').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};
  const blades=new T.Mesh(ig,bm);blades.frustumCulled=false;blades.receiveShadow=true;S.add(blades);

  /* pitch lines, goal, ball */
  const white=new T.MeshStandardMaterial({color:'#e9ece2',roughness:.95,transparent:true,opacity:.86}),strip=(w,d)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),white);m.rotation.x=-Math.PI/2;m.position.y=.034;m.receiveShadow=true;S.add(m);return m};
  const touch=strip(.11,160),line=strip(44,.11),box=strip(16,.11);
  const goal=new T.Group(),pm=new T.MeshStandardMaterial({color:'#f6f6f2',roughness:.35}),post=(l,x,y,z,rz,rx=0)=>{const m=new T.Mesh(new T.CylinderGeometry(.05,.05,l,16),pm);m.position.set(x,y,z);m.rotation.set(rx,0,rz);m.castShadow=true;goal.add(m)};
  post(2.1,-2.6,1.05,0,0);post(2.1,2.6,1.05,0,0);post(5.3,0,2.1,0,Math.PI/2);post(5.3,0,.05,1.5,Math.PI/2);
  const net=new T.PlaneGeometry(5.2,2.6,52,26),nm=new T.Mesh(net,new T.MeshBasicMaterial({color:'#fff',wireframe:false,transparent:true,alphaTest:.2,side:T.DoubleSide}));{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.strokeStyle='#fff';g.lineWidth=5;g.strokeRect(0,0,64,64);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(42,20);t.anisotropy=8;nm.material.map=t;nm.material.opacity=.75}nm.position.set(0,1.05,.76);nm.rotation.x=.625;goal.add(nm);S.add(goal);
  const bc=document.createElement('canvas');bc.width=512;bc.height=256;{const g=bc.getContext('2d');g.fillStyle='#f4f4f0';g.fillRect(0,0,512,256);g.fillStyle='#16191c';for(let r=0;r<3;r++)for(let i=0;i<6;i++){const x=(i+(r%2)/2)*85+22,y=50+r*78,w=r===1?21:27;g.beginPath();for(let k=0;k<5;k++)g.lineTo(x+Math.cos(k*1.2566-1.57)*w,y+Math.sin(k*1.2566-1.57)*21);g.fill()}}
  const bt=new T.CanvasTexture(bc);bt.colorSpace=T.SRGBColorSpace;const ball=new T.Mesh(new T.SphereGeometry(.108,32,24),new T.MeshStandardMaterial({map:bt,roughness:.38}));ball.castShadow=true;S.add(ball);

  const grain=document.createElement('canvas');grain.width=grain.height=192;{const g=grain.getContext('2d'),d=g.createImageData(192,192);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=9}g.putImageData(d,0,0)}
  let noise;const tiny=document.createElement('canvas');let bw=0,bh=0;
  const look=new T.Vector3(),mark=new T.Vector3();

  return function draw(g,W,H,c,t,r,zoom=0,boxA=0){
    const d=g.getTransform().a,pw=Math.round(W*d),phh=Math.round(H*d);
    if(pw>bw||phh>bh){bw=Math.max(bw,pw);bh=Math.max(bh,phh);R.setSize(bw,bh,false)}
    const u=clamp(t/LEN),dist=t*4.6+c.id*7,ph=t/motion.time,seed=c.id*13,side=rnd(seed)>.5?1:-1;uD.value=dist%39;
    for(const n in cast)if(+n===c.real){if(!cast[n].g.parent)S.add(cast[n].g)}else if(cast[n].g.parent)S.remove(cast[n].g);
    const cheer=c.kind==='goal'?ease((u-.84)/.1):0,px=Math.sin(t*1.3)*.05,me=cast[c.real];me.set(px,0,ph,t,cheer);
    rival.g.visible=c.hide==='moves'||c.hide==='stays';
    if(rival.g.visible){const a=c.hide==='moves'?ease((u-.4)/.22):0,w=c.hide==='stays'?Math.sin(t*1.9)*.015:0;rival.set(px+.165+w+a*1.5,-.62-a*.1,ph*.97+.42,t+3)}
    [[2.6,5.2,.1],[-2.9,8,.5],[1.2,11,.8]].forEach(([x,z,o],i)=>far[i].set(x+Math.sin(t*.6+i)*.5,z+Math.sin(t*.4+i*2)*.6,ph*.96+o,t));
    const toGoal=c.kind==='goal'||c.kind==='shot',gz=mix(27,9.5,u)+(toGoal?0:18);goal.position.z=line.position.z=gz;line.position.z+=.0;box.position.z=gz-11;touch.position.x=side*6.2;
    const k=(u-.62)/.2,f=clamp(k);let bx=-.17+.05*Math.sin(t*5),bz=.62+.16*Math.sin(t*9),by=.108;
    if(k>0&&toGoal){bx=mix(-.17,side*(c.kind==='goal'?1.75:3.7),f);bz=mix(.62,gz+.55,f);by=.108+Math.sin(f*Math.PI*.82)*1.7+(c.kind==='shot'?f*.7:0);if(k>1&&c.kind==='goal')by=Math.max(.108,1.02-(k-1)*3.4)}
    if(k>0&&c.kind==='pass'){bx=mix(-.17,2.5,f);bz=mix(.62,5.6,f);by=.108+Math.sin(f*Math.PI)*.35}
    ball.position.set(bx,by,bz);ball.rotation.set(t*11,t*1.4,0);
    nm.position.z=.76+(c.kind==='goal'&&u>.8?Math.sin((u-.8)*60)*Math.exp(-(u-.8)*18)*.18:0);
    // camera: a long lens held by hand, following the player
    const want=.4617,D=1.72*H/(want*r.h*.9)*(1-zoom*.52),jx=Math.sin(t*2.1)*.012+Math.sin(t*5.3)*.005,jy=Math.sin(t*2.7+1)*.01+Math.sin(t*6.1)*.004;
    cam.aspect=W/H;cam.setViewOffset(W,H,W/2-(r.x+r.w/2),H/2-(r.y+r.h/2),W,H);
    cam.position.set(px*.4+jx+Math.sin(t*.35+seed)*.16,1.42+jy,-D);look.set(px+jx*.4,mix(.83,1.12,zoom)+jy*.5,.2);cam.lookAt(look);cam.updateProjectionMatrix();
    R.setViewport(0,0,pw,phh);R.setScissor(0,0,pw,phh);R.setScissorTest(true);R.render(S,cam);
    g.save();g.imageSmoothingQuality='high';
    let blur=c.hide==='blur'?1-ease((u-.42)/.16):0;
    if(blur>.02){const s=mix(1,17,blur)*Math.max(1,r.h*d/620),w=tiny.width=Math.max(2,pw/s|0),h=tiny.height=Math.max(2,phh/s|0);tiny.getContext('2d').drawImage(gl,0,bh-phh,pw,phh,0,0,w,h);g.drawImage(tiny,0,0,W,H)}
    else g.drawImage(gl,0,bh-phh,pw,phh,0,0,W,H);
    if(W>300){g.fillStyle=noise||(noise=g.createPattern(grain,'repeat'));g.translate((Math.random()*192)|0,(Math.random()*192)|0);g.fillRect(-192,-192,W+192,H+192)}
    g.restore();
    if(boxA){mark.set(px,1.06,-.1).project(cam);const x=(mark.x+1)/2*W,y=(1-mark.y)/2*H,U=r.h*.9/1.72/(1-zoom*.52);tag(g,c,x,y,U*.17,U*.15,U*.045,boxA)}
    if(W>300)scoreboard(g,r.x+(W<480?20:18),r.y+(W<480?6:12),W<480?.62:1,c,t);
  };
}
