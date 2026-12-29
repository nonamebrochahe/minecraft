// Supabase online katmanı: anonim giriş, otomatik kullanıcı adı, bulut kayıt.
// Not: Supabase ayarları js/config.js içinde. Boşsa oyun çevrimdışı devam eder.
(function(){
 const NAME_KEY="trillionUsername";
 const ADJ=["Green","Blue","Red","Fast","Lucky","Crazy","Tiny","Mega","Dark","Sunny","Wild","Brave","Silent","Happy","Cool","Swift","Golden","Silver","Snowy","Neon"];
 const ANIMAL=["Crab","Fox","Owl","Bear","Wolf","Cat","Dog","Frog","Duck","Bee","Panda","Tiger","Shark","Mole","Sloth","Otter","Hawk","Lynx","Koala","Rabbit"];
 const makeName=()=>ADJ[Math.floor(Math.random()*ADJ.length)]+ANIMAL[Math.floor(Math.random()*ANIMAL.length)]+(10+Math.floor(Math.random()*90));
 function storedName(){
  let n="";
  try{n=localStorage.getItem(NAME_KEY)||""}catch(e){}
  if(!n){n=makeName();try{localStorage.setItem(NAME_KEY,n)}catch(e){}}
  return n;
 }

 const online={enabled:false,username:storedName(),userId:null,ready:null};
 window.online=online;

 const url=(window.SUPABASE_URL||"").trim();
 const key=(window.SUPABASE_ANON_KEY||"").trim();
 if(!url||!key||!window.supabase||typeof window.supabase.createClient!=="function"){
  online.ready=Promise.resolve(online);
  return;
 }
 const client=window.supabase.createClient(url,key);
 online.client=client;

 let saveTimer=0,lastSaved="";
 function snapshot(){
  return {k:[...kirik.keys()],x:px,y:py,kutu,inventory};
 }
 async function pushSave(){
  if(!online.enabled)return;
  const snap=snapshot(),json=JSON.stringify(snap);
  if(json===lastSaved)return; // değişiklik yoksa boşuna yazma
  try{
   const r=await client.from("saves").upsert({user_id:online.userId,state:snap,updated_at:new Date().toISOString()},{onConflict:"user_id"});
   if(!r.error)lastSaved=json;
  }catch(e){}
 }
 online.save=function(){
  if(!online.enabled)return;
  clearTimeout(saveTimer);
  saveTimer=setTimeout(pushSave,1200);
 };
 addEventListener("pagehide",()=>{if(online.enabled)pushSave()});
 addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"&&online.enabled)pushSave()});

 // Buluttan gelen kaydı çalışan oyuna uygular.
 function applyState(s){
  if(!s||typeof s!=="object"||!Array.isArray(s.k))return false;
  kirik=new Map(s.k.map(k=>[k,0]));
  if(typeof s.x==="number")px=s.x;
  if(typeof s.y==="number")py=s.y;
  if(s.kutu&&typeof s.kutu==="object")kutu=s.kutu;
  if(s.inventory&&s.inventory.counts)inventory=s.inventory;
  vy=0;yerde=false;kx=null;ky=0;zoom=1;mapCam=null;drag=null;selected=inventory.equipped;
  try{
   localStorage.setItem("dunya",JSON.stringify({k:s.k,x:px,y:py}));
   localStorage.setItem("kutu",JSON.stringify(kutu));
   localStorage.setItem("toolInventory",JSON.stringify(inventory));
  }catch(e){}
  if(typeof renderInventory==="function")renderInventory();
  if(typeof updatePrice==="function")updatePrice();
  return true;
 }

 async function init(){
  const sess=await client.auth.getSession();
  let user=sess.data&&sess.data.session?sess.data.session.user:null;
  if(!user){
   const res=await client.auth.signInAnonymously();
   if(res.error)throw res.error;
   user=res.data&&res.data.user?res.data.user:(res.data&&res.data.session?res.data.session.user:null);
  }
  if(!user){
   const again=await client.auth.getSession();
   user=again.data&&again.data.session?again.data.session.user:null;
  }
  if(!user)throw new Error("Kullanıcı oturumu açılamadı");
  online.userId=user.id;

  // Profil (kullanıcı adı). Trigger oluşturmuş olmalı; yoksa burada oluşturulur.
  let prof=null;
  const p=await client.from("profiles").select("username").eq("id",user.id).maybeSingle();
  if(p.error)throw p.error;
  prof=p.data;
  if(!prof){
   const name=makeName();
   const ins=await client.from("profiles").insert({id:user.id,username:name}).select("username").single();
   if(ins.error){
    const again=await client.from("profiles").select("username").eq("id",user.id).maybeSingle();
    if(again.data)prof=again.data;else throw ins.error;
   }else prof=ins.data;
  }
  online.username=prof.username;
  try{localStorage.setItem(NAME_KEY,online.username)}catch(e){}

  // Bulut kaydını yükle; yoksa mevcut yerel kaydı yükle.
  const {data:saveData,error:saveErr}=await client.from("saves").select("state").eq("user_id",user.id).maybeSingle();
  if(saveErr)throw saveErr;
  online.enabled=true;
  if(saveData&&saveData.state){applyState(saveData.state);lastSaved=JSON.stringify(snapshot());}
  else await pushSave();
 }

 online.ready=init().catch(err=>{
  online.enabled=false;
  console.warn("Supabase online başlatılamadı, çevrimdışı devam:",err&&err.message?err.message:err);
  return online;
 });
})();
