const c=document.getElementById("c"),g=c.getContext("2d"),say=document.getElementById("say");
document.getElementById("para").src=cim.src;
let yazi=[];
const tus={},fare={on:false,x:0,y:0};
const ad={KeyA:"l",ArrowLeft:"l",KeyD:"r",ArrowRight:"r",KeyW:"z",ArrowUp:"z",Space:"z"};
addEventListener("keydown",e=>{if(!el("kutu").hidden||!el("inventoryPanel").hidden)return;if(ad[e.code]){tus[ad[e.code]]=1;e.preventDefault()}});
addEventListener("keyup",e=>{if(ad[e.code])tus[ad[e.code]]=0});

const bak=e=>{fare.x=e.offsetX;fare.y=e.offsetY};
c.onpointerdown=e=>{bak(e);fare.on=true};c.onpointermove=bak;
addEventListener("pointerup",()=>fare.on=false);addEventListener("pointercancel",()=>fare.on=false);
addEventListener("blur",()=>{for(const k in tus)tus[k]=0;fare.on=false});

let zoom=1,mapCam=null,drag=null;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function cameraPosition(){return mapCam||{x:kx===null?px:kx,y:kx===null?py:ky}}
function worldAt(x,y,z=zoom,cam=cameraPosition()){
 return {x:cam.x+(x-c.clientWidth/2)/(S*z),y:cam.y+(y-c.clientHeight/2)/(S*z)};
}
c.addEventListener("wheel",e=>{
 if(!el("kutu").hidden||!el("inventoryPanel").hidden)return;
 e.preventDefault();fare.on=false;
 const r=c.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;
 const cam=cameraPosition(),before=worldAt(mx,my,zoom,cam);
 const next=clamp(zoom*Math.exp(-clamp(e.deltaY,-240,240)*.006),.00000001,1.6);
 // Zoom normally around the player. Only a dragged map stays detached.
 if(!mapCam){zoom=next;return}
 zoom=next;
 mapCam={x:clamp(before.x-(mx-c.clientWidth/2)/(S*zoom),0,W),y:clamp(before.y-(my-c.clientHeight/2)/(S*zoom),-100,D)};
},{passive:false});
c.addEventListener("pointerdown",e=>{
 if(mapCam&&zoom>=.75&&e.button===0){mapCam=null;kx=px;ky=py;return}
 if(!mapCam&&zoom<.75&&e.button===0){const cam=cameraPosition();mapCam={x:cam.x,y:cam.y}}
 if(mapCam||e.button===2||e.button===1){
  e.stopImmediatePropagation();fare.on=false;
  const cam=cameraPosition();mapCam={x:cam.x,y:cam.y};
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};c.setPointerCapture(e.pointerId);
 }
},true);
c.addEventListener("pointermove",e=>{
 if(!drag||drag.id!==e.pointerId)return;
 mapCam.x=clamp(mapCam.x-(e.clientX-drag.x)/(S*zoom),0,W);
 mapCam.y=clamp(mapCam.y-(e.clientY-drag.y)/(S*zoom),-100,D);
 drag.x=e.clientX;drag.y=e.clientY;
},true);
for(const event of ["pointerup","pointercancel"])c.addEventListener(event,e=>{if(drag&&drag.id===e.pointerId)drag=null},true);
c.addEventListener("contextmenu",e=>e.preventDefault());

addEventListener("keydown",e=>{if(e.code==="KeyR"&&mapCam&&el("kutu").hidden){mapCam=null;zoom=1}});

function fitWorld(){
 zoom=Math.min(Math.max(1,c.clientWidth-100)/(W*S),Math.max(1,c.clientHeight-100)/(D*S));
 mapCam={x:W/2,y:D/2};fare.on=false;drag=null;
}
function followPlayer(){mapCam=null;zoom=1;fare.on=false;drag=null}

addEventListener("keydown",e=>{if(e.code==="Home"&&el("kutu").hidden){e.preventDefault();fitWorld()}});
function worldOverview(){
 const sw=c.clientWidth,sh=c.clientHeight,q=devicePixelRatio||1,scale=S*zoom;
 const sx=x=>sw/2+(x-kx)*scale,sy=y=>sh/2+(y-ky)*scale;
 const L=sx(0),R=sx(W),T=sy(0),B=sy(D);
 g.save();g.setTransform(q,0,0,q,0,0);
 g.fillStyle="#15151e";g.fillRect(0,0,sw,sh);
 const l=Math.max(0,L),r=Math.min(sw,R);
 if(r>l&&B>0){
  g.fillStyle="#a9d8ef";g.fillRect(l,0,r-l,Math.min(sh,Math.max(0,T)));
  const top=Math.max(0,T),bottom=Math.min(sh,B);
  if(bottom>top){
   const soil=g.createLinearGradient(0,top,0,Math.max(top+1,bottom));
   soil.addColorStop(0,"#76503a");soil.addColorStop(1,"#39291f");
   g.fillStyle=soil;g.fillRect(l,top,r-l,bottom-top);
   // Grid spacing adapts to the current scale.
   const raw=40/scale,pow=10**Math.floor(Math.log10(raw));
   const step=[1,2,5,10].map(v=>v*pow).find(v=>v>=raw)||pow*10;
   g.strokeStyle="rgba(239,204,160,.15)";g.lineWidth=1;g.beginPath();
   const minX=Math.max(0,kx-sw/2/scale),maxX=Math.min(W,kx+sw/2/scale);
   const minY=Math.max(0,ky-sh/2/scale),maxY=Math.min(D,ky+sh/2/scale);
   for(let x=Math.ceil(minX/step)*step;x<=maxX;x+=step){const X=sx(x);g.moveTo(X,top);g.lineTo(X,bottom)}
   for(let y=Math.ceil(minY/step)*step;y<=maxY;y+=step){const Y=sy(y);g.moveTo(l,Y);g.lineTo(r,Y)}
   g.stroke();
   // Kazılan yerler: çok uzaklaşınca bloklar görünmez olmasın diye en az 1.6px nokta.
   if(kirik.size){
    const dot=Math.max(1.6,scale);
    g.fillStyle="#0c0a11";
    for(const key of kirik.keys()){
     const i=key.indexOf(","),X=sx(+key.slice(0,i)+.5),Y=sy(+key.slice(i+1)+.5);
     if(X<-dot||Y<-dot||X>sw+dot||Y>sh+dot)continue;
     g.fillRect(X-dot/2,Y-dot/2,dot,dot);
    }
   }
  }
 }
 g.strokeStyle="#ffd36a";g.lineWidth=2;g.setLineDash([7,4]);g.beginPath();
 if(L>=0&&L<=sw){g.moveTo(L,0);g.lineTo(L,Math.min(sh,B))}
 if(R>=0&&R<=sw){g.moveTo(R,0);g.lineTo(R,Math.min(sh,B))}
 if(B>=0&&B<=sh){g.moveTo(Math.max(0,L),B);g.lineTo(Math.min(sw,R),B)}
 g.stroke();g.setLineDash([]);
 if(T>=0&&T<=sh&&r>l){g.fillStyle="#69a844";g.fillRect(l,T,r-l,3)}
 function label(text,x,y){
  g.font="bold 12px monospace";g.textAlign="left";const width=g.measureText(text).width+12;
  x=clamp(x,2,Math.max(2,sw-width-2));y=clamp(y,18,sh-4);
  g.fillStyle="#17151ddd";g.fillRect(x,y-15,width,20);g.fillStyle="#ffe09a";g.fillText(text,x+6,y);
 }
 if(L>=0&&L<=sw)label("LEFT  0",L+4,Math.max(26,T+22));
 if(R>=0&&R<=sw)label("RIGHT  "+W,R-110,Math.max(26,T+22));
 if(B>=0&&B<=sh)label("BOTTOM  "+D,Math.max(4,L+5),B-7);
 const X=sx(px),Y=sy(py);
 if(X>=0&&X<=sw&&Y>=0&&Y<=sh){
  g.fillStyle="#fff2a0";g.beginPath();g.arc(X,Y,4,0,Math.PI*2);g.fill();label(window.online?.username||"YOU",X+7,Y-7);
 }
 const rp=window.online&&window.online.players;
 if(rp)for(const id in rp){
  const p=rp[id];if(!p||typeof p.x!=="number")continue;
  const wx=typeof p.rx==="number"?p.rx:p.x,wy=typeof p.ry==="number"?p.ry:p.y;
  const PX=sx(wx),PY=sy(wy);
  if(PX>=0&&PX<=sw&&PY>=0&&PY<=sh){g.fillStyle="#9be7ff";g.beginPath();g.arc(PX,PY,4,0,Math.PI*2);g.fill();label(p.name||"Player",PX+7,PY-7)}
 }
 g.fillStyle="#17151ddd";g.fillRect(10,112,Math.min(sw-20,335),26);
 g.font="12px monospace";g.textAlign="left";g.fillStyle="#fff";
 g.fillText("World  "+W.toLocaleString("en-US")+" × "+D.toLocaleString("en-US"),18,129);
 g.restore();
}
let overviewPattern=null;
function overview(w,h,ox,oy){
 if(!overviewPattern&&toprak.complete&&toprak.naturalWidth)overviewPattern=g.createPattern(toprak,"repeat");
 const left=Math.max(0,ox),right=Math.min(w,W*S+ox),top=Math.max(0,oy);
 g.fillStyle="#a9d8ef";g.fillRect(0,0,w,h);
 if(right>left&&top<h){
  g.fillStyle=overviewPattern||"#62432f";g.fillRect(left,top,right-left,h-top);
  g.fillStyle="rgba(0,0,0,.55)";g.fillRect(left,top,right-left,h-top);
  if(oy>=0&&oy<h){g.fillStyle="#548c30";g.fillRect(left,oy,right-left,Math.max(2/zoom,S*.1))}
 }
 for(const key of kirik.keys()){
  const [x,y]=key.split(",").map(Number),X=x*S+ox,Y=y*S+oy;
  if(X+S<0||Y+S<0||X>w||Y>h)continue;
  g.fillStyle="#0c0a11";g.fillRect(X,Y,S+1,S+1);
 }
 const X=px*S+ox,Y=py*S+oy;
 g.fillStyle="#fff0a0";g.beginPath();g.arc(X,Y,Math.max(5,18/zoom),0,Math.PI*2);g.fill();
 g.fillStyle="#312117";g.font=(13/zoom)+"px monospace";g.textAlign="center";g.fillText(window.online?.username||"YOU",X,Y-25/zoom);
 const rp=window.online&&window.online.players;
 if(rp)for(const id in rp){
  const p=rp[id];if(!p||typeof p.x!=="number")continue;
  const wx=typeof p.rx==="number"?p.rx:p.x,wy=typeof p.ry==="number"?p.ry:p.y;
  const RX=wx*S+ox,RY=wy*S+oy;
  if(RX<-40||RY<-40||RX>w+40||RY>h+40)continue;
  g.fillStyle="#9be7ff";g.beginPath();g.arc(RX,RY,Math.max(5,18/zoom),0,Math.PI*2);g.fill();
  g.fillStyle="#dff5ff";g.font=(12/zoom)+"px monospace";g.textAlign="center";g.fillText(p.name||"Player",RX,RY-24/zoom);
 }
}

// Uzak oyuncuların konumunu yumuşat (ani zıplama/teleport görünmesin).
function updateRemotePlayers(dt){
 const ps=window.online&&window.online.players;if(!ps)return;
 const k=1-Math.exp(-15*dt);
 for(const id in ps){
  const p=ps[id];if(!p||typeof p.x!=="number")continue;
  if(typeof p.rx!=="number"){p.rx=p.x;p.ry=p.y}
  else{p.rx+=(p.x-p.rx)*k;p.ry+=(p.y-p.ry)*k}
 }
}
// Ekran dışındaki oyuncuyu kenarda ok + isimle göster.
function drawOffscreenTag(name,x,y,sw,sh){
 const m=46,cx=sw/2,cy=sh/2,dx=x-cx,dy=y-cy;
 if(!dx&&!dy)return;
 const tx=dx?(dx>0?(sw-m-cx)/dx:(m-cx)/dx):Infinity;
 const ty=dy?(dy>0?(sh-m-cy)/dy:(m-cy)/dy):Infinity;
 const t=Math.min(Math.abs(tx),Math.abs(ty));
 const ix=cx+dx*t,iy=cy+dy*t;
 const arrows=["→","↘","↓","↙","←","↖","↑","↗"];
 const ai=((Math.round(Math.atan2(dy,dx)/(Math.PI/4))%8)+8)%8;
 drawNameTag(arrows[ai]+" "+(name||"Player"),ix,iy);
}
// Bir bloğun kenarına oyuncudan olan en kısa mesafe (reach hesabı).
function blokMesafe(X,Y){
 const dx=Math.max(X-px,0,px-(X+1)),dy=Math.max(Y-py,0,py-(Y+1));
 return Math.hypot(dx,dy);
}
// Oyuncunun üstündeki kullanıcı adı: arka plan yok, beyaz yazı + siyah outline.
function drawNameTag(text,x,y){
 if(!text)return;
 g.save();
 const q=devicePixelRatio||1;g.setTransform(q,0,0,q,0,0);
 g.font="bold 12px 'Pixelify Sans',monospace";g.textAlign="center";
 const X=Math.round(x),Y=Math.round(y);
 g.lineWidth=3;g.strokeStyle="rgba(0,0,0,.85)";g.lineJoin="round";g.strokeText(text,X,Y);
 g.fillStyle="#fff";g.fillText(text,X,Y);
 g.restore();
}

const G=.35; // oyuncunun yarı genişliği
const carpar=(x,y)=>{for(let i=Math.floor(x-G);i<=Math.floor(x+G);i++)for(let j=Math.floor(y-.45);j<=Math.floor(y+.45);j++)if(dolu(i,j))return true;return false};
let son=0,hedef="",hasar=0,kx=null,ky=0,sallan=0,parca=[];
const sac=(x,y,n)=>{for(let i=0;i<n;i++)parca.push({x:x+Math.random(),y:y+Math.random(),vx:(Math.random()-.5)*5,vy:-Math.random()*5,o:.3+Math.random()*.4,r:["#6b4a35","#8a6248","#4a3226"][i%3]})};
const catlak=[[0,0,-.25,-.15,-.3,-.45],[0,0,.3,-.1,.45,-.3],[0,0,.1,.25,.35,.45],[0,0,-.3,.15,-.45,.35],[-.25,-.15,-.45,-.1],[.1,.25,-.05,.45]];
function dongu(t){
 const dt=Math.min((t-son)/1000,.033);son=t;
 updateRemotePlayers(dt);
 if(window.online)window.online.dig=false;
 // Resume following as soon as the player moves or jumps.
 if(mapCam&&(tus.r||tus.l||tus.z)){mapCam=null;kx=px;ky=py;drag=null}
 const hx=((tus.r?1:0)-(tus.l?1:0))*5*dt;
 if(hx){yon=Math.sign(hx);if(!carpar(px+hx,py))px+=hx}
 if(tus.z&&yerde)vy=-9;
 vy=Math.min(vy+25*dt,12);yerde=false;
 if(!carpar(px,py+vy*dt))py+=vy*dt;else{if(vy>0){yerde=true;py=Math.floor(py+vy*dt+.45)-.451}vy=0}
 const sw=c.clientWidth,sh=c.clientHeight,w=sw/zoom,h=sh/zoom,q=devicePixelRatio||1;
 if(c.width!==Math.round(sw*q)||c.height!==Math.round(sh*q)){c.width=Math.round(sw*q);c.height=Math.round(sh*q)}
 g.setTransform(q*zoom,0,0,q*zoom,0,0);g.imageSmoothingEnabled=false;
 if(kx===null){kx=px;ky=py}
 const yum=1-Math.exp(-10*dt);if(mapCam){kx=mapCam.x;ky=mapCam.y}else{kx+=(px-kx)*yum;ky+=(py-ky)*yum;} // yumuşak kamera
 const ox=w/2-kx*S,oy=h/2-ky*S,now=Date.now();
 if(zoom<.015){
  worldOverview();say.textContent=para().toLocaleString("en-US");requestAnimationFrame(dongu);return;
 }
 if(zoom<.5){
  overview(w,h,ox,oy);say.textContent=para().toLocaleString("en-US");
  requestAnimationFrame(dongu);return;
 }
 // Arka plan: koyu toprak
 for(let x=Math.floor(-ox/S);x*S+ox<w;x++)for(let y=Math.max(0,Math.floor(-oy/S));y*S+oy<h;y++)g.drawImage(toprak,x*S+ox,y*S+oy,S+1,S+1);
 g.fillStyle="rgba(0,0,0,.65)";g.fillRect(0,Math.max(0,oy),w,h);
 // Yer üstü: gökyüzü
 g.fillStyle="#a9d8ef";g.fillRect(0,0,w,Math.max(0,oy));
 // Sadece ekranda görünen bloklar çizilir.
 for(let x=Math.floor(-ox/S);x*S+ox<w;x++)for(let y=Math.max(0,Math.floor(-oy/S));y*S+oy<h;y++){
  const X=Math.round(x*S+ox),Y=Math.round(y*S+oy);
  if(!dolu(x,y))continue;
  const ust=kirik.get(x+","+(y-1));
  const cimli=y==0?(ust===undefined||now-ust>0):(ust!==undefined&&now-ust>4000);
  g.drawImage(cimli?cim:toprak,X,Y,S+1,S+1);
 }
 const a=alet(),bx=Math.floor((fare.x/zoom-ox)/S),by=Math.floor((fare.y/zoom-oy)/S);
 // Alet alanının tamamı gösterilir: kırılmış/boş yerlerde bile çerçeve kaybolmaz.
 const alan=a[4].map(([dx,dy])=>[bx+dx,by+dy]).filter(([X,Y])=>X>=0&&X<W&&Y>=0&&Y<D);
 // Reach, bloğun merkezine değil kenarına olan mesafeyle ölçülür; sol/sağ eşit çalışır.
 const hedefler=alan.filter(([X,Y])=>dolu(X,Y)&&blokMesafe(X,Y)<2.5);
 const yakin=!mapCam&&hedefler.length>0;
 if(!mapCam&&alan.length){
  g.lineWidth=3;
  for(const [X,Y] of alan){
   const aktif=dolu(X,Y)&&blokMesafe(X,Y)<2.5;
   g.strokeStyle=aktif?"#fff":"rgba(255,255,255,.35)";
   g.fillStyle=aktif?"rgba(255,255,255,.12)":"rgba(255,255,255,.04)";
   g.fillRect(X*S+ox,Y*S+oy,S,S);g.strokeRect(X*S+ox,Y*S+oy,S,S);
  }
 }
 if(fare.on&&yakin){
  yon=bx+.5<px?-1:1;
  const k=bx+","+by;if(k!==hedef){hedef=k;hasar=0}
  const once=Math.floor(sallan*3);
  hasar+=dt/a[2];sallan+=dt;
  if(Math.floor(sallan*3)>once)sac(hedefler[0][0],hedefler[0][1],3);
  if(hasar>=1){
   let n=0;const bs=[];
   for(const [X,Y] of hedefler){kirik.set(X+","+Y,now);sac(X,Y,6);bs.push([X,Y]);n++}
   dug+=n;
   if(window.online&&window.online.breakBlocks)window.online.breakBlocks(bs);
   sac(hedefler[0][0],hedefler[0][1],8);yazi.push({x:bx+.5,y:by+.5,o:.9,n});hasar=0
  }
  else{ // çatlaklar büyür
   g.strokeStyle="rgba(0,0,0,.8)";g.lineWidth=3;
   for(const [X,Y] of hedefler){
    const cx=(X+.5)*S+ox,cy=(Y+.5)*S+oy;
    for(let i=0;i<Math.ceil(hasar*catlak.length);i++){const l=catlak[i];g.beginPath();g.moveTo(cx+l[0]*S,cy+l[1]*S);for(let j=2;j<l.length;j+=2)g.lineTo(cx+l[j]*S,cy+l[j+1]*S);g.stroke()}
   }
  }
 }else{hasar=0;sallan=0}
 parca=parca.filter(p=>(p.o-=dt)>0);
 for(const p of parca){p.vy+=18*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;g.fillStyle=p.r;g.fillRect(p.x*S+ox-3,p.y*S+oy-3,6,6)}
 // Diğer çevrimiçi oyuncular: yumuşatılmış konum, bakış yönü, kazma animasyonu.
 const rp=window.online&&window.online.players;
 if(rp)for(const id in rp){
  const p=rp[id];if(!p||typeof p.x!=="number")continue;
  const wx=typeof p.rx==="number"?p.rx:p.x,wy=typeof p.ry==="number"?p.ry:p.y;
  const rsx=(wx*S+ox)*zoom,rsy=(wy*S+oy)*zoom;
  if(rsx<-90||rsy<-90||rsx>sw+90||rsy>sh+90){drawOffscreenTag(p.name,rsx,rsy,sw,sh);continue}
  const timg=(typeof p.tool==="number"&&p.tool>=0)?toolInfo(p.tool).image:aletler[0][3];
  g.save();g.translate(wx*S+ox,wy*S+oy);g.scale(p.yon===-1?-1:1,1);
  g.drawImage(man,-24,-26,48,48);
  g.translate(16,6);if(p.dig)g.rotate(Math.sin(performance.now()/1000*18)*.8);
  g.drawImage(timg,-10,-22,32,32);g.restore();
  drawNameTag(p.name||"Player",rsx,rsy-26*zoom-14);
 }
 g.save();g.translate(px*S+ox,py*S+oy);g.scale(yon,1);
 g.drawImage(man,-24,-26,48,48);
 g.translate(16,6);if(fare.on&&yakin)g.rotate(Math.sin(sallan*18)*.8);
 g.drawImage(a[3],-10,-22,32,32);g.restore();
 const ad=window.online?.username;
 if(ad)drawNameTag(ad,(px*S+ox)*zoom,(py*S+oy)*zoom-26*zoom-14);
 // Kırılan yerde yükselen "1!"
 yazi=yazi.filter(z=>(z.o-=dt)>0);
 g.font="28px 'Pixelify Sans',monospace";g.textAlign="center";g.lineWidth=5;g.strokeStyle="#000";g.fillStyle="#fff";
 for(const z of yazi){z.y-=1.2*dt;g.globalAlpha=Math.min(1,z.o*2);const X=z.x*S+ox,Y=z.y*S+oy,label=(z.n||1)+"!";g.strokeText(label,X-10,Y);g.fillText(label,X-10,Y);g.drawImage(cim,X+6,Y-20,20,20)}
 g.globalAlpha=1;
 if(window.online){window.online.dig=!!(fare.on&&yakin);window.online.yon=yon}
 say.textContent=para().toLocaleString("en-US");
 requestAnimationFrame(dongu);
}
requestAnimationFrame(t=>{son=t;dongu(t)});
