// Draws the match footage. Everything is made on a canvas, so there is no video and no real child.
const LEN=6.4; // seconds per clip
const LOOK={ // the same player always looks the same
  1:{hair:"#2b1a12",skin:"#c98f68",tail:"bun"},4:{hair:"#6b3a1e",skin:"#e2ad86",tail:"braid"},7:{hair:"#d9a441",skin:"#f0c4a0",tail:"pony"},
  11:{hair:"#17100d",skin:"#7a4a30",tail:"bun"},12:{hair:"#1c1310",skin:"#a86f49",tail:"braid"},14:{hair:"#a8481f",skin:"#f2c9a8",tail:"pony"},
  17:{hair:"#120d0c",skin:"#b77c54",tail:"braid"},21:{hair:"#e6c27a",skin:"#f3cdb0",tail:"bun"}};
const HOME={shirt:"#d63c14",dark:"#a82a08",shorts:"#17261c",sock:"#d63c14",ink:"#fff"};
const AWAY={shirt:"#f4efe0",dark:"#cfc7ae",shorts:"#23407a",sock:"#f4efe0"};
const RIVAL={hair:"#54351f",skin:"#e0ab85",tail:"pony"};
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const rnd=n=>{const x=Math.sin(n*127.1+31.7)*43758.5453;return x-Math.floor(x)};

// A runner seen from behind. Origin at the feet, 1 unit = body height.
function runner(g,x,y,h,o){
  const p=o.phase,s1=Math.sin(p),k=o.kit,l=o.look,up=o.cheer||0;
  g.save();g.translate(x,y);g.scale(h,h);
  g.fillStyle="rgba(8,44,16,.36)";g.beginPath();g.ellipse(.2,.012,.33,.035,-.06,0,7);g.fill();
  g.translate(0,-Math.abs(Math.cos(p))*.028-up*Math.abs(Math.sin(p*.8))*.05);
  g.lineCap="round";g.lineJoin="round";
  const line=(c,w,...pts)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.stroke()};
  for(const s of(s1>0?[-1,1]:[1,-1])){ // the lifted leg is nearer the camera, so it is drawn last
    const lift=Math.max(0,s*s1),fwd=Math.max(0,-s*s1);
    const hip=[s*.058,-.47],knee=[s*.066,-.255-fwd*.035],foot=[s*(.06-lift*.012),-.03-lift*.27+fwd*-.02];
    line(l.skin,.078,hip,knee);
    line(l.skin,.06,knee,foot);
    const mid=[mix(knee[0],foot[0],.35),mix(knee[1],foot[1],.35)];
    line(k.sock,.066,mid,foot);
    g.fillStyle="#15191a";g.beginPath();g.ellipse(foot[0],foot[1]+.012,.042,lift>.3?.052:.03,0,0,7);g.fill();
    if(lift>.3){g.fillStyle="#e9f06a";g.beginPath();g.ellipse(foot[0],foot[1]+.016,.026,.036,0,0,7);g.fill()}
  }
  g.fillStyle=k.shorts;g.beginPath();g.moveTo(-.105,-.53);g.lineTo(.105,-.53);g.lineTo(.125,-.37+s1*.012);g.quadraticCurveTo(.06,-.345,.012,-.385);g.lineTo(-.012,-.385);g.quadraticCurveTo(-.06,-.345,-.125,-.37-s1*.012);g.fill();
  g.save();g.rotate(s1*.028);
  for(const s of[-1,1]){
    const sw=s*s1,a=[s*.115,-.765],e=[mix(s*.19,s*.2,up),mix(-.635-sw*.03,-.87,up)],w=[mix(s*(.165-sw*.045),s*.17,up),mix(-.56-sw*.1,-1.06,up)];
    line(l.skin,.048,e,w);line(l.skin,.056,a,e);
    line(k.dark,.088,a,[mix(a[0],e[0],.62),mix(a[1],e[1],.62)]);
  }
  const sh=g.createLinearGradient(-.14,0,.15,0);sh.addColorStop(0,k.shirt);sh.addColorStop(.62,k.shirt);sh.addColorStop(1,k.dark);
  g.fillStyle=sh;g.beginPath();g.moveTo(-.05,-.825);g.quadraticCurveTo(0,-.805,.05,-.825);g.quadraticCurveTo(.13,-.815,.148,-.755);g.quadraticCurveTo(.12,-.64,.122,-.5+s1*.008);g.quadraticCurveTo(0,-.478,-.122,-.5-s1*.008);g.quadraticCurveTo(-.12,-.64,-.148,-.755);g.quadraticCurveTo(-.13,-.815,-.05,-.825);g.fill();
  line(k.dark,.007,[-.09+s1*.012,-.535],[-.045,-.5]);line(k.dark,.007,[.07+s1*.012,-.55],[.098,-.505]);
  if(o.num){
    g.fillStyle=HOME.ink;g.textAlign="center";g.textBaseline="middle";
    g.save();g.translate(s1*.006,-.65);g.scale(.01,.01);g.font='17px Graduate,"Sofia Sans",serif';
    const b=o.blur||0;
    if(b>.04){g.globalAlpha=.1;for(let i=-7;i<=7;i++)g.fillText(o.num,i*1.25*b,Math.sin(i)*1.6*b);g.globalAlpha=1-b}
    g.fillText(o.num,0,0);g.restore();
  }
  g.restore();
  line(l.skin,.055,[0,-.81],[0,-.85]);
  g.save();g.translate(s1*.008,-.905);
  g.fillStyle=l.skin;g.beginPath();g.ellipse(-.069,.012,.015,.022,0,0,7);g.ellipse(.069,.012,.015,.022,0,0,7);g.fill();
  g.fillStyle=l.hair;g.beginPath();g.ellipse(0,-.004,.07,.08,0,0,7);g.fill();
  g.globalAlpha=.22;g.fillStyle="#fff";g.beginPath();g.ellipse(-.024,-.042,.03,.018,-.5,0,7);g.fill();g.globalAlpha=1;
  const t=Math.sin(p-.7);
  if(l.tail==="bun"){g.fillStyle=l.hair;g.beginPath();g.arc(t*.006,-.055,.036,0,7);g.fill();line(k.dark,.01,[-.024,-.03],[.024,-.03])}
  else{const end=[t*.085,.115+Math.abs(t)*-.02];g.strokeStyle=l.hair;g.lineWidth=l.tail==="pony"?.046:.034;g.beginPath();g.moveTo(0,-.02);g.quadraticCurveTo(t*.018,.05,end[0],end[1]);g.stroke();line(k.dark,.044,[-.004,-.018],[.004,-.018]);if(l.tail==="braid")line(HOME.ink,.02,[end[0]-.004,end[1]],[end[0]+.004,end[1]])}
  g.restore();g.restore();
}

// c: clip. t: seconds. r: the free area the player should fill. zoom: 0..1, look: show the tagger's box
function drawClip(g,W,H,c,t,r,zoom=0,box=0){
  const u=clamp(t/LEN),dist=t*2.7,seed=c.id*13,shake=Math.sin(t*9)*.0022*H;
  const cx=r.x+r.w/2,fy=r.y+r.h*.955,ph=Math.min(r.h*.9,r.w*1.5),hz=fy-ph*.94;
  const F=fy-hz,Y=z=>hz+F/z,vx=cx+W*.05*Math.sin(t*.35+seed),X=(x,z)=>vx+(cx-vx)/z+x*ph/z;
  g.save();g.translate(0,shake);
  if(zoom){const s=1+zoom*1.15,sy=fy-ph*.65;g.translate(mix(0,cx-cx*s,1),mix(0,(r.y+r.h*.48-sy)*zoom+sy-sy*s,1));g.scale(s,s)}
  let q=g.createLinearGradient(0,hz-H*.5,0,hz);q.addColorStop(0,"#8ec5e6");q.addColorStop(1,"#fbf0cf");g.fillStyle=q;g.fillRect(-W,-H*1.5,W*3,hz+H*1.5+2);
  for(const[lay,col,hh]of[[0,"#7fa98c",.15],[1,"#4c8258",.1]]){g.fillStyle=col;g.beginPath();g.moveTo(-W,hz+2);for(let i=-6;i<34;i++){const x=(i-1)*W/16+rnd(i+lay*50+seed)*20-Math.sin(t*.35)*W*.02*(lay+1);g.ellipse(x,hz-ph*hh*(.35+rnd(i*3+lay+seed)*.35),W*.055,ph*hh*(.6+rnd(i+9)*.5),0,0,7)}g.fill()}
  for(let i=0;i<26;i++){const x=W*(i/22)+(rnd(i+seed)-.5)*W*.05-Math.sin(t*.35)*W*.04,b=Math.max(0,Math.sin(t*5+i))*2*(u>.62?1:.2);g.fillStyle=["#f4efe0","#d63c14","#23407a","#e9b93c","#5a3b52"][i%5];g.beginPath();g.ellipse(x,hz-ph*.022-b,ph*.011,ph*.024,0,0,7);g.fill();g.fillStyle="#d7a37d";g.beginPath();g.arc(x,hz-ph*.054-b,ph*.009,0,7);g.fill()}
  g.fillStyle="#469a50";g.fillRect(-W,hz,W*3,H*2);
  for(let i=0;i<34;i++){const a=i*1.5-(dist%3),z1=Math.max(.32,a),z2=a+1.5;if(z2<.33||i%2)continue;const y1=Y(z1),y2=Y(z2);g.fillStyle="#3d8d48";g.fillRect(-W,y2,W*3,y1-y2)}
  q=g.createLinearGradient(0,hz,0,H);q.addColorStop(0,"rgba(250,238,180,.38)");q.addColorStop(.3,"rgba(250,238,180,0)");q.addColorStop(1,"rgba(10,62,26,.26)");g.fillStyle=q;g.fillRect(-W,hz,W*3,H*2);
  for(let i=0;i<120;i++){const z=((rnd(i+seed)*11-dist)%11+11)%11+.36,x=X((rnd(i*7+1)-.5)*7,z),y=Y(z),s=ph*.02/z;g.strokeStyle=i%3?"rgba(24,92,40,.55)":"rgba(168,214,110,.6)";g.lineWidth=Math.max(.5,s*.2);g.beginPath();g.moveTo(x,y);g.lineTo(x-s*.4,y-s);g.moveTo(x,y);g.lineTo(x+s*.4,y-s*.9);g.stroke()}
  const poly=(...p)=>{g.beginPath();p.forEach(([x,z],i)=>i?g.lineTo(X(x,z),Y(z)):g.moveTo(X(x,z),Y(z)));g.fill()};
  const goalZ=mix(16.5,2.9,u)+(c.kind==="goal"||c.kind==="shot"?0:14);
  g.fillStyle="rgba(255,255,255,.88)";
  const side=rnd(seed)>.5?1:-1;poly([side*2.1,.32],[side*2.1+side*.035,.32],[side*2.1+side*.035,40],[side*2.1,40]);
  for(const d of[0,3.2]){const z=goalZ-d;if(z>.4)poly([-3.4,z],[3.4,z],[3.4,z+.07*z],[-3.4,z+.07*z])}
  { // goal and net
    const z=goalZ,S=ph/z,l=X(-1.05,z),rr=X(1.05,z),b=Y(z),tp=b-S*.86,hit=c.kind==="goal"&&u>.82?Math.sin((u-.82)*70)*Math.exp(-(u-.82)*20)*S*.09:0;
    g.strokeStyle="rgba(255,255,255,.6)";g.lineWidth=Math.max(.4,S*.006);g.beginPath();
    for(let i=0;i<=14;i++){const x=mix(l,rr,i/14);g.moveTo(x,tp);g.quadraticCurveTo(x+hit,(tp+b)/2+hit,x,b)}
    for(let i=0;i<=6;i++){const y=mix(tp,b,i/6);g.moveTo(l,y);g.quadraticCurveTo((l+rr)/2,y+hit*1.6,rr,y)}g.stroke();
    g.strokeStyle="#fff";g.lineWidth=Math.max(1.4,S*.035);g.lineJoin="round";g.beginPath();g.moveTo(l,b);g.lineTo(l,tp);g.lineTo(rr,tp);g.lineTo(rr,b);g.stroke();
  }
  const run=o=>runner(g,X(o.x,o.z),Y(o.z),ph/o.z,o);
  const far=[[-1.45,3.4,1],[1.5,4.6,0],[-.5,6.2,1],[.9,7.4,0]];
  for(const[i,[x,z,a]]of far.entries())run({x:x+Math.sin(t*.7+i)*.25,z,phase:t*10+i*1.7,kit:a?AWAY:HOME,look:a?RIVAL:LOOK[[4,12][i%2]]});
  // ball
  const k=(u-.62)/.2,f=clamp(k),kind=c.kind;let bx=.13+.05*Math.sin(t*5),bz=1.16+.07*Math.sin(t*10),by=0;
  if(k>0&&(kind==="goal"||kind==="shot")){bx=mix(.13,kind==="goal"?(side*.7):side*1.5,f);bz=mix(1.16,goalZ+.1,f);by=Math.sin(f*Math.PI*.8)*.55+(kind==="goal"?.12*f:.3*f);if(k>1&&kind==="goal")by=Math.max(0,.45*(1-(k-1)*2.4))}
  if(k>0&&kind==="pass"){bx=mix(.13,-1.4,f);bz=mix(1.16,3.3,f);by=Math.sin(f*Math.PI)*.12}
  const ball=()=>{const S=ph/bz,x=X(bx,bz),y=Y(bz),R=S*.052,a=t*13;g.fillStyle="rgba(8,44,16,.34)";g.beginPath();g.ellipse(x+R*.8+by*S*.3,y,R*1.1,R*.3,0,0,7);g.fill();y0=y-R-by*S;g.fillStyle="#fff";g.beginPath();g.arc(x,y0,R,0,7);g.fill();g.save();g.beginPath();g.arc(x,y0,R,0,7);g.clip();g.fillStyle="#1b2b22";for(let i=0;i<4;i++){const v=((a/3+i/2)%2)-1;g.beginPath();g.arc(x+Math.sin(i*2.4)*R*.55,y0+v*R*1.3,R*.27,0,7);g.fill()}g.restore()};
  let y0;if(bz>1)ball();
  // the player this clip is about
  let blur=0;if(c.hide==="blur")blur=1-ease((u-.42)/.16);
  const cheer=kind==="goal"?ease((u-.84)/.1):0,px=Math.sin(t*1.3)*.03;
  run({x:px,z:1,phase:t*10.4,kit:HOME,look:LOOK[c.real],num:c.real,blur,cheer});
  if(c.hide==="moves"||c.hide==="stays"){ // a rival runs between the camera and the player
    const away=c.hide==="moves"?ease((u-.4)/.2):0,wob=c.hide==="stays"?Math.sin(t*1.9)*.012:0;
    run({x:px-.152+wob-away*1.5,z:.965-away*.05,phase:t*9.7+2.2,kit:AWAY,look:RIVAL});
  }
  if(box){ // what the tagger is looking at
    const x=X(px,1),y=fy-ph*.665,w=ph*.15,h=ph*.1,s=ph*.035;g.globalAlpha=box;g.strokeStyle="#fff";g.lineWidth=Math.max(2.5,ph*.006);g.lineCap="round";g.shadowColor="rgba(0,0,0,.5)";g.shadowBlur=8;g.beginPath();
    for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){g.moveTo(x+a*w,y+b*h-b*s);g.lineTo(x+a*w,y+b*h);g.lineTo(x+a*w-a*s,y+b*h)}g.stroke();g.shadowBlur=0;
    const tx=c.opts.join(" or ")+"?",fs=clamp(ph*.05,15,30);g.font=`800 ${fs}px "Sofia Sans",sans-serif`;const tw=g.measureText(tx).width+fs*1.1,ly=y-h-fs*2;
    g.fillStyle="#fff";g.beginPath();g.roundRect(x+w-tw*.35,ly,tw,fs*1.55,fs*.5);g.fill();g.fillStyle="#0e2417";g.textAlign="center";g.textBaseline="middle";g.fillText(tx,x+w-tw*.35+tw/2,ly+fs*.83);g.globalAlpha=1;
  }
  g.restore();
  if(W>300)scoreboard(g,r.x+(W<480?20:18),r.y+(W<480?6:12),W<480?.62:1,c,t);
}

// Score bar on the footage. Goals match the clip list, plus one invented goal for the other team.
function scoreboard(g,x,y,k,c,t){
  const min=parseInt(c.what.match(/\d+/)),home=[12,20,44,66].filter(m=>m<min||(m===min&&c.kind==="goal"&&t/LEN>.82)).length,away=min>36?1:0;
  const sec=20+Math.floor(t),cell=(cx,w,fill,ink,txt)=>{g.fillStyle=fill;g.fillRect(cx,0,w,34);g.fillStyle=ink;g.fillText(txt,cx+w/2,18.5)};
  g.save();g.translate(x,y);g.scale(k,k);g.beginPath();g.roundRect(0,0,252,34,9);g.clip();
  g.font='800 18px "Sofia Sans",sans-serif';g.textAlign="center";g.textBaseline="middle";
  cell(0,58,"#c5330f","#fff","HAR");cell(58,34,"#fff","#0e2417",home);cell(92,34,"#fff","#0e2417",away);cell(126,58,"#23407a","#fff","EAS");cell(184,68,"#0e2417","#fff",`${min-1}:${String(sec).padStart(2,"0")}`);
  g.fillStyle="rgba(14,36,23,.3)";g.fillRect(91.5,7,1,20);g.restore();
}

// The pitch from above, with cloud shadows passing over it.
function drawPitch(g,W,H,t,dusk=0){
  const n=11;for(let i=0;i<n;i++){g.fillStyle=i%2?"#43954e":"#4ba256";g.fillRect(i*W/n,0,W/n+1,H)}
  g.strokeStyle="rgba(255,255,255,.7)";g.lineWidth=3;const a=W*.035,b=H*.05,w=W-2*a,h=H-2*b;
  g.strokeRect(a,b,w,h);g.beginPath();g.moveTo(W/2,b);g.lineTo(W/2,b+h);g.stroke();g.beginPath();g.arc(W/2,H/2,Math.min(W,H)*.15,0,7);g.stroke();
  for(const s of[0,1]){const x=s?a+w-w*.13:a;g.strokeRect(x,H*.24,w*.13,H*.52);const x2=s?a+w-w*.05:a;g.strokeRect(x2,H*.37,w*.05,H*.26)}
  for(let i=0;i<4;i++){const x=((rnd(i+3)*1.5+t*.016)%1.5-.25)*W,y=H*rnd(i*5+2);const q=g.createRadialGradient(x,y,0,x,y,W*.24);q.addColorStop(0,"rgba(8,50,22,.3)");q.addColorStop(1,"rgba(8,50,22,0)");g.fillStyle=q;g.fillRect(0,0,W,H)}
  if(dusk){g.fillStyle=`rgba(8,20,52,${dusk*.62})`;g.fillRect(0,0,W,H)}
}
