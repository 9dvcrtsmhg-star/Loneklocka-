const $=id=>document.getElementById(id),defaults={travelLimit:6,otRate:56.59,futureAuto:false,gsSelected:false,lockDelay:30,saflo:false,atkPct:0,holidayPct:0,atkTravel:false,holidayTravel:false,base:0,premium:0,shift:0,ob1:0,ob2:0,ob3:0,obstart:'18:00',obend:'06:00',tax:0,free:0,taxcar:0,unitrate:0,goal:0,share:0,amstart:'08:00',amend:'17:00',pmstart:'14:00',pmend:'22:00',breakmins:30,futuremiles:0,futurecar:false,futureunits:0,days:{},segments:[],breaks:[],active:null,paused:null};const num=v=>Math.max(0,Number(v)||0),kr=(v,d=0)=>v.toLocaleString('sv-SE',{minimumFractionDigits:d,maximumFractionDigits:d})+' kr',h=ms=>ms/3600000,fmt=ms=>Math.floor(h(ms))+'h '+Math.floor(ms/60000%60)+'m',timer=ms=>[Math.floor(h(ms)),Math.floor(ms/60000%60),Math.floor(ms/1000%60)].map(v=>String(v).padStart(2,'0')).join(':'),base=()=>s.base*(1+s.shift/100)+s.premium,net=v=>v*(1-s.tax/100),line=(a,b)=>`<div class="line"><span>${a}</span><strong>${b}</strong></div>`,tile=(a,b)=>`<div class="tile"><div class="sub">${a}</div><div class="value">${b}</div></div>`;
const df=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Stockholm',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}),parts=t=>Object.fromEntries(df.formatToParts(new Date(t)).map(x=>[x.type,x.value])),dk=t=>{let p=parts(t);return p.year+'-'+p.month+'-'+p.day},next=d=>new Date(Date.parse(d+'T12:00Z')+86400000).toISOString().slice(0,10);const memo=new Map();function stamp(d,time){let key=d+time;if(memo.has(key))return memo.get(key);let w=Date.parse(d+'T'+time+':00Z'),t=w;if(!Number.isFinite(t))return NaN;for(let i=0;i<3;i++){let p=parts(t);t+=w-Date.parse(p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute+':00Z')}memo.set(key,t);return t}const mins=t=>{let a=t.split(':').map(Number);return a[0]*60+a[1]};function weekdayob(m){let a=mins(s.obstart),b=mins(s.obend);return a>b?m>=a||m<b:m>=a&&m<b}function easter(y){let a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),v=h+l-7*m+114;return Date.UTC(y,Math.floor(v/31)-1,v%31+1)}function holiday(d){let md=d.slice(5),t=Date.parse(d+'T00:00Z'),day=new Date(t).getUTCDay();return ['01-01','01-06','05-01','06-06','12-25','12-26'].includes(md)||[-2,0,1,39,49].some(n=>t===easter(+d.slice(0,4))+n*86400000)||day===6&&((md>='06-20'&&md<='06-26')||(md>='10-31'&&md<='11-06'))}function type(t,high,editDay){let p=parts(t),d=dk(t),day=new Date(d+'T12:00Z').getUTCDay();return day===0||holiday(d)||(editDay===d?high:s.days[d]?.high)?3:day===6?2:weekdayob(+p.hour*60+ +p.minute)?1:0}function calc(segs,prefix,high,editDay){let r={ms:0,obms:0,ob:0,gross:0};for(let [a,end] of segs){if(prefix&& !dk(a).startsWith(prefix)&&!dk(end).startsWith(prefix)&& (dk(a).slice(0,prefix.length)>prefix||dk(end).slice(0,prefix.length)<prefix))continue;while(a<end){let d=dk(a),b=Math.min(end,stamp(next(d),'00:00'),...[stamp(d,s.obstart),stamp(d,s.obend)].filter(x=>x>a));if(!(b>a))b=Math.min(end,a+60000);if(d.startsWith(prefix)){let ms=b-a,k=type(a,high,editDay),o=k?s['ob'+k]:0;r.ms+=ms;if(k)r.obms+=ms;r.ob+=h(ms)*o;r.gross+=h(ms)*(base()+o)}a=b}}return r}const gsTerms={obstart:'17:00',obend:'06:30',ob1:45.08,ob2:71.02,ob3:106.48,free:25,taxcar:0.5,unitrate:10.80,atkPct:3.92,holidayPct:13,travelLimit:6,otRate:56.59};
function travelUnits(miles,limit){return Math.max(0,Math.ceil((Math.round(num(miles)*1000)-Math.round(limit*1000))/1000))}
function futureUnits(){return s.futureAuto?travelUnits(s.futuremiles,s.travelLimit):s.futureunits}
function extraRates(v){return v.rates??{free:s.free,taxcar:s.taxcar,unitrate:s.unitrate}}
function paidHoursOn(d,list){
 const start=stamp(d,'00:00'),end=stamp(next(d),'00:00'),now=Date.now();
 return h(list.reduce((ms,p)=>ms+paid(p,now).reduce((n,[x,y])=>n+Math.max(0,Math.min(end,y)-Math.max(start,x)),0),0))
}
// Approved hours belong to a date. Never let a later shift revive unused hours.
function reconcileOvertime(state){
 for(const [date,day] of Object.entries(state.days)){
  if(day.ot>0)day.ot=Math.min(day.ot,paidHoursOn(date,state.shifts))
 }
}
function extras(prefix){
 let r={free:0,car:0,travel:0,ot:0};
 for(let [d,v] of Object.entries(s.days)){
 if(!d.startsWith(prefix))continue;
 const rates=extraRates(v);
 if(v.car){r.free+=num(v.miles)*rates.free;r.car+=num(v.miles)*rates.taxcar}
 r.travel+=num(v.units)*rates.unitrate;
 if(v.ot)r.ot+=Math.min(num(v.ot),paidHoursOn(d,s.shifts))*s.otRate
 }
 return r
}
const key='loneklocka-v3',old='loneklocka-v1',previous=key+'-undo';
const sv=x=>x.toLocaleString('sv-SE',{maximumFractionDigits:2}),time=t=>parts(t).hour+':'+parts(t).minute;
const blank=()=>({...structuredClone(defaults),shifts:[],leave:[],vacations:{},reports:{},slips:{},version:3});
let s=blank(),raw=null,locked=false;
function check(ok,msg='Kontrollera uppgifterna.'){if(!ok)throw Error(msg)}
const clockOK=x=>typeof x==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x);
const dateOK=d=>/^20\d\d-\d\d-\d\d$/.test(d)&&dk(stamp(d,'12:00'))===d;
function validVacation(a){
 return Array.isArray(a)&&a.length===3&&a.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=999)&&a[2]<=a[0]+a[1]
}
function timeReport(m,r){
 check(/^20\d\d-(0[1-9]|1[0-2])$/.test(m)&&typeof r.until==='string'&&r.until.length===16&&r.until.startsWith(m+'-')&&r.until[10]==='T'&&dateOK(r.until.slice(0,10))&&clockOK(r.until.slice(11)));
 const {workMinutes,obMinutes,until}=r;
 check(Number.isInteger(workMinutes)&&Number.isInteger(obMinutes)&&obMinutes>=0&&workMinutes>=obMinutes&&workMinutes<=745*60);
 return {workMinutes,obMinutes,until}
}
function reportCut(r){return stamp(r.until.slice(0,10),r.until.slice(11))}
function monthWork(seg,m){
 const r=s.reports[m];
 if(!r)return calc(seg,m);
 const cut=reportCut(r),v=calc(seg.filter(([,b])=>b>cut).map(([a,b])=>[Math.max(a,cut),b]),m);
 v.ms+=r.workMinutes*60000;v.obms+=r.obMinutes*60000;
 const ob=r.obMinutes/60*s.ob1;
 v.ob+=ob;v.gross+=r.workMinutes/60*base()+ob;return v
}
function migrate(v){
 check(v&&Array.isArray(v.segments)&&Array.isArray(v.breaks)&&v.days&&typeof v.days==='object');
 let z=blank();
 for(const [m,r] of Object.entries(v.reports??{}))z.reports[m]=timeReport(m,r);
 for(const r of v.leave??[]){
  check(typeof r.a==='string'&&typeof r.b==='string'&&dateOK(r.a)&&dateOK(r.b)&&r.a<=r.b&&r.a>(z.leave.at(-1)?.b||'')&&Number.isInteger(r.days)&&r.days>0&&r.days<=1+(Date.parse(r.b)-Date.parse(r.a))/86400000&&typeof r.used==='boolean');
  z.leave.push({a:r.a,b:r.b,days:r.days,used:r.used})
 }
 for(const [year,days] of Object.entries(v.vacations??{})){
  check(/^20[0-9]{2}$/.test(year)&&validVacation(days));
  z.vacations[year]=days
 }
 for(let [m,r] of Object.entries(v.slips??{})){
 check(/^20[0-9]{2}-(0[1-9]|1[0-2])$/.test(m)&&Number.isFinite(r.gross));
 for(let val of Object.values(r))check(Number.isFinite(val)&&val>=0);
 z.slips[m]=r
 }
 for(let [k,x] of Object.entries(defaults)){
 if(typeof x==='object')continue;
 let a=v[k]??x;
 check(typeof a===typeof x&&(typeof a==='number'?Number.isFinite(a)&&a>=0:typeof a==='string'?clockOK(a):true));
 z[k]=a
 }
 if(![1,5,30,120,720].includes(z.lockDelay))z.lockDelay=30;
 check(z.tax<=100&&z.share<=100);
 for(let [d,e] of Object.entries(v.days)){
 check(dateOK(d)&&e&&typeof e==='object');z.days[d]={miles:num(e.miles),units:num(e.units),car:e.car===true,auto:e.auto===true,ot:num(e.ot),high:e.high===true};
 if(e.rates){const {free,taxcar,unitrate}=e.rates;check([free,taxcar,unitrate].every(n=>Number.isFinite(n)&&n>=0));z.days[d].rates={free,taxcar,unitrate}}
 }
 if(v.version===3){check(Array.isArray(v.shifts));z.shifts=v.shifts}
 else{
 check(!v.version);
 let list=[...v.segments.map(([a,b])=>({a,b})),...v.breaks.map(([a,b])=>({a,b,rest:true}))];
 if(v.active!=null)list.push({a:v.active,b:null});
 if(v.paused!=null)list.push({a:v.paused,b:null,rest:true});
 for(let r of list.sort((a,b)=>a.a-b.a)){
 let p=z.shifts.at(-1);
 if(!p||p.b!==r.a||(!r.rest&&p.rest.at(-1)?.[1]!==r.a)){p={a:r.a,b:r.b,rest:[]};z.shifts.push(p)}
 p.b=r.b;if(r.rest)p.rest.push([r.a,r.b])
 }
 }
 let end=0;
 for(let p of z.shifts.sort((a,b)=>a.a-b.a)){
 check(Number.isSafeInteger(p.a)&&p.a>=946684800000&&p.a>=end&&p.a<=Date.now()&&Array.isArray(p.rest));
 check(p.b===null||Number.isSafeInteger(p.b)&&p.b>=p.a&&p.b<=Date.now());
 end=p.b??Infinity;let t=p.a;
 for(let [x,y] of p.rest){check(Number.isSafeInteger(x)&&x>=t&&(y===null||Number.isSafeInteger(y)&&y>=x)&&(y??Infinity)<=end);t=y??Infinity}
 }
 reconcileOvertime(z);return z
}
function notice(msg){$('alert').hidden=false;$('alert').textContent=msg}
function live(){return s.shifts.find(p=>p.b===null)}
function paid(p,n){
 let a=p.a,out=[];
 for(let [x,y] of p.rest){if(x>a)out.push([a,x]);a=y??n}
 if((p.b??n)>a)out.push([a,p.b??n]);return out
}
function rebuild(){
 let p=live(),r=p?.rest.at(-1);
 s.paused=r?.[1]===null?r[0]:null;s.active=p&&s.paused===null?(r?.[1]??p.a):null;
 s.segments=s.shifts.flatMap(p=>paid(p,p.b??p.a));s.breaks=s.shifts.flatMap(p=>p.rest.filter(r=>r[1]!==null))
}
function data(){return JSON.stringify({...s,active:null,paused:null,segments:[],breaks:[]})}
function download(name,body,type){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
const original='lk-private-4',second=original+'-second',preferred=original+'-selected';
let vault=original;
const encode=new TextEncoder(),decode=new TextDecoder();
let secret,salt,packet,undoValue,archive=null,pending=Promise.resolve(),busy=0,opened=false;
const bytes=n=>crypto.getRandomValues(new Uint8Array(n));
function b64(arr){let out='';for(let i=0;i<arr.length;i+=8192)out+=String.fromCharCode(...arr.subarray(i,i+8192));return btoa(out)}
const un64=str=>Uint8Array.from(atob(str),ch=>ch.charCodeAt(0));
async function derive(pass,salt){
 const k=await crypto.subtle.importKey('raw',encode.encode(pass),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function seal(value){
 const iv=bytes(12),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},secret,encode.encode(JSON.stringify(value)));
 return JSON.stringify({lk:4,phone:vault===mobile?phoneId:undefined,salt:b64(salt),iv:b64(iv),cipher:b64(new Uint8Array(cipher))})
}
async function readPacket(p,k){
 check(p.lk===4);
 return JSON.parse(decode.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(p.iv)},k,un64(p.cipher))))
}
function commit(value){
 check(localStorage.getItem(vault)===packet,'En annan flik har sparat. Öppna appen igen.');
 localStorage.setItem(vault,value);packet=value
}
function save(){
 rebuild();
 try{
 check(!locked&&localStorage.getItem(vault)===packet,'Öppna appen igen innan du sparar.');
 const value=data();if(value===raw)return true;
 const state={current:value,undo:raw,archive};undoValue=raw;raw=value;busy++;
 $('storage').textContent='Sparar…';
 pending=pending.then(async()=>{
 if(locked)return;
 commit(await seal(state));
 $('storage').textContent='Sparat och krypterat på den här enheten.'
 }).catch(()=>{locked=true;notice('Kunde inte spara. Kontrollera ledigt utrymme och andra flikar. Senaste ändringen är osparad.');alert($('alert').textContent)}).finally(()=>busy--);
 return true
 }catch(e){notice(e.message);s=migrate(JSON.parse(raw));rebuild();return false}
}
const mobile='lk-private-4-phone',waiting=mobile+'-setup';
let phoneId=null;
function phoneUI(){
 const active=localStorage.getItem(mobile)!==null,setup=!!localStorage.getItem(waiting);
 $('phone').textContent=active?'Logga in med telefonen':setup?'Bekräfta med telefonen':'Skapa telefonprofil';
 $('phoneInfo').textContent=active?'Använd din sparade nyckel med Face ID eller mobilkod.':setup?'Bekräfta nyckeln för att öppna en ny tom profil.':'Godkänn med Face ID eller mobilkod. Du får en tom profil på den här enheten. Tidigare profiler finns kvar.';
 $('retryKey').hidden=active||!setup;
 $('phoneCopy').hidden=!active;
}
function phoneBusy(on){
 for(const id of ['phone','retryKey','phoneCopy','enter','switchProfile','saveLocked'])$(id).disabled=on
}
function phoneChallenge(){return bytes(32)}
async function phoneKey(id,input){
 const cred=await navigator.credentials.get({publicKey:{
  challenge:phoneChallenge(),timeout:90000,userVerification:'required',
  allowCredentials:[{type:'public-key',id:un64(id)}],extensions:{prf:{eval:{first:input}}}
 }});
 check(cred&&b64(new Uint8Array(cred.rawId))===id);
 const output=cred.getClientExtensionResults().prf?.results?.first;
 if(!output||output.byteLength!==32)throw Error('prf');
 return crypto.subtle.importKey('raw',output,'AES-GCM',false,['encrypt','decrypt'])
}
$('retryKey').onclick=()=>{
 if(!localStorage.getItem(mobile)&&confirm('Avbryt den ofärdiga registreringen? Ingen sparad profil tas bort.')){
 localStorage.removeItem(waiting);phoneUI()
 }
};
$('phoneCopy').onclick=()=>{
 const box=localStorage.getItem(mobile);if(box)download('Loneklocka-telefon-'+dk(Date.now())+'.json',box,'application/json')
};
$('phone').onclick=async()=>{
 if(opened||$('phone').disabled)return;
 phoneBusy(true);$('phoneStatus').textContent='';
 const prior=vault,before=packet;
 try{
 if(!window.PublicKeyCredential||!navigator.credentials||!window.isSecureContext)throw Error('prf');
 const saved=localStorage.getItem(mobile),setup=localStorage.getItem(waiting);
 if(saved===null&&!setup){
 const id=bytes(32),label='Löneklocka '+Array.from(id.slice(0,4),b=>b.toString(16).padStart(2,'0')).join('');
 const created=await navigator.credentials.create({publicKey:{
  challenge:phoneChallenge(),rp:{name:'Löneklocka LIVE'},user:{id,name:label,displayName:label},
  pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
  authenticatorSelection:{authenticatorAttachment:'platform',residentKey:'required',userVerification:'required'},
  timeout:90000,attestation:'none',extensions:{prf:{}}
 }});
 check(created&&created.rawId.byteLength>0);
 if(created.getClientExtensionResults().prf?.enabled===false)throw Error('prf');
 check(!localStorage.getItem(mobile)&&!localStorage.getItem(waiting));
 localStorage.setItem(waiting,JSON.stringify({phone:b64(new Uint8Array(created.rawId)),salt:b64(bytes(32))}));
 phoneUI();return
 }
 const meta=JSON.parse(saved??setup),input=un64(meta.salt);
 check(input.length===32&&typeof meta.phone==='string');
 const k=await phoneKey(meta.phone,input);
 check(localStorage.getItem(mobile)===saved&&localStorage.getItem(waiting)===setup);
 const state=saved!==null?await readPacket(meta,k):null;
 if(saved!==null)check(state&&typeof state.current==='string');
 s=state?migrate(JSON.parse(state.current)):blank();
 vault=mobile;packet=saved;phoneId=meta.phone;secret=k;salt=input;
 undoValue=state?.undo??null;archive=state?.archive??null;
 if(saved===null){
 const box=await seal({current:data(),undo:null,archive:null});
 check((await readPacket(JSON.parse(box),secret)).current===data());
 check(localStorage.getItem(waiting)===setup);commit(box);localStorage.removeItem(waiting)
 }
 check(packet===localStorage.getItem(mobile));
 $('pass').value=$('again').value='';
 lastTouch=Date.now();raw=data();startApp();opened=true;
 $('gate').hidden=true;$('inside').hidden=false;
 if(!s.base)notice('Telefonprofilen är öppen. Fyll i dina lönevillkor under Inställningar eller importera en kopia där.')
 }catch(err){
 vault=prior;packet=before;secret=null;phoneId=null;
 $('phoneStatus').textContent=err.message==='prf'?'Den här nyckeln saknar stöd för kryptering. Prova Apples Lösenord eller använd lösenfras.':err.name==='NotAllowedError'?'Bekräftelsen avbröts eller rätt nyckel saknas. Prova igen.':'Kunde inte öppna telefonprofilen. Ladda om och kontrollera att rätt nyckel är vald.';
 phoneUI()
 }finally{phoneBusy(false)}
};

const sources=[key,old,previous],legacy=()=>sources.map(k=>vault===original?localStorage.getItem(k):null);
function showPasswords(){
 const type=$('showPass').checked?'text':'password';
 $('pass').type=type;$('again').type=type
}
$('showPass').onchange=showPasswords;
$('switchProfile').onclick=()=>{
 if($('enter').disabled||opened)return;
 vault=vault===original?second:original;
 $('pass').value=$('again').value=$('problem').textContent='';
 $('showPass').checked=false;showPasswords();gate()
};
$('saveLocked').onclick=()=>{
 const box=localStorage.getItem(vault);
 if(!box||opened)return;
 download('Loneklocka-'+(vault===original?'original':'ny')+'-'+dk(Date.now())+'.json',box,'application/json');
 $('problem').textContent='Kontrollera att kopian sparats i Filer. Du behöver profilens lösenfras för att läsa den.'
};
function gate(){
 phoneUI();
 packet=localStorage.getItem(vault);
 const alt=vault===second,hasSecond=!!localStorage.getItem(second);
 $('options').hidden=!packet&&!alt&&!hasSecond;
 $('setupHint').hidden=!!packet;
 $('saveLocked').hidden=!packet;
 $('profile').textContent=alt?'Ny profil':hasSecond?'Ursprunglig profil':'';
 $('switchProfile').textContent=alt?'Till ursprunglig profil':hasSecond?'Till ny profil':'Glömt lösenfrasen? Skapa ny profil';
 $('explain').textContent=alt?'Din ursprungliga profil finns kvar. Du kan byta tillbaka på låsskärmen.':'Kopian är låst med din gamla lösenfras. En ny profil börjar tom och lämnar originalet kvar.';
 $('againBox').hidden=!!packet;
 $('pass').autocomplete=packet?'current-password':'new-password';
 $('enter').textContent=packet?'Lås upp':'Skapa applås';
 $('info').textContent=packet?'Ange din lösenfras för att öppna Löneklockan.':
 (legacy().some(Boolean)?'Äldre uppgifter hittades. De flyttas till krypterad lagring på denna enhet. Stäng andra flikar först. ':'Dina uppgifter sparas krypterat på den här enheten. ')+
 'Välj minst 12 tecken. Spara lösenfrasen på ett säkert ställe. Den kan inte återställas.'
}
async function unlock(){
 if($('enter').disabled||opened)return;
 let decoded=false;
 phoneBusy(true);
 $('enter').disabled=true;$('problem').textContent='';
 try{
 const pass=$('pass').value;
 if(!pass){$('problem').textContent='Skriv din lösenfras först.';return}
 s=blank();undoValue=null;archive=null;secret=null;
 if(packet){
 const p=JSON.parse(packet);salt=un64(p.salt);secret=await derive(pass,salt);
 const state=await readPacket(p,secret);decoded=true;s=migrate(JSON.parse(state.current));undoValue=state.undo;archive=state.archive;
 check(packet===localStorage.getItem(vault))
 }else{
 if(pass.length<12||pass!==$('again').value){$('problem').textContent='Ange samma lösenfras två gånger, minst 12 tecken.';return}
 if(vault===second&&(!localStorage.getItem(original)||localStorage.getItem(second)!==null))throw Error();
 const a=legacy(),src=a[0]??a[1]??a[2];
 if(src)s=migrate(JSON.parse(src));
 undoValue=a[2];archive=a[0]&&a[1]?a[1]:null;
 salt=bytes(16);secret=await derive(pass,salt);
 const state={current:data(),undo:undoValue,archive},box=await seal(state);
 check(JSON.stringify(await readPacket(JSON.parse(box),secret))===JSON.stringify(state));
 check(JSON.stringify(a)===JSON.stringify(legacy()));
 commit(box);
 check(localStorage.getItem(vault)===box);
 sources.forEach((k,i)=>{if(a[i]!=null&&localStorage.getItem(k)===a[i])localStorage.removeItem(k)})
 }
 decoded=true;
 $('pass').value=$('again').value='';
 $('showPass').checked=false;showPasswords();
 try{localStorage.setItem(preferred,vault)}catch{}
 lastTouch=Date.now();
 raw=data();startApp();opened=true;$('gate').hidden=true;$('inside').hidden=false;
 if(!s.base)notice('Lägg in din lön och välj vid behov GS 2026 i Inställningar.');
 if(legacy().some(Boolean))notice('Äldre okrypterade uppgifter finns kvar. Stäng äldre versioner och kontrollera historiken.');
 }catch(e){$('problem').textContent=decoded?'Lösenfrasen stämmer men appen kunde inte läsa historiken. Spara en krypterad kopia och ladda om.':packet?'Kunde inte öppna. Kontrollera lösenfrasen och ladda om vid behov.':'Kunde inte flytta uppgifterna. Kontrollera lagring och andra flikar.'}
 finally{phoneBusy(false)}
}
function startApp(){
rebuild();
const all=n=>s.active===null?s.segments:[...s.segments,[s.active,n]];

let current=dk(Date.now()),tripDate=current,calendarMode=false,focusStart=null;
$('scopeToggle').onclick=()=>{calendarMode=!calendarMode;render()};
function clockView(n,d,seg){
 const last=s.shifts.at(-1);
 const candidate=last&&(last.b===null||(dk(last.b)===d&&dk(last.a)!==d))?last:null;
 if(focusStart!==(candidate?.a??null)||current!==d)calendarMode=false;
 focusStart=candidate?.a??null;
 const p=calendarMode?null:candidate;
 const day=p?dk(p.a):d;
 if(day!==tripDate){tripDate=day;loadDay()}
 $('scopeToggle').hidden=!candidate;
 $('scopeToggle').textContent=p?'Visa kalenderdagen':candidate?.b===null?'Visa hela passet':'Visa senaste passet';
 $('tripDate').textContent='Färdsträcka i mil · '+day;
 $('payLabel').textContent=p?'Passlön före skatt · inkl. tillägg för '+day:'Intjänad lön idag · före skatt';
 $('durationLabel').textContent=p?'Betald tid · '+day+' kl. '+time(p.a)+(p.b===null?' – nu':' – '+time(p.b)):'Betald arbetstid idag';
 const work=p?paid(p,n):seg;
 const rest=p?p.rest.map(([a,b])=>[a,b??n]):s.paused===null?s.breaks:[...s.breaks,[s.paused,n]];
 const prefix=p?'':d;
 return {t:calc(work,prefix),e:extras(day),restMs:calc(rest,prefix).ms,ended:p?.b!=null}
}
function trip(edit=false){
 const [m,c,u,a]=edit?['em','ec','eu','eAuto']:['miles','car','units','autoTrip'];
 const d=edit?allowanceDay:tripDate,prior=s.days[d]||{};
 const miles=num($(m).value),auto=$(a).checked;
 if(auto)$(u).value=travelUnits(miles,s.travelLimit);
 $(u).readOnly=auto;
 const v={...prior,miles,auto,units:num($(u).value),car:$(c).checked};
 if(edit){v.ot=num($('otHours').value);v.high=$('highDay').checked}
 if(edit&&$('refreshRates').checked)delete v.rates;
 const rates=extraRates(v);
 $(edit?'eHint':'tripHint').textContent=(auto?'Över '+sv(s.travelLimit)+' mil · ':'Manuellt · ')+sv(v.units)+' × '+kr(rates.unitrate,2)+' = '+kr(v.units*rates.unitrate,2)+(v.rates?' · sparade resebelopp':'');
 return v
}
function showTrip(d,edit=false){
 const [m,c,u,a]=edit?['em','ec','eu','eAuto']:['miles','car','units','autoTrip'];
 const v=s.days[d]||{miles:s.futuremiles,car:false,units:0};
 $(m).value=v.miles;$(c).checked=v.car;$(u).value=v.units;$(a).checked=!!v.auto;$(u).readOnly=!!v.auto;
 if(edit){
 $('otHours').value=v.ot||0;$('highDay').checked=!!v.high;
 $('refreshRates').checked=false;$('refreshRow').hidden=!v.rates
 }
 $(edit?'eHint':'tripHint').textContent=v.auto?'Automatisk färdtid · '+sv(v.units)+' enheter sparade':'Ange enheter själv eller välj automatisk färdtid.';
}
function loadDay(){showTrip(tripDate)}
function setDay(){s.days[tripDate]=trip();save();render()}
loadDay();
$('autoTrip').onchange=setDay;
$('miles').oninput=()=>trip();
$('useGS').onclick=()=>{
 if(!confirm('Använd GS 2026? OB och uppskattningar för registrerade pass räknas om. Lönebesked, grundlön, premie, skift, skatt och sparade resor behålls.'))return;
 for(let v of Object.values(s.days))if(!v.rates)v.rates={...extraRates(v)};
 Object.assign(s,gsTerms);s.gsSelected=true;
 if(save()){
 for(const k of Object.keys(gsTerms))bind(k);
 loadDay();render();$('gsInfo').textContent='GS-värden inlagda. Du kan ändra varje belopp nedan.'
 }
};
$('histmonth').value=current.slice(0,7);function fields(id,arr){$(id).innerHTML=arr.map(([k,label,t])=>t==='checkbox'?`<label><input id="${k}" type="checkbox"> ${label}</label>`:`<label for="${k}">${label}</label><input id="${k}" type="${t||'number'}" step="${t==='time'?60:'any'}">`).join('');for(let [k] of arr)bind(k)}function bind(k){let el=$(k);if(el.type==='checkbox')el.checked=s[k];else el.value=k==='tax'?s[k].toFixed(2):s[k];el.onchange=()=>{if(el.type==='number'&&(!el.value||+el.value<0)){el.value=s[k];return}s[k]=el.type==='checkbox'?el.checked:el.type==='time'?(el.value||defaults[k]):num(el.value);if(['tax','share','atkPct','holidayPct'].includes(k))s[k]=Math.min(100,s[k]);if(el.type!=='checkbox')el.value=s[k];save();render()}}fields('settingsfields',[['base','Grundlön kr/h'],['premium','Premie kr/h'],['shift','Skifttillägg på grundlön (%)'],['obstart','OB börjar','time'],['obend','OB slutar','time'],['ob1','Vardags-OB kr/h'],['ob2','Lördags-OB kr/h'],['ob3','Söndags-OB kr/h'],['free','Skattefri bilersättning kr/mil'],['taxcar','Skattepliktig bilersättning kr/mil'],['unitrate','Färdtidsersättning kr/enhet'],['travelLimit','Färdtid efter antal mil per dag'],['otRate','Övertidstillägg kr/h'],['tax','Preliminär skatt (%)']]);fields('forecastfields',[['share','Andel eftermiddagsskift (%)'],['amstart','Förmiddag börjar','time'],['amend','Förmiddag slutar','time'],['pmstart','Eftermiddag börjar','time'],['pmend','Eftermiddag slutar','time'],['breakmins','Genomsnittlig rast (min)'],['futuremiles','Mil per framtida arbetsdag'],['futurecar','Räkna med bilersättning','checkbox'],['futureAuto','Beräkna färdtid från framtida mil utanför arbetstid','checkbox'],['futureunits','Manuella enheter per dag när automatiken är av']]);fields('benefitFields',[['atkPct','Arbetstidskonto (%)'],['holidayPct','Semesterlön (%)'],['atkTravel','Ta med färdtid för ATK','checkbox'],['holidayTravel','Ta med färdtid för semesterlön','checkbox']]);bind('goal');for(let k of ['miles','car','units'])$(k).onchange=setDay;for(let [k,v] of [['minusmile',-1],['plusmile',1]])$(k).onclick=()=>{$('miles').value=num(num($('miles').value)+v);setDay()};for(let [k,v] of [['less',-10],['more',10]])$(k).onclick=()=>{s.goal=num(s.goal+v);$('goal').value=s.goal;save();render()};const mainButtons=[...document.querySelectorAll('[data-tab]')];
const subButtons=[...document.querySelectorAll('[data-view]')];
function toTop(){
 window.scrollTo(0,0);
}
for(const button of mainButtons)button.onclick=()=>{
 const id=button.dataset.tab;
 for(const item of mainButtons){
  $(item.dataset.tab).hidden=item!==button;
  if(item===button)item.setAttribute('aria-current','page');
  else item.removeAttribute('aria-current')
 }
 $('pageName').textContent=id==='today'?'Löneklocka':button.textContent;
 render();toTop()
};
for(const button of subButtons)button.onclick=()=>{
 for(const item of subButtons){
  if(item.parentElement!==button.parentElement)continue;
  $(item.dataset.view).hidden=item!==button;
  item.setAttribute('aria-pressed',String(item===button))
 }
 $('annual').hidden=!$('history').hidden;
 render();toTop()
};
function shiftInfo(a,b){let start=mins(a),end=mins(b);if(end<start)end+=1440;let duration=end-start,ob=0;for(let m=start;m<end;m++)if(weekdayob(m%1440))ob++;let paid=Math.max(0,duration-s.breakmins)/60;return {paid,ob:duration?paid*ob/duration:0}}
function earnedView(n,d,seg,mo,mg,me){
 const monday=new Date(d+'T12:00Z');
 monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7);
 const start=monday.toISOString().slice(0,10),cut=stamp(start,'00:00');
 const recent=seg.filter(([a,b])=>b>cut&&a<n).map(([a,b])=>[Math.max(a,cut),Math.min(n,b)]);
 const w=calc(recent,''),today=calc(recent,d),m=d.slice(0,7);
 let free=0,overlap=false;
 for(let date=start;date<=d;date=next(date)){
  const e=extras(date),extra=e.travel+e.car+e.ot;
  w.gross+=extra;free+=e.free;
  if(date===d){today.gross+=extra;today.free=e.free}
  const r=s.reports[date.slice(0,7)];
  if(r&&reportCut(r)>cut)overlap=true
 }
 function row(i,ms,gross,add){
  $('span'+i).textContent=fmt(ms);
  $('before'+i).textContent=kr(gross);
  $('after'+i).textContent=kr(net(gross)+add)
 }
 row(0,today.ms,today.gross,today.free);row(1,w.ms,w.gross,free);row(2,mo.ms,mg,me.free);
 const r=s.reports[m];
 $('earnedNote').textContent='Beräknat netto inkl. ersättningar. Veckan börjar måndag. '+
 (r?'Epiforest ingår i '+months[+m.slice(5)-1].toLowerCase()+' till '+r.until.replace('T',' kl. ')+' ('+fmt(r.workMinutes*60000)+').':'Månaden visar bara registrerade pass. Ingen Epiforest-rapport inläst.')+
 (overlap?' Dag och vecka visar bara registrerade pass.':'')
}
function render(){let n=Date.now(),d=dk(n),m=d.slice(0,7),seg=all(n),{t,e,restMs,ended}=clockView(n,d,seg),mo=monthWork(seg,m),me=extras(m),k=type(n),running=s.active!==null,paused=s.paused!==null;if(d!==current){if(vacationYear(d)!==vacationYear(current))setupVacation(d);if(d.slice(0,4)!==current.slice(0,4))$('yselect').innerHTML='<option>'+d.slice(0,4)+'</option>'+$('yselect').innerHTML;current=d;$('histmonth').value=m}$('date').textContent=new Date(n).toLocaleDateString('sv-SE',{timeZone:'Europe/Stockholm',weekday:'long',day:'numeric',month:'long'});$('wall').textContent=new Date(n).toLocaleTimeString('sv-SE',{timeZone:'Europe/Stockholm'});$('status').textContent=running?'● ARBETAR LIVE':paused?'Ⅱ RAST':ended?'✓ AVSLUTAT PASS':'○ EJ INSTÄMPLAD';$('gross').textContent=kr(t.gross+e.car+e.travel+e.ot,2);$('net').textContent=kr(net(t.gross+e.car+e.travel+e.ot)+e.free,2);const ongoing=live(),recent=s.shifts.at(-1);
 showPair(n);
 $('reopenShift').hidden=!!ongoing||!recent||recent.b>n||n-recent.b>86400000;
 $('timer').textContent=timer(ongoing?n-ongoing.a:t.ms);
 $('paidClock').hidden=!ongoing;
 if(ongoing){
 $('durationLabel').textContent='Tid sedan instämpling · '+dk(ongoing.a)+' kl. '+time(ongoing.a);
 $('paidClock').textContent=(calendarMode?'Betalt idag ':'Betalt i passet ')+timer(t.ms)+' · Rast '+Math.floor(restMs/60000)+' min';
 }
 $('rate').hidden=ended;$('rate').textContent=kr(base()+(k?s['ob'+k]:0),2)+'/h · '+(k?'OB-period':'Ordinarie lön');$('start').hidden=running||paused;$('pause').hidden=$('stop').hidden=!running&&!paused;$('start').disabled=running||paused;$('stop').disabled=!running&&!paused;$('pause').disabled=!running&&!paused;$('pause').textContent=paused?'▶ Avsluta rast':'＋ Lägg in rast';$('tiles').innerHTML=tile('Ordinarie tid',fmt(t.ms-t.obms))+tile('OB-tid',fmt(t.obms))+tile('Rast',Math.floor(restMs/60000)+' min')+tile('OB-tillägg',kr(t.ob));$('extras').innerHTML=line('Skattefri bilersättning',kr(e.free))+line('Skattepliktig bilersättning',kr(e.car));$('travel').innerHTML=line('Färdtidsersättning',kr(e.travel,2))+line('Övertidstillägg',kr(e.ot,2));$('payHeading').textContent='Lön i '+months[Number(m.slice(5))%12].toLowerCase()+' '+(+m.slice(0,4)+(m.endsWith('-12')?1:0));
 $('clockBasis').textContent='Arbete '+m+' · '+(s.reports[m]?'Epiforest till '+s.reports[m].until.replace('T',' kl. ')+' + senare tid. OB i rapporten räknas som vardags-OB.':'Registrerade pass hittills.');
 let mg=mo.gross+me.car+me.travel+me.ot;earnedView(n,d,seg,mo,mg,me);$('monthdata').innerHTML='<div class="sub">Bruttolön inklusive skattepliktiga ersättningar</div><div class="value" style="font-size:34px">'+kr(mg)+'</div><div class="sub">Beräknad utbetalning</div><div class="value" style="font-size:32px;color:#32ad77">'+kr(net(mg)+me.free)+'</div>'+line('Arbetstid',fmt(mo.ms))+line('OB-tillägg',kr(mo.ob))+line('Skattefri bilersättning',kr(me.free))+line('Färdtidsersättning',kr(me.travel))+line('Beräknad skatt',kr(mg*s.tax/100));let done=h(mo.ms),remain=Math.max(0,s.goal-done),pct=s.goal?done/s.goal*100:0;$('progress').style.width=Math.min(100,pct)+'%';$('completed').textContent=sv(done)+' / '+sv(s.goal)+' h · '+Math.round(pct)+' %';$('remaining').textContent=sv(remain)+' h kvar';let am=shiftInfo(s.amstart,s.amend),pm=shiftInfo(s.pmstart,s.pmend),share=s.share/100,avg=am.paid*(1-share)+pm.paid*share,ratio=avg?(am.ob*(1-share)+pm.ob*share)/avg:0,fo=remain*ratio,days=avg?Math.ceil(remain/avg):0,fc=s.futurecar?days*s.futuremiles*s.free:0,tc=s.futurecar?days*s.futuremiles*s.taxcar:0,fg=mg+remain*base()+fo*s.ob1+tc+days*futureUnits()*s.unitrate;$('forecastdata').innerHTML='<div class="grid" style="margin-top:16px">'+tile('Beräknad bruttolön',kr(fg))+tile('Lön efter skatt',kr(net(fg)))+'</div>'+line('Beräknade OB-timmar',sv(h(mo.obms)+fo)+' h')+line('Beräknat OB-tillägg',kr(mo.ob+fo*s.ob1))+line('Skattefri bilersättning',kr(me.free+fc))+'<div style="padding-top:18px"><div class="sub">BERÄKNAD SLUTLÖN PÅ KONTOT</div><div style="font-size:36px;font-weight:780;color:#32ad77">'+kr(net(fg)+me.free+fc)+'</div></div>';$('basetotal').innerHTML=line('Total ordinarie timlön',kr(base(),2));drawBenefits(d,seg,mo.gross,me.travel,fo*s.ob1+remain*base(),days*futureUnits()*s.unitrate);
finish(n,d,m,seg,mg,mo,me,done,remain,am,pm,avg);if(!$('exactPanel').hidden)exactForecast();}
function punch(action){
 let n=Date.now(),p=live();
 if(action==='start'){if(p)return;s.shifts.push({a:n,b:null,rest:[]})}
 else if(p){
 let r=p.rest.at(-1);
 if(n<(s.paused??s.active))return notice('Kontrollera telefonens klocka.');
 if(r?.[1]===null)r[1]=n;
 if(action==='stop')p.b=n
 }save();render()
}
function showPair(n){
 const a=s.shifts.at(-2),b=s.shifts.at(-1),box=$('joinBox');
 box.hidden=!a||a.b===null||b.a<a.b||b.a-a.b>86400000||n-(b.b??n)>86400000;
 if(box.hidden){box.open=false;return}
 const gap=b.a-a.b;
 $('joinText').textContent=dk(a.a)+' kl. '+time(a.a)+' – '+dk(a.b)+' kl. '+time(a.b)+' och '+dk(b.a)+' kl. '+time(b.a)+' – '+(b.b===null?'pågår':time(b.b))+'. Sparade raster behålls.';
 $('gapText').textContent=gap?'Mellanrum '+timer(gap)+'. Hur ska tiden räknas?':'Passen ligger direkt efter varandra.';
 $('joinWork').textContent=gap?'Jag jobbade mellan passen':'Slå ihop passen';
 $('joinRest').hidden=!gap
}
function joinPair(rest){
 const a=s.shifts.at(-2),b=s.shifts.at(-1);
 showPair(Date.now());if($('joinBox').hidden)return;
 const extra=rest&&b.a>a.b?[[a.b,b.a]]:[];
 if(!confirm($('joinText').textContent+'\nSlå ihop'+(b.a>a.b?' med '+timer(b.a-a.b)+(rest?' rast':' arbete'):'')+'? '+(b.b===null?'Klockan fortsätter gå.':'Passet förblir avslutat.')))return;
 s.shifts.splice(-2,2,{a:a.a,b:b.b,rest:[...a.rest,...extra,...b.rest]});
 hideRest();$('joinBox').open=false;calendarMode=false;
 save();render()
}
$('joinWork').onclick=()=>joinPair(false);
$('joinRest').onclick=()=>joinPair(true);
$('reopenShift').onclick=()=>{
 const p=s.shifts.at(-1);
 if(!p||live()||p.b>Date.now())return;
 if(!confirm('Fortsätt passet från '+dk(p.a)+' kl. '+time(p.a)+'? All tid sedan utstämplingen '+dk(p.b)+' kl. '+time(p.b)+' räknas som arbete. Sparade raster finns kvar.'))return;
 p.b=null;calendarMode=false;save();render()
};
let restTarget=null;
function hideRest(){restTarget=null;$('quickRest').hidden=true}
for(let id of ['start','stop'])$(id).onclick=()=>{hideRest();punch(id)};
$('pause').onclick=()=>{
 if(s.paused!==null){punch('pause');return}
 if(restTarget)return hideRest();
 restTarget=live();if(!restTarget)return;
 const n=Date.now();
 $('restLength').value=30;$('restEnd').value=dk(n)+'T'+time(n);
 $('restError').textContent='';$('quickRest').hidden=false
};
for(const m of [30,45,60])$('rest'+m).onclick=()=>{$('restLength').value=m};
$('restCancel').onclick=hideRest;
$('restSave').onclick=()=>{
 try{
 const p=live(),m=Number($('restLength').value);
 check(p&&p===restTarget&&s.paused===null,'Öppna rastpanelen igen.');
 check(Number.isSafeInteger(m)&&m>0,'Ange hela minuter.');
 const b=at(...$('restEnd').value.split('T')),a=b-m*60000;
 check(a>=p.a&&b<=Date.now(),'Välj en rast inom tiden du redan varit instämplad.');
 check(!p.rest.some(([x,y])=>x<b&&y>a),'Den tiden innehåller redan en rast.');
 p.rest.push([a,b]);p.rest.sort((x,y)=>x[0]-y[0]);
 calendarMode=false;hideRest();save();render()
 }catch(err){$('restError').textContent=err.message}
};
let target,dayOnly,newShift,allowanceDay,originalEnd,initialRest=[];
function at(d,t,orig){
 check(dateOK(d)&&clockOK(t),'Ange datum och klockslag.');
 if(orig!=null&&dk(orig)===d&&time(orig)===t)return orig;
 let x=stamp(d,t);check(dk(x)===d&&time(x)===t,'Klockslaget finns inte i svensk tid.');return x
}
function row(x,y){
 let el=document.createElement('div');el.className='tile';
 el.innerHTML='<div class="grid"><label>Rast från<input type="datetime-local"></label><label>Rast till<input type="datetime-local"></label></div><div style="display:flex;gap:6px;margin-top:8px"><button>30 min</button><button>45 min</button><button>60 min</button><button>Ta bort</button></div>';
 let [a,b]=el.querySelectorAll('input');
 const local=t=>dk(t)+'T'+time(t);
 a.value=local(x);b.value=local(y);el.orig=[x,y];
 el.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{if(i===3)el.remove();else if(a.value)b.value=local(stamp(...a.value.split('T'))+[30,45,60][i]*60000);preview()});
 $('rows').append(el)
}
function loadAllowance(d){
 allowanceDay=d;showTrip(d,true);
 $('daylabel').textContent='Resor och tillägg · '+d
}
function preset(k){
 $('st').value=s[k+'start'];$('et').value=s[k+'end'];
 if($('sd').value)$('ed').value=$('et').value<=$('st').value?next($('sd').value):$('sd').value;
 preview()
}
function editor(p=null,d=current,only=false){
 target=p;dayOnly=only;newShift=!p&&!only;
 $('times').hidden=only;$('delete').hidden=!p;
 $('endShift').checked=false;
 $('endChoice').hidden=p?.b!==null;
 syncEnd();
 $('title').textContent=only?'Dagens resor':!p?'Nytt pass':p.b===null?'Ändra pågående pass':'Ändra arbetspass';

 $('rows').replaceChildren();loadAllowance(p?dk(p.a):d);
 $('sd').value=allowanceDay;
 for(let k of ['am','pm'])$(k).textContent=s[k+'start']+'–'+s[k+'end'];
 if(p){
 originalEnd=p.b??Date.now();
 $('st').value=time(p.a);$('ed').value=dk(originalEnd);$('et').value=time(originalEnd);
 for(let [x,y] of p.rest)row(x,y??originalEnd)
 }else{originalEnd=null;preset('am')}
 preview();$('edit').showModal();$('edit').scrollTop=0
}
function continueShift(){return target?.b===null&&!$('endShift').checked}
function syncEnd(){
 const keep=continueShift();
 $('endDateRow').hidden=$('endTimeRow').hidden=$('am').hidden=$('pm').hidden=keep;
 $('apply').textContent=keep?'Spara och fortsätt passet':target?.b===null?'Stämpla ut':'Spara'
}
$('endShift').onchange=()=>{syncEnd();preview()};
function draft(){
 if(dayOnly)return null;
 let a=at($('sd').value,$('st').value,target?.a),b=continueShift()?Date.now():at($('ed').value,$('et').value,originalEnd);
 check(b>a&&b<=Date.now(),'Slutet måste ligga efter starten och senast nu. Kontrollera slutdatumet.');
 check(!s.shifts.some(q=>q!==target&&a<(q.b??Infinity)&&b>q.a),'Passet överlappar ett annat arbetspass.');
 let rest=[...$('rows').children].map(el=>[...el.querySelectorAll('input')].map((v,i)=>{let [d,t]=v.value.split('T');return at(d,t,el.orig[i])})).sort((x,y)=>x[0]-y[0]);
 let previous=a;
 for(let [x,y] of rest){check(x>=previous&&y>x&&y<=b,'Kontrollera att alla raster ryms inom passet och inte överlappar.');previous=y}
 let p={a,b,rest};check(paid(p,b).length,'Hela passet är rast.');return p
}
function preview(){
 try{
 let p=draft();
 check($('otHours').value!==''&&+$('otHours').value>=0&&+$('otHours').value<=25,'Kontrollera övertidstimmarna.');
 if(+$('otHours').value>0){
 const list=s.shifts.filter(q=>q!==target);if(p)list.push(p);
 check(+$('otHours').value<=paidHoursOn(allowanceDay,list)+1e-8,'Övertiden får inte överstiga dagens arbetstid efter rast.')
 }
 check($('em').value!==''&&$('eu').value!==''&&+$('em').value>=0&&+$('eu').value>=0,'Fyll i mil och färdtidsenheter.');
 let v=calc(p?paid(p,p.b):[],'',$('highDay').checked,allowanceDay);
 $('preview').textContent=p?fmt(v.ms)+' betalt · '+fmt(v.obms)+' OB · '+kr(v.gross,2)+' före skatt utan resor och övertidstillägg':'Resor för valt datum';
 $('apply').disabled=false;$('error').hidden=true;return p
 }catch(e){$('error').hidden=false;$('error').textContent=e.message;$('preview').textContent='';$('apply').disabled=true}
}
$('edit').oninput=e=>{if(['em','eAuto','eu','refreshRates'].includes(e.target.id))trip(true);preview()};
$('sd').onchange=()=>{let d=$('sd').value;if(!d)return;if(newShift||d!==allowanceDay)loadAllowance(d);$('ed').value=$('et').value<$('st').value?next(d):d;preview()};
$('plus').onclick=()=>{try{let x=at($('sd').value,$('st').value)+(4+3*$('rows').children.length)*3600000;row(x,x+s.breakmins*60000);preview()}catch{preview()}};
for(let k of ['am','pm'])$(k).onclick=()=>preset(k);
$('fix').onclick=()=>editor(live());$('add').onclick=()=>editor(null,$('histmonth').value===current.slice(0,7)?current:$('histmonth').value+'-01');
$('close').onclick=()=>$('edit').close();
function finishEdit(){reconcileOvertime(s);if(save()){$('edit').close();loadDay();$('histmonth').value=allowanceDay.slice(0,7)}render()}
$('apply').onclick=()=>{
 let p=preview();if(p===undefined)return;
 if(p&&continueShift()){p.b=null;calendarMode=false}
 hideRest();
 if(target)s.shifts.splice(s.shifts.indexOf(target),1);
 if(p)s.shifts.push(p);
 s.shifts.sort((a,b)=>a.a-b.a);
 s.days[allowanceDay]=trip(true);finishEdit()
};
$('delete').onclick=()=>{if(target&&confirm('Radera passet med raster? Resorna sparas. Övertiden begränsas till kvarvarande arbetstid per dag.')){s.shifts.splice(s.shifts.indexOf(target),1);finishEdit()}};
function records(m,n){
 let days=new Map();
 function get(d){if(!days.has(d))days.set(d,{d,work:[],rest:[],ids:[]});return days.get(d)}
 for(let [i,p] of s.shifts.entries()){
 let end=p.b??n;if(dk(p.a).slice(0,7)>m||dk(end).slice(0,7)<m)continue;
 for(let d=dk(p.a);stamp(d,'00:00')<end;d=next(d)){
 if(!d.startsWith(m))continue;let r=get(d);r.ids.push(i);r.work.push(...paid(p,n));r.rest.push(...p.rest.map(([a,b])=>[a,b??n]))
 }}
 for(let d of Object.keys(s.days))if(d.startsWith(m))get(d);
 return [...days.values()].sort((a,b)=>b.d.localeCompare(a.d)).map(r=>{
 let v=calc(r.work,r.d),e=extras(r.d),g=v.gross+e.travel+e.car+e.ot;
 return {...r,...v,...e,g,total:net(g)+e.free,restms:calc(r.rest,r.d).ms}
 })
}
// Calendar rows still drive monthly totals and CSV. Render each shift once.
function shiftCards(list,m,n){
 const cards=new Map(),other=[];
 for(const r of list){
  for(const i of r.ids){
   if(!cards.has(i)){
    const p=s.shifts[i],v=calc(paid(p,n),m);
    cards.set(i,{p,i,v,total:net(v.gross),buttons:[]})
   }
  }
  const day=s.days[r.d],btn='<button class="full" data-day="'+r.d+'">Resor och övertid · '+r.d.slice(8)+'/'+Number(r.d.slice(5,7))+' · '+sv(day?.miles??0)+' mil · '+sv(day?.ot??0)+' h ›</button>';
  const extra=net(r.car+r.travel+r.ot)+r.free;
  if(r.ids.length===1){
   const c=cards.get(r.ids[0]);c.total+=extra;
   if(dk(c.p.a)===r.d||!dk(c.p.a).startsWith(m))c.buttons.push(btn);
   else if(day||extra)c.buttons.push('<details><summary>Tillägg efter midnatt</summary>'+btn+'</details>');
   else c.buttons.push('<details><summary>Lägg till resa eller övertid efter midnatt</summary>'+btn+'</details>')
  }else if(r.ids.length||day){
   other.push('<div class="panel">'+line('Dagstillägg '+r.d,kr(extra)+' netto')+btn+'</div>')
  }
 }
 const html=[...cards.values()].sort((a,b)=>b.p.a-a.p.a).map(({p,i,v,total,buttons})=>{
  const start=dk(p.a),end=dk(p.b??n),cross=start!==end;
  const title=start+(cross?' → '+end:'');
  const label=p.b===null?'Pågår':time(p.b);
  return '<div class="panel"><strong>'+title+'</strong>'+
   (start.slice(0,7)!==end.slice(0,7)?'<small> · Beloppen och tiden gäller vald månad</small>':'')+
   line(fmt(v.ms)+' · OB '+kr(v.ob),kr(total)+' netto')+
   '<button class="period" data-i="'+i+'">'+time(p.a)+' – '+label+'<small>'+p.rest.length+(p.rest.length===1?' rast':' raster')+' · Ändra pass ›</small></button>'+buttons.join('')+'</div>'
 }).join('');
 return {count:cards.size,html:html+other.join('')}
}
let hist='';
function historyView(n){
 let m=$('histmonth').value;if(!m)return;
 let list=records(m,n),view=shiftCards(list,m,n),sum=list.reduce((v,r)=>v+r.ms,0);
 const report=s.reports[m];
 const total=report?monthSummary(m,all(n)):null;
 let html=(report?'<h3>Totalt med Epiforest</h3>'+line(sv(total.hours)+' h',kr(total.net)+' netto')+'<small>'+total.source+' · '+report.until.replace('T',' kl. ')+' · Exporten innehåller endast enskilda pass.</small><button class="full" data-revise>Ändra tidsgräns</button><button class="full" data-remove-report>Ta bort tidrapport</button><h3>Enskilda pass</h3>':'')+line(fmt(sum)+' · '+view.count+' pass',kr(list.reduce((v,r)=>v+r.total,0))+' netto')+view.html;
 if(hist!==html){$('histlist').innerHTML=html;hist=html}
}
$('histlist').onclick=e=>{let b=e.target.closest('button');if(b?.hasAttribute('data-revise'))return editReport($('histmonth').value,s.reports[$('histmonth').value]);
 if(b?.hasAttribute('data-remove-report')){if(confirm('Ta bort tidrapporten? Alla stämplade pass finns kvar.')){delete s.reports[$('histmonth').value];save();render()}return}
 if(b?.dataset.i!=null)editor(s.shifts[b.dataset.i]);else if(b?.dataset.day)editor(null,b.dataset.day,true)};
$('histmonth').onchange=render;
function amounts(wages,travel){
 return [(wages+(s.atkTravel?travel:0))*s.atkPct/100,(wages+(s.holidayTravel?travel:0))*s.holidayPct/100]
}
function benefitRows(wages,travel,total=true){
 const [atk,sem]=amounts(wages,travel);
 return line('ATK · '+sv(s.atkPct)+' %',kr(atk,2))+line('Semesterlön · '+sv(s.holidayPct)+' %',kr(sem,2))+(total?line('Summa före skatt',kr(atk+sem,2)):'')
}
let atkEstimate=0;
function atkCompare(){
 const read=(id,fallback)=>{const t=$(id).value.trim();return !t?fallback:/^\d{1,9}([,.]\d{0,4})?$/.test(t)?Number(t.replace(',','.')):NaN};
 const balance=read('atkBudget',atkEstimate),rate=read('atkRate',s.base),day=read('atkDay',8),out=$('atkResult');
 $('atkBudget').placeholder=kr(atkEstimate,2);
 $('atkRate').placeholder=kr(s.base,2);
 if(!Number.isFinite(balance)||!(day>0&&day<=24)||!(rate>0)){
  out.textContent='Kontrollera belopp, timvärde och arbetstid per dag.';return
 }
 const min=Math.round(balance/rate*60),length=Math.round(day*60);
 if(!length){out.textContent='Ange minst en minut per dag.';return}
 const rest=min%length;
 out.innerHTML=line($('atkBudget').value.trim()?'Eget saldo':'Intjänat före uttag',kr(balance,2))+
 '<div class="grid">'+tile('Pengar efter ca '+sv(s.tax)+' % skatt',kr(net(balance)))+
 tile('Ledighet',sv(balance/rate)+' h')+'</div>'+
 line('Hela dagar + tid',Math.floor(min/length)+' d '+Math.floor(rest/60)+' h '+rest%60+' min')+
 '<small>Räknat på '+kr(rate,2)+'/h och '+sv(day)+' h per dag. Kontrollera timvärdet och skatten med löneansvarig.</small>'
}
for(const id of ['atkBudget','atkRate','atkDay'])$(id).oninput=atkCompare;
function drawBenefits(d,seg,wages,travel,future,extra){
 $('targetPay').innerHTML=benefitRows(wages+future,travel+extra)+'<p class="sub">Hela månadens uppskattade intjänande. Beloppen är separata från utbetalningen.</p>';
 if($('pay').hidden&&$('leave').hidden)return;
 $('earned').innerHTML='<small>Beräknat hittills denna månad</small>'+benefitRows(wages,travel)+'<small>Ingår inte i utbetalningen ovan.</small>';
 const year=Number(d.slice(0,4))-(d.slice(5,7)<'04'?1:0);
 const m=d.slice(0,7),r=s.slips[m];
 $('actualMonth').hidden=!r;
 if(r){
 const row=monthSummary(m,seg);
 $('actualMonth').innerHTML='<h3>Lönebesked · '+m+'</h3>'+line('Brutto',kr(row.gross))+line('Netto inkl. skattefritt',kr(row.net))+'<small>Separat ATK ingår inte. Beräkningen från passen visas nedan.</small>';
 $('earned').innerHTML='<small>Enligt besked eller uppskattat för månaden</small>'+line('ATK',kr(row.atk,2))+line('Semesterlön',kr(row.sem,2))
 }
 const rows=[];
 for(let i=3;i<15;i++){
 const mk=(year+Math.floor(i/12))+'-'+String(i%12+1).padStart(2,'0');
 if(mk>m)break;
 const item=monthSummary(mk,seg);
 if(item.source!=='Saknas')rows.push(item)
 }
 const total=k=>rows.reduce((n,r)=>n+r[k],0);
 atkEstimate=total('atk');atkCompare();
 $('period').innerHTML='<p class="sub">1 april '+year+' – 31 mars '+(year+1)+' · '+rows.length+' månader med underlag</p>'+line('Intjänat ATK',kr(total('atk'),2))+line('Intjänad semesterlön',kr(total('sem'),2))+line('Summa före skatt',kr(total('atk')+total('sem'),2))+'<small>Lönebesked ersätter pass för samma arbetsmånad. Uttag är inte avdragna.</small>'

}
function finish(n,d,m,seg,mg,mo,me,done,remain,am,pm,avg){
 if(!$('archive').hidden&&!$('annual').hidden)annualView(d,seg);
 let p=live();$('fix').hidden=!p;$('warning').hidden=!p||n-p.a<12*3600000;
 if(p){$('fix').textContent='Ändra pass · start '+dk(p.a)+' '+time(p.a);$('warning').textContent='Passet har varit öppet i över 12 timmar. Glömt att stämpla ut?'}
 $('futureunits').disabled=s.futureAuto;
 $('assumptions').textContent='Prognosen räknar med '+s.share+' % eftermiddag, '+s.breakmins+' min rast och vardags-OB. Rasten fördelas över skiftet. Färdtid per framtida dag '+sv(futureUnits())+' enheter.';
 $('monthdata').innerHTML+=line('Övertidstillägg',kr(me.ot,2))+line('Betald OB-tid',fmt(mo.obms))+line('Skattepliktig bilersättning',kr(me.car))+line('Timmar kvar till målet',sv(remain)+' h')+line('Snitt per arbetstimme utan resor',done?kr(mo.gross/done,2):'–');
 if(!$('archive').hidden&&!$('history').hidden)historyView(n)
}
$('csv').onclick=()=>{if(!confirm('CSV-filen innehåller okrypterade uppgifter. Vill du exportera den?'))return;
 let m=$('histmonth').value,rows=records(m,Date.now()).reverse().map(r=>[r.d,...[h(r.ms),h(r.restms),h(r.obms),r.ob,s.days[r.d]?.miles??0,r.free,r.car,r.travel,r.g,r.total,...amounts(r.g-r.car-r.travel-r.ot,r.travel),r.ot].map(v=>v.toFixed(2).replace('.',','))].join(';'));
 download('Arbetstid-'+m+'.csv','\uFEFFDatum;Arbete h;Rast h;OB h;OB kr;Mil;Skattefri bil;Skattepliktig bil;Färdtid kr;Brutto;Uppskattat netto inkl resor;Beräknat ATK kr;Beräknad semesterlön kr;Övertidstillägg kr\r\n'+rows.join('\r\n'),'text/csv;charset=utf-8')
};
$('backup').onclick=()=>{
 if(busy||locked||packet!==localStorage.getItem(vault))return alert('Vänta tills allt är sparat och kontrollera andra flikar.');
 download('Loneklocka-'+current+'.json',packet,'application/json');$('last').textContent=vault===mobile?'Spara filen i Filer. Behåll även telefonens inloggningsnyckel.':'Spara filen i Filer. Du behöver din lösenfras för att öppna den.'
};
async function restore(value,extra=archive){
 let v=migrate(JSON.parse(value));
 if(!confirm('Ersätt lokala uppgifter med '+v.shifts.length+' pass och tillhörande inställningar?'))return;
 archive=extra??archive;s=v;if(save()){await pending;if(!locked)location.reload()}
}
$('restore').onchange=async e=>{try{
 let f=e.target.files[0];if(!f)return;check(f.size<50000000);let t=await f.text(),p=JSON.parse(t);
 if(p.lk===4){
 const k=p.phone?await phoneKey(p.phone,un64(p.salt)):await derive($('copyPass').value,un64(p.salt)),v=await readPacket(p,k);await restore(v.current,v.archive)
 }else await restore(t)
 }catch{alert('Kontrollera filen och kopians lösenfras eller inloggningsnyckel.')}finally{e.target.value='';$('copyPass').value=''}};
$('undo').onclick=()=>undoValue?restore(undoValue).catch(()=>alert('Kunde inte återställa.')):alert('Ingen tidigare sparning ännu.');
$('legacy').hidden=!archive;
$('legacy').onclick=()=>restore(archive).catch(()=>alert('Kunde inte läsa tidigare version.'));
window.addEventListener('storage',e=>{if(e.key===vault||e.key===null||sources.includes(e.key))lockApp()});
$('storage').textContent='Historiken finns på den här enheten. Exportera regelbundet en kopia i Inställningar.';
const months=['Januari','Februari','Mars','April','Maj','Juni','Juli','Augusti','September','Oktober','November','December'];
const fieldsSlip={gross:'Bruttolön',tax:'Avdragen skatt',free:'Skattefria ersättningar',hours:'Arbetstid i decimaltimmar',ob:'OB i kronor',atk:'Intjänat ATK i kronor',sem:'Intjänad semesterlön i kronor',job:'Tjänstepension i kronor',obHours:'OB-timmar',travelPay:'Färdtid i kronor',otPay:'Övertidstillägg i kronor',carPay:'Skattepliktig bilersättning i kronor',atkPaid:'Separat utbetalt ATK före skatt',atkTax:'Skatt på separat ATK',semPaid:'Utbetald semesterlön i brutto',correction:'Premieavdrag i brutto (positivt tal)',retro:'Retroaktiv premie i brutto',sick:'Sjuklön i brutto'};
function pension(year,income){
 const limits={2026:[83400,25042],2027:[86600,Math.floor(59600*.423)]}[year];
 if(!limits)return null;
 const [ibb,min]=limits,cap=ibb*7.5,limit=cap/12;
 let total=income.reduce((a,b)=>a+b,0);
 let pgi=total<min?0:Math.min(cap,Math.floor(total*.93/100)*100);
 return {basic:pgi*.16,fund:pgi*.025,min,limit,job:income.map(g=>Math.min(g,limit)*.045+Math.max(0,g-limit)*.30)}
}
function monthSummary(m,seg){
 const v=monthWork(seg,m),e=extras(m),slip=s.slips[m],g=v.gross+e.car+e.travel+e.ot;
 const gross=slip?.gross??g,tax=slip?.tax??(slip?gross:g)*s.tax/100,free=slip?.free??e.free;
 // Use the same wage components as the clock. Zero is an explicit override.
 const travel=slip?.travelPay??e.travel;
 const excluded=travel+(slip?.carPay??e.car)+(slip?.otPay??e.ot)+(slip?.semPaid??0)+(slip?.sick??0);
 const [atk,sem]=amounts(slip?Math.max(0,gross-excluded):v.gross,travel);
 return {m,gross,tax,free,net:gross-tax+free,hours:slip?.hours??h(v.ms),ob:slip?.ob??v.ob,atk:slip?.atk??atk,sem:slip?.sem??sem,source:slip?'Lönespec':s.reports[m]?'Epiforest + pass':v.ms||e.car||e.free||e.travel?'Pass / resor':'Saknas'}
}
function yearList(y,d,seg){
 return months.map((_,i)=>y+'-'+String(i+1).padStart(2,'0')).filter(m=>m<=d.slice(0,7)).map(m=>monthSummary(m,seg))
}
function monthKey(n){return String(n).slice(0,4)+'-'+String(n).slice(4)}
const termKeys='base premium shift ob1 ob2 ob3 obstart obend tax free taxcar unitrate atkPct holidayPct atkTravel holidayTravel saflo share amstart amend pmstart pmend breakmins goal futuremiles'.split(' ');
function mergeSlips(doc){
 const combined=doc?.format==='lk-pay-2';
 check((combined||doc?.format==='lk-pay-1')&&doc.slips&&Object.keys(doc.slips).length,'Välj en lönefil för Löneklockan.');
 const copy=structuredClone(s);
 if(combined){
 const t=doc.terms;
 check(t&&Object.keys(t).length===termKeys.length);
 for(const name of termKeys){
 check(Object.hasOwn(t,name)&&typeof t[name]===typeof defaults[name]);
 if(typeof t[name]==='number')check(Number.isFinite(t[name])&&t[name]>=0&&t[name]<=100000);
 if(typeof t[name]==='string')check(clockOK(t[name]));
 if(!s.gsSelected||!Object.hasOwn(gsTerms,name))copy[name]=t[name]
 }
 check(t.base>0&&t.atkPct<=100&&t.holidayPct<=100&&t.breakmins<=1440)
 }
 for(const [key,r] of Object.entries(doc.slips)){
 check(/^20[0-9]{2}-(0[1-9]|1[0-2])$/.test(key)&&/^20[0-9]{2}(0[1-9]|1[0-2])$/.test(String(r.pay)));
 check(Number.isFinite(r.gross)&&Number.isFinite(r.tax)&&Object.entries(r).every(([k,v])=>(Object.hasOwn(fieldsSlip,k)||k==='pay')&&Number.isFinite(v)&&v>=0));
 copy.slips[key]={...r}
 }
 return migrate(copy)
}
let draftReport;
function editReport(m,entry){
 const r=timeReport(m,entry);draftReport={m,r};
 $('cutoff').value=r.until;
 $('timeInfo').textContent=m+' · '+fmt(r.workMinutes*60000)+' arbete varav '+fmt(r.obMinutes*60000)+' OB.'+(s.reports[m]?' Ersätter tidigare tidrapport.':'')+(s.slips[m]?' Lönebeskedet har fortsatt företräde i årsöversikten.':'');
 $('timeError').textContent='';$('timeImport').showModal()
}
$('cancelTime').onclick=()=>$('timeImport').close();
$('saveTime').onclick=()=>{
 const {m,r}=draftReport;
 try{
 const item=timeReport(m,{...r,until:$('cutoff').value}),cut=reportCut(item);
 check(cut<=Date.now()&&dk(cut)+'T'+time(cut)===item.until&&item.workMinutes*60000<=cut-stamp(m+'-01','00:00'));
 s.reports[m]=item;
 if(save()){$('timeImport').close();$('histmonth').value=m;render()}
 }catch{$('timeError').textContent='Kontrollera datum och tid inom arbetsmånaden.'}
};
$('loadTime').onclick=$('pickPay').onclick=$('loadTerms').onclick=()=>$('payfile').click();
$('payfile').onchange=async e=>{
 try{
 let file=e.target.files[0];if(!file)return;check(file.size<500000);
 let doc=JSON.parse(await file.text());if(doc.format==='lk-time-1')return editReport(doc.month,doc);let copy=mergeSlips(doc),keys=Object.keys(doc.slips).sort(),combined=doc.format==='lk-pay-2';
 const replaced=keys.filter(k=>Object.hasOwn(s.slips,k));
 const lost=replaced.flatMap(k=>Object.keys(s.slips[k]).filter(f=>Object.hasOwn(fieldsSlip,f)&&!Object.hasOwn(doc.slips[k],f)).map(f=>fieldsSlip[f]));
 const warning=replaced.length?'\nErsätter hela besked för '+replaced.join(', ')+'.'+(lost.length?' Följande tidigare fält saknas i ett eller flera nya besked och tas bort där: '+[...new Set(lost)].join(', ')+'.':''):'';
 const summary=combined?'Lönevillkor och prognosinställningar uppdateras. Aktiverade GS-villkor behålls. Timlön '+kr(copy.base,2)+' + premie '+kr(copy.premium,2)+'. Beräknad skatt '+sv(copy.tax)+' %. Ändrade villkor påverkar även beräkningar för tidigare pass.\n':'';
 if(!confirm(summary+'Importera '+keys.length+' lönebesked för arbetsmånaderna '+keys[0]+' – '+keys.at(-1)+'? Alla arbetspass bevaras.'+warning))return;
 s=copy;if(!save())return;
 if(combined){for(const k of termKeys)bind(k);loadDay()}
 $('yselect').value=String(doc.slips[keys.at(-1)].pay).slice(0,4);render();
 await pending;if(locked)return;
 const msg=(combined?'Lönevillkor och ':'')+keys.length+' lönebesked sparade på denna enhet.';
 $('payresult').textContent=msg;notice(msg);alert(msg)
 }catch(e){alert('Kunde inte läsa lönefilen. Välj en lönefil för Löneklockan.')}finally{e.target.value=''}
};
function paidView(y){
 let list=Object.entries(s.slips).filter(([k,r])=>Math.floor(r.pay/100)===y).sort((a,b)=>a[1].pay-b[1].pay);
 let gross=0,tax=0,total=0,body='',payroll=Array(12).fill(0);
 let sum=k=>list.reduce((v,[m,r])=>v+(r[k]??0),0);
 for(let [m,r] of list){
 let t=r.tax??r.gross*s.tax/100,n=r.gross-t+(r.free??0),extra=r.atkPaid??0,dt=r.atkTax??0;
 gross+=r.gross+extra;tax+=t+dt;total+=n+extra-dt;payroll[r.pay%100-1]+=r.gross+extra;
 body+=line(monthKey(r.pay)+' · arbete '+m,kr(n)+(r.tax==null?' *':''));
 if(extra)body+=line('Separat ATK · netto',kr(extra-dt))
 }
 let pen=pension(y,payroll);
 let manual=0;
 if(pen)for(let i=0;i<12;i++){
 const entries=list.filter(([,r])=>r.pay%100===i+1);
 if(entries.length&&entries.every(([,r])=>r.job!=null)){
 pen.job[i]=entries.reduce((v,[,r])=>v+r.job,0);manual+=pen.job[i]
 }
 }
 let html='<div class="hero"><small>Netto enligt registrerade besked</small><div class="big">'+kr(total)+'</div>'+new Set(list.map(x=>x[1].pay)).size+' av 12 månader</div>'+
 line('Brutto inkl. separat ATK',kr(gross))+line('Skatt',kr(tax))+line('Utbetalt ATK före skatt',kr(sum('atkPaid')))+line('Semesterlön före skatt',kr(sum('semPaid')))+line('OB',kr(sum('ob'))+' · '+sv(sum('obHours'))+' h')+line('Färdtid',kr(sum('travelPay')))+line('Retroaktiv premie',kr(sum('retro')))+line('Premieavdrag',kr(-sum('correction')))+
 '<small>Redan inräknat i beloppen ovan. Beskeden kan avse kommande utbetalningar.</small>'+
 (pen?'<h3>Pension enligt utbetalningsmånad</h3>'+line('Allmän · uppskattad',kr(pen.basic+pen.fund))+(s.saflo?line('SAF-LO · uppskattad eller ifylld',kr(pen.job.reduce((a,b)=>a+b,0))):line('Tjänstepension · ifylld',kr(manual)))+'<small>Antagande att all brutto är pensionsgrundande, inklusive kontant ATK. Saknade månader ingår inte.</small>':'')+
 '<h3>Netto per besked</h3>'+body+'<small>* Uppskattad skatt. Tom skattefri ersättning räknas som noll. Lägg till lönen för januari genom att välja föregående år och december som arbetsmånad.</small>';
 if($('paidout').innerHTML!==html)$('paidout').innerHTML=html
}
let annualHTML='';
function annualView(d,seg){
 const y=Number($('yselect').value)||Number(d.slice(0,4)),rows=yearList(y,d,seg);
 paidView(y);
 let sum=k=>rows.reduce((v,r)=>v+r[k],0),g=sum('gross'),p=pension(y,rows.map(r=>r.gross));
 let missing=rows.filter(r=>r.source==='Saknas').length,top=Math.max(1,...rows.map(r=>r.gross));
 let title=y===Number(d.slice(0,4))?'Hittills i år':'Årssumma';
 let main='<div class="hero"><div class="sub">'+title+' · '+y+'</div><div class="big">'+kr(g)+'</div>Före skatt<hr><strong style="font-size:24px">'+kr(sum('net'))+'</strong><div class="sub">Efter skatt inklusive skattefria ersättningar</div></div>'+
 '<p class="sub">'+(rows.length-missing)+' av '+rows.length+' månader med underlag. '+(missing?'Fyll i saknade månader nedan.':'Kontrollera att alla pass är med.')+'</p>'+
 line('Skatt',kr(sum('tax')))+line('Skattefria ersättningar',kr(sum('free')))+line('Arbetstid',sv(sum('hours'))+' h')+line('OB i lönen',kr(sum('ob')))+
 '<h3>Beräknat intjänande</h3>'+line('Arbetstidskonto',kr(sum('atk'),2))+line('Semesterlön',kr(sum('sem'),2))+'<small>Separat från utbetalningen. Avser kalenderåret före uttag. Importerade uppskattningar för 2026 bygger på lön inklusive OB och korrigerad premie, utan färdtid, sjuklön, semesterutbetalning eller ATK-uttag. Frånvaro kan påverka underlaget.</small><h3>Pension per arbetsmånad</h3>';
 if(p){
 let job=rows.reduce((t,r,i)=>t+(s.slips[r.m]?.job??(s.saflo?p.job[i]:0)),0);
 main+=line('Inkomstpension',kr(p.basic))+line('Premiepension',kr(p.fund))+line(s.saflo?'Tjänstepension · SAF-LO¹':'Tjänstepension · ifylld',kr(job))+
 '<div class="tile">'+line('Uppskattat pensionsintjänande',kr(p.basic+p.fund+job))+'</div>'+
 '<p class="sub">Pensionsrätter och premier för året. Visar varken din framtida månadsutbetalning eller ditt totala pensionskapital.</p>'+
 (g<p.min?'<p>Allmän pension beräknas när årsinkomsten når '+kr(p.min)+'.</p>':'')+
 '<small>Beräknat på lön som registrerats. Övriga inkomster, extra premier och avgifter saknas. Öppna beräkningen nedan för detaljer.</small>'
 }else main+='<small>Beräkningsgränser saknas för det här året.</small>';
 let bars='<h3>Lön månad för månad</h3><small>Tryck på en månad för att fylla i lönespecen.</small>'+rows.map((r,i)=>'<button class="period" data-month="'+r.m+'"><div style="display:flex;justify-content:space-between"><span>'+months[i]+'</span><strong>'+(r.source==='Saknas'?'＋ Lägg till':kr(r.gross))+'</strong></div><div class="bar"><div class="fill" style="width:'+100*r.gross/top+'%"></div></div><small>'+r.source+(r.source==='Saknas'?'':' · '+kr(r.net)+' netto')+'</small></button>').join('');
 if(main+bars!==annualHTML){$('totals').innerHTML=main;$('bars').innerHTML=bars;annualHTML=main+bars}
 $('method').textContent=p?'Allmän pension uppskattas som 16 % och 2,5 % av cirka 93 % av lönen upp till årstaket. ¹ SAF-LO är ett antagande. Beräkningen använder 4,5 % upp till '+kr(p.limit)+' per månad och 30 % över. Belopp du själv fyller i ersätter uppskattningen.':'';
}
let selectedMonth;
function showSlip(m){
 selectedMonth=m;const r=s.slips[m]||{};
 $('payMonth').value=r.pay?monthKey(r.pay):'';
 $('slipTitle').textContent=months[Number(m.slice(5))-1]+' '+m.slice(0,4);
 $('slipFields').innerHTML=Object.entries(fieldsSlip).map(([k,name])=>'<label>'+name+(k==='gross'?' *':'')+'<input type="number" step="any" min="0" inputmode="decimal" id="sl_'+k+'" value="'+(r[k]??'')+'"></label>').join('');
 $('removeSlip').hidden=!s.slips[m];$('slip').showModal();$('slip').scrollTop=0
}
$('bars').onclick=e=>{let b=e.target.closest('[data-month]');if(b)showSlip(b.dataset.month)};
$('saveSlip').onclick=()=>{
 let r={};for(let k of Object.keys(fieldsSlip)){let el=$('sl_'+k);if(el.validity.badInput||+el.value<0)return alert('Kontrollera beloppen.');if(el.value!=='')r[k]=Number(el.value)}
 if(r.gross==null)return alert('Fyll i bruttolönen för månaden.');
 if($('payMonth').value){
 if(!/^20[0-9]{2}-(0[1-9]|1[0-2])$/.test($('payMonth').value))return alert('Välj en giltig utbetalningsmånad.');
 r.pay=Number($('payMonth').value.replace('-',''))
 }
 s.slips[selectedMonth]=r;if(save())$('slip').close();render()
};
$('removeSlip').onclick=()=>{if(confirm('Ta bort månadens manuella uppgifter? Arbetspassen finns kvar.')){delete s.slips[selectedMonth];if(save())$('slip').close();render()}};
$('exitSlip').onclick=()=>$('slip').close();
function years(){
 let y=Number(current.slice(0,4));$('yselect').innerHTML=Array.from({length:Math.max(1,y-2024)},(_,i)=>'<option>'+(y-i)+'</option>').join('');
 $('yselect').value=y;$('yselect').onchange=render
}
const xIds=['xWork','xWeek','xSat','xSun','xOver','xTrip','xCar'];
function exactForecast(){
 const out=$('xResult'),show=html=>{if(out.innerHTML!==html)out.innerHTML=html};
 const a=xIds.map(id=>$(id).value.trim().replace(',','.'));
 if(a.some(t=>t&&!/^\d{1,6}(\.\d{0,4})?$/.test(t)))return show('Ange positiva tal med högst fyra decimaler.');
 const [hours,w,sat,sun,ot,u,miles]=a.map(Number);
 if(!hours||hours>745)return show('Ange arbetstiden för en månad.');
 if(w+sat+sun>hours+1e-8||ot>hours)return show('Kontrollera timmarna. Varken sammanlagd OB eller övertid får överstiga arbetstiden.');
 if(!s.base)return show('Fyll i timlönen under Inställningar.');
 const ob=w*s.ob1+sat*s.ob2+sun*s.ob3,extra=ot*s.otRate,trip=u*s.unitrate,car=miles*s.taxcar,free=miles*s.free;
 const wage=hours*base()+ob+extra,gross=Math.round(wage+trip+car),tax=Math.round(gross*s.tax/100);
 show('<div class="grid">'+tile('Beräknad bruttolön',kr(gross))+tile('Lön efter skatt',kr(gross-tax))+'</div>'+
 line('Timlön',kr(hours*s.base))+line('Premie',kr(hours*s.premium))+line('Skifttillägg',kr(hours*s.base*s.shift/100))+
 line('OB totalt',kr(ob))+line('Övertidstillägg',kr(extra))+line('Färdtid',kr(trip))+line('Skattepliktig bilersättning',kr(car))+
 line('Skatt · '+sv(s.tax)+' %',kr(tax))+line('Skattefri bilersättning',kr(free))+
 tile('Beräknat på kontot',kr(gross-tax+free))+'<small>Bruttolön och skatt avrundas till hela kronor. Avrundade rader kan skilja någon krona.</small>'+
 benefitRows(wage,trip,false))
}
for(const id of xIds)$(id).oninput=exactForecast;
function switchEstimate(manual){
 $('schedPanel').hidden=manual;$('exactPanel').hidden=!manual;
 for(const id of ['schedMode','exactMode']){
  const active=(id==='exactMode')===manual;
  $(id).className=active?'green':'';
  $(id).setAttribute('aria-pressed',String(active))
 }
 if(manual){
  if(!$('xWork').value&&s.goal)$('xWork').value=String(s.goal).replace('.',',');
  exactForecast()
 }
}
$('schedMode').onclick=()=>switchEstimate(false);
$('exactMode').onclick=()=>switchEstimate(true);
$('xClear').onclick=()=>{for(const id of xIds)$(id).value='';exactForecast()};
const vacIds=['vPaid','vBank','vUsed'],vy=$('vacYear');
function vacationYear(date){return +date.slice(0,4)-(date.slice(5,7)<'04'?1:0)}
function periodList(){
 const y=Number(vy.value),items=s.leave.filter(r=>vacationYear(r.a)===y);
 const used=items.reduce((n,r)=>n+(r.used?r.days:0),0),plan=items.reduce((n,r)=>n+(r.used?0:r.days),0);
 const a=s.vacations[y],left=a?a[0]+a[1]-a[2]-used:null;
 $('vacBalance').textContent=a?left+' betalda dagar kvar · '+(used+a[2])+' uttagna':'Saldo saknas för detta semesterår';
 $('vacAfter').textContent=plan+' planerade dagar'+(a?' · '+(left-plan)+' kvar efter planering':'')+(a&&left<plan?' · Kontrollera saldot och uttagen.':'');
 const box=$('vacList');box.replaceChildren();
 for(const r of items){
  const block=document.createElement('div'),label=document.createElement('p');
  label.textContent=r.a+' – '+r.b+' · '+r.days+' dagar · '+(r.used?'Uttagen':'Planerad');block.append(label);
  const buttons=document.createElement('div');buttons.className='grid';
  function action(name,fn){let b=document.createElement('button');b.textContent=name;b.onclick=fn;buttons.append(b)}
  action(r.used?'Åter till planerad':'Markera uttagen',()=>{r.used=!r.used;save();periodList()});
  action('Ta bort',()=>{if(confirm('Ta bort perioden '+r.a+' – '+r.b+'?')){s.leave=s.leave.filter(x=>x!==r);save();periodList()}});
  block.append(buttons);box.append(block)
 }
}
function rangeInfo(){
 const a=$('vacFrom').value,b=$('vacTo').value;
 if(!dateOK(a)||!dateOK(b)||b<a)return 'Välj ett giltigt start- och slutdatum.';
 if(vacationYear(a)!==vacationYear(b))return 'Dela perioden vid 1 april och spara en del per semesterår.';
 if(s.leave.some(r=>a<=r.b&&b>=r.a))return 'Perioden överlappar en sparad period.';
 let days=0;
 for(let d=a;d<=b;d=next(d)){
  const wd=new Date(d+'T12:00Z').getUTCDay(),md=d.slice(5);
  if(wd>0&&wd<6&&!holiday(d)&&!['12-24','12-31'].includes(md)&&!(wd===5&&md>='06-19'&&md<='06-25'))days++
 }
 return {a,b,days}
}
function resetRange(){
 for(const id of ['vacFrom','vacTo','vacCount','vacHint'])$(id).value='';
 $('vacHint').textContent='';$('vacUsed').checked=false;
}
$('vacFrom').onchange=$('vacTo').onchange=()=>{
 const r=rangeInfo();$('vacCount').value=typeof r==='string'?'':r.days;
 $('vacHint').textContent=typeof r==='string'?($('vacTo').value?r:''):'Förslag för perioden · '+r.days+' dagar'
};
$('vacAdd').onclick=()=>{
 const r=rangeInfo(),days=Number($('vacCount').value);
 if(typeof r==='string')return $('vacHint').textContent=r;
 if(!Number.isInteger(days)||days<1||days>1+(Date.parse(r.b)-Date.parse(r.a))/86400000)return $('vacHint').textContent='Välj minst en hel dag och högst periodens längd.';
 s.leave.push({...r,days,used:$('vacUsed').checked});s.leave.sort((a,b)=>a.a.localeCompare(b.a));
 if(save()){resetRange();setupVacation(current);vy.value=String(vacationYear(r.a));showVacation();$('periodEntry').open=false}
};
function showVacation(){
 const a=s.vacations[vy.value];
 periodList();
 vacIds.forEach((id,i)=>$(id).value=a?String(a[i]):'');
 $('vacMsg').textContent=''
}
function setupVacation(d){
 const year=vacationYear(d);
 const options=new Set([...Object.keys(s.vacations).map(Number),...s.leave.map(r=>vacationYear(r.a)),year+1,year,year-1,year-2,year-3,year-4,year-5]);
 vy.innerHTML=[...options].sort((a,b)=>b-a).map(y=>'<option value="'+y+'">1 apr '+y+' – 31 mars '+(y+1)+(y===year?' · nu':'')+'</option>').join('');
 vy.value=String(year);showVacation()
}
setupVacation(current);vy.onchange=showVacation;
$('vSave').onclick=()=>{
 const a=vacIds.map(id=>{const t=$(id).value.trim();return /^\d{1,3}$/.test(t)?Number(t):NaN});
 if(!validVacation(a))return $('vacMsg').textContent='Fyll i alla tre fält med hela dagar. Uttaget får inte överstiga saldot.';
 s.vacations[vy.value]=a;
 if(save()){showVacation();$('vacEdit').open=false}
};

years();bind('saflo');
 if(s.gsSelected)$('gsInfo').textContent='GS 2026 har aktiverats. Dina aktuella nivåer visas nedan.';
 $('lockDelay').value=String(s.lockDelay);
 $('lockDelay').onchange=()=>{
 const delay=Number($('lockDelay').value);
 if([1,5,30,120,720].includes(delay)){s.lockDelay=delay;lastTouch=Date.now();save()}
 $('lockDelay').value=String(s.lockDelay)
 };

render();setInterval(render,1000);
}
async function lockApp(){
 document.querySelectorAll('dialog[open]').forEach(x=>x.close());
 $('inside').hidden=true;opened=false;await pending;location.reload()
}
$('enter').onclick=unlock;
$('gate').onkeydown=e=>{if(e.key==='Enter'&&['pass','again'].includes(e.target.id)&&!$('enter').disabled)unlock()};
$('lock').onclick=lockApp;
let lastTouch=Date.now();
function timeoutCheck(){
 const elapsed=Date.now()-lastTouch;
 if(opened&&(elapsed<0||elapsed>=s.lockDelay*60000)){lockApp();return true}
 return false
}
for(const event of ['pointerdown','keydown','input','touchstart','click','wheel'])document.addEventListener(event,e=>{
 if(timeoutCheck()){e.stopImmediatePropagation();return}
 if(opened&&!document.hidden)lastTouch=Date.now()
},true);
setInterval(timeoutCheck,5000);
function resumeView(){
 if(timeoutCheck())return;
 document.body.style.visibility='';
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)document.body.style.visibility='hidden';
 else resumeView()
});
window.addEventListener('pagehide',()=>{document.body.style.visibility='hidden'});
window.addEventListener('pageshow',e=>{
 if(e.persisted&&opened&&localStorage.getItem(vault)!==packet){lockApp();return}
 resumeView()
});
try{if(localStorage.getItem(second)&&(localStorage.getItem(preferred)===second||!localStorage.getItem(original)))vault=second;gate()}catch{$('problem').textContent='Lagring är blockerad.';$('enter').disabled=true}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>notice('Offlinefunktionen kunde inte aktiveras.'));
