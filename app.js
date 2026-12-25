const ROSTER={1:"Hana Kim",4:"Maya Torres",7:"Leah Murphy",11:"Ava Okafor",12:"Priya Nair",14:"Ella Brandt",17:"Nora Haddad",21:"Zoe Lindqvist"};
const PLAYERS=Object.keys(ROSTER).map(Number), first=n=>ROSTER[n].split(" ")[0];
const SPOT={1:[9,50],4:[27,24],12:[27,76],7:[48,18],17:[48,50],21:[48,82],11:[72,30],14:[78,70]}, SPOT_M={1:[50,92],4:[22,69],12:[78,69],7:[18,43],17:[50,50],21:[82,43],11:[30,16],14:[72,16]};
const still=matchMedia("(prefers-reduced-motion:reduce)").matches;
// status: auto (clear match) | held (needs the coach) | confirmed | out | reported (a family said it is not their kid)
const start=()=>({screen:"coach",sent:false,clock:0,cur:1,family:7,story:0,more:false,recap:[],clips:[
  {id:1,kind:"goal",what:"Goal, 12th minute",status:"held",opts:[4,14],real:14,hide:"moves",why:"Another player covers part of the shirt. We read 4, but 14 is also on the roster."},
  {id:2,kind:"run",what:"Breakaway, 27th minute",status:"held",opts:[12,21],real:21,hide:"blur",why:"The shirt is blurred. 12 and 21 use the same digits, and both are on the roster."},
  {id:3,kind:"pass",what:"Assist, 41st minute",status:"held",opts:[1,11],real:11,hide:"moves",why:"Another player covers part of the shirt. We read 1, but 11 is also on the roster."},
  {id:4,kind:"run",what:"Tackle, 58th minute",status:"held",opts:[7,17],real:17,hide:"stays",why:"Part of the shirt stays covered for the whole clip. It could be 7 or 17."},
  {id:5,kind:"shot",what:"Shot, 33rd minute",status:"auto",player:7,real:17}, // confident and wrong: only the family can catch it
  ...[[1,"run","Breakaway, 8th minute"],[4,"pass","Pass, 15th minute"],[4,"shot","Shot, 49th minute"],[7,"goal","Goal, 20th minute"],[7,"pass","Assist, 62nd minute"],[11,"run","Breakaway, 30th minute"],[12,"goal","Goal, 44th minute"],[12,"pass","Pass, 51st minute"],[14,"shot","Shot, 38th minute"],[17,"goal","Goal, 66th minute"]]
    .map(([n,kind,what],i)=>({id:6+i,kind,what,status:"auto",player:n,real:n}))
]});
let S=start(), time=0, playing=!still, slow=false, zoomOn=false, zoom=0, skipping=false;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const app=$("#app"), stage=$("#stage"), ctx=stage.getContext("2d");
const clip=id=>S.clips.find(c=>c.id===+id), pending=c=>c.status==="held"||c.status==="reported";
const queue=()=>S.clips.filter(pending), listed=()=>S.clips.filter(c=>c.status!=="auto");
const usable=c=>c.status==="auto"||c.status==="confirmed", reel=n=>S.clips.filter(c=>usable(c)&&c.player===n);
const plural=(n,w)=>`${n} ${w}${n===1?"":"s"}`;
const ICON={play:'<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',pause:'<path d="M8.5 6v12M15.5 6v12" stroke-width="3.4"/>',zoom:'<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5M8 10.5h5M10.5 8v5"/>'};
const icon=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const jersey=n=>`<svg class="jersey" viewBox="0 0 100 92" aria-hidden="true"><path d="M34 6q16 9 32 0l26 13-9 24-12-5v48q-21 6-42 0V38l-12 5L8 19z" fill="#d63c14"/><path d="M66 6l26 13-9 24-12-5v48q-7 2-13 3 6-40 8-83z" fill="#a82a08" opacity=".5"/><path d="M34 6q16 9 32 0" fill="none" stroke="#fff" stroke-width="3.5"/><path d="M11 37l8 4M89 37l-8 4" stroke="#fff" stroke-width="3.5"/><text x="50" y="66" text-anchor="middle" font-family="Graduate" font-size="34" fill="#fff">${n}</text></svg>`;

/* screens */
function coach(){
  const c=clip(S.cur), left=queue().length, rep=c&&c.status==="reported", chosen=c&&!pending(c);
  const deck=`<section class="deck glass" aria-label="Clip player">
    <div class="bar"><button class="playbtn" data-act="play"></button><input type="range" id="seek" min="0" max="1000" value="0" aria-label="Position in clip">
    <button data-act="slow" aria-pressed="${slow}">Slow</button><button data-act="zoom" aria-pressed="${zoomOn}" aria-label="Zoom in on the shirt" title="Zoom in on the shirt">${icon("zoom")}</button></div>
    <div class="strip">${listed().map(k=>`<button data-open="${k.id}"${k.id===S.cur?' aria-current="true"':""}><canvas data-thumb="${k.id}" width="280" height="150"></canvas><span>${k.status==="held"?"Who is this?":k.status==="reported"?"Reported":k.status==="out"?"Left out":first(k.player)}<small>${k.what}</small></span></button>`).join("")}</div></section>`;
  if(!left&&!S.reopen) return deck+`<section class="panel glass enter"><h1 tabindex="-1">Every clip is checked</h1><p class="why">Pick a clip below to change your answer. Reels and the team recap ${S.sent?"already went out, and your answers since then have been added to the right reels":"send on their own on Sunday at 6:00 PM"}.</p><button class="go" data-go="out">See what goes out</button></section>`;
  const opts=(c.opts||[]).filter(n=>n!==c.wrong), rest=PLAYERS.filter(n=>!opts.includes(n)&&n!==c.wrong), open=S.more||!opts.length;
  return deck+`<section class="panel glass enter"><h1 tabindex="-1">Who is this?</h1>
    <p class="why">${rep?`A family says this is not ${ROSTER[c.wrong]}. It is already out of their reel.`:c.why||"A family reported this clip."}</p>
    ${opts.map((n,i)=>`<button class="pick" data-pick="${n}" aria-pressed="${chosen&&c.player===n}">${jersey(n)}<strong>${ROSTER[n]}</strong><kbd aria-hidden="true">${i+1}</kbd></button>`).join("")}
    ${open?`<div class="roster">${rest.map(n=>`<button data-pick="${n}" aria-label="${ROSTER[n]}, number ${n}" aria-pressed="${chosen&&c.player===n}">${jersey(n)}${first(n)}</button>`).join("")}</div><button class="ghost" style="width:100%;margin-top:12px" data-pick="out">I can't tell. Leave it out</button>`
      :`<div class="two"><button class="ghost" data-act="more">Someone else</button><button class="ghost" data-pick="out">I can't tell. Leave it out</button></div>`}
    <button class="ghost" style="width:100%;margin-top:8px;border-color:transparent" data-go="out">${left?`${plural(left,"clip")} left. `:""}See what goes out</button></section>`;
}
function out(){
  const held=S.clips.filter(c=>c.status==="held"), h=held.length, many=h!==1, pos=innerWidth<=760?SPOT_M:SPOT;
  const recap=S.sent?S.recap.filter(id=>usable(clip(id))).length:S.clips.filter(usable).length;
  return `<div class="pitch">${PLAYERS.map((n,i)=>{const k=reel(n).length,w=held.filter(c=>c.opts.includes(n)).length;
    return `<div class="spot ${k?"":"off"}" data-n="${n}" style="left:${pos[n][0]}%;top:${pos[n][1]}%"><div class="enter" style="animation-delay:${i*45}ms">${jersey(n)}<div class="tagx glass">${first(n)}<small>${k?`${plural(k,"clip")}${S.sent?" sent":w?`, ${w} unsure`:""}`:S.sent?"Not sent":w?"Waiting on coach":"No clips"}</small></div></div></div>`}).join("")}</div>
  <section class="send glass enter"><div><h1 tabindex="-1" class="clock">${S.sent?"Reels and recap sent":"Sends Sunday at 6:00 PM"}</h1>
  <p>${S.sent?(h?`${plural(h,"unchecked clip")} left out. The team recap went out with ${recap} clips.`:`The team recap went to every family with ${plural(recap,"clip")}.`):h?`${plural(h,"clip")} still unchecked. ${many?"They are":"It is"} left out unless you answer. Everything else sends.`:`All checked. The team recap has ${recap} clips. You don't need to press send.`}</p></div>
  <div class="btns">${h?`<button class="ghost" data-go="coach">Check clips</button>`:""}${S.sent?`<button class="go" data-go="family">See what families get</button>`:`<button class="go" id="send">Skip to Sunday 6 PM</button>`}</div></section>`;
}
function family(){
  const cs=reel(S.family), c=cs[S.story], n=S.family, open=S.sent&&c;
  return `<div class="fam"><div class="phone enter"><div class="screen"><canvas id="mini" aria-hidden="true"></canvas>
    ${open?`<div class="segs">${cs.map(()=>"<i></i>").join("")}</div>`:""}<h2>${open?`${first(n)}'s reel`:S.sent?"No reel this week":"Nothing sent yet"}</h2>
    ${open?`<button class="tap prev" data-story="-1" aria-label="Previous clip"></button><button class="tap next" data-story="1" aria-label="Next clip"></button>
    <div class="sheet glass"><strong>${c.what}</strong><span>Clip ${S.story+1} of ${cs.length}</span><button class="ghost" data-report="${c.id}">This isn't my kid</button></div>`
    :`<div class="sheet glass"><strong>${S.sent?`No confirmed clips of ${first(n)}`:"Sends Sunday at 6:00 PM"}</strong><span>${S.sent?"This family gets no notification.":"Families see nothing before then."}</span>${S.sent?"":`<button class="ghost" data-go="out">Go to what goes out</button>`}</div>`}
  </div></div>
  <section class="side glass enter"><h1 tabindex="-1">${ROSTER[n]}'s family</h1><p>${S.sent?"Choose a family to see the reel on their phone.":"Reels open here after the Sunday send."}</p>
  <div class="roster">${PLAYERS.map(k=>`<button data-fam="${k}" aria-label="${ROSTER[k]}, number ${k}" aria-pressed="${k===n}">${jersey(k)}${first(k)}</button>`).join("")}</div>
  ${S.clips.some(k=>k.status==="reported")?`<button class="go" data-go="coach">Open it on the coach's list</button>`:""}</section></div>`;
}
function draw(focus){
  app.innerHTML={coach,out,family}[S.screen]();
  app.className=S.screen==="coach"?"scroll":"";
  stage.style.cssText=S.screen==="family"?"filter:blur(22px);transform:scale(1.08)":"";
  $$("nav button").forEach(b=>{if(b.dataset.go===S.screen){b.setAttribute("aria-current","page");const p=$(".pill");p.style.width=b.offsetWidth+"px";p.style.transform=`translateX(${b.offsetLeft}px)`}else b.removeAttribute("aria-current")});
  $$("[data-thumb]").forEach(k=>{const c=clip(k.dataset.thumb);drawClip(k.getContext("2d"),280,150,c,pending(c)&&c.hide?1.6:4,{x:60,y:-12,w:190,h:220})});
  playIcon();if(focus){const h=$("h1",app);h&&h.focus({preventScroll:true})}
}
function playIcon(){const b=$(".playbtn");if(b){b.innerHTML=icon(playing?"pause":"play");b.setAttribute("aria-label",playing?"Pause clip":"Play clip")}}
let toastTimer;
function toast(text,label,fn){
  const t=$("#toast");t.innerHTML=`<span>${text}</span>${label?`<button>${label}</button>`:""}`;t.classList.add("on");
  if(label)$("button",t).onclick=()=>{t.classList.remove("on");fn()};
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("on"),6500);
}

/* actions */
function show(id){S.cur=+id;S.more=false;S.reopen=!pending(clip(id));time=0;playing=!still}
function go(s){S.screen=s;$("#toast").classList.remove("on");if(s==="coach"){const q=queue();if(q.length)show(q[0].id);else S.reopen=false}if(s==="family"){S.story=0;time=0;playing=!still}draw(true)}
function flyTo(el){ // the frame the coach was watching lands on the player they picked
  if(still||!el)return;const r=focusRect(),b=el.getBoundingClientRect(),d=stage.width/innerWidth,c=document.createElement("canvas"),w=Math.min(r.w,560),h=w*.62,x=r.x+(r.w-w)/2,y=r.y+(r.h-h)/2;
  c.width=w;c.height=h;c.getContext("2d").drawImage(stage,x*d,y*d,w*d,h*d,0,0,w,h);c.className="fly";c.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;document.body.append(c);
  c.animate([{transform:"none",opacity:1},{transform:"scale(.82) rotate(-2deg)",opacity:1,offset:.3},{transform:`translate(${b.x+44-x-w/2}px,${b.y+b.height/2-y-h/2}px) scale(.09) rotate(7deg)`,opacity:.5}],{duration:640,easing:"cubic-bezier(.5,0,.2,1)"}).finished.finally(()=>c.remove());
}
function decide(v,el){
  const c=clip(S.cur),was={status:c.status,player:c.player};flyTo(el);
  if(v==="out"){c.status="out";delete c.player}else{c.status="confirmed";c.player=+v}
  const q=queue();if(q.length)show(q[0].id);else S.reopen=false;draw(true);
  const name=v==="out"?"":first(v);
  toast(v==="out"?`${c.what} is left out.`:S.sent?`${c.what} joins ${name}'s reel.`:`${c.what} goes to ${name}.`,"Undo",()=>{Object.assign(c,was);if(was.player===undefined)delete c.player;show(c.id);draw(true)});
}
function send(){
  if(skipping)return;skipping=true;$("#send").disabled=true;const h=$(".clock"),t0=performance.now(),dur=still?1:1900,s=S;
  const from=19*60+12,to=24*60+18*60; // Saturday 7:12 PM to Sunday 6:00 PM
  (function tick(now){
    if(S!==s||S.screen!=="out"){skipping=false;S.clock=0;return}
    const p=clamp((now-t0)/dur),m=Math.round(mix(from,to,ease(p))),hr=Math.floor(m/60)%24;S.clock=p;
    h.textContent=`${m<1440?"Saturday":"Sunday"} ${hr%12||12}:${String(m%60).padStart(2,"0")} ${hr<12?"AM":"PM"}`;
    if(p<1)return requestAnimationFrame(tick);
    skipping=false;S.clock=0;S.sent=true;S.recap=S.clips.filter(usable).map(c=>c.id);draw(true);
    if(!still)$$(".spot:not(.off) .jersey").forEach((j,i)=>j.animate([{transform:"none"},{transform:"translateY(-34px) scale(1.16) rotate(-5deg)",offset:.4},{transform:"none"}],{duration:620,delay:i*85,easing:"cubic-bezier(.3,0,.2,1)"}));
  })(t0);
}
document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if(b.id==="reset"){S=start();time=0;playing=!still;slow=zoomOn=false;$("#toast").classList.remove("on");draw(true)}
  else if(b.id==="send")send();
  else if(d.go)go(d.go);
  else if(d.pick)decide(d.pick,b);
  else if(d.open){show(d.open);draw(true)}
  else if(d.act==="play"){playing=!playing;playIcon()}
  else if(d.act==="slow"){slow=!slow;b.setAttribute("aria-pressed",slow)}
  else if(d.act==="zoom"){zoomOn=!zoomOn;b.setAttribute("aria-pressed",zoomOn)}
  else if(d.act==="more"){S.more=true;draw();$(".roster button").focus()}
  else if(d.fam){S.family=+d.fam;S.story=0;time=0;draw();$(`[data-fam="${d.fam}"]`).focus()}
  else if(d.story){const n=reel(S.family).length;S.story=(S.story+ +d.story+n)%n;time=0;draw();$(+d.story>0?".next":".prev").focus({preventScroll:true})}
  else if(d.report){const c=clip(d.report);c.wrong=c.player;c.status="reported";delete c.player;S.story=0;time=0;draw(true);toast("Removed from this reel and the team recap. The coach has been asked who it is.")}
});
document.addEventListener("input",e=>{if(e.target.id==="seek"){playing=false;playIcon();time=e.target.value/1000*LEN}});
document.addEventListener("keydown",e=>{
  if(S.screen!=="coach"||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key===" "&&(e.target===document.body||e.target.tagName==="H1")){e.preventDefault();playing=!playing;playIcon()}
  const p=$$(".pick")[e.key-1];if(p&&!e.repeat)p.click();
});

/* stage */
function focusRect(){const W=innerWidth,H=innerHeight;if(W<=760)return{x:0,y:96,w:W,h:H*.44-88};const side=W<=1080?358:400,deck=W<=1080?146:162;return{x:0,y:84,w:W-side,h:H-84-deck-18}}
function fit(c,w,h){const d=Math.min(devicePixelRatio||1,1.25),a=Math.round(w*d),b=Math.round(h*d);if(c.width!==a||c.height!==b){c.width=a;c.height=b}const g=c.getContext("2d");g.setTransform(d,0,0,d,0,0);return g}
const haze=document.createElement("canvas");haze.width=48;haze.height=30;
let last=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;const W=innerWidth,H=innerHeight;fit(stage,W,H);
  if(playing&&S.screen!=="out")time+=dt*(slow&&S.screen==="coach"?.35:1);
  if(S.screen==="coach"){
    time%=LEN;const c=clip(S.cur);zoom+=((zoomOn?1:0)-zoom)*(still?1:1-Math.exp(-dt*9));
    drawClip(ctx,W,H,c,time,focusRect(),zoom,c.status==="held"?1:0);
    const s=$("#seek");if(s){if(document.activeElement!==s||playing)s.value=time/LEN*1000;s.style.setProperty("--p",time/LEN*100+"%")}
  }else if(S.screen==="out")drawPitch(ctx,W,H,still?0:now/1000,Math.sin(S.clock*Math.PI));
  else{
    const m=$("#mini"),w=m.clientWidth,h=m.clientHeight,g=fit(m,w,h),cs=reel(S.family);
    if(S.sent&&cs.length){
      if(time>=LEN){S.story=(S.story+1)%cs.length;time=0;const c=cs[S.story];$(".sheet strong").textContent=c.what;$(".sheet span").textContent=`Clip ${S.story+1} of ${cs.length}`;$("[data-report]").dataset.report=c.id}
      drawClip(g,w,h,cs[S.story],time,{x:0,y:h*.13,w,h:h*.66});
      $$(".segs i").forEach((s,i)=>s.style.setProperty("--w",(i<S.story?100:i>S.story?0:time/LEN*100)+"%"));
    }else drawPitch(g,w,h,still?0:now/1000,.25);
    const z=haze.getContext("2d");z.drawImage(m,0,0,48,30);ctx.imageSmoothingQuality="high";ctx.drawImage(haze,0,0,W,H);
  }
  requestAnimationFrame(frame);
}
let rs;addEventListener("resize",()=>{clearTimeout(rs);rs=setTimeout(()=>draw(),120)});
draw();requestAnimationFrame(frame);
document.fonts.load('17px Graduate').then(()=>document.fonts.ready).then(()=>draw());
