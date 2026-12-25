const ROSTER={1:"Hana Kim",4:"Maya Torres",7:"Leah Murphy",11:"Ava Okafor",12:"Priya Nair",14:"Ella Brandt",17:"Nora Haddad",21:"Zoe Lindqvist"};
const PLAYERS=Object.keys(ROSTER).map(Number), first=n=>ROSTER[n].split(" ")[0];
const still=matchMedia("(prefers-reduced-motion:reduce)").matches;
// status: auto (clear match) | held (needs the coach) | confirmed | out | reported (a family said it is not their kid)
const start=()=>({sent:false,cur:1,family:14,story:0,more:false,recap:[],clips:[
  {id:1,kind:"goal",what:"Goal, 12th minute",status:"held",opts:[4,14],real:14,hide:"moves",why:"Another player covers part of the shirt. We read 4, but 14 is also on the roster."},
  {id:2,kind:"run",what:"Breakaway, 27th minute",status:"held",opts:[12,21],real:21,hide:"blur",why:"The shirt is blurred. 12 and 21 use the same digits, and both are on the roster."},
  {id:3,kind:"pass",what:"Assist, 41st minute",status:"held",opts:[1,11],real:11,hide:"moves",why:"Another player covers part of the shirt. We read 1, but 11 is also on the roster."},
  {id:4,kind:"run",what:"Tackle, 58th minute",status:"held",opts:[7,17],real:17,hide:"stays",why:"Part of the shirt stays covered for the whole clip. It could be 7 or 17."},
  {id:5,kind:"shot",what:"Shot, 33rd minute",status:"auto",player:7,real:17}, // confident and wrong: only the family can catch it
  ...[[1,"run","Breakaway, 8th minute"],[4,"pass","Pass, 15th minute"],[4,"shot","Shot, 49th minute"],[7,"goal","Goal, 20th minute"],[7,"pass","Assist, 62nd minute"],[11,"run","Breakaway, 30th minute"],[12,"goal","Goal, 44th minute"],[12,"pass","Pass, 51st minute"],[14,"shot","Shot, 38th minute"],[17,"goal","Goal, 66th minute"]]
    .map(([n,kind,what],i)=>({id:6+i,kind,what,status:"auto",player:n,real:n}))
]});
let S=start(), time=0, phoneT=0, playing=!still, slow=false, zoomOn=false, zoom=0, skipping=false, footage=null, small=matchMedia("(max-width:940px)");
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const stage=$("#stage"), mini=$("#mini"), phone=$("#phone"), ask=$("#ask"), rail=$("#rail"), reelBox=$("#reel"), note=$("#note");
const clip=id=>S.clips.find(c=>c.id===+id), pending=c=>c.status==="held"||c.status==="reported", queue=()=>S.clips.filter(pending);
const usable=c=>c.status==="auto"||c.status==="confirmed";
const minute=c=>parseInt(c.what.match(/\d+/));
const reel=n=>S.clips.filter(c=>usable(c)&&(n==="recap"?!S.sent||S.recap.includes(c.id):c.player===n)).sort((a,b)=>n==="recap"?minute(a)-minute(b):0);
const plural=(n,w)=>`${n} ${w}${n===1?"":"s"}`;
const ICON={play:'<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',pause:'<path d="M8.5 6v12M15.5 6v12" stroke-width="3.4"/>',zoom:'<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5M8 10.5h5M10.5 8v5"/>'};
const icon=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

/* stills: one frame of each clip and one of each player, drawn once from the footage */
const stills={};
function still_(key,c,t,w,h,r,z){if(!stills[key]){const k=document.createElement("canvas");k.width=w;k.height=h;footage(k.getContext("2d"),w,h,c,t,r,z,0);stills[key]=k}return stills[key]}
const thumb=c=>still_("c"+c.id,c,c.hide&&!usable(c)?1.7:3.4+c.id%3*.3,200,146,{x:0,y:4,w:200,h:190},0);
const thumbDone=c=>still_("d"+c.id,c,5,200,146,{x:0,y:4,w:200,h:190},0);
const portrait=n=>still_("p"+n,{id:n,kind:"run",what:"0",real:n},.62,280,280,{x:0,y:-78,w:280,h:300},.95);
function paint(){$$("canvas[data-s]").forEach(k=>{const[t,id]=k.dataset.s.split(":"),src=t==="p"?portrait(+id):pending(clip(id))?thumb(clip(id)):thumbDone(clip(id));k.width=src.width;k.height=src.height;k.getContext("2d").drawImage(src,0,0)})}
const cv=(t,id)=>`<canvas data-s="${t}:${id}" aria-hidden="true"></canvas>`;

/* the clip being asked about */
function drawAsk(focus){
  const q=queue(), c=clip(S.cur), open=pending(c), rep=c.status==="reported";
  const bar=`<div class="bar"><button data-act="play"></button><input type="range" id="seek" min="0" max="1000" value="0" aria-label="Position in clip"><button data-act="slow" aria-pressed="${slow}">Slow</button><button data-act="zoom" aria-pressed="${zoomOn}" aria-label="Zoom in on the shirt" title="Zoom in on the shirt">${icon("zoom")}</button></div>`;
  let body;
  if(!open) body=S.sent?`<div><h1 tabindex="-1">Every family has their reel</h1><p>If a clip shows the wrong player, the family taps "This isn't my kid" on their phone and it comes straight back here.</p></div>`
    :`<div><h1 tabindex="-1">All clips checked</h1><p>Reels and the team recap send on their own on Sunday at 6:00 PM.</p></div><button class="cta" data-act="send">Skip to Sunday</button>`;
  else{
    const opts=(c.opts||[]).filter(n=>n!==c.wrong), more=S.more||!opts.length;
    const why=rep?`${first(c.wrong)}'s family says this isn't ${first(c.wrong)}. The clip is already off their phone.`:c.why;
    body=more?`<div><h1 tabindex="-1">Who is this?</h1><p>${why}</p><p><button data-pick="out" style="text-decoration:underline;text-underline-offset:3px">I can't tell. Leave it out</button></p></div><div class="faces">${PLAYERS.filter(n=>n!==c.wrong).map(n=>`<button class="face" data-pick="${n}" aria-label="${ROSTER[n]}, number ${n}">${cv("p",n)}<span>${first(n)}</span></button>`).join("")}</div>`
    :`<div><h1 tabindex="-1">Who is this?</h1><p>${why}</p></div><div class="picks">${opts.map(n=>`<button class="pick" data-pick="${n}" aria-label="${ROSTER[n]}, number ${n}">${cv("p",n)}<span>${ROSTER[n]}</span></button>`).join("")}
      <div class="alt"><button data-act="more">Someone else</button><button data-pick="out">I can't tell. Leave it out</button></div></div>`;
  }
  ask.innerHTML=bar+`<div class="q">${body}</div>`;playIcon();if(focus)$("h1",ask).focus({preventScroll:true});
}
/* every reel, filling up as clips are named */
function drawRail(){
  const q=queue(), outs=S.clips.filter(c=>c.status==="out"), list=[...q,...outs];
  const cell=n=>{const cs=reel(n),w=q.filter(c=>c.status==="held"&&c.opts.includes(n)).length,done=S.sent&&cs.length;
    return `<button class="cell" data-fam="${n}" aria-pressed="${S.family===n}" aria-label="${ROSTER[n]}, ${plural(cs.length,"clip")}. Show on the phone"><span class="stack">${cs.map((c,i)=>`<span style="--i:${i}">${cv("c",c.id)}</span>`).join("")}${!S.sent&&w?`<span class="ghost" style="--i:${cs.length}">?</span>`:""}</span><b><span class="n">${n}</span>${first(n)}</b><small>${done?plural(cs.length,"clip")+" sent":S.sent?"Not sent":w?`${plural(cs.length,"clip")}, ${w} unsure`:plural(cs.length,"clip")}</small></button>`};
  const rc=reel("recap");
  rail.innerHTML=`<div class="cell check"><span class="stack">${list.map((c,i)=>`<button data-open="${c.id}" style="--i:${i}" class="${c.status==="out"?"left":""}" ${c.id===S.cur&&pending(c)?'aria-current="true"':""} aria-label="${c.status==="out"?"Left out":"To check"}: ${c.what}">${cv("c",c.id)}</button>`).join("")}</span><b>${q.length?plural(q.length,"clip")+" to check":"Nothing to check"}</b><small>${outs.length?plural(outs.length,"clip")+" left out":"Not in any reel yet"}</small></div>${PLAYERS.map(cell).join("")}
  <button class="cell recap" data-fam="recap" aria-pressed="${S.family==="recap"}"><span class="stack">${rc.slice(0,5).map((c,i)=>`<span style="--i:${i}">${cv("c",c.id)}</span>`).join("")}</span><b>Team recap</b><small>${plural(rc.length,"clip")}${S.sent?" sent":""}</small></button>`;
}
/* the family's phone, always showing the reel you picked */
function drawPhone(){
  const n=S.family, cs=reel(n), R=n==="recap", name=R?"":first(n);if(S.story>=cs.length)S.story=0;const c=cs[S.story];
  phone.classList.toggle("wait",!c);
  const title=R?"Team recap":`${name}'s reel`, sub=S.sent?(R?"Sent to every family":"On the family's phone"):"Preview. Sends Sunday 6:00 PM";
  reelBox.innerHTML=c?`<div class="segs">${cs.map(()=>"<i></i>").join("")}</div><div class="head"><h1>${title}</h1><span>${sub}</span></div><button class="tap" data-step="-1" aria-label="Previous clip"></button><button class="tap next" data-step="1" aria-label="Next clip"></button>
    <div class="sheet glass"><strong>${c.what}</strong><span>${S.story+1} of ${cs.length}</span>${R?"":`<button data-report="${c.id}">${S.sent?"This isn't my kid":`Not ${name}? Check it again`}</button>`}</div>`
   :`<div class="empty"><h1>${S.sent?"No reel this week":`Is this ${name}?`}</h1><p>${S.sent?`No clip of ${name} was confirmed, so this family gets no message.`:`${name} has no clear clip yet. Answer "Who is this?" and the reel starts here.`}</p></div>`;
}
function draw(focus){if(!footage)return;drawAsk(focus);drawRail();drawPhone();paint();const w=$(".when");w.classList.toggle("done",S.sent);$("#send").hidden=S.sent;if(!skipping)$("#clock").textContent=S.sent?"Sent Sunday 6:00 PM":"Sends Sunday 6:00 PM"}
function playIcon(){const b=$("[data-act=play]");if(b){b.innerHTML=icon(playing?"pause":"play");b.setAttribute("aria-label",playing?"Pause clip":"Play clip")}}
let toastTimer;
function toast(text,label,fn){
  const t=$("#toast");t.innerHTML=`<span>${text}</span>${label?`<button>${label}</button>`:""}`;t.classList.add("on");
  if(label)$("button",t).onclick=()=>{t.classList.remove("on");fn()};
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("on"),6500);
}

/* moves */
function show(id){S.cur=+id;S.more=false;time=0;playing=!still}
function family(n){S.family=n==="recap"?n:+n;S.story=0;phoneT=0}
function fly(src,from,to,done){ // the clip itself travels; whatever it changes updates when it lands
  if(still||!to){done();return}
  const k=document.createElement("canvas");k.width=src.width;k.height=src.height;k.getContext("2d").drawImage(src,0,0);k.className="fly";k.style.cssText=`left:${from.x}px;top:${from.y}px;width:${from.w}px;height:${from.h}px`;document.body.append(k);
  const b=to.getBoundingClientRect(),s=Math.max(.05,b.width/from.w),dx=b.x+b.width/2-from.x-from.w/2,dy=b.y+b.height/2-from.y-from.h/2;
  k.animate([{transform:"scale(1.02)",opacity:0},{transform:"scale(1)",opacity:1,offset:.14},{transform:`translate(${dx*.55}px,${dy*.35}px) scale(${(1+s)/2}) rotate(3deg)`,offset:.6},{transform:`translate(${dx}px,${dy}px) scale(${s})`,opacity:1}],{duration:560,easing:"cubic-bezier(.45,0,.2,1)"}).finished.finally(()=>{k.remove();done()});
}
function snap(){const r=focusRect(),d=stage.width/stage.clientWidth,w=Math.min(r.w*.8,400),h=w*.73,x=r.x+(r.w-w)/2,y=r.y+Math.max(0,(r.h-h)*.3),k=document.createElement("canvas");k.width=w;k.height=h;k.getContext("2d").drawImage(stage,x*d,y*d,w*d,h*d,0,0,w,h);const b=stage.getBoundingClientRect();return[k,{x:x+b.x,y:y+b.y,w,h}]}
const land=el=>el&&!still&&el.animate([{transform:"scale(1)"},{transform:"scale(1.07)",offset:.35},{transform:"scale(1)"}],{duration:380,easing:"cubic-bezier(.3,0,.2,1)"});
function decide(v){
  const c=clip(S.cur),was={status:c.status,player:c.player},[k,from]=snap(),s=S;
  if(v==="out"){c.status="out";delete c.player}else{c.status="confirmed";c.player=+v}
  const target=v==="out"?$(".check"):$(`[data-fam="${v}"]`),q=queue();if(q.length)show(q[0].id);drawAsk(true);paint();
  fly(k,from,target&&($(".stack",target)||target),()=>{if(S!==s)return;if(v!=="out"&&c.player===+v){family(v);S.story=Math.max(0,reel(+v).indexOf(c))}drawRail();drawPhone();paint();land(v==="out"?$(".check"):$(`[data-fam="${v}"]`))});
  toast(v==="out"?`${c.what} is left out.`:`${c.what} is in ${first(v)}'s reel${was.status==="reported"?" and on that family's phone":""}.`,"Undo",()=>{Object.assign(c,was);if(was.player===undefined)delete c.player;show(c.id);draw(true)});
}
function report(id){ // before the send this is the coach's own second look; after it, the family's tap
  const c=clip(id),n=c.player,b=mini.getBoundingClientRect(),k=document.createElement("canvas"),s=S;k.width=mini.width;k.height=mini.width*.73;k.getContext("2d").drawImage(mini,0,mini.height*.14,mini.width,k.height,0,0,k.width,k.height);
  c.was=c.status;c.wrong=S.sent||!c.opts?n:undefined;c.status=S.sent?"reported":"held";if(!S.sent&&!c.opts){c.opts=[];c.why=`You sent this back from ${first(n)}'s reel.`}delete c.player;S.story=0;phoneT=0;drawPhone();drawRail();paint();
  const r=focusRect(),sb=stage.getBoundingClientRect();
  fly(k,{x:b.x,y:b.y+b.height*.14,w:b.width,h:b.width*.73},{getBoundingClientRect:()=>({x:sb.x+r.x+r.w/2-170,y:sb.y+r.y+20,width:340,height:248})},()=>{if(S!==s)return;show(c.id);draw(!small.matches);if(small.matches)scrollTo({top:0,behavior:"smooth"})});
  toast(S.sent?`Off ${first(n)}'s phone and out of the recap. The coach is asked who it is.`:`Back to "Who is this?"`);
}
function send(){
  if(skipping||S.sent)return;skipping=true;const h=$("#clock"),t0=performance.now(),dur=still?1:1500,s=S,from=19*60+12,to=24*60+18*60;$("#send").hidden=true;
  (function tick(now){
    if(S!==s){skipping=false;return}
    const p=clamp((now-t0)/dur),m=Math.round(mix(from,to,ease(p))),hr=Math.floor(m/60)%24;
    h.textContent=`${m<1440?"Saturday":"Sunday"} ${hr%12||12}:${String(m%60).padStart(2,"0")} ${hr<12?"AM":"PM"}`;
    if(p<1)return requestAnimationFrame(tick);
    skipping=false;const left=queue().length;S.recap=S.clips.filter(usable).map(c=>c.id);S.sent=true;family(7);S.story=0;draw(true);
    note.innerHTML=`<b>SidelineReel</b>Leah's reel from Saturday is ready. ${plural(reel(7).length,"clip")}.`;
    if(!still){note.style.visibility="visible";reelBox.style.visibility="hidden";phone.classList.add("wait");
      const a=note.animate([{transform:"translateY(-110px)",opacity:0},{transform:"none",opacity:1}],{duration:480,easing:"cubic-bezier(.16,1,.3,1)"});phone.animate([{transform:"none"},{transform:"translateX(-3px)"},{transform:"translateX(3px)"},{transform:"translateX(-2px)"},{transform:"none"}],{duration:260});noteTimer=setTimeout(openNote,1900)}
    if(left)toast(`${plural(left,"unchecked clip")} left out. You can still answer, and the clip joins the right reel.`);
  })(t0);
}
let noteTimer;
function openNote(){clearTimeout(noteTimer);if(note.style.visibility!=="visible")return;note.style.visibility="hidden";reelBox.style.visibility="";phoneT=0;drawPhone()}
note.onclick=openNote;
document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b||!footage)return;const d=b.dataset;
  if(b.id==="reset"){S=start();time=phoneT=0;playing=!still;slow=zoomOn=false;skipping=false;openNote();$("#toast").classList.remove("on");draw(true)}
  else if(b.id==="send"||d.act==="send")send();
  else if(d.pick)decide(d.pick);
  else if(d.open){const c=clip(d.open);if(c.status==="out"){c.status=c.wrong&&S.sent?"reported":"held";c.opts=c.opts||[]}show(c.id);draw(true)}
  else if(d.fam){openNote();family(d.fam);drawRail();drawPhone();paint();$(`[data-fam="${d.fam}"]`).focus({preventScroll:true});if(small.matches)phone.scrollIntoView({behavior:"smooth",block:"end"})}
  else if(d.step){const n=reel(S.family).length;S.story=(S.story+ +d.step+n)%n;phoneT=0;drawPhone();$(`[data-step="${d.step}"]`).focus({preventScroll:true})}
  else if(d.report)report(d.report);
  else if(d.act==="play"){playing=!playing;playIcon()}
  else if(d.act==="slow"){slow=!slow;b.setAttribute("aria-pressed",slow)}
  else if(d.act==="zoom"){zoomOn=!zoomOn;b.setAttribute("aria-pressed",zoomOn)}
  else if(d.act==="more"){S.more=true;drawAsk();paint();$(".face").focus()}
});
document.addEventListener("input",e=>{if(e.target.id==="seek"){playing=false;playIcon();time=e.target.value/1000*LEN}});
document.addEventListener("keydown",e=>{if(e.key===" "&&(e.target===document.body||e.target.tagName==="H1")){e.preventDefault();playing=!playing;playIcon()}});

/* footage */
function focusRect(){const W=stage.clientWidth,H=stage.clientHeight;if(small.matches)return{x:0,y:96,w:W,h:H-84};const p=phone.offsetWidth+30,a=ask.getBoundingClientRect().top||H*.6;return{x:0,y:64,w:W-p,h:a-64+34}}
let quality=1,slowFor=0;
function fit(c,w,h){const d=Math.min(devicePixelRatio||1,quality),a=Math.round(w*d),b=Math.round(h*d);if(c.width!==a||c.height!==b){c.width=a;c.height=b}const g=c.getContext("2d");g.setTransform(d,0,0,d,0,0);return g}
function tag(g,c,x,y,w,h,s,a){ // what the tagger is looking at
  g.save();g.globalAlpha=a;g.strokeStyle="#fff";g.lineWidth=2.5;g.lineCap="round";g.shadowColor="rgba(0,0,0,.6)";g.shadowBlur=6;g.beginPath();
  for(const[i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]]){g.moveTo(x+i*w,y+j*h-j*s);g.lineTo(x+i*w,y+j*h);g.lineTo(x+i*w-i*s,y+j*h)}g.stroke();g.shadowBlur=0;
  const tx=c.opts.join(" or ")+"?";g.font='800 20px "Sofia Sans",sans-serif';const tw=g.measureText(tx).width+22,lx=x+w+12,ly=y-h;
  g.fillStyle="#fff";g.beginPath();g.roundRect(lx,ly,tw,32,9);g.fill();g.fillStyle="#141b10";g.textAlign="center";g.textBaseline="middle";g.fillText(tx,lx+tw/2,ly+17);g.restore();
}
/* frosted glass, painted from the footage itself: the browser's own blur is too slow over moving video */
const h1=document.createElement("canvas"),h2=document.createElement("canvas");h1.width=72;h1.height=44;h2.width=288;h2.height=176;
function frost(g,src,W,H,rects){
  const a=h1.getContext("2d"),b=h2.getContext("2d");a.imageSmoothingQuality=b.imageSmoothingQuality="high";
  b.drawImage(src,0,0,288,176);a.drawImage(h2,0,0,72,44);b.drawImage(h1,0,0,288,176);
  g.save();g.beginPath();for(const[x,y,w,h,r]of rects)g.roundRect(x,y,w,h,r);g.clip();g.imageSmoothingQuality="high";g.drawImage(h2,-W*.02,-H*.02,W*1.04,H*1.04);
  g.fillStyle="rgba(15,21,13,.6)";g.fillRect(0,0,W,H);
  for(const[x,y,w,h,r]of rects){const q=g.createLinearGradient(x,y,x+w*.35,y+h);q.addColorStop(0,"rgba(255,255,255,.17)");q.addColorStop(.5,"rgba(255,255,255,.02)");q.addColorStop(1,"rgba(255,255,255,.07)");g.fillStyle=q;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
  g.restore();
}
const boxes=(els,o)=>els.filter(Boolean).map(e=>{const b=e.getBoundingClientRect();return[b.x-o.x,b.y-o.y,b.width,b.height,parseFloat(getComputedStyle(e).borderRadius)||0]});
const panels=[ask,rail,$(".when"),$("#reset")];
let last=performance.now(),odd=0;
function frame(now){
  if(now-last<13)return requestAnimationFrame(frame); // fast screens: 60 steps a second is plenty
  const gap=now-last,dt=Math.min(.05,gap/1000);last=now;
  // slower machines get a softer picture instead of a jerky one
  if(!document.hidden&&gap<400){slowFor=gap>36?slowFor+1:Math.max(0,slowFor-1);if(slowFor>45&&quality>.8){quality=Math.max(.8,Math.min(quality,devicePixelRatio||1)*.9);slowFor=0}}
  if(playing)time=(time+dt*(slow?.35:1))%LEN;if(!still)phoneT+=dt;
  const c=clip(S.cur),W=stage.clientWidth,H=stage.clientHeight;zoom+=((zoomOn?1:0)-zoom)*(still?1:1-Math.exp(-dt*9));
  odd++; // the match and the phone take turns, so each runs at 30 frames a second
  if(odd%2){footage(fit(stage,W,H),W,H,c,time,focusRect(),zoom,c.status==="held"&&c.opts.length?1:0);const o=stage.getBoundingClientRect();frost(stage.getContext("2d"),stage,W,H,boxes(small.matches?panels.slice(2):panels,o))}
  const s=$("#seek");if(s){if(document.activeElement!==s||playing)s.value=time/LEN*1000;s.style.setProperty("--p",time/LEN*100+"%")}
  if(odd%2===0){
    const cs=reel(S.family),w=mini.clientWidth,h=mini.clientHeight;
    if(cs.length&&phoneT>=LEN){S.story=(S.story+1)%cs.length;phoneT=0;const k=cs[S.story],b=$("[data-report]");$(".sheet strong").textContent=k.what;$(".sheet span").textContent=`${S.story+1} of ${cs.length}`;if(b)b.dataset.report=k.id}
    const k=cs[S.story]||S.clips.find(c=>c.status==="held"&&c.opts.includes(S.family))||c;
    footage(fit(mini,w,h),w,h,k,phoneT%LEN,{x:0,y:h*.13,w,h:h*.7},0,0);
    const sh=$(".sheet");if(sh)frost(mini.getContext("2d"),mini,w,h,boxes([sh],mini.getBoundingClientRect()));
    $$(".segs i").forEach((e,i)=>e.style.setProperty("--w",(i<S.story?100:i>S.story?0:phoneT/LEN*100)+"%"));
  }
  requestAnimationFrame(frame);
}
let rs;addEventListener("resize",()=>{clearTimeout(rs);rs=setTimeout(()=>draw(),120)});
function ready(fn){if(footage)return;footage=fn;document.fonts.ready.then(()=>{draw();last=performance.now();requestAnimationFrame(frame);$("#load").classList.add("off")})}
