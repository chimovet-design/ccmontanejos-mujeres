{
/* ===== Club Ciclista Montanejos Woman · app ===== */
const CFG=window.CCM||{};
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safeUrl=u=>/^https:\/\//.test(u||"")?u:"";
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k)||"";if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(_){return ""}};
const hoyISO=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const isoOf=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const parseD=f=>{const[y,m,d]=f.split("-").map(Number);return new Date(y,m-1,d)};
const fDia=f=>{const s=parseD(f).toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"short"});return s[0].toUpperCase()+s.slice(1)};
const DIAS=["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
const MOD={Carretera:{c:"#72b43a",logo:"logo-carretera.png?v=3"}};
const MONTANEJOS=[40.0683,-0.5227];
const MATERIAL=["Herramienta","Cámaras","Botiquín","Bomba","Luces","Cadena/eslabón"];
const CLUB_CONSTITUIDO=false;
const PUNTOS={mirador:["🏞","Panorámica / mirador"],interes:["📸","Punto de interés"],aparcamiento:["🅿️","Aparcamiento"],descanso:["🪑","Zona de descanso"],bano:["🚻","Baño"]};
const ZONAS={cortada:"Carretera cortada",gravilla:"Gravilla / firme malo",obras:"Obras",peligro:"Peligro",perros:"Perros sueltos",incomodo:"Tramo incómodo",batida:"Batida de caza",otro:"Otro aviso"};
const ORDZ=Object.keys(ZONAS);const zonasVivas=()=>D.zonas.filter(z=>!PUNTOS[z.tipo]&&(!z.caduca||z.caduca>=hoyISO())).sort((a,b)=>(ORDZ.indexOf(a.tipo)+99)%99-(ORDZ.indexOf(b.tipo)+99)%99);
const deCarr=x=>(x.modalidad||"Carretera")==="Carretera";const rutasOrd=()=>D.rutas.slice().sort((a,b)=>deCarr(b)-deCarr(a)||a.nombre.localeCompare(b.nombre,"es"));
const toast=t=>{const e=$("toast");e.textContent=t;e.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove("on"),2600)};

/* ---------- sesión ---------- */
let TELG=null;
let me={device:LS("ccmm-device"),nombre:LS("ccmm-nombre"),club:LS("ccmm-club"),junta:"todas",dev:LS("ccmm-dev")};
if(me.club&&me.club!==me.club.trim().toLowerCase()){me.club=me.club.trim().toLowerCase();LS("ccmm-club",me.club)}
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(_){}
if(!me.device){me.device="d"+Date.now().toString(36)+Math.random().toString(36).slice(2,8);LS("ccmm-device",me.device)}
const H=(extra)=>Object.assign({apikey:CFG.key,"Content-Type":"application/json","x-club":me.club,"x-device":me.device},me.junta?{"x-junta":me.junta}:{},me.dev?{"x-dev":me.dev}:{},extra||{});
async function api(path,opt={}){
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),opt.method&&opt.method!=="GET"?30000:20000);let r;
  try{r=await fetch(CFG.url+"/rest/v1/"+path,{method:opt.method||"GET",signal:ac.signal,headers:H(opt.prefer?{Prefer:opt.prefer}:{}),body:opt.body?JSON.stringify(opt.body):undefined})}
  catch(e){throw new Error(e.name==="AbortError"?"La conexión va muy lenta. Prueba otra vez.":"Sin conexión. Prueba otra vez.")}finally{clearTimeout(to)}
  if(!r.ok){let t="";try{t=(await r.json()).message}catch(_){}throw new Error(t||("Error "+r.status))}
  if(r.status===204)return null;const tx=await r.text();return tx?JSON.parse(tx):null;
}
const ins=(t,row)=>conChispa(t,"ins",null,row,()=>api(t,{method:"POST",body:Object.assign({device:me.device},row),prefer:"return=representation"}));
const ups=(t,row)=>conChispa(t,"ups",row.id,row,()=>api(t,{method:"POST",body:Object.assign({device:me.device},row),prefer:"resolution=merge-duplicates,return=representation"}));
const upd=(t,id,row,key="id")=>conChispa(t,"upd",id,row,()=>api(t+"?"+key+"=eq."+encodeURIComponent(id),{method:"PATCH",body:row,prefer:"return=representation"}));
const del=(t,id,key="id")=>api(t+"?"+key+"=eq."+encodeURIComponent(id),{method:"DELETE"});
async function subir(bucket,blob,ext,type){
  const path=hoyISO()+"/"+Date.now().toString(36)+Math.random().toString(36).slice(2,7)+"."+ext;
  const r=await fetch(CFG.url+"/storage/v1/object/"+bucket+"/"+path,{method:"POST",headers:{apikey:CFG.key,Authorization:"Bearer "+CFG.key,"Content-Type":type},body:blob});
  if(!r.ok)throw new Error("No se pudo subir el archivo");
  return CFG.url+"/storage/v1/object/public/"+bucket+"/"+path;
}
function reducir(file,max=1600,q=.82){return new Promise((ok,ko)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{const k=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement("canvas");c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);c.getContext("2d").drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):ko(new Error("foto")),"image/jpeg",q)};i.onerror=()=>ko(new Error("No se pudo leer la foto"));i.src=u})}
const pushOk=()=>{try{return !!LS("ccmm-push")&&"Notification" in window&&Notification.permission==="granted"}catch(_){return false}};
function leidos(){try{return new Set(JSON.parse(LS("ccmm-tabLeidos")||"[]"))}catch(_){return new Set()}}
function marcaLeido(id){const s=leidos();const ya=s.has(id);s.add(id);LS("ccmm-tabLeidos",JSON.stringify([...s].slice(-200)));if(!ya||!(D.lecturas||[]).some(l=>l.aviso_id===id&&l.device===me.device))api("lecturas",{method:"POST",body:{aviso_id:id,device:me.device},prefer:"resolution=ignore-duplicates"}).then(()=>{(D.lecturas=D.lecturas||[]).push({aviso_id:id,device:me.device})}).catch(()=>{})}
const enSombra=s=>s?.modalidad==="sombra",visibles=()=>D.socios.filter(x=>!enSombra(x));
const nSocias=()=>visibles().filter(x=>!String(x.device).startsWith("pre-")).length;
const fCorta=f=>parseD(f).toLocaleDateString("es-ES",{day:"numeric",month:"long"});
const sinLeer=()=>{const lim=new Date(Date.now()-30*864e5).toISOString(),l=leidos(),vis=LS("ccmm-tabVisto")||"";return D.avisos.filter(x=>x.creado>lim&&x.creado>vis&&x.device!==me.device&&!l.has(x.id))};
let vistoHecho=false;function marcarVisto(){if(vistoHecho||!me.device)return;vistoHecho=true;api("rpc/marcar_visto",{method:"POST",body:{}}).catch(()=>{});if(me.dev)devApi("registrar_dev").catch(()=>{})}
function avisaNuevo(tipo,r){const id=Array.isArray(r)?r[0]?.id:r?.id;if(id)fetch(CFG.url+"/functions/v1/avisar",{method:"POST",headers:{"Content-Type":"application/json",apikey:CFG.key,"x-club":me.club,"x-device":me.device},body:JSON.stringify({tipo,aviso_id:id})}).catch(()=>{});return r}
const puedo=row=>row&&(row.device===me.device||!!(me.junta||me.dev));

/* ---------- datos ---------- */
const T=["salidas","asistencias","bares","resenas","rutas","fijas","avisos","zonas","fuentes","votaciones","votos","eventos","evento_apuntados","pedidos","pedido_lineas","socios","fotos","comentarios","listas","lista_apuntados","puertos","puertos_hechos","retos","documentos","lecturas","datos_club","valoraciones","material","viajes","viaje_apuntados","viaje_gastos","viaje_pagos","viaje_sitios","viaje_plan","viaje_cosas","viaje_habitaciones","viaje_alojamientos","viaje_plan_ap","solas"];
const D={};T.forEach(t=>D[t]=[]);
const FIRMA={};let ULTCARGA=0;
async function cargar(){
  const res=await Promise.all(T.map(t=>api(t+"?select=*").catch(()=>null)));
  let cambio=false,falla=0;
  T.forEach((t,i)=>{if(!res[i]){falla++;return}const f=JSON.stringify(res[i]);if(f!==FIRMA[t]){FIRMA[t]=f;D[t]=res[i];cambio=true}});
  if(falla===T.length)throw new Error("Sin conexión. Prueba otra vez.");
  ULTCARGA=Date.now();
  await cargarCumplesHoy();await materializarFijas();
  if(cambio)guardaCopia();
  return cambio}
function guardaCopia(){try{const o={};T.forEach(t=>o[t]=D[t]);const s=JSON.stringify({t:Date.now(),d:o});if(s.length<2500000)localStorage.setItem("ccmm-copia",s);else localStorage.removeItem("ccmm-copia")}catch(_){try{localStorage.removeItem("ccmm-copia")}catch(__){}}}
function leeCopia(){try{const j=JSON.parse(localStorage.getItem("ccmm-copia")||"null");if(!j||!j.d)return false;T.forEach(t=>{if(Array.isArray(j.d[t]))D[t]=j.d[t]});return true}catch(_){return false}}
let GCT=null;async function recargar(...ts){const res=await Promise.all(ts.map(t=>api(t+"?select=*").catch(()=>null)));ts.forEach((t,i)=>{if(res[i]){D[t]=res[i];FIRMA[t]=JSON.stringify(res[i])}});route();clearTimeout(GCT);GCT=setTimeout(guardaCopia,1500)}
const bar=id=>D.bares.find(b=>b.id===id);
const ruta=id=>D.rutas.find(r=>r.id===id);
const nota=b=>{const rs=D.resenas.filter(r=>r.bar_id===b.id);if(!rs.length)return null;const v=rs.map(r=>[r.almuerzo,r.precio,r.trato,r.bicis].filter(Boolean)).flat();return v.length?v.reduce((a,c)=>a+c,0)/v.length:null};
const fmtN=n=>n==null?"—":n.toFixed(1).replace(".",",");
const empezada=s=>Date.now()>=new Date(s.fecha+"T"+((s.hora||"08:00").slice(0,5))+":00").getTime()-15*60e3;
const meFui=s=>s.device===me.device||asis(s.id).some(a=>a.device===me.device&&a.estado==="voy");
const ordMont=(a,b)=>((pueb(a)==="Montanejos"?0:1)-(pueb(b)==="Montanejos"?0:1))||ordBar(a,b);
const distM=(la1,lo1,la2,lo2)=>{const R=6371e3,r=Math.PI/180,dl=(la2-la1)*r,dn=(lo2-lo1)*r,a=Math.sin(dl/2)**2+Math.cos(la1*r)*Math.cos(la2*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(a))};
const cerrarSal=async(sid,o)=>{await api("rpc/cerrar_salida",{method:"POST",body:{p_sid:sid,p_alm:o.alm===undefined?null:(o.alm||""),p_cer:o.cer===undefined?null:(o.cer||""),p_km:o.km||null,p_fin:!!o.fin}});await recargar("salidas")};
function formBarNuevo(cb,ll){$("pane").innerHTML=`<h2>🥖 Bar nuevo</h2><p class="muted" style="margin-top:0">Se guarda en los bares del club.</p><form class="f" id="fBn"><label>Nombre del bar<input id="bnN" required maxlength="80"></label><label>Pueblo<input id="bnP" required maxlength="60" value="${ll?"":""}"></label><button type="button" class="btn sm" id="bnAqui">📍 Estamos aquí (guardar la ubicación)</button><span class="muted" id="bnU">${ll?"✓ Ubicación guardada":""}</span><p class="err" id="bnE"></p><div class="btns"><button type="button" class="btn" data-close>Volver</button><button class="btn p">Guardar</button></div></form>`;$("sheet").classList.add("on");
  let lat=ll?ll[0]:null,lon=ll?ll[1]:null;$("bnAqui").onclick=()=>navigator.geolocation?.getCurrentPosition(p=>{lat=+p.coords.latitude.toFixed(6);lon=+p.coords.longitude.toFixed(6);$("bnU").textContent="✓ Ubicación guardada"},()=>$("bnE").textContent="No se pudo leer la ubicación.",{enableHighAccuracy:true,timeout:15000});
  $("fBn").onsubmit=async e=>{e.preventDefault();const nombre=$("bnN").value.trim(),pueblo=$("bnP").value.trim();const ya=D.bares.find(x=>nrmT(x.nombre)===nrmT(nombre)&&(!x.pueblo||nrmT(pueb(x))===nrmT(pueblo)));
    try{let id=ya?.id;if(!id){const r=await ins("bares",{tipo:"almuerzo",nombre,pueblo,lat,lon,autor:me.nombre});id=(Array.isArray(r)?r[0]:r)?.id;await recargar("bares")}if(!id)throw new Error("No se pudo guardar el bar");await cb(id)}catch(err){$("bnE").textContent=err.message}}}
async function almAqui(sid){const s=D.salidas.find(x=>x.id===sid);if(!s)return;toast("📍 Buscando dónde estáis…");
  const pos=await new Promise(r=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>r([p.coords.latitude,p.coords.longitude]),()=>r(null),{enableHighAccuracy:true,timeout:15000,maximumAge:60000}):r(null));
  const cerca=pos?D.bares.filter(b=>b.lat).map(b=>({b,d:distM(pos[0],pos[1],+b.lat,+b.lon)})).filter(x=>x.d<600).sort((a,b)=>a.d-b.d).slice(0,5):[];
  const elegir=async id=>{try{await cerrarSal(sid,{alm:id});const b=bar(id);cerrar();toast("🥖 ¡Apuntado: almorzando en "+(b?b.nombre:"el bar")+"!");fetch(CFG.url+"/functions/v1/avisar",{method:"POST",headers:{"Content-Type":"application/json",apikey:CFG.key,"x-club":me.club,"x-device":me.device},body:JSON.stringify({tipo:"almuerzo_aqui",salida_id:sid,bar_id:id,club:me.club,device:me.device,nombre:me.nombre})}).catch(()=>{});vSalidas()}catch(err){toast(err.message)}};
  $("pane").innerHTML=`<h2>🥖 ¿Dónde estáis almorzando?</h2><p class="muted" style="margin-top:0">${esc(s.titulo)}</p>${cerca.length?`<div class="almcerca">${cerca.map((x,i)=>`<button type="button" class="btn ${i===0?"p":""}" data-ab="${esc(x.b.id)}">${i===0?"✓ ":""}${esc(x.b.nombre)} <span class="muted">· ${esc(pueb(x.b))} · ${x.d<1000?Math.round(x.d)+" m":""}</span></button>`).join("")}</div>`:`<p class="muted">${pos?"No hay ningún bar del club cerca de donde estás.":"No se pudo leer tu ubicación."} Elige el bar o créalo.</p>`}
   <label class="f" style="display:block;margin-top:10px">Otro bar<select id="abSel"><option value="">Elige…</option>${D.bares.slice().sort(ordMont).map(b=>optBar(b,false)).join("")}</select></label>
   <div class="btns"><button type="button" class="btn" data-close>Volver</button><button type="button" class="btn" id="abNuevo">➕ Bar nuevo aquí</button></div>`;$("sheet").classList.add("on");
  $("pane").querySelectorAll("[data-ab]").forEach(b=>b.onclick=()=>elegir(b.dataset.ab));$("abSel").onchange=e=>e.target.value&&elegir(e.target.value);$("abNuevo").onclick=()=>formBarNuevo(elegir,pos?[+pos[0].toFixed(6),+pos[1].toFixed(6)]:null)}
function formFin(sid,fin){const s=D.salidas.find(x=>x.id===sid);if(!s)return;const ba=bar(s.almuerzo_id),bc=bar(s.cerveza_id),todos=D.bares.slice().sort(ordMont);
  const sel=(id,cur,no)=>`<select id="${id}"><option value="__no">${no}</option>${cur?`<option value="${esc(cur.id)}" selected>✓ ${esc(cur.nombre)} · ${esc(pueb(cur))}</option>`:""}${todos.filter(b=>!cur||b.id!==cur.id).map(b=>optBar(b,false)).join("")}<option value="__nuevo">➕ Bar nuevo…</option></select>`;
  $("pane").innerHTML=`<h2>🏁 ${fin?"¡Salida acabada!":"¿Cómo fue la salida?"}</h2><p class="muted" style="margin-top:0">${esc(s.titulo)} · ${esc(fDia(s.fecha))}</p><form class="f" id="fFin"><label>🥖 Almuerzo${sel("fnA",ba,"No hubo almuerzo")}</label><label>🍺 Cerveza${sel("fnC",bc,"No hubo cerveza")}</label><label>📏 Km reales (si no fueron ${esc(s.km||"los previstos")})<input id="fnK" inputmode="decimal" placeholder="${esc(s.km_real||s.km||"")}"></label><p class="err" id="fnE"></p><div class="btns"><button type="button" class="btn" data-close>Ahora no</button><button class="btn p">Guardar</button></div></form>`;$("sheet").classList.add("on");
  ["fnA","fnC"].forEach(k=>$(k).onchange=e=>{if(e.target.value==="__nuevo"){const t=e.target;formBarNuevo(async id=>{const keepA=$("fnA")?.value,keepC=$("fnC")?.value;formFin(sid,fin);await new Promise(r=>setTimeout(r,50));const o=document.createElement("option");const b=bar(id);o.value=id;o.textContent="✓ "+(b?b.nombre:"Bar nuevo");$(k).prepend(o);$(k).value=id;if(k==="fnA"&&keepC&&keepC!=="__nuevo")$("fnC").value=keepC;if(k==="fnC"&&keepA&&keepA!=="__nuevo")$("fnA").value=keepA})}});
  $("fFin").onsubmit=async e=>{e.preventDefault();const a=$("fnA").value,c=$("fnC").value;try{await cerrarSal(sid,{alm:a==="__no"?"":a,cer:c==="__no"?"":c,km:$("fnK").value.trim().replace(",","."),fin:true});almHecho(sid);vSalidas();trasFin(sid)}catch(err){$("fnE").textContent=err.message}}}
const IDXC=new Map();
function indice(t,k){const arr=D[t]||[],c=IDXC.get(t+"|"+k);if(c&&c.arr===arr&&c.n===arr.length)return c.m;const m=new Map();for(const x of arr){const v=x[k];let l=m.get(v);if(!l)m.set(v,l=[]);l.push(x)}IDXC.set(t+"|"+k,{arr,n:arr.length,m});return m}
const asis=id=>(indice("asistencias","salida_id").get(id)||[]).slice();
const cancVistas=()=>{try{return JSON.parse(LS("ccmm-cancv")||"[]")}catch(e){return[]}};const marcaCanc=id=>{const v=cancVistas();if(!v.includes(id)){v.push(id);LS("ccmm-cancv",JSON.stringify(v.slice(-200)))}};const cancNueva=s=>s.estado==="cancelada"&&!cancVistas().includes(s.id);

/* ---------- resumen para WhatsApp, valoración y «llego tarde» ---------- */
function trasFin(sid){const s=D.salidas.find(x=>x.id===sid);if(!s)return;
  $("pane").innerHTML=`<h2>🏁 ¡Salida realizada!</h2><p class="muted" style="margin-top:0">${esc(s.titulo)}</p><div class="wapre">${esc(textoResumen(s)).replace(/\*/g,"")}</div><button class="btn p" style="width:100%;margin-top:10px" id="tfWa">📲 Mandar el resumen al grupo</button><button class="btn" style="width:100%;margin-top:8px" id="tfVal">⭐ Puntuar la ruta</button><button class="btn" style="width:100%;margin-top:8px" data-close>Cerrar</button>`;$("sheet").classList.add("on");
  $("tfWa").onclick=()=>compartir(textoResumen(s));$("tfVal").onclick=()=>{cerrar();location.hash="#salida-"+sid;setTimeout(()=>$("cardVal")?.scrollIntoView({behavior:"smooth",block:"start"}),600)}}
const notaMedia=sid=>{const vs=vals(v=>v.salida_id===sid);return vs.length?vs.reduce((n,v)=>n+(v.nota||0),0)/vs.length:0};
const ventTarde=s=>{const t=new Date(s.fecha+"T"+((s.hora||"08:00").slice(0,5))+":00").getTime(),n=Date.now();return n>t-120*6e4&&n<t+45*6e4};
const TARDE=[["tarde10","⏰","Llego 10 min tarde"],["tarde20","⏳","Llego 20 min tarde"],["enruta","📍","Me uno en ruta"],["nollego","🙋","No llego, salid sin mí"]];
function formTarde(sid){const s=D.salidas.find(x=>x.id===sid);if(!s)return;
  $("pane").innerHTML=`<h2>⏰ Avisar al grupo</h2><p class="muted" style="margin-top:0">${esc(s.titulo)} · ${esc((s.hora||"").slice(0,5))}. Les llega al móvil a las apuntadas.</p><div class="grupo">${TARDE.map(([k,e,t])=>`<button class="btn" data-tk="${k}"><span>${e}</span>${t}</button>`).join("")}</div><button class="btn" style="width:100%;margin-top:10px" data-close>Volver</button>`;$("sheet").classList.add("on");
  $("pane").querySelectorAll("[data-tk]").forEach(b=>b.onclick=async()=>{const k=b.dataset.tk;b.disabled=true;let la=null,lo=null;
    if(k==="enruta"){toast("Cogiendo tu ubicación…");try{const p=await Promise.race([posicion(),new Promise((_,ko)=>setTimeout(()=>ko(new Error("t")),9000))]);la=p[0];lo=p[1]}catch(_){}}
    try{const r=await fetch(CFG.url+"/functions/v1/avisar",{method:"POST",headers:{"Content-Type":"application/json",apikey:CFG.key,"x-club":me.club,"x-device":me.device},body:JSON.stringify({tipo:"tarde",salida_id:sid,motivo:k,nombre:me.nombre,lat:la,lon:lo,club:me.club,device:me.device})});const j=await r.json();if(j.error)throw new Error(j.error);
      cerrar();toast(j.enviados?"Avisado"+(j.enviados===1?" 1 persona":"s "+j.enviados)+" del grupo":"Aviso enviado. Ojo: nadie más tiene los avisos activados")}catch(_){b.disabled=false;toast("No se ha podido enviar. ¿Tienes cobertura?")}})}
const almPendientes=()=>{let ok=[];try{ok=JSON.parse(LS("ccmm-almok")||"[]")}catch(e){}const ahora=Date.now();return D.salidas.filter(s=>s.estado!=="cancelada"&&!s.almuerzo_ok&&!ok.includes(s.id)&&(s.device===me.device||asis(s.id).some(a=>a.device===me.device&&a.estado==="voy"))&&(()=>{const t=new Date(s.fecha+"T"+((s.hora||"08:00").slice(0,5))+":00").getTime();return (ahora>t+4*3600e3||s.estado==="realizada")&&ahora<t+4*86400e3})()).slice(0,2)};
const fijarAlm=async(sid,bar)=>{await api("rpc/fijar_almuerzo",{method:"POST",body:{p_sid:sid,p_bar:bar||""}});almHecho(sid);await recargar("salidas");if(!bar)chispa([CHISPAS.sinalm])};
function formBarRapido(sid){$("pane").innerHTML=`<h2>🥖 Bar nuevo</h2><p class="muted" style="margin-top:0">Se guarda en los bares del club y queda como almuerzo de esta salida.</p><form class="f" id="fBr"><label>Nombre del bar<input id="brN" required maxlength="80" placeholder="Bar Ejemplo"></label><label>Pueblo<input id="brP" required maxlength="60"></label><button type="button" class="btn sm" id="brAqui">📍 Estamos aquí (guardar la ubicación)</button><span class="muted" id="brU"></span><p class="err" id="brE"></p><div class="btns"><button type="button" class="btn" data-close>Volver</button><button class="btn p">Guardar</button></div></form>`;$("sheet").classList.add("on");
  let lat=null,lon=null;$("brAqui").onclick=()=>navigator.geolocation?.getCurrentPosition(p=>{lat=+p.coords.latitude.toFixed(6);lon=+p.coords.longitude.toFixed(6);$("brU").textContent="✓ Ubicación guardada"},()=>$("brE").textContent="No se pudo leer la ubicación.",{enableHighAccuracy:true,timeout:15000});
  $("fBr").onsubmit=async e=>{e.preventDefault();const nombre=$("brN").value.trim(),pueblo=$("brP").value.trim();const ya=D.bares.find(x=>x.nombre.toLowerCase()===nombre.toLowerCase()&&(!x.pueblo||x.pueblo.toLowerCase()===pueblo.toLowerCase()));
    try{let id=ya?.id;if(!id){const r=await ins("bares",{tipo:"almuerzo",nombre,pueblo,lat,lon,autor:me.nombre});id=(Array.isArray(r)?r[0]:r)?.id;await recargar("bares")}if(!id)throw new Error("No se pudo guardar el bar");await fijarAlm(sid,id);cerrar();toast("Bar guardado y almuerzo apuntado 🥖");vSalidas()}catch(err){$("brE").textContent=err.message}}}
const almHecho=id=>{let ok=[];try{ok=JSON.parse(LS("ccmm-almok")||"[]")}catch(e){}ok.push(id);LS("ccmm-almok",JSON.stringify(ok.slice(-100)))};
const acabada=s=>s.estado==="realizada"||s.fecha===hoyISO()&&Date.now()>new Date(s.fecha+"T"+((s.hora||"08:00").slice(0,5))+":00").getTime()+4*3600e3;
const proximas=()=>D.salidas.filter(s=>s.fecha>=hoyISO()&&!acabada(s)).sort((a,b)=>(a.fecha+(a.hora||"")).localeCompare(b.fecha+(b.hora||"")));
let PASC=null;const pasadas=()=>{const h=hoyISO(),nc=D.salidas.reduce((n,s)=>n+(s.estado==="cancelada"?1:0),0);if(!PASC||PASC.arr!==D.salidas||PASC.n!==D.salidas.length||PASC.h!==h||PASC.nc!==nc)PASC={arr:D.salidas,n:D.salidas.length,h,nc,r:D.salidas.filter(s=>s.fecha<h&&s.estado!=="cancelada")};return PASC.r.slice()};

/* salidas fijas: crea las de los próximos 14 días */
async function materializarFijas(){
  const nuevas=[];const hoy=new Date();
  for(const f of D.fijas.filter(f=>f.activa!==false)){
    for(let i=0;i<14;i++){const d=new Date(hoy.getFullYear(),hoy.getMonth(),hoy.getDate()+i);if(d.getDay()!==Number(f.dia_semana))continue;
      const id="fija-"+f.id+"-"+isoOf(d).replace(/-/g,"");if(D.salidas.some(s=>s.id===id))continue;
      const r=ruta(f.ruta_id);
      nuevas.push({id,fecha:isoOf(d),hora:f.hora||"08:00",modalidad:f.modalidad||r?.modalidad||"Carretera",titulo:r?.nombre||f.nombre,ruta_id:f.ruta_id||null,punto:f.punto||"Pl. España, Montanejos",km:r?.km||null,desnivel:r?.desnivel||null,gpx_url:r?.gpx_url||null,enlace:r?.enlace||null,almuerzo_id:r?.almuerzo_id||null,fija_id:f.id,device:f.device,autor:f.autor,avisada:true});}
  }
  if(!nuevas.length)return;
  try{const r=await fetch(CFG.url+"/rest/v1/salidas",{method:"POST",headers:H({Prefer:"resolution=ignore-duplicates,return=representation"}),body:JSON.stringify(nuevas.map(n=>({...n,device:me.device})))});if(r.ok){const j=await r.json();D.salidas.push(...j)}}catch(_){}
}

/* ---------- tiempo (Open-Meteo, sin clave) ---------- */
const WX={};
async function tiempo(s){
  const lat=s.lat||MONTANEJOS[0],lon=s.lon||MONTANEJOS[1],k=lat.toFixed(2)+","+lon.toFixed(2);
  if(!WX[k])WX[k]=fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,precipitation_probability,wind_speed_10m,weather_code&timezone=Europe%2FMadrid&forecast_days=16`).then(r=>r.json()).catch(()=>null);
  const j=await WX[k];if(!j?.hourly)return null;
  const h=(s.hora||"08:00").slice(0,2);const i=j.hourly.time.indexOf(s.fecha+"T"+h+":00");if(i<0)return null;
  return{t:Math.round(j.hourly.temperature_2m[i]),p:j.hourly.precipitation_probability[i],v:Math.round(j.hourly.wind_speed_10m[i])};
}

/* ---------- previsión completa y avisos de peligro (Open-Meteo, sin clave) ---------- */
const MX={};
const VEL={Carretera:24};
const WCODE=c=>c>=95?["⛈","Tormenta"]:c>=80?["🌦","Chubascos"]:c>=71&&c<=77?["🌨","Nieve"]:c>=61?["🌧","Lluvia"]:c>=51?["🌦","Llovizna"]:c===45||c===48?["🌫","Niebla"]:c>=2?["⛅","Nubes"]:c===1?["🌤","Poco nuboso"]:["☀️","Despejado"];
const RUMBO=d=>["N","NE","E","SE","S","SO","O","NO"][Math.round(((d%360)+360)%360/45)%8];
async function puntosRuta(s){const url=s.gpx_url||ruta(s.ruta_id)?.gpx_url;const g=url?await gpx(url):null;
  if(g&&g.pts.length>2){const p=g.pts,a=p[0];let lejos=p[0],dm=0;for(const q of p){const d=dist(a,q);if(d>dm){dm=d;lejos=q}}
    const alto=p.reduce((x,q)=>q[2]>x[2]?q:x,p[0]);return [a,lejos,alto].map(q=>[+q[0].toFixed(3),+q[1].toFixed(3)])}
  return [[+(s.lat||MONTANEJOS[0]).toFixed(3),+(s.lon||MONTANEJOS[1]).toFixed(3)]]}
async function meteo(s){
  if(!s.fecha)return null;const dias=(new Date(s.fecha+"T12:00")-new Date())/864e5;if(dias>15.5||dias<-1)return{fuera:true};
  const pts=await puntosRuta(s);const k=pts.map(p=>p.join(",")).join(";");
  if(!MX[k])MX[k]=fetch("https://api.open-meteo.com/v1/forecast?latitude="+pts.map(p=>p[0]).join(",")+"&longitude="+pts.map(p=>p[1]).join(",")+"&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,wind_speed_10m,wind_gusts_10m,wind_direction_10m,weather_code,uv_index&daily=sunrise,sunset&timezone=Europe%2FMadrid&forecast_days=16").then(r=>r.json()).then(j=>Array.isArray(j)?j:[j]).catch(()=>null);
  const js=await MX[k];if(!js||!js[0]?.hourly)return null;
  const h0=+(s.hora||"08:00").slice(0,2);const dur=Math.min(8,Math.max(2,Math.ceil(s.km?(+s.km/(VEL[s.modalidad]||18))+(s.almuerzo_id?1:0.5):4)));
  const horas=[];for(let h=h0;h<=Math.min(23,h0+dur);h++)horas.push(s.fecha+"T"+String(h).padStart(2,"0")+":00");
  const filas=horas.map(t=>{const v=js.map(j=>{const i=j.hourly.time.indexOf(t);if(i<0)return null;const H=j.hourly;return{t:H.temperature_2m[i],st:H.apparent_temperature[i],p:H.precipitation_probability[i]??0,mm:H.precipitation[i]??0,v:H.wind_speed_10m[i],r:H.wind_gusts_10m[i],d:H.wind_direction_10m[i],c:H.weather_code[i],uv:H.uv_index?.[i]??0}}).filter(Boolean);
    if(!v.length)return null;return{h:t.slice(11,16),t:Math.max(...v.map(x=>x.t)),tmin:Math.min(...v.map(x=>x.t)),st:Math.min(...v.map(x=>x.st)),p:Math.max(...v.map(x=>x.p)),mm:Math.max(...v.map(x=>x.mm)),v:Math.max(...v.map(x=>x.v)),r:Math.max(...v.map(x=>x.r)),d:v[0].d,c:Math.max(...v.map(x=>x.c)),uv:Math.max(...v.map(x=>x.uv))}}).filter(Boolean);
  if(!filas.length)return null;
  const di=js[0].daily?.time?.indexOf(s.fecha),ocaso=di>=0?js[0].daily.sunset[di].slice(11,16):null;
  const R={filas,pts:pts.length,fin:String(Math.min(23,h0+dur)).padStart(2,"0")+":00",ocaso,
    tmax:Math.round(Math.max(...filas.map(f=>f.t))),tmin:Math.round(Math.min(...filas.map(f=>f.tmin))),st:Math.round(Math.min(...filas.map(f=>f.st))),
    p:Math.max(...filas.map(f=>f.p)),mm:+filas.reduce((n,f)=>n+f.mm,0).toFixed(1),v:Math.round(Math.max(...filas.map(f=>f.v))),r:Math.round(Math.max(...filas.map(f=>f.r))),uv:Math.round(Math.max(...filas.map(f=>f.uv))),c:Math.max(...filas.map(f=>f.c))};
  const A=[],ad=(n,ic,t,x)=>A.push({n,ic,t,x});
  const hTorm=filas.find(f=>f.c>=95);if(hTorm)ad(3,"⛈","Riesgo de tormenta","Prevista hacia las "+hTorm.h+". Con tormenta, mejor no salir o acortar.");
  if(R.r>=60)ad(3,"💨","Rachas muy fuertes: "+R.r+" km/h","Peligro de caída y de ramas en la calzada. Valorad aplazar.");else if(R.r>=45)ad(2,"💨","Rachas fuertes: "+R.r+" km/h","Cuidado en bajadas, puentes y zonas abiertas.");else if(R.v>=25)ad(1,"🌬","Viento de "+R.v+" km/h","Del "+RUMBO(filas[0].d)+". Organizad relevos.");
  if(R.p>=70||R.mm>=3)ad(R.mm>=8?3:2,"🌧","Lluvia probable ("+R.p+" %, "+R.mm+" mm)","Firme resbaladizo. Chubasquero y luces.");else if(R.p>=40)ad(1,"🌦","Puede llover ("+R.p+" %)","Lleva chubasquero.");
  if(R.tmin<=1)ad(3,"🧊","Posible hielo: "+R.tmin+" °C","Cuidado en sombras, puentes y curvas a primera hora.");else if(R.st<=5)ad(1,"🥶","Frío: sensación de "+R.st+" °C","Guantes largos, cubrezapatillas y cortavientos.");
  if(R.tmax>=34)ad(3,"🥵","Calor extremo: "+R.tmax+" °C","Salid muy temprano y llevad agua de sobra.");else if(R.tmax>=29)ad(2,"☀️","Calor: "+R.tmax+" °C","Agua extra y crema solar.");
  if(filas.some(f=>f.c===45||f.c===48))ad(2,"🌫","Niebla","Luces delanteras y traseras encendidas.");
  if(R.uv>=7&&R.tmax>=20)ad(1,"🧴","UV alto ("+R.uv+")","Crema solar.");
  if(ocaso&&R.fin>ocaso)ad(2,"🌙","Volveréis de noche","Anochece a las "+ocaso+". Luces obligatorias.");
  R.avisos=A.sort((a,b)=>b.n-a.n);R.nivel=A.length?A[0].n:0;return R;
}
let wxT=null;
function bromasForm(hor,km,fec){const h=$(hor),k=$(km);if(h)h.addEventListener("change",()=>{if(h.value>"07:00"){if(agostoTarde($(fec)?.value,h.value))benidorm();else gandul();h.dataset.gandul="1"}});if(k)k.addEventListener("change",()=>kmBroma(k.value))}
function wxVivo(get,ids){const run=()=>{clearTimeout(wxT);wxT=setTimeout(async()=>{const e=$("wxForm");if(!e)return;const o=get();if(!o.fecha)return;e.innerHTML=`<div class="muted" style="font-size:13px">Mirando el tiempo…</div>`;const R=await meteo(o);if(!$("wxForm"))return;if(R&&!R.fuera){if(R.p>=70)nadar();else if(R.tmin<=3)frio();else if(R.tmax>35)calor()}e.innerHTML=R&&!R.fuera?`<div class="wxbox"><b style="font-size:13px">Tiempo previsto ${esc(o.hora||"")}–${R.fin}: ${WCODE(R.c)[0]} ${R.tmin}–${R.tmax}°, ${R.p} % lluvia, rachas ${R.r} km/h</b>${htmlAvisosWx(R)}</div>`:(R?.fuera?`<div class="muted" style="font-size:13px">La previsión del tiempo aparece unos 15 días antes.</div>`:"")},500)};
  ids.forEach(id=>{const el=$(id);if(el){el.addEventListener("change",run);el.addEventListener("click",()=>setTimeout(run,50))}});run()}
const saludoTxt=()=>{const h=new Date().getHours();return h>=6&&h<13?"Buenos días":h>=13&&h<21?"Buenas tardes":"Buenas noches"};
let AHORA=null,DONDE=null;
function dondeEstoy(){if(DONDE)return DONDE;DONDE=(async()=>{try{const c=JSON.parse(sessionStorage.getItem("ccmm-donde")||"null");if(c&&Date.now()-c.t<900000)return c}catch(_){}
  let la=MONTANEJOS[0],lo=MONTANEJOS[1],gps=false;try{const p=await posicion();la=p[0];lo=p[1];gps=true}catch(_){}
  let n=gps?"":"Montanejos";if(gps){try{const j=await fetch("https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=12&accept-language=es&lat="+la+"&lon="+lo).then(r=>r.json());const a=j.address||{};n=a.village||a.town||a.city||a.municipality||a.hamlet||a.county||""}catch(_){}}
  const r={la,lo,n:n||"tu ubicación",gps,t:Date.now()};try{sessionStorage.setItem("ccmm-donde",JSON.stringify(r))}catch(_){}return r})();return DONDE}
function ahoraMontanejos(la=MONTANEJOS[0],lo=MONTANEJOS[1]){if(AHORA&&AHORA.k===la+","+lo&&Date.now()-AHORA.t<600000)return AHORA.p;const p=fetch("https://api.open-meteo.com/v1/forecast?latitude="+la+"&longitude="+lo+"&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m,is_day,precipitation&hourly=precipitation_probability&forecast_hours=3&timezone=Europe%2FMadrid").then(r=>r.json()).then(j=>{const c=j.current;if(!c)return null;return{t:Math.round(c.temperature_2m),st:Math.round(c.apparent_temperature),c:c.weather_code,v:Math.round(c.wind_speed_10m),r:Math.round(c.wind_gusts_10m),dia:c.is_day===1,p:Math.max(0,...(j.hourly?.precipitation_probability||[0]))}}).catch(()=>null);AHORA={t:Date.now(),p,k:la+","+lo};return p}
function fraseTiempo(w){if(w.c>=95)return "⛈ Tormenta en la zona: hoy mejor no salir.";if(w.r>=50)return "💨 Rachas fuertes ahora mismo: cuidado si sales.";if(w.c>=61||w.p>=60)return "🌧 Lloviendo o a punto: chubasquero y luces.";if(w.t<=2)return "🧊 Mucho frío: ojo con el hielo en las sombras.";if(w.t>=33)return "🥵 Mucho calor: agua de sobra.";if(!w.dia)return "🌙 Ya es de noche.";if(w.t>=10&&w.t<=26&&w.v<20)return "🚴 Buen tiempo para salir en bici.";return "🚴 Tiempo aceptable para rodar.";}
const COLAV=["#3f7a17","#c62828","#1e6fd9","#e08a00","#7b1fa2","#00838f","#5d4037","#ad1457"];
const iniciales=n=>{const p=String(n||"?").trim().split(/\s+/);return((p[0]||"?")[0]+(p[1]?p[1][0]:(p[0]||"")[1]||"")).toUpperCase()};
function avatares(sid,max=5,tam=30){const vs=asis(sid).filter(a=>a.estado==="voy");if(!vs.length)return "";
  const col=n=>COLAV[[...String(n)].reduce((x,c)=>x+c.charCodeAt(0),0)%COLAV.length];
  return `<span class="avs">${vs.slice(0,max).map(a=>{const so=D.socios.find(x=>x.device===a.device);return `<button class="avt" data-quien="${esc(a.nombre)}" style="width:${tam}px;height:${tam}px;background:${col(a.nombre)};${so?.foto?`background-image:url('${esc(so.foto)}');`:""}" aria-label="${esc(a.nombre)}">${so?.foto?"":esc(iniciales(a.nombre))}</button>`}).join("")}${vs.length>max?`<button class="avt mas" data-quien="${esc(vs.slice(max).map(a=>a.nombre).join(", "))}" style="width:${tam}px;height:${tam}px">+${vs.length-max}</button>`:""}</span>`}
const SINALM="Sin almuerzo";const TAGSA="[sin almuerzo]";const sinAlm=x=>x?.almuerzo_txt===SINALM||String(x?.notas||"").startsWith(TAGSA);const notasL=n=>String(n||"").replace(TAGSA,"").trim();
const nrmT=t=>String(t||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const salidaRepe=row=>D.salidas.find(x=>x.estado!=="cancelada"&&x.fecha===row.fecha&&(nrmT(x.titulo)===nrmT(row.titulo)||(row.hora&&x.hora&&x.hora.slice(0,5)===String(row.hora).slice(0,5)&&x.modalidad===row.modalidad)));
const okRepe=row=>{const x=salidaRepe(row);return !x||confirmar(`Ya hay una salida ese día: «${x.titulo}» · ${fDia(x.fecha)} a las ${(x.hora||"").slice(0,5)}${x.autor?" (la creó "+x.autor+")":""}.\n\n¿Es otra salida distinta? Pulsa Cancelar si es la misma y apúntate a esa.`)};
async function guardaSalida(id,row){const go=r=>id?upd("salidas",id,r):ins("salidas",r);try{return await go(row)}catch(err){if(!("almuerzo_txt" in row)||!/almuerzo_txt|column|schema/i.test(err.message))throw err;const r={...row};const sin=r.almuerzo_txt===SINALM;delete r.almuerzo_txt;r.notas=(sin?TAGSA+" ":"")+notasL(r.notas);r.notas=r.notas.trim()||null;return await go(r)}}
const segAlm=(id,con)=>`<div class="seg" id="${id}" style="grid-template-columns:repeat(2,minmax(0,1fr))"><button type="button" data-al="1" class="${con?"on":""}">🥖 Con almuerzo</button><button type="button" data-al="0" class="${con?"":"on"}">🚴 Sin almuerzo</button></div>`;
const PUNTOS_SAL=["Pl. España","Fuente del León","Xauen","Gasolinera"];
const normP=v=>{const t=String(v||"").trim();return t==="Pl. España, Montanejos"?"Pl. España":t};
function selPunto(id,val){const v=normP(val||PUNTOS_SAL[0]),otro=!PUNTOS_SAL.includes(v);return `<label>Punto de salida<select id="${id}S" onchange="document.getElementById('${id}').hidden=this.value!=='__otro';if(this.value==='__otro')document.getElementById('${id}').focus()">${PUNTOS_SAL.map(p=>`<option ${p===v?"selected":""}>${p}</option>`).join("")}<option value="__otro" ${otro?"selected":""}>Otro sitio…</option></select></label><input id="${id}" maxlength="100" placeholder="Escribe el punto de salida" value="${otro?esc(v):""}" ${otro?"":"hidden"}>`}
const valPunto=id=>{const s=document.getElementById(id+"S").value;return s==="__otro"?(document.getElementById(id).value.trim()||PUNTOS_SAL[0]):s};
function broma(e,t,x,col,ms=2300){document.querySelector(".desmayo")?.remove();const d=document.createElement("div");d.className="desmayo";d.innerHTML=`<div><span>${e}</span><b style="${col?"color:"+col:""}">${t}</b><small>${x}</small></div>`;document.body.appendChild(d);d.onclick=()=>d.remove();setTimeout(()=>d.classList.add("fuera"),ms);setTimeout(()=>d.remove(),ms+500)}
const unaVez=(k,f)=>f();
const rajao=()=>unaVez("rajao",()=>broma("🐔","¡Rajá!","Ya te veremos en el almuerzo…","#c62828"));
const madrugador=()=>unaVez("madru",()=>broma("🐓","¡Madrugadora!","¿Has dormido algo?","#e08a00"));
const gandul=()=>broma("😴","¡Gandula!","Mira que os gusta dormir… 🛌","#5d4037");
const paliza=()=>unaVez("paliza",()=>broma("🦵","¡Vaya paliza!","Ve avisando a la ambulancia 🚑","#7b1fa2"));

const guayabas=()=>broma("💪","¡Buena tirada!","Que no falten geles y bocata… 🥖","#c2256e");
const frio=()=>broma("🥶","¡El frío es una sensación!","Guantes, braga y a pedalear 🧤","#1565c0");
const calor=()=>broma("🥵","¡El calor es una sensación!","Bidones llenos y crema, que vais a freír 🔥","#d84315");


const bromaBar=(id,excl)=>{if(repiteBar(id,excl))otraVez()};
const domingo=()=>broma("🛏","¿Seguro que es domingo?","A las 7 un día laborable… ¿y el curro? 💼","#455a64");
const record=n=>broma("🎉","¡Récord de asistencia!",n+" apuntadas. ¡Que alguien avise al bar! 📣","#c62828");
const sinCerveza=()=>broma("🍺","¿Y la cerveza?","Tantos km y sin parada para la cerveza… ¡vaya planificación!","#e08a00");
const laborable=(f,h)=>{if(!f)return false;const d=parseD(f).getDay();return d>=1&&d<=3&&h==="07:00"};
const benidorm=()=>broma("🌞","Esto es Montanejos, no Benidorm","En agosto después de las 8… ¡a freír al sol! 🏖","#ef6c00");

const fornas=()=>broma("👀","¿Un fin de semana y no vienes?","Te guardamos sitio para la próxima","#5d4037");
const noAprueba=()=>broma("😒","¡Que ya había gente apuntada!","Avísales, anda…","#5d4037");
const guela=()=>{};
const fotoFuera=()=>broma("🙈","¡Foto fuera!","Borrada para siempre","#5d4037");
const en1920=()=>broma("⛰","¡Puerto al pasaporte!","Uno menos para tenerlos todos","#3f7a17");
const tocho=()=>broma("📜","¡Menudo testamento!","A ver quién se lo lee entero…","#5d4037");

const aLaCama=()=>broma("🌙","¡A la cama, que mañana se madruga!","Que mañana hay salida y luego pasa lo que pasa 😴","#283593");
const masVale=()=>Math.random()<.5?broma("⏰","¿Ahora te apuntas?","¡Pero si ya tenemos el culote puesto!","#ef6c00"):broma("⏰","¡Más vale tarde que nunca!","Corre, que te esperan… o no 🏃","#ef6c00");

const pocoTiempo=x=>{if(!x||x.fecha!==hoyISO()||!x.hora)return false;const [h,mi]=x.hora.split(":").map(Number),t=new Date();t.setHours(h,mi||0,0,0);const d=t-Date.now();return d>0&&d<2*3600e3};
function checkCama(){if(new Date().getHours()<23)return;const ma=isoOf(new Date(Date.now()+864e5));if(LS("ccmm-cama")===ma)return;if(D.salidas.some(x=>x.fecha===ma&&x.estado!=="cancelada"&&D.asistencias.some(a=>a.salida_id===x.id&&a.device===me.device&&a.estado==="voy"))){LS("ccmm-cama",ma);setTimeout(aLaCama,800)}}
const muerde=()=>broma("🐕","¡Cuidado, que muerde!","Avisadas quedáis","#5d4037");
const callao=()=>broma("🤐","Aquí se viene a pedalear, no a hablar","Tres comentarios seguidos…","#5d4037");
const pagaFornas=()=>{};
const agostoTarde=(f,h)=>!!f&&f.slice(5,7)==="08"&&h>"08:00";
const sinGps=()=>broma("🧭","¡Sin GPS como los de antes!","A la aventura, con mapa de papel y buena memoria 🗺","#00838f");
const otraVez=()=>Math.random()<.5?broma("🍳","¡Otra vez el mismo bar!","Aquí ya os van a empadronar","#e08a00"):broma("🔁","¿Otra vez aquí?","Ya os conocen hasta el nombre del perro 🐶","#e08a00");
const repiteBar=(id,excl)=>{if(!id)return false;const u=D.salidas.filter(x=>x.almuerzo_id&&x.estado!=="cancelada"&&x.id!==excl).sort((a,b)=>b.fecha.localeCompare(a.fecha)).slice(0,3);return u.length===3&&u.every(x=>x.almuerzo_id===id)};
const kmBroma=v=>{v=+v||0;if(v>150)paliza();else if(v>90)guayabas()};
const nadar=()=>unaVez("nadar",()=>broma("🏊","¿Pedalear o nadar?","Que la previsión dice agua… ☔","#1e6fd9"));
const desmayao=()=>broma("😵‍💫","¡Desmayá!","¿Sin almuerzo? Tú verás… 🥖");

const pueb=b=>String(b.pueblo||"").replace(/\s*\(.*\)\s*/,"").trim()||"—";
const ordBar=(a,b)=>pueb(a).localeCompare(pueb(b),"es")||a.nombre.localeCompare(b.nombre,"es");
const optBar=(b,sel)=>`<option value="${esc(b.id)}" ${sel?"selected":""}>${esc(pueb(b))} · ${esc(b.nombre)}${nota(b)?" · "+fmtN(nota(b))+"★":""}</option>`;
const DIASC=["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
const descDias=b=>String(b?.descanso||"").split(",").map(x=>x.trim()).filter(x=>/^[0-6]$/.test(x)).map(Number);
const txtDesc=b=>{const d=descDias(b);return d.length?d.sort((x,y)=>((x+6)%7)-((y+6)%7)).map(i=>DIASC[i]).join(", "):""};
const cierraEse=(b,f)=>!!(b&&f&&descDias(b).includes(parseD(f).getDay()));
const avisoCierre=(b,f)=>cierraEse(b,f)?`<div class="wxav n2" style="margin-top:6px"><span>🚫</span><div><b>${esc(b.nombre)} suele cerrar los ${esc(DIASC[parseD(f).getDay()])}</b><small>Es su día de descanso. Llamad antes${b.tel?" ("+esc(b.tel)+")":""} o elegid otro bar.</small></div></div>`:"";
const COLN=["#2e7d32","#1e6fd9","#e08a00","#c62828"];
function htmlAvisosWx(R,corto){if(!R)return "";if(R.fuera)return `<div class="muted">La previsión aparece unos 15 días antes.</div>`;
  if(!R.avisos.length)return `<div class="wxok">✅ Sin avisos de tiempo para esa salida.</div>`;
  return R.avisos.slice(0,corto?2:9).map(a=>`<div class="wxav n${a.n}"><span>${a.ic}</span><div><b>${esc(a.t)}</b>${corto?"":`<small>${esc(a.x)}</small>`}</div></div>`).join("")}
function htmlMeteo(R,s){if(!R)return `<div class="muted">No se ha podido cargar la previsión.</div>`;if(R.fuera)return htmlAvisosWx(R);
  const ic=WCODE(R.c);
  return `<div class="row sp" style="align-items:center"><h3 style="margin:0">El tiempo en la ruta</h3><span class="muted" style="font-size:12px">${esc(s.hora||"08:00")}–${R.fin}${R.pts>1?" · "+R.pts+" puntos de la ruta":""}</span></div>
  <div class="wxres"><div><span>${ic[0]}</span><b>${R.tmin}–${R.tmax}°</b><small>sensación ${R.st}°</small></div><div><span>💧</span><b>${R.p} %</b><small>${R.mm} mm</small></div><div><span>💨</span><b>${R.v} km/h</b><small>rachas ${R.r}</small></div></div>
  ${htmlAvisosWx(R)}
  <div class="wxh">${R.filas.map(f=>`<div><small>${f.h}</small><span>${WCODE(f.c)[0]}</span><b>${Math.round(f.t)}°</b><small style="color:${f.p>=40?"#1e6fd9":"inherit"}">${f.p}%</small><small style="color:${f.r>=45?"#c62828":"inherit"}"><i style="display:inline-block;transform:rotate(${(f.d+180)%360}deg)">↑</i>${Math.round(f.r)}</small></div>`).join("")}</div>
  ${R.ocaso?`<div class="muted" style="font-size:12px;margin-top:6px">Anochece a las ${R.ocaso}. Datos de Open-Meteo; es una previsión, revisadla el día antes.</div>`:""}`}

/* ---------- salida rápida: ¿Quién sale mañana? ---------- */
function formRapida(){
  const man=new Date();man.setDate(man.getDate()+1);const fM=isoOf(man),fH=hoyISO();
  F={mod:"Carretera",gpx:null,id:null,dia:fM,alm:true};
  const rutas=D.rutas.slice().sort((a,b)=>a.nombre.localeCompare(b.nombre));
  $("pane").innerHTML=`<h2>¿Quién sale mañana?</h2><form class="f" id="fRap">
  
  <div class="seg" id="segDia" style="grid-template-columns:repeat(3,minmax(0,1fr))"><button type="button" data-d="${fM}" class="on">Mañana</button><button type="button" data-d="${fH}">Hoy</button><button type="button" data-d="otro">Otro día</button></div>
  <input type="date" id="rFec" value="${fM}" hidden>
  <div class="two"><label>Hora<input type="time" id="rHor" value="07:00"></label><label>Km (aprox.)<input id="rKm" type="number" inputmode="decimal" placeholder="40"></label></div>
  ${selPunto("rPun","").replace("Punto de salida","Salimos desde")}
  <label>Ruta del club (opcional)<select id="rRuta"><option value="">— A la aventura —</option>${rutas.map(r=>`<option value="${esc(r.id)}">${esc(r.nombre)}${r.km?" · "+esc(r.km)+" km":""}</option>`).join("")}</select></label>
  ${segAlm("rSegAlm",true)}<label id="rAlmL">¿Dónde almorzamos?<select id="rAlm"><option value="">Por decidir</option>${D.bares.filter(b=>b.tipo!=="cerveza").sort(ordBar).map(b=>optBar(b,false)).join("")}</select></label><div id="rAlmAv"></div>
  <label>Algo más (opcional)<input id="rNot" maxlength="140" placeholder="Ritmo tranquilo, almuerzo en Cirat…"></label>
  <div id="wxForm"></div>
  <button type="button" class="btn sm" id="rMas" style="align-self:flex-start">⚙️ Más opciones (GPX, punto en el mapa, notas…)</button><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p" id="rOk">Publicar y avisar</button></div><p class="err" id="rErr"></p></form>`;
  $("sheet").classList.add("on");
  $("segDia").onclick=e=>{const b=e.target.closest("button");if(!b)return;[...$("segDia").children].forEach(x=>x.classList.toggle("on",x===b));if(b.dataset.d==="otro"){$("rFec").hidden=false;$("rFec").focus()}else{$("rFec").hidden=true;$("rFec").value=b.dataset.d;$("rFec").dispatchEvent(new Event("change"))}};
  $("rSegAlm").onclick=e=>{const b=e.target.closest("button");if(!b)return;F.alm=b.dataset.al==="1";if(!F.alm)desmayao();[...$("rSegAlm").children].forEach(x=>x.classList.toggle("on",x===b));$("rAlmL").style.display=F.alm?"":"none";const r=ruta($("rRuta").value);if(F.alm&&r?.almuerzo_id&&!$("rAlm").value)$("rAlm").value=r.almuerzo_id};
  $("rRuta").onchange=()=>{const r=ruta($("rRuta").value);if(!r)return;if(r.km){$("rKm").value=r.km;kmBroma(r.km)}if(r.modalidad&&MOD[r.modalidad]){F.mod="Carretera";0}};
  wxVivo(()=>{const r=ruta($("rRuta").value);return{fecha:$("rFec").value,hora:$("rHor").value,km:$("rKm").value||r?.km,modalidad:F.mod,gpx_url:r?.gpx_url||null,ruta_id:$("rRuta").value}},["rFec","rHor","rKm","rRuta","segMod","segDia"]);
  const avR=()=>{const e=$("rAlmAv");if(e)e.innerHTML=F.alm?avisoCierre(bar($("rAlm").value),$("rFec").value):""};["rAlm","rFec","rRuta"].forEach(id=>$(id)?.addEventListener("change",()=>setTimeout(avR,30)));$("rSegAlm").addEventListener("click",()=>setTimeout(avR,30));
  bromasForm("rHor","rKm","rFec");$("rAlm")?.addEventListener("change",()=>bromaBar($("rAlm").value));
  $("rMas").onclick=()=>formSalida();
  $("fRap").onsubmit=async e=>{e.preventDefault();if($("rHor").value>"07:00"&&!$("rHor").dataset.gandul)(agostoTarde($("rFec").value,$("rHor").value)?benidorm:gandul)();else if(laborable($("rFec").value,$("rHor").value))domingo();else if(+($("rKm").value||ruta($("rRuta").value)?.km||0)>80)sinCerveza();else if(!$("rRuta").value&&!F.gpx)sinGps();$("rOk").disabled=true;$("rErr").textContent="";
    const r=ruta($("rRuta").value);
    const row={modalidad:F.mod,ruta_id:r?.id||null,titulo:r?r.nombre:"Salida de "+me.nombre,fecha:$("rFec").value,hora:$("rHor").value,punto:valPunto("rPun"),km:$("rKm").value||r?.km||null,desnivel:r?.desnivel||null,gpx_url:r?.gpx_url||null,enlace:r?.enlace||null,almuerzo_id:F.alm?($("rAlm").value||null):null,almuerzo_txt:F.alm?null:SINALM,notas:$("rNot").value.trim()||null};
    if(!okRepe(row))return;
    try{const [n]=await guardaSalida(null,{...row,autor:me.nombre});await ins("asistencias",{id:n.id+":"+me.device,salida_id:n.id,nombre:me.nombre,estado:"voy"});avisar("nueva",n.id);
      cerrar();await recargar("salidas","asistencias");location.hash="#salida-"+n.id;toast("Publicada. Se ha avisado al club.")}catch(err){$("rErr").textContent="No se pudo publicar: "+err.message}$("rOk").disabled=false};
}

/* ---------- emergencia ---------- */
const ERR_UBI=e=>{const ios=/iPhone|iPad|iPod/.test(navigator.userAgent);return e&&e.code===1?(ios?"El iPhone no deja a la app usar tu ubicación. Ve a Ajustes › Privacidad y seguridad › Localización › activa la Localización y, en «Sitios web de Safari», elige «Al usar la app». Después cierra la app y vuelve a abrirla.":"El móvil no deja a la app usar tu ubicación. Activa la ubicación del móvil y, en el candado de la barra de direcciones o en Ajustes › Aplicaciones › Chrome › Permisos, permite la ubicación."):"No se ha podido saber dónde estás. Comprueba que la ubicación del móvil está activada y prueba al aire libre."};
function posicion(){return new Promise((ok,ko)=>{if(!navigator.geolocation)return ko(new Error("Este móvil no da la ubicación."));
  const fin=p=>ok([+p.coords.latitude.toFixed(6),+p.coords.longitude.toFixed(6),Math.round(p.coords.accuracy)]);
  navigator.geolocation.getCurrentPosition(fin,e=>{if(e.code===1)return ko(new Error(ERR_UBI(e)));
    navigator.geolocation.getCurrentPosition(fin,e2=>ko(new Error(ERR_UBI(e2))),{enableHighAccuracy:true,timeout:20000,maximumAge:0})},{enableHighAccuracy:false,timeout:8000,maximumAge:300000})})}
function vSOS(){
  $("pane").innerHTML=`<h2 style="color:#b3261e">Emergencia</h2>
  <a class="sosbig" href="tel:112">📞 Llamar al 112</a>
  <button class="btn" id="sosUb" style="width:100%;min-height:52px;font-size:16px">📍 Enviar mi ubicación por WhatsApp</button>
  ${(()=>{const sh=salidaHoyMia();return sh?`<div style="margin-top:10px">${htmlEnRuta(sh)}</div>`:""})()}
  <div id="sosPos" class="muted" style="margin:10px 0;font-size:14px"></div>
  <div class="card" style="background:#fff8f6;font-size:13.5px"><b>Si hay un accidente</b><ol style="padding-left:18px;margin:6px 0 0"><li>Protege la zona y a ti misma. No muevas a la persona herida si no hay peligro.</li><li>Llama al 112 y di dónde estáis: pueblo, carretera y punto kilométrico, y las coordenadas de aquí.</li><li>No le quites el casco.</li><li>Abrígala y quédate con ella hasta que llegue la ayuda.</li></ol></div>
  <p class="muted" style="font-size:12px">La app no sustituye al 112. Sin cobertura ni batería no puede enviar nada; si tu compañía no tiene cobertura, llama igualmente: el 112 puede entrar por la red de otra compañía si hay alguna.</p>
  <button type="button" class="btn" data-close style="width:100%">Cerrar</button>`;
  $("sheet").classList.add("on");
  const ver=async()=>{const e=$("sosPos");e.textContent="Buscando tu ubicación…";try{const[la,lo,ac]=await posicion();e.innerHTML=`Estás en <b>${la}, ${lo}</b> (±${ac} m). Díselo al 112 si te lo piden.`;return[la,lo]}catch(err){e.textContent=err.message;return null}};
  ver();
  $("sosUb").onclick=async()=>{const p=await ver();if(!p)return;const txt=`🆘 ${me.nombre||"Una socia"} del Club Ciclista Montanejos Woman necesita ayuda. Ubicación: https://maps.google.com/maps?q=${p[0]},${p[1]}`;
    if(navigator.share){try{await navigator.share({text:txt});return}catch(_){}}location.href="https://wa.me/?text="+encodeURIComponent(txt)};
}

/* ---------- marcar un punto donde estoy ---------- */
let aquiMk=null;
const centrarAqui=(q,z)=>{if(!mapa)return;mapa.setView(q,z,{animate:false});const pn=$("aquiPanel"),mr=$("mapG").getBoundingClientRect();if(pn&&!pn.hidden){const top=pn.getBoundingClientRect().top,vis=Math.max(120,top-Math.max(mr.top,70));const objetivo=Math.max(mr.top,70)+vis/2,actual=mr.top+mr.height/2;mapa.panBy([0,actual-objetivo],{animate:false})}};
const AQUI=[["En la carretera",[["cortada","⛔ Carretera cortada"],["gravilla","⚠️ Gravilla / firme malo"],["obras","🚧 Obras"],["peligro","⚠️ Aviso de peligro"],["perros","🐕 Perros sueltos"],["incomodo","😟 Tramo incómodo"],["otro","❗ Otro aviso"]]],
  ["Para parar",[["bano","🚻 Baño"],["fuente","💧 Fuente"],["bar","🥖 Bar o restaurante"],["mirador","🏞 Panorámica / mirador"],["aparcamiento","🅿️ Aparcamiento"]]],
  ["Otros",[["interes","📸 Punto de interés"],["descanso","🪑 Zona de descanso"],["batida","🦌 Batida de caza"]]]];
const AQPH={bano:"Bar de la plaza, dejan usarlo · gasolinera, pedir llave",incomodo:"Coches muy cerca, sin luz al anochecer, me siguió un coche…",peligro:"Bajada con piedra suelta, curva cerrada…",perros:"Masía con perros sueltos a la derecha",fuente:"Fuente de los Baños · potable todo el año",mirador:"Vista del embalse de Arenós",batida:"Batida el sábado, cuidado en la carretera",obras:"Obras en el puente hasta marzo",cortada:"CV-20 cortada por desprendimiento",gravilla:"Gravilla en la curva",otro:"Escribe el aviso",interes:"Ermita de San José",descanso:"Bancos y sombra",aparcamiento:"Para dejar el coche antes de la ruta"};
async function marcarAqui(){
  if((location.hash||"").slice(1)!=="mapa"){location.hash="#mapa";setTimeout(marcarAqui,400);return}
  if(!mapa)return;
  const pn=$("aquiPanel");pn.hidden=false;$("bAtras").hidden=false;window.cancelarAqui=()=>{aquiMk?.remove();aquiMk=null;modoMapa=null;pn.hidden=true;window.cancelarAqui=null};
  pn.innerHTML=`<div class="row sp" style="align-items:center;margin-bottom:6px"><button type="button" class="atras" onclick="cancelarAqui&&cancelarAqui()">‹ Volver</button><b>Marcar un punto</b><span style="width:60px"></span></div><div class="muted">📡 Buscando dónde estás… (la primera vez el móvil te pedirá permiso: dale a «Permitir»)</div>`;window.scrollTo({top:Math.max(0,$("mapG").getBoundingClientRect().top+scrollY-80),behavior:"smooth"});
  let ll,txt;
  try{const[la,lo,ac]=await posicion();ll=[la,lo];txt=`📍 Estás aquí (±${ac} m). Si no es el sitio exacto, arrastra el punto o toca en el mapa.`}
  catch(err){const c=mapa.getCenter();ll=[c.lat,c.lng];txt="⚠️ "+err.message+" Mientras tanto, puedes tocar en el mapa el sitio exacto."}
  if(!mapa)return;
  if(aquiMk)aquiMk.remove();
  aquiMk=L.marker(ll,{draggable:true,zIndexOffset:1000,icon:L.divIcon({className:"",html:'<div class="aquimk">📍</div>',iconSize:[40,40],iconAnchor:[20,38]})}).addTo(mapa);
  modoMapa="aqui";
  let movido=false;aquiMk.on("dragstart",()=>movido=true);mapa.on("click",()=>movido=true);
  if(navigator.geolocation){const wid=navigator.geolocation.watchPosition(p=>{if(!aquiMk||movido||!mapa)return;const q=[p.coords.latitude,p.coords.longitude];aquiMk.setLatLng(q);centrarAqui(q,Math.max(mapa.getZoom(),16));const t=$("aqTxt");if(t)t.textContent="📍 Estás aquí (±"+Math.round(p.coords.accuracy)+" m). Si no es el sitio exacto, arrastra el punto o toca en el mapa."},()=>{},{enableHighAccuracy:true,maximumAge:0,timeout:30000});setTimeout(()=>navigator.geolocation.clearWatch(wid),30000)}
  const ma=new Date();ma.setDate(ma.getDate()+7);
  pn.innerHTML=`<div class="row sp" style="align-items:center;margin-bottom:4px"><button type="button" class="atras" id="aqVol">‹ Volver</button><b>¿Qué hay aquí?</b><span style="width:60px"></span></div><div id="aqTxt" style="font-size:13px;margin-bottom:8px;color:var(--mute)">${esc(txt)}</div><form class="f" id="fAq">
   <label>Elige<select id="aqT">${AQUI.map(([g,os])=>`<optgroup label="${g}">${os.map(([k,t])=>`<option value="${k}">${t}</option>`).join("")}</optgroup>`).join("")}</select></label>
   <label id="aqLN">Nombre o aviso concreto<input id="aqX" maxlength="140" placeholder="${esc(AQPH.peligro)}"></label>
   <label id="aqLC">Válido hasta (vacío = siempre)<input type="date" id="aqC" value="${isoOf(ma)}"></label>
   <div class="btns"><button type="button" class="btn" id="aqNo">Cancelar</button><button class="btn p" id="aqOk">Guardar en el mapa</button></div><p class="err" id="aqErr"></p></form>`;
  const ajustar=()=>{const t=$("aqT").value,aviso=!!ZONAS[t];$("aqLC").style.display=aviso?"":"none";$("aqX").placeholder=AQPH[t]||"";$("aqX").required=t==="fuente"||t==="otro";$("aqLN").firstChild.textContent=t==="fuente"?"Nombre de la fuente":t==="otro"?"Escribe el aviso":aviso?t==="incomodo"?"Qué pasa (opcional, se publica sin tu nombre)":"Aviso concreto (opcional)":"Descripción (opcional)";$("aqOk").textContent=t==="bar"?"Seguir con los datos del bar":"Guardar en el mapa"};
  $("aqT").onchange=()=>{ajustar();if($("aqT").value==="perros")muerde()};ajustar();setTimeout(()=>centrarAqui(ll,16),60);
  const fin=()=>window.cancelarAqui&&window.cancelarAqui();
  $("aqNo").onclick=fin;$("aqVol").onclick=fin;
  $("fAq").onsubmit=async e=>{e.preventDefault();const p=aquiMk.getLatLng(),q=[+p.lat.toFixed(6),+p.lng.toFixed(6)],t=$("aqT").value,x=$("aqX").value.trim();$("aqErr").textContent="";$("aqOk").disabled=true;
    try{
      if(t==="bar"){fin();formBar(null,q);return}
      if(t==="fuente"){await ins("fuentes",{nombre:x||"Fuente",notas:null,lat:q[0],lon:q[1],autor:me.nombre});await recargar("fuentes");fin();toast("Fuente guardada en el mapa");return}
      const row={tipo:t,texto:x||null,caduca:ZONAS[t]?($("aqC").value||null):null,lat:q[0],lon:q[1],autor:t==="incomodo"?null:me.nombre};
      try{await ins("zonas",row)}catch(err){if(ZONAS[t]&&t!=="peligro")throw err;const lab=PUNTOS[t]?PUNTOS[t][1]:"Peligro";await ins("zonas",{...row,tipo:"otro",texto:lab+(x?": "+x:"")})}
      await recargar("zonas");fin();toast(ZONAS[t]?"Aviso guardado en el mapa":"Punto guardado en el mapa");
    }catch(err){if($("aqErr"))$("aqErr").textContent="No se pudo guardar: "+err.message}if($("aqOk"))$("aqOk").disabled=false};
}

/* ---------- fotos: fecha automática (EXIF) y título ---------- */
async function exifFecha(file){
  try{const b=new DataView(await file.slice(0,262144).arrayBuffer());if(b.getUint16(0)!==0xFFD8)return null;let o=2;
    while(o<b.byteLength-4){const m=b.getUint16(o),len=b.getUint16(o+2);if(m===0xFFE1&&b.getUint32(o+4)===0x45786966){const t=o+10,le=b.getUint16(t)===0x4949;
        const u16=p=>b.getUint16(p,le),u32=p=>b.getUint32(p,le);let fecha=null,exifOff=null;
        const leer=ifd=>{const n=u16(t+ifd);for(let i=0;i<n;i++){const e=t+ifd+2+i*12,tag=u16(e);if(tag===0x8769)exifOff=u32(e+8);if(tag===0x9003||tag===0x0132){const p=t+u32(e+8);let s="";for(let k=0;k<19;k++)s+=String.fromCharCode(b.getUint8(p+k));if(tag===0x9003||!fecha)fecha=s}}};
        leer(u32(t+4));if(exifOff)leer(exifOff);
        const mm=fecha&&fecha.match(/^(\d{4}):(\d\d):(\d\d)/);return mm&&mm[1]!=="0000"?mm[1]+"-"+mm[2]+"-"+mm[3]:null}
      if((m&0xFF00)!==0xFF00)break;o+=2+len}}catch(_){}return null}
const metaFoto=f=>{let t=f.titulo||"",d=f.fecha_foto||"";const h=(f.url||"").split("#")[1];if(h){const q=new URLSearchParams(h);t=t||q.get("t")||"";d=d||q.get("f")||""}return{t,d}};
const urlLimpia=u=>(u||"").split("#")[0];
const fFoto=d=>{if(!d)return "";const[y,m,dd]=d.split("-").map(Number);return dd+" "+["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"][m-1]+" "+y};
async function insFoto(row,t,d){try{return await ins("fotos",{...row,titulo:t||null,fecha_foto:d||null})}catch(err){if(!/column|schema|titulo|fecha_foto/i.test(err.message))throw err;const q=new URLSearchParams();if(t)q.set("t",t);if(d)q.set("f",d);return await ins("fotos",{...row,url:row.url+(q.toString()?"#"+q.toString():"")})}}
async function formFotos(files,salida){
  const items=await Promise.all(files.map(async f=>({f,d:await exifFecha(f)||isoOf(new Date(f.lastModified||Date.now())),src:URL.createObjectURL(f)})));
  $("pane").innerHTML=`<h2>Subir ${items.length} foto${items.length>1?"s":""}</h2><form class="f" id="fFo">${items.map((x,i)=>`<div class="fotoit"><img src="${x.src}" alt=""><div class="grow f" style="gap:6px"><input id="foT${i}" maxlength="80" placeholder="Título (opcional)"><label style="font-size:12px">Fecha de la foto<input type="date" id="foD${i}" value="${x.d}"></label></div></div>`).join("")}
  <div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p" id="foOk">Subir</button></div><p class="err" id="foErr"></p></form>`;
  $("sheet").classList.add("on");
  $("fFo").onsubmit=async e=>{e.preventDefault();$("foOk").disabled=true;$("foErr").textContent="Subiendo…";
    try{for(let i=0;i<items.length;i++){const url=await subir("fotos",await reducir(items[i].f),"jpg","image/jpeg");await insFoto(Object.assign(String(salida||"").startsWith("v:")?{viaje_id:salida.slice(2)}:{salida_id:salida||null},{url,autor:me.nombre}),$("foT"+i).value.trim(),$("foD"+i).value);$("foErr").textContent="Subidas "+(i+1)+" de "+items.length+"…"}
      items.forEach(x=>URL.revokeObjectURL(x.src));cerrar();await recargar("fotos");toast("Fotos subidas")}catch(err){$("foErr").textContent=err.message;$("foOk").disabled=false}};
}
function htmlGal(fs){return `<div class="gal">${fs.map(f=>{const m=metaFoto(f);return `<button data-foto="${esc(f.id)}" aria-label="Ver foto"><img loading="lazy" src="${esc(urlLimpia(f.url))}" alt="">${m.t||m.d?`<span class="cap">${m.t?`<b>${esc(m.t)}</b>`:""}${m.d?`<small>${esc(fFoto(m.d))}</small>`:""}</span>`:""}</button>`}).join("")}</div>`}
const ordenFotos=fs=>fs.slice().sort((a,b)=>(metaFoto(b).d||b.creado||"").localeCompare(metaFoto(a).d||a.creado||"")||String(b.creado).localeCompare(String(a.creado)));
function verFoto(id){const f=D.fotos.find(x=>String(x.id)===String(id));if(!f)return;const m=metaFoto(f);
  $("lbImg").src=urlLimpia(f.url);$("lbCap").innerHTML=`${m.t?`<b>${esc(m.t)}</b>`:""}${m.d?`<span>${esc(fFoto(m.d))}</span>`:""}<span class="muted2">${esc(f.autor||"")}</span>${puedo(f)?`<button id="lbEd">✏️ ${m.t?"Cambiar título":"Poner título"}</button><button id="lbDel">🗑 Borrar</button>`:""}`;$("lb").classList.add("on");
  if($("lbDel"))$("lbDel").onclick=async ev=>{ev.stopPropagation();if(!confirm("¿Borrar esta foto?"))return;try{try{await borrarFotos([f.id])}catch(_){await del("fotos",f.id)}$("lb").classList.remove("on");await recargar("fotos");fotoFuera()}catch(err){toast(err.message)}};
  if($("lbEd"))$("lbEd").onclick=async ev=>{ev.stopPropagation();const t=window.prompt("Título de la foto",m.t);if(t===null)return;
    try{try{await upd("fotos",f.id,{titulo:t.trim()||null})}catch(err){if(!/column|schema|titulo/i.test(err.message))throw err;const q=new URLSearchParams();if(t.trim())q.set("t",t.trim());if(m.d)q.set("f",m.d);await upd("fotos",f.id,{url:urlLimpia(f.url)+(q.toString()?"#"+q.toString():"")})}
      await recargar("fotos");verFoto(f.id);toast("Título guardado")}catch(err){toast(err.message)}}}

/* ---------- en ruta: pinchazo / me quedo atrás ---------- */
const GRUPO=[["pinchazo","🔧","He pinchado"],["atras","🐢","Me quedo atrás"],["averia","⚙️","Tengo una avería"],["ok","✅","Ya estoy bien"]];
const salidaHoyMia=()=>D.salidas.find(s=>s.fecha===hoyISO()&&!acabada(s)&&s.estado!=="cancelada"&&asis(s.id).some(a=>a.device===me.device&&(a.estado==="voy"||a.estado==="quizas")));
function htmlEnRuta(s){return `<div class="card enruta"><h3>🚴 En ruta</h3><div class="muted" style="font-size:13px;margin:2px 0 8px">Avisa al resto del grupo de esta salida. Les llega al móvil con tu ubicación.</div><div class="grupo">${GRUPO.map(([k,e,t])=>`<button class="btn" data-grupo="${k}" data-gsal="${esc(s.id)}"><span>${e}</span>${t}</button>`).join("")}</div><button class="btn ${CAIDA.on?"r":""}" data-caida="${esc(s.id)}" style="width:100%;margin-top:8px">${CAIDA.on?"🛡 Detector de caídas activo · Desactivar":"🛡 Activar detector de caídas"}</button><div class="muted" style="font-size:12px;margin-top:4px">Si detecta un golpe fuerte y luego no te mueves, te pregunta si estás bien. Si no respondes en 30 s, avisa al grupo con tu ubicación. Deja la app abierta.</div></div>`}
async function avisoGrupo(sid,motivo){const g=GRUPO.find(x=>x[0]===motivo);if(!g)return;
  if(motivo!=="ok"&&!confirmar(g[1]+" ¿Avisar al grupo de que "+g[2].toLowerCase()+"?"))return;
  toast("Avisando al grupo…");let la=null,lo=null;try{const p=await Promise.race([posicion(),new Promise((_,ko)=>setTimeout(()=>ko(new Error("t")),9000))]);la=p[0];lo=p[1]}catch(_){}
  try{const r=await fetch(CFG.url+"/functions/v1/avisar",{method:"POST",headers:{"Content-Type":"application/json",apikey:CFG.key,"x-club":me.club,"x-device":me.device},body:JSON.stringify({tipo:"grupo",salida_id:sid,motivo,nombre:me.nombre,lat:la,lon:lo,club:me.club,device:me.device})});const j=await r.json();
    toast(j.enviados?"Aviso enviado a "+j.enviados+" compañera"+(j.enviados===1?"":"s"):"Aviso enviado. Ojo: nadie más del grupo tiene los avisos activados");if(motivo==="pinchazo"&&j.enviados)chispa([CHISPAS.pinchazo],3200)}catch(_){toast("No se ha podido enviar. ¿Tienes cobertura?")}}

/* ---------- reto del mes entre todas ---------- */
const MESN=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const mesAct=()=>hoyISO().slice(0,7);
const kmMes=m=>D.salidas.filter(s=>s.fecha.startsWith(m)&&s.fecha<=hoyISO()&&s.estado!=="cancelada").reduce((n,s)=>n+(+s.km||0)*asis(s.id).filter(a=>a.estado==="voy").length,0);
function htmlReto(){const m=mesAct(),r=D.retos.find(x=>x.mes===m);if(!r)return "";const k=Math.round(kmMes(m)),p=Math.min(100,Math.round(k/r.objetivo*100));
  return `<div class="reto"><div class="row sp" style="align-items:baseline"><b>🎯 Reto de ${MESN[+m.slice(5)-1]}</b><span>${p>=100?"¡Conseguido! 🏆":p+" %"}</span></div><div class="rtxt">${r.texto?esc(r.texto):`${r.objetivo.toLocaleString("es-ES")} km entre todo el club`}</div><div class="rbar"><i style="width:${p}%"></i></div><div class="rnum">${k.toLocaleString("es-ES")} de ${r.objetivo.toLocaleString("es-ES")} km · cuentan los km de cada salida por cada uno que va</div></div>`}

/* ---------- pasaporte de puertos ---------- */
const hechoP=(pid,dv=me.device)=>D.puertos_hechos.some(h=>h.puerto_id===pid&&h.device===dv);
function vPuertos(){const ps=D.puertos.slice().sort((a,b)=>a.nombre.localeCompare(b.nombre,"es"));const mios=ps.filter(p=>hechoP(p.id)).length;
  const rk={};D.puertos_hechos.forEach(h=>{rk[h.device]=rk[h.device]||{n:h.nombre,c:0};rk[h.device].c++});const top=Object.values(rk).sort((a,b)=>b.c-a.c).slice(0,10);
  $("view").innerHTML=`<div class="puhead"><div style="font-size:24px;font-weight:800">⛰ Pasaporte de puertos</div><div style="opacity:.95">Marca las subidas de la zona que has hecho.</div><div class="pubig">${mios}<small> de ${ps.length}</small></div>${ps.length&&mios===ps.length?`<div>🏆 ¡Rey de la montaña! Los tienes todos.</div>`:""}</div>
  <div class="card">${ps.map(p=>{const h=hechoP(p.id),n=D.puertos_hechos.filter(x=>x.puerto_id===p.id).length;return `<div class="row sp cm" style="align-items:center"><span><b>${h?"✅ ":""}${esc(p.nombre)}</b><br><span class="muted" style="font-size:13px">${[p.altitud?p.altitud+" m":"",p.km?p.km+" km":"",p.pendiente?p.pendiente+" %":"",p.notas||""].filter(Boolean).map(esc).join(" · ")}${n?` · subido por ${n}`:""}</span></span><span style="display:flex;gap:6px"><button class="btn sm ${h?"":"p"}" data-puerto="${esc(p.id)}">${h?"Quitar":"¡Subido!"}</button>${puedo(p)?`<button class="btn sm r" data-delp="${esc(p.id)}" aria-label="Borrar puerto">✕</button>`:""}</span></div>`}).join("")||'<p class="muted">Todavía no hay puertos.</p>'}</div>
  ${top.length?`<h2>👑 Reyes de la montaña</h2><div class="card"><table class="tbl">${top.map((o,i)=>`<tr><td>${i+1}</td><td>${esc(o.n||"")}</td><td style="text-align:right">${o.c} puerto${o.c===1?"":"s"}</td></tr>`).join("")}</table></div>`:""}
  <div class="card"><h3>Añadir un puerto</h3><form class="f" id="fPu" style="margin-top:8px"><label>Nombre<input id="puN" required maxlength="60" placeholder="Puerto de…"></label><div class="two"><label>Altitud (m)<input id="puA" type="number" inputmode="numeric"></label><label>Km de subida<input id="puK" type="number" inputmode="decimal" step="0.1"></label></div><div class="two"><label>Pendiente media (%)<input id="puP" type="number" inputmode="decimal" step="0.1"></label><label>Dónde está<input id="puX" maxlength="80" placeholder="Carretera, pueblo…"></label></div><button class="btn p">Añadir</button></form></div>`;
  $("view").querySelectorAll("[data-puerto]").forEach(b=>b.onclick=async()=>{const pid=b.dataset.puerto,id=pid+":"+me.device;try{if(hechoP(pid))await del("puertos_hechos",id);else{await ins("puertos_hechos",{id,puerto_id:pid,nombre:me.nombre});const k="ccmm-p1-"+pid;if(!LS(k)){LS(k,"1");en1920()}else toast("⛰ ¡Puerto al pasaporte!")}await recargar("puertos_hechos")}catch(e){toast(e.message)}});
  $("view").querySelectorAll("[data-delp]").forEach(b=>b.onclick=async()=>{if(!confirmar("¿Borrar este puerto de la lista?"))return;try{await del("puertos",b.dataset.delp);await recargar("puertos")}catch(e){toast(e.message)}});
  $("fPu").onsubmit=async e=>{e.preventDefault();const n=$("puN").value.trim();if(D.puertos.some(p=>p.nombre.toLowerCase()===n.toLowerCase())){toast("Ese puerto ya está");return}
    try{await ins("puertos",{nombre:n,altitud:+$("puA").value||null,km:+$("puK").value||null,pendiente:+$("puP").value||null,notas:$("puX").value.trim()||null,autor:me.nombre});await recargar("puertos");toast("Puerto añadido")}catch(err){toast(err.message)}};
}

/* ---------- el año del club ---------- */
function datosAnio(a,dev){const ys=D.salidas.filter(s=>s.fecha.startsWith(String(a))&&s.fecha<=hoyISO()&&s.estado!=="cancelada");
  const voy=s=>asis(s.id).filter(x=>x.estado==="voy");const mias=dev?ys.filter(s=>voy(s).some(x=>x.device===dev)):ys;
  const km=mias.reduce((n,s)=>n+(+s.km||0)*(dev?1:voy(s).length),0),des=mias.reduce((n,s)=>n+(+s.desnivel||0)*(dev?1:voy(s).length),0);
  const bares={};mias.forEach(s=>{if(s.almuerzo_id)bares[s.almuerzo_id]=(bares[s.almuerzo_id]||0)+1});const bt=Object.entries(bares).sort((x,y)=>y[1]-x[1])[0];
  const larga=mias.slice().sort((x,y)=>(+y.km||0)-(+x.km||0))[0];const mes={};mias.forEach(s=>{const m=+s.fecha.slice(5,7);mes[m]=(mes[m]||0)+1});const mt=Object.entries(mes).sort((x,y)=>y[1]-x[1])[0];
  const mods={};mias.forEach(s=>mods[s.modalidad]=(mods[s.modalidad]||0)+1);const md=Object.entries(mods).sort((x,y)=>y[1]-x[1])[0];
  const soc={};ys.forEach(s=>voy(s).forEach(x=>{soc[x.device]=soc[x.device]||{n:x.nombre,c:0,k:0};soc[x.device].c++;soc[x.device].k+=+s.km||0}));const ss=Object.values(soc);
  const madr=mias.filter(s=>(s.hora||"9")<"07:00").length;
  return{n:mias.length,km:Math.round(km),des:Math.round(des),bar:bt?bar(bt[0]):null,barN:bt?bt[1]:0,larga,mes:mt?MESN[mt[0]-1]:"",mod:md?md[0]:"",
    top:ss.sort((x,y)=>y.c-x.c)[0],topKm:ss.slice().sort((x,y)=>y.k-x.k)[0],socios:ss.length,madr,
    fotos:D.fotos.filter(f=>String(f.creado||"").startsWith(String(a))&&(!dev||f.device===dev)).length,puertos:dev?D.puertos_hechos.filter(h=>h.device===dev).length:D.puertos_hechos.length}}
function vResumen(){const a=new Date().getFullYear(),c=datosAnio(a),y=datosAnio(a,me.device),f=x=>Number(x||0).toLocaleString("es-ES");
  const slide=(e,big,t,sub,col)=>`<div class="wslide" style="background:${col}"><div class="we">${e}</div><div class="wbig${typeof big==="number"?"":" wtxt"}" data-n="${typeof big==="number"?big:""}">${typeof big==="number"?f(big):esc(big)}</div><div class="wt">${t}</div>${sub?`<div class="ws">${sub}</div>`:""}</div>`;
  let h=`<div class="whead"><div style="font-size:14px;opacity:.9">Club Ciclista Montanejos Woman</div><div style="font-size:30px;font-weight:800;line-height:1.1">El año del club<br>${a}</div></div>
  <h2>Entre todos</h2><div class="wgrid">
  ${slide("🚴",c.n,"salidas","",`linear-gradient(135deg,#3f7a17,#72b43a)`)}
  ${slide("🛣",c.km,"km entre todas","sumando lo de cada uno",`linear-gradient(135deg,#1e6fd9,#5aa2f0)`)}
  ${slide("⛰",c.des,"m de desnivel","entre todas",`linear-gradient(135deg,#6b4a2b,#a47148)`)}
  ${slide("👥",c.socios,"ciclistas han salido","",`linear-gradient(135deg,#7b1fa2,#b45cd6)`)}
  ${c.larga?slide("🏁",(+c.larga.km||0),"km la salida más larga",esc(c.larga.titulo)+" · "+esc(fDia(c.larga.fecha)),`linear-gradient(135deg,#c62828,#ef6a5a)`):""}
  ${c.bar?slide("🥖",c.bar.nombre,"el almuerzo favorito",c.barN+" veces",`linear-gradient(135deg,#e08a00,#f4b84a)`):""}
  ${c.top?slide("🥇",c.top.n,"el que más ha salido",c.top.c+(c.top.c===1?" salida":" salidas"),`linear-gradient(135deg,#00838f,#4fc3cf)`):""}
  ${c.topKm&&c.topKm!==c.top?slide("💪",c.topKm.n,"el que más km lleva",f(Math.round(c.topKm.k))+" km",`linear-gradient(135deg,#ad1457,#e3608f)`):""}
  ${c.mes?slide("📅",c.mes,"el mes con más salidas","",`linear-gradient(135deg,#5d4037,#8d6e63)`):""}
  ${slide("📷",c.fotos,"fotos subidas","",`linear-gradient(135deg,#37474f,#78909c)`)}
  </div>
  ${htmlFotosAnio(a)}
  <h2>Tu año</h2><div class="wyo" id="wyo"><div style="font-size:13px;opacity:.9">${esc(me.nombre)} · ${a}</div>
  <div class="wyog"><div><b>${f(y.n)}</b>salidas</div><div><b>${f(y.km)}</b>km</div><div><b>${f(y.des)}</b>m desnivel</div><div><b>${f(y.puertos)}</b>puertos</div></div>
  ${y.bar?`<div>🥖 Tu almuerzo favorito: <b>${esc(y.bar.nombre)}</b></div>`:""}${y.madr?`<div>🐓 ${y.madr} salida${y.madr===1?"":"s"} antes de las 7</div>`:""}${!y.n?`<div>Este año todavía no te has apuntado a ninguna salida con «Voy». ¡El año que viene sí!</div>`:""}</div>
  <button class="btn p" id="wShare" style="width:100%;margin-top:10px">📤 Compartir mi año</button>
  <p class="muted" style="font-size:12px;text-align:center">Cuenta las salidas en las que cada uno pulsó «Voy». La app empezó en diciembre de 2026: el resumen se irá llenando.</p>`;
  $("view").innerHTML=h;
  $("view").querySelectorAll(".wbig[data-n]").forEach(el=>{const n=+el.dataset.n;if(!n)return;let t0=null;const st=ts=>{t0=t0||ts;const p=Math.min(1,(ts-t0)/900);el.textContent=f(Math.round(n*(1-Math.pow(1-p,3))));if(p<1)requestAnimationFrame(st)};requestAnimationFrame(st)});
  $("wShare").onclick=async()=>{const cv=document.createElement("canvas");cv.width=1080;cv.height=1350;const x=cv.getContext("2d");const g=x.createLinearGradient(0,0,1080,1350);g.addColorStop(0,"#3f7a17");g.addColorStop(1,"#1e6fd9");x.fillStyle=g;x.fillRect(0,0,1080,1350);
    x.fillStyle="#fff";x.textAlign="center";x.font="600 44px Ubuntu,system-ui,sans-serif";x.fillText("Club Ciclista Montanejos Woman",540,120);x.font="800 96px Ubuntu,system-ui,sans-serif";x.fillText("Mi año "+a,540,250);x.font="500 52px Ubuntu,system-ui,sans-serif";x.fillText(me.nombre,540,330);
    [[f(y.n),"salidas"],[f(y.km),"km"],[f(y.des),"m de desnivel"],[f(y.puertos),"puertos"]].forEach(([v,t],i)=>{const cx=i%2?790:290,cy=520+Math.floor(i/2)*300;x.fillStyle="rgba(255,255,255,.18)";x.beginPath();x.roundRect(cx-220,cy-150,440,250,36);x.fill();x.fillStyle="#fff";x.font="800 120px Ubuntu,system-ui,sans-serif";x.fillText(v,cx,cy+10);x.font="500 46px Ubuntu,system-ui,sans-serif";x.fillText(t,cx,cy+75)});
    x.font="500 46px Ubuntu,system-ui,sans-serif";let yy=1140;if(y.bar){x.fillText("🥖 "+y.bar.nombre,540,yy);yy+=70}
    cv.toBlob(async bl=>{const fi=new File([bl],"mi-año-"+a+".png",{type:"image/png"});if(navigator.canShare&&navigator.canShare({files:[fi]})){try{await navigator.share({files:[fi],text:"Mi año en el Club Ciclista Montanejos Woman 🚴"});return}catch(_){return}}const u=URL.createObjectURL(bl);const l=document.createElement("a");l.href=u;l.download=fi.name;document.body.appendChild(l);l.click();l.remove();toast("Imagen descargada")},"image/png")};
}

/* ---------- GPX ---------- */
const GPX={};
async function gpx(url){
  if(!url)return null;if(!GPX[url])GPX[url]=fetch(url).then(r=>r.text()).then(t=>{
    const doc=new DOMParser().parseFromString(t,"application/xml");
    const pts=[...doc.querySelectorAll("trkpt,rtept")].map(p=>[+p.getAttribute("lat"),+p.getAttribute("lon"),+(p.querySelector("ele")?.textContent||0)]);
    let km=0,up=0;for(let i=1;i<pts.length;i++){km+=dist(pts[i-1],pts[i]);const de=pts[i][2]-pts[i-1][2];if(de>0)up+=de}
    return{pts,km,up:Math.round(up)}}).catch(()=>null);
  return GPX[url];
}
function dist(a,b){const R=6371,r=Math.PI/180,dl=(b[0]-a[0])*r,dn=(b[1]-a[1])*r,x=Math.sin(dl/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
function perfil(cv,pts){
  const w=cv.clientWidth,h=70;cv.width=w*2;cv.height=h*2;const x=cv.getContext("2d");x.scale(2,2);
  const e=pts.map(p=>p[2]);const mn=Math.min(...e),mx=Math.max(...e)||1;x.beginPath();x.moveTo(0,h);
  pts.forEach((p,i)=>x.lineTo(i/(pts.length-1)*w,h-4-(p[2]-mn)/((mx-mn)||1)*(h-14)));x.lineTo(w,h);x.closePath();x.fillStyle="#cfe5b8";x.fill();
  x.fillStyle="#55604c";x.font="11px Ubuntu,sans-serif";x.fillText(Math.round(mx)+" m",4,12);
}

/* ---------- mapas ---------- */
let mapa=null;
function nuevoMapa(el,center,z){if(!window.L)return null;const m=L.map(el,{zoomControl:true,attributionControl:true}).setView(center||MONTANEJOS,z||11);L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:18,attribution:"© OpenStreetMap"}).addTo(m);return m}
const pin=(c,t)=>L.divIcon({className:"",html:`<div style="background:${c};color:#fff;border-radius:14px;padding:3px 7px;font:700 12px Ubuntu,sans-serif;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);white-space:nowrap">${t}</div>`,iconSize:null});

/* ---------- navegación ---------- */
let RUTA_ANT="",RUTA_PREV="",ENTRANDO=false;
function route(){
  const h=(location.hash||"#salidas").slice(1);const[v,id]=h.split(/-(.+)/);marcarVisto();if(v==="salidas"||!v)checkCama();document.documentElement.classList.toggle("grande",!!LS("ccmm-grande")&&v!=="mapa");
  document.querySelectorAll(".tabs a").forEach(a=>a.classList.toggle("on",a.dataset.t===v||(v==="salida"&&a.dataset.t==="salidas")||(v==="bar"&&a.dataset.t==="bares")));
  heroMaps.forEach(x=>x.remove());heroMaps=[];if(mapa){mapa.remove();mapa=null}aquiMk=null;window.cancelarAqui=null;if(modoMapa==="aqui")modoMapa=null;
  const fn={salidas:vSalidas,salida:vSalida,lista:vLista,bares:vBares,bar:vBar,mapa:vMapa,fotos:vFotos,club:vClub,rutas:vRutas,fijas:vFijas,marchas:vMarchas,pedidos:vPedidos,pedido:vPedido,socios:vSocias,avisosapp:vAvisosApp,ajustes:vAjustes,dev:vDev,puertos:vPuertos,resumen:vResumen,...(CLUB_CONSTITUIDO?{documentos:vDocs}:{}),cal:vCal,junta:vJunta,calor:vCalor,bolsa:vBolsa,sola:vSola,viaje:vViaje}[v]||vSalidas;
  const cur=v+(id?"-"+id:"");ENTRANDO=RUTA_ANT!==cur;if(ENTRANDO){RUTA_PREV=RUTA_ANT;RUTA_ANT=cur}
  const y=ENTRANDO?0:window.scrollY;$("view").innerHTML="";fn(id);window.scrollTo(0,y);if(PILA.length>1&&PILA[PILA.length-2]===cur)PILA.pop();else if(PILA[PILA.length-1]!==cur)PILA.push(cur);
  $("bAtras").hidden=(v==="salidas"||!v)&&!id;
  $("devTag").hidden=!me.dev;
}
/* ---------- volver atrás ---------- */
const PESTANAS=["salidas","bares","mapa","fotos","club"],PILA=[];
const PADRE={viaje:"marchas",calor:"mapa",bolsa:"club",sola:"salidas",junta:"club",documentos:"club",puertos:"club",resumen:"club",salida:"salidas",bar:"bares",lista:"bares",rutas:"club",fijas:"club",marchas:"club",pedidos:"club",pedido:"pedidos",socios:"club",avisosapp:"ajustes",dev:"ajustes",ajustes:"salidas"};
function atras(){if(window.cancelarAqui){window.cancelarAqui();return}if(PILA.length>1)history.back();else{const v=(location.hash||"#salidas").slice(1).split(/-(.+)/)[0];location.replace("#"+(PADRE[v]||"salidas"))}}
$("bAtras").onclick=atras;
// deslizar desde el borde izquierdo
let tx=null,ty=0;
document.addEventListener("touchstart",e=>{const t=e.touches[0];tx=(t.clientX<28&&!$("bAtras").hidden&&!$("sheet").classList.contains("on")&&!e.target.closest(".mapbig,.map"))?t.clientX:null;ty=t.clientY},{passive:true});
document.addEventListener("touchend",e=>{if(tx===null)return;const t=e.changedTouches[0];if(t.clientX-tx>70&&Math.abs(t.clientY-ty)<60)atras();tx=null},{passive:true});
// botón atrás del móvil: primero cierra la ventana o la foto abierta
let modalAbierto=false;
const verModal=()=>{const on=$("sheet").classList.contains("on")||$("lb").classList.contains("on");
  if(on&&!modalAbierto){modalAbierto=true;history.pushState({modal:1},"",location.href)}
  else if(!on&&modalAbierto){modalAbierto=false;if(history.state&&history.state.modal)history.back()}};
new MutationObserver(verModal).observe($("sheet"),{attributes:true,attributeFilter:["class"]});
new MutationObserver(verModal).observe($("lb"),{attributes:true,attributeFilter:["class"]});
window.addEventListener("popstate",()=>{if(modalAbierto){modalAbierto=false;$("sheet").classList.remove("on");$("lb").classList.remove("on")}});
window.addEventListener("hashchange",route);

/* ---------- vistas: salidas ---------- */
let filtroMod="Todas";
function badge(mod,size=46){const m=MOD[mod]||MOD.Carretera;return `<div class="badge" style="width:${size}px;height:${size}px"><img src="${m.logo}" alt="${esc(mod)}" onerror="if(!this.dataset.r){this.dataset.r=1;this.src=this.src.split('?')[0]+'?r='+Date.now()}"></div>`}
let SALTOK=0;
function ideasCarr(){const xs=rutasOrd().filter(deCarr);if(!xs.length)return "";const d=Math.floor(Date.now()/6048e5)%xs.length,el=xs.slice(d).concat(xs.slice(0,d)).slice(0,3).sort((a,b)=>(+a.km||0)-(+b.km||0));
  return `<div class="row sp" style="align-items:baseline"><div class="lbl">Ideas de carretera</div><a href="#rutas" style="font-size:13px;color:var(--gd);font-weight:600;text-decoration:none">Ver todas ›</a></div>${el.map(x=>{const b=bar(x.almuerzo_id);return `<div class="item idea">${badge("Carretera",44)}<div class="grow"><div class="t">${esc(x.nombre)}</div><div class="muted">${[x.km?esc(x.km)+" km":"",x.desnivel?esc(x.desnivel)+" m":"",b?"🥖 "+esc(b.nombre):""].filter(Boolean).join(" · ")}</div></div><button class="btn sm p" data-usar="${esc(x.id)}">Salir</button></div>`}).join("")}`}
function vSalidas(){const tok=++SALTOK,vivo=()=>tok===SALTOK;
  const prT=proximas().filter(s=>s.estado!=="cancelada"||cancNueva(s));
  const pr=prT.filter(s=>filtroMod==="Todas"||s.modalidad===filtroMod);
  const next=pr.find(s=>s.estado!=="cancelada");
  let h="";
  h+=`<div class="saludo" id="saludo"><div class="sg"><div class="st">${saludoTxt()}, ${esc((me.nombre||"").split(" ")[0]||"ciclista")}</div><div class="sd">${esc((d=>d[0].toUpperCase()+d.slice(1))(new Date().toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"long"})))}</div><div class="sd" id="sDonde"></div></div><div class="sw" id="swx"><span class="muted">…</span></div></div>`;
  const pintaSal=(w,etq)=>{const e=$("swx"),c=$("saludo");if(!e||!vivo())return;c.querySelectorAll(".se,.sb,.sm").forEach(x=>x.remove());if(!w){e.innerHTML="";return}const ic=WCODE(w.c),noche=w.dia===false;
    c.classList.toggle("noche",noche);e.innerHTML=`<div class="si">${noche&&w.c<2?"🌙":ic[0]}</div><div><div class="stt">${w.t}°</div><div class="sdd">${esc(ic[1])}</div></div>`;
    c.insertAdjacentHTML("beforeend",`<div class="se">${etq}</div><div class="sb"><span>🌡 sensación ${w.st}°</span><span>💨 ${w.v} km/h${w.r>=40?` · rachas ${w.r}`:""}</span><span>💧 ${w.p}% lluvia</span></div><div class="sm">${esc(w.frase)}</div>`)};
  if(next)meteo(next).then(R=>{const e=$("swx");if(!e||!vivo())return;
      if(!R){e.innerHTML="";return}
      if(R.fuera){e.innerHTML="";$("saludo").querySelectorAll(".se,.sb,.sm").forEach(x=>x.remove());$("saludo").insertAdjacentHTML("beforeend",`<div class="se">🗓 Próxima salida: ${esc(fDia(next.fecha))} · ${esc(next.hora||"")}</div><div class="sm">La previsión del tiempo aparece unos 15 días antes.</div>`);return}
      const a=R.avisos[0];$("saludo").classList.add(R.nivel>=3?"peligro":R.nivel===2?"cuidado":"ok");
      pintaSal({t:R.tmin===R.tmax?R.tmax:R.tmin+"–"+R.tmax,st:R.st,c:R.c,v:R.v,r:R.r,p:R.p,dia:true,frase:a?a.ic+" "+a.t+(R.avisos.length>1?" · y "+(R.avisos.length-1)+" aviso"+(R.avisos.length>2?"s":"")+" más":""):"🚴 Buen tiempo previsto para la salida."},`🗓 Tiempo para la próxima salida: <b>${esc(fDia(next.fecha))} · ${esc(next.hora||"08:00")}–${R.fin}</b>`)});
  dondeEstoy().then(d=>{if(!vivo())return;const e=$("sDonde");if(e)e.textContent="📍 "+d.n;
    if(!next)ahoraMontanejos(d.la,d.lo).then(w=>w&&pintaSal({...w,frase:fraseTiempo(w)},"🕒 El tiempo ahora · no hay salidas programadas"))});
  {const ay=new Date(Date.now()-864e5).toLocaleDateString("sv-SE");D.salidas.filter(s=>s.estado!=="cancelada"&&(s.fecha===hoyISO()&&acabada(s)||s.fecha===ay)).sort((a,b)=>(b.fecha+(b.hora||"")).localeCompare(a.fecha+(a.hora||""))).slice(0,3).forEach(s=>{const fue=asis(s.id).filter(a=>a.estado==="voy"),yo=fue.some(a=>a.device===me.device),vs=vals(v=>v.salida_id===s.id),mio=vs.some(v=>v.device===me.device),med=vs.length?vs.reduce((n,v)=>n+(v.nota||0),0)/vs.length:0,b=bar(s.almuerzo_id);
    h+=`<div class="hecha" data-go="#salida-${esc(s.id)}"><div class="hechat"><span class="hechab">✓ Realizada${s.fecha===hoyISO()?" hoy":" ayer"}</span><b>${esc(s.titulo)}</b><span class="muted">${[s.km?esc(s.km)+" km":"",fue.length?fue.length+(fue.length===1?" fue":" fueron"):"",b?"🥖 "+esc(b.nombre):"",vs.length?"⭐ "+fmtN(med)+" ("+vs.length+")":""].filter(Boolean).join(" · ")}</span></div><button class="btn ${yo&&!mio?"p":""}" data-val="${esc(s.id)}">${yo&&!mio?"⭐ Valorar":"Ver valoraciones"}</button></div>`})}
  almPendientes().forEach(s=>{const b=bar(s.almuerzo_id);h+=`<div class="abanner"><div><b>🏁 ¿Cómo fue «${esc(s.titulo)}»?</b><br><span class="muted">Di dónde almorzasteis y tomasteis la cerveza${b?" (estaba previsto "+esc(b.nombre)+")":""}.</span></div><div class="row" style="gap:8px">${s.fecha===hoyISO()&&!s.almuerzo_ok?`<button class="btn almaqui" style="margin:0;flex:1" data-almaqui="${esc(s.id)}">🥖 Estamos almorzando aquí</button>`:""}<button class="btn p" style="flex:1" data-fin="${esc(s.id)}">Contestar</button></div></div>`});
  proximas().filter(cancNueva).forEach(s=>{h+=`<div class="cbanner"><a href="#salida-${esc(s.id)}">❌ <b>Salida cancelada:</b> ${esc(s.titulo)} · ${esc(fDia(s.fecha))}${s.hora?" · "+esc(s.hora.slice(0,5)):""}${s.motivo_cancel?`<br><span class="cmot">Motivo: ${esc(s.motivo_cancel)}</span>`:""} ›</a><button data-cvista="${esc(s.id)}" aria-label="Entendido">Entendido</button></div>`});
  h+=htmlReto();
  h+=htmlAvisoEspacio();
  h+=htmlViajeInicio();
  {const sh=salidaHoyMia();if(sh)h+=`<a class="enrutab" href="#salida-${esc(sh.id)}">🚴 Hoy sales: <b>${esc(sh.titulo)}</b> · ¿pinchazo o te quedas atrás? Avisa al grupo ›</a>`}
  {const sc=casaPend();if(sc)h+=`<div class="casab"><span>🏠 <b>¿Ya has llegado a casa?</b><br><small>${esc(sc.titulo)}</small></span><button class="btn p sm" data-encasa="${esc(sc.id)}">Sí, en casa</button></div>`}
  h+=htmlSolasInicio();
  {const pv=pendValorar();if(pv)h+=`<a class="vbanner" href="#salida-${esc(pv.id)}">⭐ <b>¿Qué tal fue «${esc(pv.titulo)}»?</b> · valora la ruta ›</a>`}
  if(!pushOk())h+=`<a class="pbanner" href="#avisosapp">🔕 <b>No te llegan los avisos del club</b> · toca para activarlos en este móvil ›</a>`;
  {const nt=sinLeer().length;if(nt)h+=`<a class="tbanner" href="#club">📌 <b>${nt>1?nt+" anuncios nuevos":"Nuevo anuncio"}</b> en el tablón · toca para leerlo ›</a>`}
  if(new Date().getMonth()===11&&pasadas().length)h+=`<a class="wbanner" href="#resumen">📊 <b>El año del club ${new Date().getFullYear()}</b> · mira el resumen ›</a>`;
  const avisosZona=zonasVivas();
  if(avisosZona.length)h+=`<div class="aviso"><b>⚠️ En la carretera:</b> ${avisosZona.slice(0,2).map(z=>esc(ZONAS[z.tipo]||z.tipo)+(z.texto?" · "+esc(z.texto):"")).join(" — ")} <a href="#mapa">ver mapa</a></div>`;
  const ch=cumpleHoy();if(ch.length)h+=`<div class="card" style="background:#fff6e0">🎂 <b>Hoy es el cumpleaños de ${ch.map(x=>esc(x.nombre)).join(" y ")}</b>. ¡Felicidades!</div>`;
  const mismoDia=next?pr.filter(s=>s.estado!=="cancelada"&&s.fecha===next.fecha):[];
  mismoDia.forEach((next,ix)=>{const b=bar(next.almuerzo_id),c=bar(next.cerveza_id),va=asis(next.id).filter(a=>a.estado==="voy").length,m=MOD[next.modalidad]||MOD.Carretera;
    const gUrl=next.gpx_url||ruta(next.ruta_id)?.gpx_url;
    h+=`${ix===0?`<div class="lbl">${mismoDia.length>1?`Próximas salidas · ${mismoDia.length} el mismo día`:"Próxima salida"}</div>${mismoDia.length>3?`<div class="hdesl">`:""}${mismoDia.length>1?`<div class="hgrid${mismoDia.length>=3?" tres":""}${mismoDia.length>3?" desliza":""}">`:""}`:""}<div class="hero${gUrl?" conmapa":""}" data-go="#salida-${esc(next.id)}">${gUrl?`<div class="hmapa" id="hMapa${ix}"></div>`:""}<div class="hd" style="--mc:${m.c};background:${m.c}">${badge(next.modalidad)}<div class="grow"><div class="hsub">${esc(fDia(next.fecha))} · ${esc(next.hora||"")}</div><div class="htit">${esc(next.titulo)}</div></div></div>
    <div class="stats"><div><b>${next.km?esc(next.km)+" km":"—"}</b><span>distancia</span></div><div><b>${next.desnivel?esc(next.desnivel)+" m":"—"}</b><span>desnivel</span></div><div><b id="wxN${ix}">…</b><span id="wxN2${ix}">tiempo</span></div></div>
    <div style="padding:0 16px 14px;font-size:14px">${sinAlm(next)?"🚴 Sin almuerzo":b?`Almuerzo en <b>${esc(b.nombre)}</b>, ${esc(b.pueblo||"")}`:next.almuerzo_txt?`Almuerzo: ${esc(next.almuerzo_txt)}`:"Almuerzo por decidir"}${c?`<br>Cerveza en <b>${esc(c.nombre)}</b>`:""}${!next.gpx_url&&!next.enlace&&!next.ruta_id?`<br><span class="av">A la aventura</span>`:""}<div class="vanrow">${avatares(next.id,6,32)}<span class="muted">${va?va+(va===1?" va":" van")+`<span class="vannom">: ${esc((()=>{const ns=asis(next.id).filter(a=>a.estado==="voy").map(a=>a.device===me.device?"tú":String(a.nombre).split(" ")[0]);return ns.length>4?ns.slice(0,4).join(", ")+"…":ns.length>1?ns.slice(0,-1).join(", ")+" y "+ns.at(-1):ns[0]})())}</span>`:"Nadie se ha apuntado todavía"}</span></div>${(()=>{const yo=asis(next.id).find(a=>a.device===me.device&&a.estado==="voy");const cs=asis(next.id).filter(a=>a.estado==="voy"&&a.coche),pl=cs.reduce((n,a)=>n+(a.plazas_coche||0),0),yc=yo&&yo.coche;return `${cs.length?`<div class="cochetxt">🚗 ${cs.length} en coche${pl?` · ${pl} plaza${pl>1?"s":""} libre${pl>1?"s":""}`:""}</div>`:""}${yo&&next.fecha===hoyISO()&&ventTarde(next)&&!empezada(next)?`<button class="btn tarde" data-tarde="${esc(next.id)}">⏰ Llego tarde · me uno en ruta</button>`:""}${(yo||next.device===me.device)&&next.fecha===hoyISO()&&empezada(next)?(next.almuerzo_ok&&bar(next.almuerzo_id)?`<div class="almya">🥖 Almorzando en <b>${esc(bar(next.almuerzo_id).nombre)}</b></div>`:`<button class="btn almaqui" data-almaqui="${esc(next.id)}">🥖 Estamos almorzando aquí</button>`)+`<button class="btn acabar" data-acabar="${esc(next.id)}">🏁 Hemos acabado</button>`:""}<div class="apbtns"><button class="btn apunta${yo?" si":""}" data-apunta="${esc(next.id)}">${yo?(mismoDia.length>2?"✓ Voy":"✓ Voy · quitarme"):(mismoDia.length>2?"🙋 Voy":"🙋 Me apunto")}</button><button class="btn apunta coche${yc?" si":""}" data-coche="${esc(next.id)}">${yc?"🚗 ✓":mismoDia.length>2?"🚗":"🚗 Voy en coche"}</button></div>`})()}<div id="wxHero${ix}" style="margin-top:8px"></div></div></div>`;
    if(gUrl)gpx(gUrl).then(g=>{const el=$("hMapa"+ix);if(!g||!g.pts.length||!el||!window.L)return;const heroMap=L.map(el,{zoomControl:false,attributionControl:false,dragging:false,scrollWheelZoom:false,doubleClickZoom:false,touchZoom:false,boxZoom:false,keyboard:false,tap:false});
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:17}).addTo(heroMap);
      const ll=g.pts.map(p=>[p[0],p[1]]);heroMap.fitBounds(L.latLngBounds(ll),{padding:[18,18]});L.polyline(ll,{color:"#fff",weight:9,opacity:.7}).addTo(heroMap);const ln=L.polyline(ll,{color:m.c,weight:5,opacity:.95}).addTo(heroMap);
      L.circleMarker(g.pts[0].slice(0,2),{radius:6,color:"#fff",weight:3,fillColor:"#161a14",fillOpacity:1}).addTo(heroMap);heroMap.fitBounds(ln.getBounds(),{padding:[18,18]});heroMaps.push(heroMap)});
    meteo(next).then(R=>{if(!$("wxN"+ix))return;if(R&&!R.fuera){$("wxN"+ix).textContent=WCODE(R.c)[0]+" "+R.tmax+" °C";$("wxN2"+ix).textContent=R.p+"% · rachas "+R.r;if(R.avisos.length&&$("wxHero"+ix))$("wxHero"+ix).innerHTML=htmlAvisosWx(R,true)}else $("wxN"+ix).textContent="—"});
  });
  if(mismoDia.length>1)h+=`</div>`;
  if(mismoDia.length>3)h+=`<button class="hflecha" aria-label="Ver más salidas">›</button><div class="hmas">Desliza para ver las ${mismoDia.length} salidas ›</div></div>`;
  h+=`<button class="rapida" data-act="rapida"><span class="ri">🚴</span><span><b>¿Quién sale mañana?</b><small>Publica una salida de carretera y avisa al grupo</small></span><span>›</span></button>`;
  if(next)h+=`<div class="lbl">Más salidas</div>`;
  const rest=pr.filter(s=>!mismoDia.includes(s));
  const mm=filtroMod==="Todas"?null:MOD[filtroMod];
  h+=rest.length?rest.map(itemSalida).join(""):(next?"":`<div class="sinsal"><b>No hay ninguna salida programada</b><span>Elige una ruta de carretera y avisamos al grupo.</span></div>${ideasCarr()}`);
  h+=`<div class="accesos"><a href="#rutas"><span class="ai" style="background:#eaf4df">🗺️</span><b>Rutas del club</b><small>${D.rutas.length} rutas</small></a><a href="#fotos"><span class="ai" style="background:#e8f0fb">📷</span><b>Fotos del club</b><small>${D.fotos.length} fotos</small></a></div><a class="solab" href="#sola"><span>🛟</span><span><b>Salgo sola</b><small>Deja dicho por dónde vas y a qué hora vuelves</small></span><span>›</span></a>`;
  const ufs=ordenFotos(D.fotos).slice(0,8);
  if(ufs.length)h+=`<div class="row sp" style="align-items:baseline"><div class="lbl">Últimas fotos</div><a href="#fotos" style="font-size:13px;color:var(--gd);font-weight:600;text-decoration:none">Ver todas ›</a></div><div class="tirafotos">${ufs.map(f=>{const mf=metaFoto(f);return `<button data-foto="${esc(f.id)}" aria-label="Ver foto"><img loading="lazy" src="${esc(urlLimpia(f.url))}" alt="">${mf.t?`<span>${esc(mf.t)}</span>`:""}</button>`}).join("")}</div>`;
  const pas=pasadas().sort((a,b)=>b.fecha.localeCompare(a.fecha)).slice(0,10);
  if(pas.length)h+=`<div class="lbl">Últimas salidas</div>`+pas.map(itemSalida).join("");
  $("view").innerHTML=h;
  {const g=$("view").querySelector(".hgrid.desliza"),f=$("view").querySelector(".hflecha");if(g&&f){const upd=()=>f.hidden=g.scrollLeft+g.clientWidth>=g.scrollWidth-4;f.onclick=e=>{e.stopPropagation();g.scrollBy({left:g.clientWidth*0.66,behavior:"smooth"})};g.addEventListener("scroll",upd,{passive:true});upd()}}
  $("view").querySelectorAll("[data-aok]").forEach(b=>b.onclick=async()=>{const s=D.salidas.find(x=>x.id===b.dataset.aok);try{await fijarAlm(s.id,s.almuerzo_id);toast("¡Almuerzo apuntado!");vSalidas()}catch(err){toast(err.message)}});
  $("view").querySelectorAll("[data-asel]").forEach(sl=>sl.onchange=async()=>{const id=sl.dataset.asel,v=sl.value;if(!v)return;if(v==="__nuevo"){sl.value="";formBarRapido(id);return}
    try{await fijarAlm(id,v==="__no"?"":v);toast(v==="__no"?"Anotado: sin almuerzo":"¡Almuerzo cambiado!");vSalidas()}catch(err){toast(err.message)}});
  $("view").querySelector("[data-pushno]")?.addEventListener("click",()=>{LS("ccm-pushno",hoyISO());vSalidas()});
  $("view").querySelector("[data-pushsi]")?.addEventListener("click",async()=>{try{await activarPush();PUSHOK=true;toast("🔔 ¡Avisos activados!");vSalidas()}catch(err){toast(err.message);location.hash="#avisosapp"}});
  $("view").querySelectorAll("[data-acabar]").forEach(b=>b.onclick=e=>{e.stopPropagation();formFin(b.dataset.acabar,true)});
  $("view").querySelectorAll("[data-tarde]").forEach(b=>b.onclick=e=>{e.stopPropagation();formTarde(b.dataset.tarde)});
  $("view").querySelectorAll("[data-almaqui]").forEach(b=>b.onclick=e=>{e.stopPropagation();almAqui(b.dataset.almaqui)});
  $("view").querySelectorAll("[data-fin]").forEach(b=>b.onclick=e=>{e.stopPropagation();formFin(b.dataset.fin,false)});
  $("view").querySelectorAll("[data-val]").forEach(b=>b.onclick=e=>{e.stopPropagation();location.hash="#salida-"+b.dataset.val;setTimeout(()=>$("cardVal")?.scrollIntoView({behavior:"smooth",block:"start"}),450)});
  $("view").querySelectorAll("[data-coche]").forEach(b=>b.onclick=async e=>{e.stopPropagation();try{await irEnCoche(b.dataset.coche)}catch(err){toast(err.message)}});
  $("view").querySelectorAll("[data-apunta]").forEach(b=>b.onclick=async e=>{e.stopPropagation();const sid=b.dataset.apunta,s=D.salidas.find(x=>x.id===sid);if(!s)return;b.disabled=true;
    const yo=asis(sid).find(a=>a.device===me.device&&a.estado==="voy");
    try{if(yo){await setAsis(sid,"no");toast("Te has desapuntado")}else{const otra=D.salidas.find(x=>x.id!==sid&&x.fecha===s.fecha&&x.estado!=="cancelada"&&asis(x.id).some(a=>a.device===me.device&&a.estado==="voy"));if(otra&&!confirmar(`Ya vas a «${otra.titulo}» ese día. ¿Te cambias a «${s.titulo}»?`)){b.disabled=false;return}if(otra)await setAsis(otra.id,"no");await setAsis(sid,"voy");toast("¡Apuntada a "+s.titulo+"!")}}catch(err){toast(err.message);b.disabled=false}});
  $("view").querySelectorAll("[data-cvista]").forEach(b=>b.onclick=e=>{e.stopPropagation();marcaCanc(b.dataset.cvista);vSalidas()});
}
const fMini=f=>parseD(f).toLocaleDateString("es-ES",{weekday:"short",day:"numeric",month:"short"}).replace(/\./g,"");
const tituloF=s=>D.salidas.some(x=>x.id!==s.id&&x.estado!=="cancelada"&&x.fecha>=hoyISO()&&nrmT(x.titulo)===nrmT(s.titulo))?`<span class="tfecha">${esc(fMini(s.fecha))}</span> · ${esc(s.titulo)}`:esc(s.titulo);
function itemSalida(s){const va=asis(s.id).filter(a=>a.estado==="voy").length,b=bar(s.almuerzo_id);
  const hec=s.estado!=="cancelada"&&(s.estado==="realizada"||s.fecha<hoyISO());
  return `<div class="item ${s.estado==="cancelada"?"canc":hec?"hec":""}" data-go="#salida-${esc(s.id)}">${badge(s.modalidad,48)}<div class="grow"><div class="t">${tituloF(s)}${hec&&notaMedia(s.id)?` <span class="nmed">⭐ ${notaMedia(s.id).toLocaleString("es-ES",{maximumFractionDigits:1})}</span>`:""}</div><div class="muted">${esc(fDia(s.fecha))} · ${esc(s.hora||"")}${s.km?" · "+esc(s.km)+" km":""} · ${sinAlm(s)?"sin almuerzo":b?esc(b.nombre):(!s.gpx_url&&!s.enlace&&!s.ruta_id?"A la aventura":"almuerzo por decidir")}</div></div><div style="text-align:right;font-size:12px;font-weight:700;color:var(--gd)">${s.estado==="cancelada"?"Cancelada":`${avatares(s.id,3,26)}<div>${hec?`<span class="hecb">✓ Realizada</span><br>${va===1?"Fue 1":"Fuimos "+va}`:va+" van"}</div>`}</div></div>`}

function vSalida(id){
  const s=D.salidas.find(x=>x.id===id);if(!s){$("view").innerHTML=`<div class="empty">Esta salida ya no existe. <a href="#salidas">Volver</a></div>`;return}
  const m=MOD[s.modalidad]||MOD.Carretera,b=bar(s.almuerzo_id),c=bar(s.cerveza_id),r=ruta(s.ruta_id),as=asis(s.id),mia=as.find(a=>a.device===me.device);
  const voy=as.filter(a=>a.estado==="voy"),qz=as.filter(a=>a.estado==="quizas");
  const coches=voy.filter(a=>a.coche),plz=coches.reduce((n,a)=>n+(a.plazas_coche||0),0);
  const vot=D.votaciones.find(v=>v.salida_id===s.id);
  let h=`<div class="hero" style="cursor:default"><div class="hd" style="background:${m.c}">${badge(s.modalidad,58)}<div class="grow"><div style="font-size:12px;opacity:.9">${r?"Ruta del club":"Salida"}${s.fija_id?" · Salida fija":""}</div><div style="font-size:24px;font-weight:700;line-height:1.1">${esc(s.titulo)}</div><div style="font-size:13px">${esc(fDia(s.fecha))} · ${esc(s.hora||"")} · ${esc(s.punto||"")}</div></div></div>
  ${s.estado==="cancelada"?(marcaCanc(s.id),`<div class="aviso" style="margin:12px">❌ <b>Salida cancelada</b>${s.motivo_cancel?`<br>Motivo: ${esc(s.motivo_cancel)}`:""}<br><span style="font-size:13px">Ya no sale en la pantalla de inicio.</span></div>`):""}
  <div class="stats"><div><b>${s.km?esc(s.km)+" km":"—"}</b><span>distancia</span></div><div><b>${s.desnivel?esc(s.desnivel)+" m":"—"}</b><span>desnivel</span></div><div><b>${esc(s.nivel||"—")}</b><span>${s.ritmo?esc(s.ritmo):"nivel"}</span></div></div></div>`;
  if(s.fecha===hoyISO()&&s.estado!=="cancelada"&&mia&&mia.estado!=="no")h+=htmlEnRuta(s);
  h+=`<div class="card"><div id="wx"><div class="muted">Cargando la previsión…</div></div></div>`;
  if(s.gpx_url||s.lat)h+=`<div class="card" style="padding:8px"><div class="map" id="mapS"></div><canvas class="prof" id="prof"></canvas></div>`;
  else if(!s.enlace)h+=`<div class="card"><span class="av">A la aventura</span><div class="muted">Sin ruta fijada. Se puede añadir el GPX después de la salida.</div></div>`;
  const links=[];if(s.gpx_url){links.push(`<button class="btn sm p" data-gps="${esc(safeUrl(s.gpx_url))}" data-gpsn="${esc(s.titulo)}">📲 Enviar al GPS</button>`);links.push(`<a class="btn sm" href="${esc(safeUrl(s.gpx_url))}" download>Descargar GPX</a>`)}if(safeUrl(s.enlace))links.push(`<a class="btn sm" href="${esc(s.enlace)}" target="_blank" rel="noopener">${/strava/.test(s.enlace)?"Abrir en Strava":"Ver ruta"}</a>`);if(safeUrl(s.livetrack))links.push(`<a class="btn sm d" href="${esc(s.livetrack)}" target="_blank" rel="noopener">Seguimiento en vivo</a>`);
  if(links.length)h+=`<div class="btns" style="margin-bottom:12px">${links.join("")}</div>`;
  h+=`<div class="card"><h3 style="margin-bottom:8px">El día</h3><div class="tl">
   <div><div class="dot"><i style="background:#161a14"></i><u></u></div><div class="tx"><b>${esc(s.hora||"")} · Salida</b><div class="muted">${esc(s.punto||"Montanejos")}</div></div></div>
   ${sinAlm(s)?"":`<div><div class="dot"><i style="background:${m.c}"></i><u></u></div><div class="tx"><b>Almuerzo${b?" en "+esc(b.nombre):""}</b><div class="muted">${b?esc(b.pueblo||"")+" · "+(nota(b)?fmtN(nota(b))+" ★ del club":"sin valorar")+(b.tel?` · <a href="tel:${esc(b.tel.replace(/\s/g,""))}">${esc(b.tel)}</a>`:""):esc(s.almuerzo_txt||"Por decidir")}</div>${b?`<a href="#bar-${esc(b.id)}" style="font-size:13px">Ver bar y valorar</a>`:""}${avisoCierre(b,s.fecha)}</div></div>`}
   <div><div class="dot"><i style="background:#e8a317"></i></div><div><b>Cerveza al acabar${c?" en "+esc(c.nombre):""}</b><div class="muted">${c?esc(c.pueblo||""):"Por decidir"}</div></div></div></div></div>`;
  if(!sinAlm(s)&&(b||s.almuerzo_txt))h+=htmlListaAlm("sal-"+s.id,b,s);
  if(vot)h+=htmlVotacion(vot);
  h+=`<div class="card"><div class="row sp"><h3>Van ${voy.length}${qz.length?" · quizá "+qz.length:""}</h3><span class="muted">${coches.length?coches.length+" coche"+(coches.length>1?"s":"")+" · "+plz+" plazas":""}${s.plazas?" · máx. "+esc(s.plazas):""}</span></div>
   <div class="ppl" style="margin-top:10px">${voy.map(a=>`<span>${esc(a.nombre)}${a.primera?" 🌱":""}${a.coche?" 🚗":""}${a.material?" · "+esc(a.material):""}</span>`).join("")}${qz.map(a=>`<span class="q">${esc(a.nombre)} (quizá)</span>`).join("")}${!voy.length&&!qz.length?`<span class="n">Nadie se ha apuntado todavía</span>`:""}</div>
   ${s.estado!=="cancelada"?`<div class="btns" style="margin-top:12px"><button class="btn ${mia?.estado==="voy"?"p":""}" data-asis="voy">Voy</button><button class="btn ${mia?.estado==="quizas"?"p":""}" data-asis="quizas">Quizá</button><button class="btn ${mia?.estado==="no"?"p":""}" data-asis="no">No voy</button></div>
   ${mia?.estado==="voy"?`<div class="btns" style="margin-top:8px"><button class="btn sm" data-act="coche">${mia.coche?"Llevo coche ("+(mia.plazas_coche||0)+" plazas)":"¿Llevas coche?"}</button><button class="btn sm" data-act="material">${mia.material?"Llevo: "+esc(mia.material):"¿Qué material llevas?"}</button><button class="btn sm ${mia.primera?"p":""}" data-primera="${esc(s.id)}">${mia.primera?"🌱 Es mi primera salida ✓":"🌱 Es mi primera salida"}</button></div>`:""}`:""}</div>`;
  {const nv=voy.filter(a=>a.primera&&a.device!==me.device);if(nv.length)h+=`<div class="card" style="background:#eaf4df">🌱 <b>${nv.length>1?"Es la primera salida de":"Es la primera salida de"} ${esc(nv.map(a=>a.nombre).join(" y "))}</b><div class="muted">¿Quién la acompaña?</div></div>`}
  h+=htmlCasa(s,voy,mia)+htmlCoches(s,voy,mia)+htmlValorar(s,mia);
  if(s.fecha<=hoyISO()&&s.estado!=="cancelada")h+=htmlResumen(s,voy);
  if(notasL(s.notas))h+=`<div class="card"><h3>Notas</h3><p style="margin:6px 0 0;white-space:pre-wrap">${esc(notasL(s.notas))}</p></div>`;
  const fs=D.fotos.filter(f=>f.salida_id===s.id);
  h+=`<div class="card"><div class="row sp"><h3>Fotos ${fs.length?"· "+fs.length:""}</h3><label class="btn sm" style="display:flex;align-items:center">Subir<input type="file" accept="image/*" multiple hidden data-fotos="${esc(s.id)}"></label></div>${fs.length?`<div style="margin-top:10px">${htmlGal(ordenFotos(fs))}</div>`:""}</div>`;
  const cs=D.comentarios.filter(x=>x.salida_id===s.id&&!/^\[(inc|ane)\]/.test(x.texto)).sort((a,b)=>a.creado.localeCompare(b.creado));
  h+=`<div class="card"><h3>Comentarios</h3>${cs.map(x=>`<div class="cm"><b>${esc(x.autor)}:</b> ${esc(x.texto)} ${puedo(x)?`<button class="btn sm" style="min-height:28px;padding:0 8px" data-delc="${esc(x.id)}" aria-label="Borrar comentario">×</button>`:""}</div>`).join("")}<form class="row" id="fCom" style="margin-top:8px"><input id="tCom" class="grow" maxlength="500" placeholder="Escribe un comentario" style="padding:11px;border:1px solid var(--line);border-radius:10px;font-size:16px"><button class="btn p">Enviar</button></form></div>`;
  h+=`<div class="btns"><button class="btn" data-act="ics">Añadir al calendario</button><button class="btn" data-act="wa">Compartir por WhatsApp</button></div>`;
  if(puedo(s))h+=`<div class="btns" style="margin-top:8px"><button class="btn" data-act="editar">Editar</button>${s.estado!=="cancelada"?`<button class="btn r" data-act="cancelar">Cancelar salida</button>`:`<button class="btn" data-act="reactivar">Reactivar</button>`}<button class="btn r" data-act="borrar">Borrar</button></div>`;
  $("view").innerHTML=h;$("view").dataset.sid=s.id;
  meteo(s).then(R=>{const e=$("wx");if(e)e.innerHTML=htmlMeteo(R,s)});if(CHVISTA!==id){CHVISTA=id;setTimeout(()=>chispaTiempo(s),1200)}
  if(s.gpx_url||s.lat){mapa=nuevoMapa($("mapS"),[s.lat||MONTANEJOS[0],s.lon||MONTANEJOS[1]],12);
    if(s.gpx_url)gpx(s.gpx_url).then(g=>{if(!g||!g.pts.length||!mapa)return;const ln=L.polyline(g.pts.map(p=>[p[0],p[1]]),{color:m.c,weight:4}).addTo(mapa);mapa.fitBounds(ln.getBounds(),{padding:[16,16]});L.marker(g.pts[0].slice(0,2),{icon:pin("#161a14","Salida")}).addTo(mapa);perfil($("prof"),g.pts)});
    [b,c].filter(x=>x&&x.lat).forEach(x=>L.marker([x.lat,x.lon],{icon:pin(x.tipo==="cerveza"?"#e8a317":m.c,(x.tipo==="cerveza"?"🍺 ":"🥖 ")+esc(x.nombre))}).addTo(mapa));
  }
}
function htmlVotacion(v){const vs=D.votos.filter(x=>x.votacion_id===v.id),tot=vs.length||1,mio=vs.find(x=>x.device===me.device);
  return `<div class="card vote"><h3 style="margin-bottom:8px">${esc(v.pregunta)}</h3>${(v.opciones||[]).map((o,i)=>{const n=vs.filter(x=>x.opcion===i).length;return `<button class="btn" data-voto="${esc(v.id)}:${i}"><span class="bar" style="width:${Math.round(n/tot*100)}%"></span><span>${mio?.opcion===i?"✓ ":""}${esc(o)}</span><b>${n}</b></button>`}).join("")}<div class="muted">${vs.length} votos${v.cierra?" · cierra el "+esc(fDia(v.cierra)):""}</div></div>`}

/* ---------- formulario de salida ---------- */
let F={};
function formSalida(s){
  F={mod:s?.modalidad||"Carretera",gpx:s?.gpx_url||null,id:s?.id||null,alm:s?!sinAlm(s):true};
  const rutas=D.rutas.slice().sort((a,b)=>a.nombre.localeCompare(b.nombre));
  const al=D.bares.filter(b=>b.tipo!=="cerveza").sort(ordBar),ce=D.bares.filter(b=>b.tipo==="cerveza"||b.tipo==="ambos").sort(ordBar);
  $("pane").innerHTML=`<h2>${s?"Editar salida":"Nueva salida"}</h2><form class="f" id="fSal">
  
  <label>Ruta del club (opcional)<select id="sRuta"><option value="">— Ninguna / ruta nueva —</option>${rutas.map(r=>`<option value="${esc(r.id)}" ${s?.ruta_id===r.id?"selected":""}>${esc(r.nombre)}</option>`).join("")}</select></label>
  <label>Nombre de la salida<input id="sTit" required maxlength="80" value="${esc(s?.titulo||"")}" placeholder="La O, Pistas del Mijares…"></label>
  <div class="two"><label>Día<input type="date" id="sFec" required value="${esc(s?.fecha||hoyISO())}"></label><label>Hora<input type="time" id="sHor" value="${esc(s?.hora||"07:00")}"></label></div>
  ${selPunto("sPun",s?.punto)}
  <div class="two"><label>Km<input id="sKm" type="number" inputmode="decimal" value="${esc(s?.km||"")}"></label><label>Desnivel (m)<input id="sDes" type="number" inputmode="numeric" value="${esc(s?.desnivel||"")}"></label></div>
  <div class="two"><label>Nivel<select id="sNiv">${["","Suave","Medio","Duro"].map(n=>`<option ${s?.nivel===n?"selected":""}>${n}</option>`).join("")}</select></label><label>Ritmo<input id="sRit" maxlength="40" value="${esc(s?.ritmo||"")}" placeholder="25 km/h, tranquilo…"></label></div>
  <label>Ruta en GPX (desde Strava, Wikiloc, Garmin…)<input type="file" id="sGpx" accept=".gpx,application/gpx+xml,application/xml,text/xml"></label>
  <div class="muted" id="gpxInfo">${F.gpx?"Ya tiene GPX. Sube otro para cambiarlo.":"Sin GPX: la salida saldrá como «A la aventura»."}</div>
  <label>Enlace de la ruta (Strava, Wikiloc, Komoot…)<input id="sEnl" type="url" maxlength="300" value="${esc(s?.enlace||"")}" placeholder="https://www.strava.com/routes/…"></label>
  ${segAlm("segAlm",s?!sinAlm(s):true)}<div id="almBox" ${!s||!sinAlm(s)?"":"hidden"}><label>Almuerzo<select id="sAlm"><option value="">Por decidir</option>${al.map(b=>optBar(b,s?.almuerzo_id===b.id)).join("")}</select></label>
  <div id="sAlmAv"></div><button type="button" class="btn" id="bRec" style="width:100%;margin-top:8px">Recomiéndame un almuerzo</button><div id="recs"></div></div>
  <label>Cerveza al acabar<select id="sCer"><option value="">Por decidir</option>${ce.map(b=>optBar(b,s?.cerveza_id===b.id)).join("")}</select></label>
  <label>Enlace de seguimiento en vivo (Garmin LiveTrack, Strava Beacon)<input id="sLiv" type="url" maxlength="300" value="${esc(s?.livetrack||"")}"></label>
  <div class="two"><label>Plazas máx. (opcional)<input id="sPlz" type="number" inputmode="numeric" value="${esc(s?.plazas||"")}"></label><span></span></div>
  <label>Notas<textarea id="sNot" maxlength="1000">${esc(notasL(s?.notas))}</textarea></label>
  ${s?"":`<label>Votación (opcional): pregunta y opciones separadas por comas<input id="sVotQ" maxlength="100" placeholder="¿Dónde almorzamos?"><input id="sVotO" maxlength="200" placeholder="Bar Traga, Bar La Puebla"></label>`}
  <div id="wxForm"></div><p class="err" id="sErr"></p><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p" id="sOk">${s?"Guardar":"Publicar y avisar"}</button></div></form>`;
  $("sheet").classList.add("on");
  $("sRuta").onchange=()=>{const r=ruta($("sRuta").value);if(!r)return;$("sTit").value=r.nombre;if(r.km){$("sKm").value=r.km;kmBroma(r.km)}if(r.desnivel)$("sDes").value=r.desnivel;if(r.almuerzo_id&&F.alm)$("sAlm").value=r.almuerzo_id;if(r.enlace)$("sEnl").value=r.enlace;if(r.gpx_url){F.gpx=r.gpx_url;$("gpxInfo").textContent="GPX de la ruta del club."}if(r.modalidad&&MOD[r.modalidad]){F.mod="Carretera";0}};
  $("sGpx").onchange=async e=>{const f=e.target.files[0];if(!f)return;$("gpxInfo").textContent="Subiendo GPX…";try{F.gpx=await subir("gpx",f,"gpx","application/gpx+xml");const g=await gpx(F.gpx);if(g){if(!$("sKm").value)$("sKm").value=g.km.toFixed(0);if(!$("sDes").value)$("sDes").value=g.up;F.lat=g.pts[0]?.[0];F.lon=g.pts[0]?.[1]}$("gpxInfo").textContent=g?`GPX cargado: ${g.km.toFixed(1)} km y ${g.up} m de desnivel.`:"GPX subido."}catch(err){$("gpxInfo").textContent=err.message}};
  $("bRec").onclick=async()=>{const g=F.gpx?await gpx(F.gpx):null;const list=recomendar(F.mod,g);$("recs").innerHTML=list.length?list.map(x=>`<button type="button" class="btn sm" style="width:100%;margin-bottom:6px;justify-content:space-between;display:flex;align-items:center" data-rec="${esc(x.b.id)}"><span>${esc(x.b.nombre)} · ${esc(x.b.pueblo||"")}</span><b>${x.n?fmtN(x.n)+"★":"nuevo"}${x.cerca?" · en ruta":""}</b></button>`).join(""):`<div class="muted">No hay bares todavía.</div>`};
  $("recs").onclick=e=>{const b=e.target.closest("[data-rec]");if(b){$("sAlm").value=b.dataset.rec;$("recs").innerHTML=""}};
  $("segAlm").onclick=e=>{const b=e.target.closest("button");if(!b)return;F.alm=b.dataset.al==="1";if(!F.alm)desmayao();[...$("segAlm").children].forEach(x=>x.classList.toggle("on",x===b));$("almBox").hidden=!F.alm};
  wxVivo(()=>({fecha:$("sFec").value,hora:$("sHor").value,km:$("sKm").value,modalidad:F.mod,gpx_url:F.gpx,ruta_id:$("sRuta").value,almuerzo_id:F.alm?$("sAlm").value:null}),["sFec","sHor","sKm","sRuta","sGpx","segMod"]);
  const avS=()=>{const e=$("sAlmAv");if(e)e.innerHTML=avisoCierre(bar($("sAlm").value),$("sFec").value)};["sAlm","sFec","sRuta"].forEach(id=>$(id)?.addEventListener("change",()=>setTimeout(avS,30)));avS();
  bromasForm("sHor","sKm","sFec");$("sAlm")?.addEventListener("change",()=>bromaBar($("sAlm").value,F.id));$("sCer")?.addEventListener("change",()=>{});
  $("fSal").onsubmit=async e=>{e.preventDefault();if(!F.id&&$("sHor").value>"07:00"&&!$("sHor").dataset.gandul)(agostoTarde($("sFec").value,$("sHor").value)?benidorm:gandul)();else if(!F.id&&laborable($("sFec").value,$("sHor").value))domingo();else if(!F.id&&+$("sKm").value>80&&!$("sCer").value)sinCerveza();else if(!F.id&&!$("sRuta").value&&!F.gpx&&!$("sEnl")?.value)sinGps();$("sOk").disabled=true;$("sErr").textContent="";
    const row={modalidad:F.mod,ruta_id:$("sRuta").value||null,titulo:$("sTit").value.trim(),fecha:$("sFec").value,hora:$("sHor").value,punto:valPunto("sPun"),km:$("sKm").value||null,desnivel:$("sDes").value||null,nivel:$("sNiv").value||null,ritmo:$("sRit").value.trim()||null,gpx_url:F.gpx,enlace:safeUrl($("sEnl").value.trim())||null,almuerzo_id:F.alm?($("sAlm").value||null):null,almuerzo_txt:F.alm?(sinAlm(F.id&&D.salidas.find(x=>x.id===F.id))?null:(D.salidas.find(x=>x.id===F.id)?.almuerzo_txt||null)):SINALM,cerveza_id:$("sCer").value||null,livetrack:safeUrl($("sLiv").value.trim())||null,plazas:$("sPlz").value||null,notas:$("sNot").value.trim()||null};
    if(F.lat){row.lat=F.lat;row.lon=F.lon}
    try{let sid;
      if(F.id){const old=D.salidas.find(x=>x.id===F.id);await guardaSalida(F.id,row);sid=F.id;const cambio=old.fecha!==row.fecha||old.hora!==row.hora||old.punto!==row.punto;if(cambio)avisar("cambio",sid)}
      else{if(!okRepe(row)){return}const [n]=await guardaSalida(null,{...row,autor:me.nombre});sid=n.id;
        if($("sVotQ")?.value.trim()&&$("sVotO").value.includes(","))await ins("votaciones",{salida_id:sid,pregunta:$("sVotQ").value.trim(),opciones:$("sVotO").value.split(",").map(x=>x.trim()).filter(Boolean),autor:me.nombre});
        await ins("asistencias",{id:sid+":"+me.device,salida_id:sid,nombre:me.nombre,estado:"voy"});
        avisar("nueva",sid)}
      cerrar();await recargar("salidas","votaciones","asistencias");location.hash="#salida-"+sid;toast(F.id?"Salida guardada":"Salida publicada. Se ha avisado al club.");
    }catch(err){$("sErr").textContent="No se pudo guardar: "+err.message}$("sOk").disabled=false};
}
function recomendar(mod,g){
  return D.bares.filter(b=>b.tipo!=="cerveza").map(b=>{const n=nota(b);let sc=(n??3.5);let cerca=false;
    if(g&&b.lat){const d=Math.min(...g.pts.filter((_,i)=>i%5===0).map(p=>dist(p,[b.lat,b.lon])));if(d<2){sc+=1.5;cerca=true}else sc-=Math.min(2,d/15)}
    if(b.modalidades&&!b.modalidades.includes(mod))sc-=1;
    const ult=D.salidas.filter(s=>s.almuerzo_id===b.id&&s.fecha<hoyISO()).length;sc-=Math.min(.6,ult*.1);
    return{b,n,sc,cerca}}).sort((a,b)=>b.sc-a.sc).slice(0,4);
}


/* ---------- listas del almuerzo ---------- */
const telLimpio=t=>(t||"").replace(/[^\d+]/g,"");
const waBar=t=>{const n=telLimpio(t).replace(/^\+?34/,"");return /^[67]\d{8}$/.test(n)?"https://wa.me/34"+n:null};
function textoLista(l,b,ap){const tot=ap.reduce((n,a)=>n+(a.personas||1),0);return `Hola${b?", "+b.nombre:""}. Somos el Club Ciclista Montanejos Woman.\nEl ${fDia(l.fecha)}${l.hora?" hacia las "+l.hora:""} vamos a almorzar ${tot} persona${tot===1?"":"s"}:\n`+ap.map(a=>`· ${a.autor}${(a.personas||1)>1?" (x"+a.personas+")":""}${a.pedido?": "+a.pedido:""}`).join("\n")+"\n¡Gracias!"}
function htmlListaAlm(lid,b,s){
  const l=D.listas.find(x=>x.id===lid)||{id:lid,fecha:s?.fecha,hora:null,cerrada:false};
  const ap=D.lista_apuntados.filter(a=>a.lista_id===lid),mio=ap.find(a=>a.device===me.device),tot=ap.reduce((n,a)=>n+(a.personas||1),0);
  const wa=b&&waBar(b.tel);
  return `<div class="card"><div class="row sp"><h3>Lista del almuerzo · ${tot}</h3>${b?`<span class="muted">${esc(b.nombre)}</span>`:""}</div>
  <div style="margin-top:8px">${ap.map(a=>`<div class="cm"><b>${esc(a.autor)}</b>${(a.personas||1)>1?" ×"+a.personas:""}${a.pedido?" · "+esc(a.pedido):""}</div>`).join("")||`<div class="muted">Nadie se ha apuntado al almuerzo todavía.</div>`}</div>
  ${l.cerrada?`<div class="muted" style="margin-top:6px">Lista cerrada.</div>`:`<div class="btns" style="margin-top:10px"><button class="btn ${mio?"p":""}" data-alm="${esc(lid)}">${mio?"Apuntada ✓ · cambiar":"Me apunto al almuerzo"}</button></div>`}
  ${b?`<div class="btns" style="margin-top:8px">${b.tel?`<a class="btn sm" href="tel:${esc(telLimpio(b.tel))}">Llamar al bar · ${esc(b.tel)}</a>`:""}${wa&&ap.length?`<a class="btn sm" href="${wa}?text=${encodeURIComponent(textoLista(l,b,ap))}" target="_blank" rel="noopener">Enviar lista al bar</a>`:""}${ap.length?`<button class="btn sm" data-copialista="${esc(lid)}">Copiar lista</button>`:""}</div>`:""}</div>`;
}
function formAlm(lid){
  const s=lid.startsWith("sal-")?D.salidas.find(x=>"sal-"+x.id===lid):null;const l=D.listas.find(x=>x.id===lid);
  const mio=D.lista_apuntados.find(a=>a.lista_id===lid&&a.device===me.device);
  $("pane").innerHTML=`<h2>Almuerzo</h2><form class="f" id="fAl"><label>¿Qué vas a tomar? (opcional)<input id="alP" maxlength="120" value="${esc(mio?.pedido||"")}" placeholder="Bocata de lomo con queso y caña"></label><label>Personas<input id="alN" type="number" min="1" max="20" value="${esc(mio?.personas||1)}"></label><div class="btns">${mio?`<button type="button" class="btn r" id="alQ">Me borro</button>`:""}<button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Guardar</button></div></form>`;$("sheet").classList.add("on");
  if($("alQ"))$("alQ").onclick=async()=>{await del("lista_apuntados",lid+":"+me.device);cerrar();recargar("lista_apuntados")};
  $("fAl").onsubmit=async e=>{e.preventDefault();try{
    if(!l&&s)await api("listas",{method:"POST",body:{id:lid,salida_id:s.id,bar_id:s.almuerzo_id,titulo:"Almuerzo · "+s.titulo,fecha:s.fecha,device:me.device,autor:me.nombre},prefer:"resolution=ignore-duplicates"});
    const nuevo=!mio;await ups("lista_apuntados",{id:lid+":"+me.device,lista_id:lid,pedido:$("alP").value.trim()||null,personas:+$("alN").value||1,autor:me.nombre});cerrar();await recargar("listas","lista_apuntados");toast("Apuntada al almuerzo");if(nuevo)pagaFornas()}catch(err){toast(err.message)}};
}
function vLista(id){const l=D.listas.find(x=>x.id===id);if(!l){location.hash="#bares";return}const b=bar(l.bar_id);
  $("view").innerHTML=`<h2>${esc(l.titulo)}</h2><div class="card"><b>${esc(fDia(l.fecha))}${l.hora?" · "+esc(l.hora):""}</b><div class="muted">${b?esc(b.nombre)+" · "+esc(b.pueblo||""):""}</div>${l.notas?`<p style="margin:6px 0 0">${esc(l.notas)}</p>`:""}</div>${htmlListaAlm(id,b,null)}${puedo(l)?`<div class="btns"><button class="btn" data-cierra="${esc(id)}">${l.cerrada?"Reabrir lista":"Cerrar lista"}</button><button class="btn r" data-dellista="${esc(id)}">Borrar lista</button></div>`:""}`}
function formLista(barId){const al=D.bares.slice().sort((a,b)=>a.nombre.localeCompare(b.nombre));
  $("pane").innerHTML=`<h2>Nueva lista de almuerzo</h2><form class="f" id="fLi"><label>Título<input id="liT" required maxlength="80" placeholder="Almuerzo del sábado"></label><label>Bar<select id="liB">${al.slice().sort(ordBar).map(b=>optBar(b,b.id===barId)).join("")}</select></label><div class="two"><label>Día<input type="date" id="liF" value="${hoyISO()}" required></label><label>Hora<input type="time" id="liH" value="10:30"></label></div><label>Notas<input id="liN" maxlength="200"></label><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Crear lista</button></div></form>`;$("sheet").classList.add("on");
  $("fLi").onsubmit=async e=>{e.preventDefault();try{const [n]=await ins("listas",{titulo:$("liT").value.trim(),bar_id:$("liB").value,fecha:$("liF").value,hora:$("liH").value,notas:$("liN").value.trim()||null,autor:me.nombre});cerrar();await recargar("listas");location.hash="#lista-"+n.id}catch(err){toast(err.message)}}}


/* ---------- resumen de la salida ---------- */
const TAGS={inc:["Incidencias","🔧"],ane:["Anécdotas y cosas graciosas","😂"]};
function htmlResumen(s,voy){
  const it=k=>D.comentarios.filter(x=>x.salida_id===s.id&&x.texto.startsWith("["+k+"]")).sort((a,b)=>a.creado.localeCompare(b.creado));
  const fs=D.fotos.filter(f=>f.salida_id===s.id).length;
  const lista=k=>{const xs=it(k);return xs.length?`<div style="margin-top:8px"><b>${TAGS[k][1]} ${TAGS[k][0]}</b>${xs.map(x=>`<div class="cm">${esc(x.texto.slice(5).trim())} <span class="muted">· ${esc(x.autor)}</span>${puedo(x)?` <button class="btn sm" style="min-height:28px;padding:0 8px" data-delc="${esc(x.id)}" aria-label="Borrar">×</button>`:""}</div>`).join("")}</div>`:""};
  return `<div class="card" style="border:2px solid var(--g)"><div class="row sp"><h3>Resumen de la salida</h3>${puedo(s)?`<button class="btn sm" data-act="resumen">${s.cronica||s.km_real?"Editar":"Escribir resumen"}</button>`:""}</div>
  ${s.km_real||s.desnivel_real?`<div class="stats" style="padding:10px 0 0"><div><b>${s.km_real?esc(s.km_real)+" km":"—"}</b><span>reales</span></div><div><b>${s.desnivel_real?esc(s.desnivel_real)+" m":"—"}</b><span>desnivel</span></div><div><b>${voy.length}</b><span>fuimos</span></div></div>`:""}
  ${s.cronica?`<p style="white-space:pre-wrap;margin:8px 0 0">${esc(s.cronica)}</p>`:`<div class="muted" style="margin-top:6px">${voy.length} ciclistas · ${fs} fotos. ${puedo(s)?"Escribe cómo fue la salida.":"Quien organizó puede escribir la crónica."}</div>`}
  ${lista("inc")}${lista("ane")}
  ${safeUrl(s.actividad)?`<a class="btn sm" href="${esc(s.actividad)}" target="_blank" rel="noopener" style="margin-top:8px;display:inline-flex;align-items:center">Ver actividad en Strava</a>`:""}
  <div class="btns" style="margin-top:10px"><button class="btn sm" data-tag="inc">+ Incidencia</button><button class="btn sm" data-tag="ane">+ Anécdota</button><button class="btn sm p" data-act="waresumen">Compartir resumen</button></div></div>`;
}
function formResumen(s){$("pane").innerHTML=`<h2>Resumen de la salida</h2><form class="f" id="fRe"><div class="two"><label>Km reales<input id="reK" type="number" step="0.1" value="${esc(s.km_real||s.km||"")}"></label><label>Desnivel real (m)<input id="reD" type="number" value="${esc(s.desnivel_real||s.desnivel||"")}"></label></div><button type="button" class="btn" id="reAuto" style="width:100%">✨ Escribir la crónica automáticamente</button><label>Crónica<textarea id="reC" rows="5" maxlength="2000" placeholder="Cómo fue: el tiempo, el ritmo, el almuerzo…">${esc(s.cronica||"")}</textarea></label><label>Actividad de grupo en Strava (enlace)<input id="reA" type="url" value="${esc(s.actividad||"")}" placeholder="https://www.strava.com/activities/…"></label><label>GPX real de la salida (opcional)<input type="file" id="reG" accept=".gpx,application/gpx+xml,application/xml,text/xml"></label><div class="muted" id="reGi"></div><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Guardar</button></div></form>`;$("sheet").classList.add("on");
  $("reAuto").onclick=async()=>{$("reAuto").textContent="Escribiendo…";try{$("reC").value=await cronicaAuto(s,+$("reK").value||null,+$("reD").value||null)}catch(_){}$("reAuto").textContent="✨ Volver a escribirla"};
  let g2=null;$("reG").onchange=async e=>{const f=e.target.files[0];if(!f)return;$("reGi").textContent="Subiendo…";try{g2=await subir("gpx",f,"gpx","application/gpx+xml");const g=await gpx(g2);if(g){$("reK").value=g.km.toFixed(1);$("reD").value=g.up}$("reGi").textContent="GPX cargado."}catch(err){$("reGi").textContent=err.message}};
  $("fRe").onsubmit=async e=>{e.preventDefault();const row={km_real:$("reK").value||null,desnivel_real:$("reD").value||null,cronica:$("reC").value.trim()||null,actividad:safeUrl($("reA").value.trim())||null};if(g2)row.gpx_url=g2;try{await upd("salidas",s.id,row);cerrar();recargar("salidas");toast("Resumen guardado")}catch(err){toast(err.message)}}}
function formTag(k,sid){$("pane").innerHTML=`<h2>${TAGS[k][1]} ${k==="inc"?"Nueva incidencia":"Nueva anécdota"}</h2><form class="f" id="fTg"><textarea id="tgT" rows="3" maxlength="400" required placeholder="${k==="inc"?"Pinchazo de Vicent en la bajada de Ragudo…":"Pepe se equivocó de cruce y acabó en Teruel…"}"></textarea><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Añadir</button></div></form>`;$("sheet").classList.add("on");
  $("fTg").onsubmit=async e=>{e.preventDefault();try{await ins("comentarios",{salida_id:sid,texto:"["+k+"] "+$("tgT").value.trim(),autor:me.nombre});cerrar();recargar("comentarios")}catch(err){toast(err.message)}}}
function textoResumen(s){const voy=asis(s.id).filter(a=>a.estado==="voy"),b=bar(s.almuerzo_id);const it=k=>D.comentarios.filter(x=>x.salida_id===s.id&&x.texto.startsWith("["+k+"]")).map(x=>"· "+x.texto.slice(5).trim());
  return [`🚴 Resumen · ${s.titulo} (${fDia(s.fecha)})`,(s.km_real||s.km)?`📏 ${s.km_real||s.km} km${(s.desnivel_real||s.desnivel)?" · "+(s.desnivel_real||s.desnivel)+" m+":""}`:"",`👥 Fuimos ${voy.length}: ${voy.map(a=>a.nombre).join(", ")}`,b?`🥖 Almuerzo en ${b.nombre}`:"",bar(s.cerveza_id)?`🍺 Cerveza en ${bar(s.cerveza_id).nombre}`:"",notaMedia(s.id)?`⭐ ${notaMedia(s.id).toLocaleString("es-ES",{maximumFractionDigits:1})} de media`:"",s.cronica||"",it("inc").length?"🔧 Incidencias:\n"+it("inc").join("\n"):"",it("ane").length?"😂 Lo mejor:\n"+it("ane").join("\n"):"",`📷 Fotos y más: ${location.href.split("#")[0]}#salida-${s.id}`].filter(Boolean).join("\n")}

/* ---------- cumpleaños, encuestas y pasaporte ---------- */
let CUMPLES_HOY=[];
async function cargarCumplesHoy(){try{CUMPLES_HOY=(await api("rpc/cumples_hoy",{method:"POST",body:{}}))||[]}catch(_){CUMPLES_HOY=[]}}
const cumpleHoy=()=>CUMPLES_HOY.filter(n=>n.trim().toLowerCase()!==(me.nombre||"").trim().toLowerCase()).map(n=>({nombre:n}));
function htmlEncuestas(){const vs=D.votaciones.filter(v=>!v.salida_id&&!v.viaje_id).sort((a,b)=>b.creado.localeCompare(a.creado));const abiertas=vs.filter(v=>!v.cierra||v.cierra>=hoyISO());
  return `<h2>Encuestas del club</h2>${abiertas.map(v=>htmlVotacion(v)+(puedo(v)?`<div style="margin:-6px 0 12px;text-align:right"><button class="btn sm r" data-delvot="${esc(v.id)}">Borrar encuesta</button></div>`:"")).join("")||`<div class="muted" style="margin-bottom:10px">No hay encuestas abiertas.</div>`}<button class="btn" data-act="nuevaencuesta" style="width:100%">Crear encuesta</button>`}
function formEncuesta(){const ma=new Date();ma.setDate(ma.getDate()+7);$("pane").innerHTML=`<h2>Nueva encuesta</h2><form class="f" id="fEn"><label>Pregunta<input id="enP" required maxlength="120" placeholder="¿Qué día hacemos la cena del club?"></label><label>Opciones, una por línea<textarea id="enO" rows="4" required placeholder="Viernes 23\nSábado 24"></textarea></label><label>Se cierra el<input type="date" id="enC" value="${isoOf(ma)}"></label><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Publicar</button></div></form>`;$("sheet").classList.add("on");
  $("fEn").onsubmit=async e=>{e.preventDefault();const op=$("enO").value.split("\n").map(x=>x.trim()).filter(Boolean);if(op.length<2){toast("Pon al menos dos opciones");return}try{avisaNuevo("encuesta",await ins("votaciones",{pregunta:$("enP").value.trim(),opciones:op,cierra:$("enC").value||null,autor:me.nombre}));cerrar();recargar("votaciones")}catch(err){toast(err.message)}}}
function visitados(device){const set=new Set();
  for(const s of pasadas())if(s.almuerzo_id&&asis(s.id).some(a=>a.device===device&&a.estado==="voy"))set.add(s.almuerzo_id);
  for(const l of D.listas.filter(l=>l.bar_id&&l.fecha<=hoyISO()))if(D.lista_apuntados.some(a=>a.lista_id===l.id&&a.device===device))set.add(l.bar_id);
  D.resenas.filter(r=>r.device===device).forEach(r=>set.add(r.bar_id));return set}
function htmlPasaporte(){const al=D.bares.filter(b=>b.tipo!=="cerveza"),mios=visitados(me.device),n=al.filter(b=>mios.has(b.id)).length;
  const rank=visibles().map(s=>({n:s.nombre,c:al.filter(b=>visitados(s.device).has(b.id)).length})).filter(x=>x.c).sort((a,b)=>b.c-a.c).slice(0,10);
  return `<h2>Pasaporte del almuerzo</h2><div class="card"><div class="row sp"><b>Llevas ${n} de ${al.length} bares</b>${n===al.length&&n?`<span class="tag" style="background:var(--warn)">¡Completo!</span>`:""}</div><div style="height:10px;background:#eef2ea;border-radius:5px;margin:8px 0;overflow:hidden"><div style="height:100%;width:${al.length?n/al.length*100:0}%;background:var(--g)"></div></div>
  <div class="gal" style="grid-template-columns:repeat(3,minmax(0,1fr))">${[...al].sort(ordBar).map(b=>`<div data-go="#bar-${esc(b.id)}" style="min-height:92px;border-radius:12px;border:2px ${mios.has(b.id)?"solid var(--g)":"dashed #d5dccd"};display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:6px 4px;line-height:1.15;background:${mios.has(b.id)?"#eaf4df":"#fff"};cursor:pointer"><span style="font-size:18px">${mios.has(b.id)?"✅":"🥖"}</span><b style="font-size:11.5px;margin-top:2px">${esc(b.nombre)}</b>${b.pueblo?`<span style="font-size:10.5px;color:#6b7a6c">${esc(b.pueblo)}</span>`:""}</div>`).join("")}</div>
  <div class="muted" style="margin-top:8px">Cuenta un bar cuando vas a una salida con almuerzo allí, te apuntas a su lista o lo valoras.</div></div>
  ${rank.length?`<div class="card"><h3>Ranking de pasaportes</h3><table class="tbl">${rank.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.n)}</td><td style="text-align:right">${x.c}/${al.length}</td></tr>`).join("")}</table></div>`:""}`}

/* ---------- avisos push ---------- */
async function avisar(tipo,salida_id){try{await fetch(CFG.url+"/functions/v1/avisar",{method:"POST",headers:{"Content-Type":"application/json",apikey:CFG.key,"x-club":me.club,"x-device":me.device},body:JSON.stringify({tipo,salida_id,club:me.club,device:me.device})})}catch(_){}}
const b64=s=>{const p="=".repeat((4-s.length%4)%4),b=atob((s+p).replace(/-/g,"+").replace(/_/g,"/"));return Uint8Array.from([...b].map(c=>c.charCodeAt(0)))};
const plataforma=()=>{const ua=navigator.userAgent;const ios=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);return{ios,android:/Android/.test(ua),instalada:navigator.standalone===true||matchMedia("(display-mode: standalone)").matches,interno:/FBAN|FBAV|Instagram|WhatsApp|Line\/|GSA\/|Claude/i.test(ua),safari:ios&&/Safari\//.test(ua)&&!/CriOS|FxiOS|EdgiOS/.test(ua)}};
let PUSHOK=null;async function compruebaPush(){try{if(!("serviceWorker" in navigator)||!("PushManager" in window)||typeof Notification==="undefined"){PUSHOK=false;return}const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();PUSHOK=!!sub&&Notification.permission==="granted";
  if(PUSHOK&&LS("ccm-pushdia")!==hoyISO()){const j=sub.toJSON();ups("suscripciones",{endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,autor:me.nombre}).then(()=>LS("ccm-pushdia",hoyISO())).catch(()=>{})}}catch(e){PUSHOK=false}}
async function activarPush(){
  if(!("serviceWorker" in navigator)||!("PushManager" in window))throw new Error(plataforma().ios?"En iPhone primero hay que instalar la app en la pantalla de inicio (pasos de arriba) y abrirla desde su icono.":"Este navegador no admite avisos. Prueba con Chrome.");
  const perm=await Notification.requestPermission();if(perm!=="granted")throw new Error("Has bloqueado los avisos. Actívalos en Ajustes del móvil › Notificaciones.");
  const reg=await navigator.serviceWorker.ready;
  const k=await fetch(CFG.url+"/functions/v1/avisar",{headers:{apikey:CFG.key}}).then(r=>r.json());
  const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(k.publica)});
  const j=sub.toJSON();await ups("suscripciones",{endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,autor:me.nombre});
  LS("ccmm-push","1");
}

/* ---------- guía de avisos ---------- */
function vAvisosApp(){
  const p=plataforma();
  let pasos;
  if(p.ios&&!p.instalada)pasos=p.safari?`<ol><li>Pulsa el botón <b>Compartir</b> de Safari (el cuadrado con la flecha, abajo).</li><li>Baja y elige <b>«Añadir a pantalla de inicio»</b> y pulsa <b>Añadir</b>.</li><li>Cierra Safari y <b>abre la app desde el icono</b> del club.</li><li>Vuelve aquí (Club › Avisos) y pulsa <b>«Activar avisos»</b>. Acepta cuando el iPhone pregunte.</li></ol>`:`<ol><li>Estás en un navegador interno (WhatsApp u otro). Pulsa <b>«Abrir en Safari»</b> en su menú, o copia el enlace y pégalo en Safari.</li><li>En Safari: <b>Compartir</b> › <b>«Añadir a pantalla de inicio»</b> › <b>Añadir</b>.</li><li>Abre la app desde el icono y pulsa <b>«Activar avisos»</b>.</li></ol><button class="btn sm" data-act="copiar">Copiar enlace</button>`;
  else if(p.android&&!p.instalada)pasos=`<ol><li>Abre el enlace en <b>Chrome</b> (si estás en WhatsApp: menú ⋮ › Abrir en Chrome).</li><li>Pulsa <b>«Instalar app»</b> abajo o en el menú ⋮ › <b>«Añadir a pantalla de inicio»</b>.</li><li>Abre la app desde el icono y pulsa <b>«Activar avisos»</b>. Acepta el permiso.</li></ol>${deferredInstall?`<button class="btn d" data-act="instalar">Instalar app</button>`:""}`;
  else pasos=`<ol><li>Pulsa <b>«Activar avisos»</b> y acepta el permiso del móvil.</li><li>Pulsa <b>«Probar aviso»</b>: te debe llegar uno en unos segundos.</li></ol>`;
  $("view").innerHTML=`<h2>Avisos de salidas</h2><div class="card"><p style="margin-top:0">Cuando alguien programa, cambia o cancela una salida, te llega un aviso al móvil. También avisamos la víspera si se espera lluvia.</p><b>${p.ios?"iPhone":p.android?"Android":"Este dispositivo"}${p.instalada?" · app instalada ✓":""}</b>${pasos}
  <div class="btns" style="margin-top:10px"><button class="btn p" data-act="push">${LS("ccmm-push")?"Avisos activados ✓ · reactivar":"Activar avisos"}</button><button class="btn" data-act="probar">Probar aviso</button></div><p class="err" id="pErr"></p></div>
  <div class="card"><h3>Si no te llegan</h3><ul style="padding-left:20px;margin:6px 0 0"><li>iPhone: necesita iOS 16.4 o posterior y abrir la app desde el icono, no desde Safari.</li><li>Revisa Ajustes del móvil › Notificaciones › CCM Woman.</li><li>Quita el modo «No molestar» o «Concentración».</li><li>En Android, desactiva el ahorro de batería para Chrome.</li></ul></div>`;
}

/* ---------- bares ---------- */
let tipoBar="almuerzo";
let FBAR="";
function vBares(){
  const lista=D.bares.filter(b=>(b.tipo||"almuerzo")===tipoBar||b.tipo==="ambos").map(b=>({b,n:nota(b),c:D.resenas.filter(r=>r.bar_id===b.id).length})).sort((a,b)=>(b.n??-1)-(a.n??-1)||a.b.nombre.localeCompare(b.b.nombre));
  $("view").innerHTML=`<div class="chips barchips"><button class="chip ${tipoBar==="almuerzo"?"on":""}" data-tb="almuerzo">Almuerzos</button><button class="chip ${tipoBar==="cerveza"?"on":""}" data-tb="cerveza">Cerveza al acabar</button><button class="btn sm p" data-act="nuevalista" style="margin-left:auto;flex:none;white-space:nowrap;padding:0 12px">+ Lista de almuerzo</button></div>
  <input id="bBus" class="bbus" value="${esc(FBAR)}" placeholder="🔎 Busca un pueblo o un bar" autocomplete="off"><div id="bLista"></div>
  <div class="lbl">Listas de almuerzo</div>${D.listas.filter(l=>!l.salida_id&&l.fecha>=hoyISO()).map(l=>`<div class="item" data-go="#lista-${esc(l.id)}"><div class="grow"><div class="t">${esc(l.titulo)}</div><div class="muted">${esc(fDia(l.fecha))} · ${esc(bar(l.bar_id)?.nombre||"")} · ${D.lista_apuntados.filter(a=>a.lista_id===l.id).reduce((n,a)=>n+(a.personas||1),0)} apuntadas</div></div><span>›</span></div>`).join("")||`<div class="muted" style="margin:0 2px 10px">No hay listas abiertas.</div>`}
  
  <button class="fab" data-act="nuevobar" aria-label="Añadir bar">+</button>`;
;
  const pinta=()=>{const q=nrmTxt($("bBus").value);FBAR=$("bBus").value;const xs=lista.filter(x=>!q||nrmTxt(x.b.pueblo).includes(q)||nrmTxt(x.b.nombre).includes(q));
    const grupos={};xs.forEach(x=>{const p=(x.b.pueblo||"Sin pueblo").trim();(grupos[p]=grupos[p]||[]).push(x)});
    const ps=Object.keys(grupos).sort((a,b)=>(a==="Montanejos"?-1:b==="Montanejos"?1:a.localeCompare(b,"es")));
    $("bLista").innerHTML=ps.map(p=>`<div class="bpue">📍 ${esc(p)} <span class="muted">· ${grupos[p].length}</span></div>${grupos[p].map(x=>`<div class="item" data-go="#bar-${esc(x.b.id)}"><div class="grow"><div class="t">${esc(x.b.nombre)}</div><div class="muted">${x.c} reseña${x.c===1?"":"s"}</div></div><div style="text-align:right"><b>${fmtN(x.n)}</b><div class="stars" style="font-size:12px">${x.n?"★".repeat(Math.round(x.n)):""}</div></div></div>`).join("")}`).join("")||`<div class="empty">${q?"No hay ningún sitio en «"+esc($("bBus").value)+"».":"No hay bares."}</div>`};
  pinta();$("bBus").oninput=pinta}
function vBar(id){setTimeout(()=>rutasPorBar(id),50);
  const b=bar(id);if(!b){location.hash="#bares";return}
  const rs=D.resenas.filter(r=>r.bar_id===b.id),mia=rs.find(r=>r.device===me.device),n=nota(b);
  const cat=k=>{const v=rs.map(r=>r[k]).filter(Boolean);return v.length?fmtN(v.reduce((a,c)=>a+c,0)/v.length):"—"};
  let h=`<div class="card"><div class="row sp"><div><h3 style="font-size:22px">${esc(b.nombre)}</h3><div class="muted">${esc(b.direccion||b.pueblo||"")}</div>${txtDesc(b)?`<div style="margin-top:4px;font-size:14px">🚫 <b>Descanso:</b> ${esc(txtDesc(b))}</div>`:""}</div><div style="text-align:right"><b style="font-size:26px">${fmtN(n)}</b><div class="muted">${rs.length} reseñas</div></div></div>
  <div class="stats" style="grid-template-columns:repeat(4,minmax(0,1fr));padding:12px 0 0"><div><b>${cat("almuerzo")}</b><span>almuerzo</span></div><div><b>${cat("precio")}</b><span>precio</span></div><div><b>${cat("trato")}</b><span>trato</span></div><div><b>${cat("bicis")}</b><span>bicis</span></div></div>
  <div class="btns" style="margin-top:10px">${b.tel?`<a class="btn sm" href="tel:${esc(b.tel.replace(/\s/g,""))}">Llamar · ${esc(b.tel)}</a>`:""}${safeUrl(b.maps)?`<a class="btn sm" href="${esc(b.maps)}" target="_blank" rel="noopener">Cómo llegar</a>`:b.lat?`<a class="btn sm" href="https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lon}" target="_blank" rel="noopener">Cómo llegar</a>`:""}</div></div>`;
  if(b.lat)h+=`<div class="card" style="padding:8px"><div class="map" id="mapB" style="height:180px"></div></div>`;
  h+=`<div class="card"><h3>${mia?"Tu reseña":"Valora este sitio"}</h3><form class="f" id="fRes" style="margin-top:8px">${["almuerzo","precio","trato","bicis"].map(k=>`<div class="row sp"><span>${{almuerzo:b.tipo==="cerveza"?"Tapas y bebida":"Almuerzo",precio:"Precio",trato:"Trato",bicis:"Sitio para las bicis"}[k]}</span><div class="rate" data-k="${k}">${[1,2,3,4,5].map(i=>`<button type="button" data-v="${i}" class="${(mia?.[k]||0)>=i?"on":""}" aria-label="${i} estrellas">★</button>`).join("")}</div></div>`).join("")}<textarea id="rCom" maxlength="500" placeholder="Comentario (qué pedir, precio, cuándo abre…)">${esc(mia?.comentario||"")}</textarea><button class="btn p">Guardar reseña</button></form></div>`;
  h+=rs.filter(r=>r.comentario).sort((a,c)=>c.creado.localeCompare(a.creado)).map(r=>`<div class="card"><div class="row sp"><b>${esc(r.autor)}</b><span class="stars">${"★".repeat(Math.round(([r.almuerzo,r.precio,r.trato,r.bicis].filter(Boolean).reduce((a,c)=>a+c,0)/([r.almuerzo,r.precio,r.trato,r.bicis].filter(Boolean).length||1))))}</span></div><p style="margin:6px 0 0">${esc(r.comentario)}</p></div>`).join("");
  h+=`<div class="btns" style="margin-bottom:8px"><button class="btn p" data-listabar="${esc(b.id)}">Organizar almuerzo aquí</button></div>`;
  if(puedo(b))h+=`<div class="btns"><button class="btn" data-act="editbar">Editar bar</button><button class="btn r" data-act="delbar">Borrar bar</button></div>`;
  $("view").innerHTML=h;$("view").dataset.bid=b.id;
  if(b.lat){mapa=nuevoMapa($("mapB"),[b.lat,b.lon],14);mapa&&L.marker([b.lat,b.lon],{icon:pin(b.tipo==="cerveza"?"#e8a317":"#72b43a",esc(b.nombre))}).addTo(mapa)}
  const val={};["almuerzo","precio","trato","bicis"].forEach(k=>val[k]=mia?.[k]||null);
  document.querySelectorAll(".rate").forEach(r=>r.onclick=e=>{const bt=e.target.closest("button");if(!bt)return;val[r.dataset.k]=+bt.dataset.v;[...r.children].forEach(x=>x.classList.toggle("on",+x.dataset.v<=val[r.dataset.k]))});
  $("fRes").onsubmit=async e=>{e.preventDefault();try{await ups("resenas",{id:b.id+":"+me.device,bar_id:b.id,...val,comentario:$("rCom").value.trim()||null,autor:me.nombre});await recargar("resenas");toast("Reseña guardada")}catch(err){toast(err.message)}};
}
function formBar(b,ll){
  $("pane").innerHTML=`<h2>${b?"Editar sitio":"Añadir sitio"}</h2><form class="f" id="fBar"><div class="two"><label>Tipo<select id="bTipo"><option value="almuerzo">Almuerzo</option><option value="cerveza" ${(b?.tipo||tipoBar)==="cerveza"?"selected":""}>Cerveza al acabar</option><option value="ambos" ${b?.tipo==="ambos"?"selected":""}>Almuerzo y cerveza</option></select></label><label>Pueblo<input id="bPue" maxlength="60" value="${esc(b?.pueblo||"")}"></label></div>
  <label>Nombre<input id="bNom" required maxlength="80" value="${esc(b?.nombre||"")}"></label><label>Dirección<input id="bDir" maxlength="120" value="${esc(b?.direccion||"")}"></label><label>Teléfono<input id="bTel" type="tel" maxlength="20" value="${esc(b?.tel||"")}"></label>
  <div><div style="font-size:14px;font-weight:600;margin-bottom:4px">Día(s) de descanso</div><div class="diasdesc">${[1,2,3,4,5,6,0].map(i=>`<label><input type="checkbox" value="${i}" ${descDias(b).includes(i)?"checked":""}>${DIASC[i].slice(0,3)}</label>`).join("")}</div></div>
  <label>Enlace de Google Maps<input id="bMap" type="url" maxlength="300" value="${esc(b?.maps||"")}" placeholder="https://maps.app.goo.gl/…"></label>
  <div class="two"><label>Latitud<input id="bLat" inputmode="decimal" value="${esc(b?.lat??ll?.[0]??"")}"></label><label>Longitud<input id="bLon" inputmode="decimal" value="${esc(b?.lon??ll?.[1]??"")}"></label></div>
  <button type="button" class="btn sm" id="bAqui">Estoy aquí (usar mi ubicación)</button><div class="muted">También puedes añadirlo desde la pestaña Mapa, tocando el sitio.</div>
  <p class="err" id="bErr"></p><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Guardar</button></div></form>`;
  $("sheet").classList.add("on");
  $("bAqui").onclick=()=>navigator.geolocation?.getCurrentPosition(p=>{$("bLat").value=p.coords.latitude.toFixed(6);$("bLon").value=p.coords.longitude.toFixed(6)},()=>$("bErr").textContent="No se pudo leer la ubicación.");
  $("fBar").onsubmit=async e=>{e.preventDefault();const row={tipo:$("bTipo").value,nombre:$("bNom").value.trim(),pueblo:$("bPue").value.trim()||null,direccion:$("bDir").value.trim()||null,tel:$("bTel").value.trim()||null,maps:safeUrl($("bMap").value.trim())||null,lat:parseFloat($("bLat").value)||null,lon:parseFloat($("bLon").value)||null};
    if(D.bares.some(x=>"descanso" in x))row.descanso=[...document.querySelectorAll(".diasdesc input:checked")].map(x=>x.value).join(",")||null;
    try{if(b)await upd("bares",b.id,row);else{if(D.bares.some(x=>x.nombre.toLowerCase()===row.nombre.toLowerCase())){$("bErr").textContent="Ese sitio ya está en la lista.";return}await ins("bares",{...row,autor:me.nombre})}cerrar();await recargar("bares");toast("Sitio guardado")}catch(err){$("bErr").textContent=err.message}};
}

/* ---------- bromas del grupo: cada una como mucho una vez por semana y tres al día en cada móvil ---------- */
const CH=(k,e,t,x,col="#c2256e")=>({k,e,t,x,col});
const CHISPAS={
  cafe:CH("cafe","☕","¿Esto es una ruta…","…o la excusa para el almuerzo?"),
  llano:CH("llano","⛰️","«Es casi todo llano»","Dijo la que la propuso"),
  duda:CH("duda","🤔","Voy, no voy, quizá…","Aclárate, que hay que reservar mesa"),
  viento:CH("viento","💨","Hoy el viento da de cara a la ida","Y a la vuelta, también"),
  ultima:CH("ultima","🏠","¡Por fin!","Ya íbamos a repartirnos tu bici"),
  soloalm:CH("soloalm","🥖","¿Vienes solo a almorzar?","Te entendemos perfectamente"),
  chofer:CH("chofer","🚗","¡Ya tenemos chófer!","¿Pones tú la música o votamos?"),
  una:CH("una","⭐","¿Una estrella?","¿La ruta o las piernas?"),
  reportera:CH("reportera","📸","¿Pero tú has pedaleado…","…o has ido de reportera?"),
  primera:CH("primera","🥇","¡La primera!","Ahora no vale rajarse"),
  calles:CH("calles","🐓","A esa hora…","…no están puestas ni las calles"),
  vermut:CH("vermut","😴","¿A esas horas?","Eso ya es el vermut"),
  vuelta:CH("vuelta","🚴‍♀️","Esto ya no es una salida","¡Es La Vuelta!"),
  repe:CH("repe","🔁","¿Otra vez esta ruta?","Ya se la sabe hasta la bici"),
  ayuno:CH("ayuno","🥲","¿Sin almuerzo?","¿Y entonces a qué vamos?"),
  hora:CH("hora","🕗","¿Otra vez cambiando la hora?","Alguna llegará ayer"),
  gazpacho:CH("gazpacho","🥵","Hoy el bidón…","…mejor de gazpacho"),
  lavar:CH("lavar","🌧️","La bici ya la lavas otro día","¿No?"),
  lista:CH("lista","📝","¿Eso es un bocadillo…","…o la lista de la compra?"),
  sinalm:CH("sinalm","😱","¿Que no habéis almorzado?","Esto hay que hablarlo"),
  camarero:CH("camarero","🤤","¡Cinco estrellas!","¿Al bar o al camarero?"),
  pinchazo:CH("pinchazo","🔧","Tranquila","Una arregla y cinco opinan"),
  vestiros:CH("vestiros","🐌","Salida hecha","Habéis tardado más en vestiros"),
  cinco:CH("cinco","🤥","¿Cinco estrellas?","Arriba del puerto no decías eso"),
  diez:CH("diez","🏅","¡Diez salidas!","Ya puedes quejarte con autoridad"),
  vende:CH("vende","💸","¿Vendes algo?","Eso es que viene bici nueva"),
  votad:CH("votad","🗳️","Votad lo que queráis…","…que luego haremos lo de siempre")};
const chMem=()=>{try{return JSON.parse(LS("ccmm-chispas")||"{}")}catch(_){return{}}};
function chispa(cs,ms=900){setTimeout(()=>{try{if(document.querySelector(".desmayo")||CAIDA.alarma)return;const m=chMem(),hoy=hoyISO(),ahora=Date.now();if((m.dia===hoy?m.n:0)>=3)return;
  const ok=cs.filter(c=>c&&(c.k==="diez"?!m[c.k]:!(ahora-(m[c.k]||0)<7*864e5)));if(!ok.length)return;const c=ok[Math.floor(Math.random()*ok.length)];
  m.n=(m.dia===hoy?m.n:0)+1;m.dia=hoy;m[c.k]=ahora;LS("ccmm-chispas",JSON.stringify(m));broma(c.e,c.t,c.x,c.col,2800)}catch(_){}},ms)}
const CAMBIOS={},FOTOSR=[];let CHVISTA=null;
const CHTAB=new Set(["salidas","asistencias","lista_apuntados","valoraciones","fotos","resenas","material","votaciones"]);
async function conChispa(t,modo,id,row,f){if(!CHTAB.has(t))return f();let antes=null;try{antes=id?{...((D[t]||[]).find(x=>x.id===id)||{})}:null}catch(_){}const r=await f();try{queChispa(t,modo,id,row,antes||{})}catch(_){}return r}
function queChispa(t,modo,id,row,antes){const c=[],H=CHISPAS;let ms=900;
  if(t==="salidas"&&modo==="ins"&&!row.fija_id){const km=+row.km||+(ruta(row.ruta_id)?.km)||0;if(km>0&&km<30)c.push(H.cafe);if(row.hora&&row.hora<"07:30")c.push(H.calles);if(row.hora&&row.hora>="10:00")c.push(H.vermut);if(sinAlm(row))c.push(H.ayuno);if(row.ruta_id&&D.salidas.filter(s=>s.ruta_id===row.ruta_id&&s.estado!=="cancelada"&&s.titulo!==undefined).length>=2)c.push(H.repe)}
  if(t==="salidas"&&modo==="upd"){if(row.hora&&antes.hora&&row.hora.slice(0,5)!==antes.hora.slice(0,5))c.push(H.hora);if(+row.km_real>0&&+row.km_real<20&&+antes.km_real!==+row.km_real)c.push(H.vestiros)}
  if(t==="asistencias"&&row.device===undefined){const s=D.salidas.find(x=>x.id===row.salida_id);if(!s)return;const voy=asis(s.id).filter(a=>a.estado==="voy"&&a.device!==me.device),nueva=row.estado==="voy"&&antes.estado!=="voy";
    if(antes.estado!==row.estado){CAMBIOS[s.id]=(CAMBIOS[s.id]||0)+1;if(CAMBIOS[s.id]===3)return chispa([H.duda],700)}
    if("en_casa" in row){if(row.en_casa&&voy.length&&voy.every(a=>a.en_casa))c.push(H.ultima);if(row.en_casa&&hechas()>=10)c.push(H.diez)}
    else if(nueva){if(voy.length===7)c.push(H.vuelta);else{if(s.device!==me.device&&!voy.some(a=>a.device!==s.device))c.push(H.primera);if(+s.desnivel>1500&&s.device!==me.device)c.push(H.llano)}}
    if(row.coche&&+row.plazas_coche>=3&&!(antes.coche&&+antes.plazas_coche>=3))c.unshift(H.chofer)}
  if(t==="lista_apuntados"){const sid=String(row.lista_id).startsWith("sal-")?String(row.lista_id).slice(4):D.listas.find(l=>l.id===row.lista_id)?.salida_id;if(sid&&!antes.id&&!asis(sid).some(a=>a.device===me.device&&a.estado==="voy"))c.push(H.soloalm);if((row.pedido||"").length>60)c.push(H.lista)}
  if(t==="valoraciones"){if(+row.nota===1)c.push(H.una);if(+row.nota===5)c.push(H.cinco);if(hechas()>=10)c.push(H.diez)}
  if(t==="resenas"&&+row.almuerzo===5&&(!row.trato||+row.trato===5))c.push(H.camarero);
  if(t==="fotos"&&modo==="ins"){const a=Date.now();FOTOSR.push(a);if(FOTOSR.filter(x=>a-x<18e4).length===5){c.push(H.reportera);ms=2500}}
  if(t==="material"&&modo==="ins"&&row.tipo==="Vendo")c.push(H.vende);
  if(t==="votaciones"&&modo==="ins")c.push(H.votad);
  if(c.length)chispa(c,ms)}
const hechas=()=>D.salidas.filter(s=>s.estado!=="cancelada"&&(s.fecha<hoyISO()||s.fecha===hoyISO()&&acabada(s)||s.estado==="realizada")&&asis(s.id).some(a=>a.device===me.device&&a.estado==="voy")).length;
async function chispaTiempo(s){if(!s||s.estado==="cancelada"||s.fecha<hoyISO()||acabada(s))return;try{const R=await meteo(s);if(!R||R.fuera||R.c>=95||R.r>=60||location.hash!=="#salida-"+s.id)return;const c=[];if(R.p>60)c.push(CHISPAS.lavar);if(R.r>40)c.push(CHISPAS.viento);if(R.tmax>34)c.push(CHISPAS.gazpacho);if(c.length)chispa(c,600)}catch(_){}}

/* ---------- he llegado a casa ---------- */
const iniSal=s=>{const d=parseD(s.fecha),[h,m]=(s.hora||"08:00").split(":").map(Number);d.setHours(h,m||0,0,0);return d.getTime()};
const enCurso=s=>s&&s.estado!=="cancelada"&&Date.now()>iniSal(s)+36e5&&Date.now()<iniSal(s)+16*36e5;
const casaPend=()=>D.salidas.find(s=>enCurso(s)&&asis(s.id).some(a=>a.device===me.device&&a.estado==="voy"&&!a.en_casa));
const hhmm=t=>new Date(t).toLocaleTimeString("es-ES",{hour:"2-digit",minute:"2-digit"});
function htmlCasa(s,voy,mia){if(!enCurso(s)||!voy.length)return "";const ok=voy.filter(a=>a.en_casa),no=voy.filter(a=>!a.en_casa);
  return `<div class="card"><h3>🏠 ¿Habéis llegado a casa?</h3><div class="muted" style="margin:2px 0 8px">${no.length?`Falta${no.length>1?"n":""}: <b>${esc(no.map(a=>a.device===me.device?"tú":a.nombre).join(", "))}</b>`:"Todas en casa 🎉"}</div><div class="ppl">${ok.map(a=>`<span>✓ ${esc(a.nombre)} · ${hhmm(a.en_casa)}</span>`).join("")}</div>${mia?.estado==="voy"?`<button class="btn ${mia.en_casa?"":"p"}" data-encasa="${esc(s.id)}" data-no="${mia.en_casa?1:""}" style="width:100%;margin-top:10px">${mia.en_casa?"Me he equivocado, aún no":"🏠 He llegado a casa"}</button>`:""}</div>`}
document.addEventListener("click",async e=>{const c=e.target.closest("[data-encasa]"),p=e.target.closest("[data-primera]");if(!c&&!p)return;e.stopPropagation();const b=c||p;b.disabled=true;
  try{if(c){await setAsis(c.dataset.encasa,"voy",{en_casa:c.dataset.no?null:new Date().toISOString()});toast(c.dataset.no?"Apuntado: aún no has llegado":"🏠 ¡En casa!")}
    else{const a=D.asistencias.find(x=>x.id===p.dataset.primera+":"+me.device);await setAsis(p.dataset.primera,"voy",{primera:!a?.primera});toast(a?.primera?"Quitado":"🌱 El grupo lo sabrá")}route()}catch(err){b.disabled=false;toast(err.message)}});

/* ---------- salgo sola ---------- */
const miSola=()=>(D.solas||[]).find(x=>x.device===me.device);
const solasDe=()=>(D.solas||[]).filter(x=>x.device!==me.device);
const solaTarde=x=>Date.now()>new Date(x.vuelta).getTime()+(x.margen||30)*6e4;
function htmlSolasInicio(){let h="";const m=miSola();
  if(m)h+=`<a class="${Date.now()>new Date(m.vuelta)?"pbanner":"enrutab"}" href="#sola">🛟 <b>${Date.now()>new Date(m.vuelta)?"¿Has vuelto ya?":"Estás fuera sola"}</b> · vuelta a las ${hhmm(m.vuelta)} · toca para avisar ›</a>`;
  solasDe().forEach(x=>{const t=solaTarde(x);h+=`<a class="${t?"pbanner":"enrutab"}" href="#sola">${t?"🆘":"🛟"} <b>${esc(x.nombre)} ${t?"no ha confirmado que ha vuelto":"ha salido sola"}</b> · ${t?"dijo a las":"vuelve a las"} ${hhmm(x.vuelta)} ›</a>`});return h}
async function vSola(){const m=miSola(),otras=solasDe();
  const suyas=otras.map(x=>{const t=solaTarde(x),ll=x.lat?`https://www.google.com/maps/search/?api=1&query=${+x.lat},${+x.lon}`:"";return `<div class="card" ${t?'style="border:2px solid #c62828"':""}><h3>${t?"🆘":"🛟"} ${esc(x.nombre)}</h3><div class="muted" style="margin:4px 0 8px">Por <b>${esc(x.ruta||"sin decir")}</b> · vuelve a las <b>${hhmm(x.vuelta)}</b>${x.lat?`<br>Última ubicación que mandó: ${hhmm(x.pos_hora||x.inicio)}`:""}</div>${t?`<p style="margin:0 0 8px">Llámala. Si no contesta, llama al <b>112</b> y di la ruta y la última ubicación.</p>`:""}<div class="btns">${ll?`<a class="btn sm" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="${ll}" target="_blank" rel="noopener">Ver en el mapa</a>`:""}<button class="btn sm p" data-solaok="${esc(x.id)}">He hablado con ella, está bien</button></div></div>`}).join("");
  if(m){const tarde=Date.now()>new Date(m.vuelta);$("view").innerHTML=`<h2>🛟 Salgo sola</h2>${suyas}<div class="card"><h3>${tarde?"¿Has vuelto ya?":"Estás fuera"}</h3><div style="font-size:30px;font-weight:700;margin:6px 0">${hhmm(m.vuelta)}</div><div class="muted">Hora de vuelta · por ${esc(m.ruta||"sin decir")}<br>Si no confirmas, a las ${hhmm(new Date(m.vuelta).getTime()+(m.margen||30)*6e4)} se avisa a ${esc((m.contactos_txt||"tus contactos"))}.</div><button class="btn p" id="soFin" style="width:100%;margin-top:12px;min-height:56px;font-size:18px">🏠 He vuelto</button><div class="btns" style="margin-top:8px"><button class="btn" id="soMas">+30 min</button><button class="btn" id="soPos">📍 Mandar mi ubicación</button></div></div>${NOTASOLA}`;
    const act=async(row,t)=>{try{await upd("solas",m.id,row);await recargar("solas");toast(t)}catch(err){toast(err.message)}};
    $("soFin").onclick=async()=>{try{await del("solas",m.id);await recargar("solas");location.hash="#salidas";toast("🏠 ¡Bien! Ya no se avisa a nadie")}catch(err){toast("No se ha podido guardar: "+err.message)}};
    $("soMas").onclick=()=>act({vuelta:new Date(Math.max(Date.now(),new Date(m.vuelta).getTime())+18e5).toISOString(),avisada:null,recordada:null},"30 minutos más");
    $("soPos").onclick=async()=>{toast("Buscando dónde estás…");try{const[la,lo]=await posicion();act({lat:la,lon:lo,pos_hora:new Date().toISOString()},"📍 Ubicación guardada")}catch(err){toast(err.message)}};
  }else{const ma=new Date(Date.now()+3*36e5);$("view").innerHTML=`<h2>🛟 Salgo sola</h2>${suyas}<form class="card f" id="fSo"><label>¿Por dónde vas?<input id="soR" required maxlength="120" list="soRs" placeholder="Albentosa, o Cirat y vuelta"></label><datalist id="soRs">${rutasOrd().map(x=>`<option value="${esc(x.nombre)}">`).join("")}</datalist><div class="two"><label>¿A qué hora vuelves?<input type="time" id="soH" required value="${String(ma.getHours()).padStart(2,"0")}:${String(ma.getMinutes()).padStart(2,"0")}"></label><label>Esperar antes de avisar<select id="soM"><option value="15">15 min</option><option value="30" selected>30 min</option><option value="60">1 hora</option></select></label></div><div><div style="font-size:14px;font-weight:600;margin-bottom:6px">¿A quién avisamos si no vuelves?</div><div id="soC" class="muted">Cargando…</div></div><label style="display:flex;flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="soG" checked style="width:20px;height:20px;flex:none;margin:0"> Guardar desde dónde salgo</label><p class="err" id="soE"></p><button class="btn p" id="soOk">Empezar</button></form>${NOTASOLA}`;
    let con=null;try{con=new Set(((await api("rpc/junta_avisos",{method:"POST",body:{}}))||[]).map(x=>x.device))}catch(_){}
    if(!$("soC"))return;const ss=visibles().filter(x=>x.device!==me.device&&!String(x.device).startsWith("pre-")).sort((a,b)=>a.nombre.localeCompare(b.nombre,"es"));
    $("soC").innerHTML=con===null?`No se ha podido comprobar quién recibe avisos. Prueba otra vez con cobertura.`:ss.length?`<div class="cfchk">${ss.map(x=>`<label class="${con.has(x.device)?"":"off"}"><input type="checkbox" value="${esc(x.device)}" data-n="${esc(x.nombre)}" ${con.has(x.device)?"":"disabled"}><span>${esc(x.nombre)}${con.has(x.device)?"":" · sin avisos"}</span></label>`).join("")}</div>`:"Todavía no hay nadie más en la app.";
    $("soC").querySelectorAll("input").forEach(i=>i.onchange=()=>i.parentElement.classList.toggle("on",i.checked));
    $("fSo").onsubmit=async e=>{e.preventDefault();const c=[...$("soC").querySelectorAll("input:checked")];if(!c.length){$("soE").textContent="Elige al menos a una que reciba avisos.";return}
      const[h,mi]=$("soH").value.split(":").map(Number),v=new Date();v.setHours(h,mi,0,0);if(v<=new Date())v.setDate(v.getDate()+1);if(v-Date.now()>14*36e5){$("soE").textContent="Esa hora ya ha pasado. Revisa la hora de vuelta.";return}
      $("soOk").disabled=true;let g=[null,null];if($("soG").checked)try{g=await Promise.race([posicion(),new Promise((_,ko)=>setTimeout(()=>ko(new Error("t")),9000))])}catch(_){}
      try{await ups("solas",{id:"sola-"+me.device,nombre:me.nombre,ruta:$("soR").value.trim(),inicio:new Date().toISOString(),vuelta:v.toISOString(),margen:+$("soM").value,contactos:c.map(x=>x.value),contactos_txt:c.map(x=>x.dataset.n).join(", "),lat:g[0],lon:g[1],pos_hora:g[0]?new Date().toISOString():null,avisada:null,recordada:null});await recargar("solas");toast("🛟 Listo. Acuérdate de confirmar al volver")}catch(err){if($("soE")){$("soE").textContent="No se ha guardado: "+err.message;$("soOk").disabled=false}}}}
  document.querySelectorAll("[data-solaok]").forEach(b=>b.onclick=async()=>{if(!confirm("¿Seguro que está bien? Se cierra el aviso para todas."))return;try{await del("solas",b.dataset.solaok);await recargar("solas");toast("Aviso cerrado")}catch(err){toast(err.message)}})}
const NOTASOLA=`<div class="muted" style="font-size:12.5px;padding:0 4px">Es una ayuda, no un servicio de emergencias: si falla la cobertura o el móvil de tus contactos, el aviso puede no llegar. La app no te sigue por el camino; solo guarda la ubicación cuando la mandas tú. Solo lo ven las que eliges y se borra al volver. En una emergencia, 112.</div>`;

/* ---------- mapa general ---------- */
let modoMapa=null,heroMaps=[];
const CAPAS=[["rutas","🚴 Rutas"],["avisos","⚠️ Avisos"],["bares","🥖 Almuerzos"],["agua","🚻 Baños, agua y paradas"]],COLRUTA=["#c2256e","#3f7a17","#1e6fd9","#7b1fa2","#e08a00","#00838f","#5d4037"];const capaOn=k=>LS("ccmm-capa-"+k)!=="0";
function vMapa(){
  $("view").innerHTML=`<button class="btn p" data-act="aqui" style="width:100%;min-height:48px;margin-bottom:8px">📍 Avisar de algo en la carretera</button><div class="chips" style="margin-bottom:8px"><button class="chip" data-mm="zona">+ Aviso de carretera</button><button class="chip" data-mm="fuente">+ Fuente</button><button class="chip" data-mm="bar">+ Bar</button><a class="chip" href="#calor" style="text-decoration:none">🔥 Por dónde rodamos</a></div><div class="capas" id="capas">${CAPAS.map(([k,t])=>`<button class="${capaOn(k)?"on":""}" data-capa="${k}">${t}</button>`).join("")}</div><div class="muted" id="mmTxt" style="margin-bottom:6px">Toca una línea para ver la ruta. Los avisos de carretera salen en rojo.</div><div style="position:relative"><div class="mapbig" id="mapG"></div><button class="mapback" data-act="volver" aria-label="Volver">‹ Volver</button><button class="locbtn" data-act="yo" aria-label="Ir a mi ubicación">◎</button></div><div class="aquifix" id="aquiPanel" hidden></div>`;
  mapa=nuevoMapa($("mapG"),MONTANEJOS,10);if(!mapa)return;const M=mapa,G={};CAPAS.forEach(([k])=>{G[k]=L.layerGroup();if(capaOn(k))G[k].addTo(M)});
  document.querySelectorAll("[data-capa]").forEach(b=>b.onclick=()=>{const k=b.dataset.capa,on=!capaOn(k);LS("ccmm-capa-"+k,on?"1":"0");b.classList.toggle("on",on);on?G[k].addTo(M):M.removeLayer(G[k])});
  rutasOrd().filter(x=>deCarr(x)&&x.gpx_url).forEach((x,i)=>gpx(x.gpx_url).then(g=>{if(!g||!g.pts.length||mapa!==M)return;const ll=g.pts.map(p=>[p[0],p[1]]);L.polyline(ll,{color:"#fff",weight:8,opacity:.8,interactive:false}).addTo(G.rutas);L.polyline(ll,{color:COLRUTA[i%COLRUTA.length],weight:4.5,opacity:.95}).addTo(G.rutas).bindPopup(`<b>🚴 ${esc(x.nombre)}</b><br>${esc(x.km||Math.round(g.km))} km · ${esc(x.desnivel||g.up)} m<br><button class="btn sm p" data-usar="${esc(x.id)}" style="margin-top:6px">Programar salida</button>`,{autoPanPaddingTopLeft:[12,66],autoPanPaddingBottomRight:[12,12]})}));
  {const g={};D.bares.filter(b=>b.lat).forEach(b=>{const k=(+b.lat).toFixed(3)+","+(+b.lon).toFixed(3);(g[k]=g[k]||[]).push(b)});
   Object.values(g).forEach(bs=>bs.forEach((b,i)=>{let la=+b.lat,lo=+b.lon;if(bs.length>1){const a=2*Math.PI*i/bs.length,r=0.0009;la+=r*Math.sin(a);lo+=r*1.3*Math.cos(a)}
     L.marker([la,lo],{icon:pin(b.tipo==="cerveza"?"#e8a317":"#72b43a",(b.tipo==="cerveza"?"🍺 ":"🥖 ")+esc(b.nombre))}).addTo(G.bares).on("click",()=>location.hash="#bar-"+b.id)}))}
  D.fuentes.filter(f=>f.lat).forEach(f=>L.marker([f.lat,f.lon],{icon:pin("#1e6fd9","💧 "+esc(f.nombre))}).addTo(G.agua).bindPopup(`<b>${esc(f.nombre)}</b><br>${esc(f.notas||"")}${puedo(f)?`<br><button data-delf="${esc(f.id)}">Borrar</button>`:""}`));
  D.zonas.filter(z=>z.lat&&PUNTOS[z.tipo]).forEach(z=>L.marker([z.lat,z.lon],{icon:pin("#7b1fa2",PUNTOS[z.tipo][0]+" "+esc(z.texto||PUNTOS[z.tipo][1]))}).addTo(G.agua).bindPopup(`<b>${PUNTOS[z.tipo][0]} ${esc(PUNTOS[z.tipo][1])}</b><br>${esc(z.texto||"")}<br><small>${esc(z.autor||"")}</small>${puedo(z)?`<br><button data-delz="${esc(z.id)}">Quitar</button>`:""}`));
  D.zonas.filter(z=>z.lat&&!PUNTOS[z.tipo]&&(!z.caduca||z.caduca>=hoyISO())).forEach(z=>L.marker([z.lat,z.lon],{zIndexOffset:900,icon:pin("#c62828","⚠ "+esc(ZONAS[z.tipo]||z.tipo))}).addTo(G.avisos).bindPopup(`<b>${esc(ZONAS[z.tipo]||z.tipo)}</b><br>${esc(z.texto||"")}<br><small>${z.caduca?"Hasta el "+esc(fDia(z.caduca)):""} · ${esc(z.autor||"")}</small>${puedo(z)?`<br><button data-delz="${esc(z.id)}">Quitar aviso</button>`:""}`));
  mapa.on("click",e=>{if(modoMapa==="aqui"&&aquiMk){aquiMk.setLatLng(e.latlng);return}if(!modoMapa)return;const ll=[+e.latlng.lat.toFixed(6),+e.latlng.lng.toFixed(6)];const m=modoMapa;modoMapa=null;$("mmTxt").textContent="Toca una línea para ver la ruta. Los avisos de carretera salen en rojo.";
    if(m==="bar")formBar(null,ll);else if(m==="fuente")formFuente(ll);else formZona(ll)});
}
function formZona(ll){const ma=new Date();ma.setDate(ma.getDate()+2);
  $("pane").innerHTML=`<h2>Aviso de zona</h2><form class="f" id="fZ"><label>Tipo<select id="zT">${Object.entries(ZONAS).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></label><label>Detalle<input id="zX" maxlength="140" placeholder="CV-20 cortada en el km 60"></label><label>Válido hasta<input type="date" id="zC" value="${isoOf(ma)}"></label><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Publicar</button></div></form>`;$("sheet").classList.add("on");
  $("fZ").onsubmit=async e=>{e.preventDefault();try{await ins("zonas",{tipo:$("zT").value,texto:$("zX").value.trim()||null,caduca:$("zC").value||null,lat:ll[0],lon:ll[1],autor:$("zT").value==="incomodo"?null:me.nombre});cerrar();await recargar("zonas");toast("Aviso publicado")}catch(err){toast(err.message)}}}
function formFuente(ll){$("pane").innerHTML=`<h2>Fuente o punto de agua</h2><form class="f" id="fF"><label>Nombre<input id="fN" required maxlength="60" placeholder="Fuente de los Baños"></label><label>Notas<input id="fX" maxlength="140" placeholder="Agua potable todo el año"></label><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Guardar</button></div></form>`;$("sheet").classList.add("on");
  $("fF").onsubmit=async e=>{e.preventDefault();try{await ins("fuentes",{nombre:$("fN").value.trim(),notas:$("fX").value.trim()||null,lat:ll[0],lon:ll[1],autor:me.nombre});cerrar();await recargar("fuentes");toast("Fuente añadida")}catch(err){toast(err.message)}}}

/* ---------- fotos ---------- */
function vFotos(){const fs=D.fotos.slice().sort((a,b)=>b.creado.localeCompare(a.creado));
  $("view").innerHTML=`<div class="row sp"><h2>Fotos del club</h2><label class="btn sm p" style="display:flex;align-items:center">Subir<input type="file" accept="image/*" multiple hidden data-fotos=""></label></div>${fs.length?htmlGal(ordenFotos(fs)):`<div class="empty">Aún no hay fotos.</div>`}`}

/* ---------- club ---------- */
function vClub(){
  const av=D.avisos.slice().sort((a,b)=>(b.fijado-a.fijado)||b.creado.localeCompare(a.creado));const nuevos=new Set(sinLeer().map(x=>x.id));
  let h=`<h2>Tablón</h2>${av.slice(0,8).map(a=>`<details class="card anun" data-anun="${esc(a.id)}"><summary>${nuevos.has(a.id)?`<span class="tag" style="background:#e8a400">Nuevo</span> `:""}${a.fijado?`<span class="tag" style="background:var(--g)">Fijado</span> `:""}<b>${esc(a.titulo)}</b>${a.fecha_limite?`<span class="plazo${a.fecha_limite<hoyISO()?" fin":""}">⏰ ${a.fecha_limite<hoyISO()?"Plazo cerrado":"Hasta el "+esc(fCorta(a.fecha_limite))}</span>`:""}<span class="muted anunver">Toca para leer</span>${(me.junta||me.dev)?`<span class="leido">👁 ${(D.lecturas||[]).filter(l=>l.aviso_id===a.id).length} de ${nSocias()} lo han leído</span>`:""}</summary><p style="margin:8px 0;white-space:pre-wrap">${esc(a.texto||"")}</p><div class="muted">${esc(a.autor||"")}${puedo(a)?` · <button class="btn sm" data-dela="${esc(a.id)}">Borrar</button>`:""}</div></details>`).join("")||`<div class="empty">Sin avisos.</div>`}${me.junta||me.dev?`<button class="btn" data-act="nuevoaviso" style="width:100%">Publicar en el tablón</button>`:""}${htmlCuenta()}`;
  h+=`<div class="accesos" style="margin-top:10px"><a href="#resumen"><span class="ai" style="background:#e8f0fb">📊</span><b>El año del club</b><small>Resumen ${new Date().getFullYear()}</small></a><a href="#puertos"><span class="ai" style="background:#f3ece4">⛰</span><b>Pasaporte de puertos</b><small>${D.puertos_hechos.filter(h=>h.device===me.device).length} de ${D.puertos.length} subidos</small></a></div>`;
  h+=`<h2>Más</h2><div class="btns" style="flex-direction:column">${[...(me.junta?[["#junta","🔑 Panel del grupo"]]:[]),...(CLUB_CONSTITUIDO?[["#documentos","Documentos del club"]]:[]),["#bolsa","🔄 Bolsa de material"],["#marchas","🏡 Viajes, marchas y eventos"],["#pedidos","Pedidos de equipación"],["#socios","Socias"],["#rutas","Rutas del club"],["#avisosapp","Avisos al móvil"]].map(([u,t])=>`<a class="btn" href="${u}" style="display:flex;align-items:center;justify-content:space-between;text-decoration:none"><span>${t}</span><span>›</span></a>`).join("")}</div>`;
  h+=htmlEncuestas()+htmlPasaporte()+htmlStats()+htmlInsignias();
  $("view").innerHTML=h;
  document.querySelectorAll("details.anun").forEach(d=>d.addEventListener("toggle",()=>{if(d.open){marcaLeido(d.dataset.anun);const t=d.querySelector(".tag");if(t&&t.textContent==="Nuevo")t.remove();const v=d.querySelector(".anunver");if(v)v.textContent=""}else{const v=d.querySelector(".anunver");if(v)v.textContent="Toca para leer"}}));
}
function htmlStats(){
  const pas=pasadas();const año=new Date().getFullYear();const delAño=pas.filter(s=>s.fecha.startsWith(String(año)));
  const km=delAño.reduce((n,s)=>n+(+s.km||0),0),des=delAño.reduce((n,s)=>n+(+s.desnivel||0),0);
  const porMod=Object.keys(MOD).map(m=>[m,delAño.filter(s=>s.modalidad===m).length]).filter(([m,n])=>m==="Carretera"||n);const mx=Math.max(1,...porMod.map(x=>x[1]));
  const meses=[...Array(12)].map((_,i)=>delAño.filter(s=>+s.fecha.slice(5,7)===i+1).length),mm=Math.max(1,...meses);
  return `<h2>Estadísticas ${año}</h2><div class="medal"><div><b>${delAño.length}</b>salidas</div><div><b>${Math.round(km).toLocaleString("es-ES")}</b>km</div><div><b>${Math.round(des).toLocaleString("es-ES")}</b>m de desnivel</div></div>
  <div class="card"><div style="display:flex;align-items:flex-end;gap:4px;height:80px">${meses.map((n,i)=>`<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:2px"><div style="width:100%;background:var(--g);border-radius:4px 4px 0 0;height:${n/mm*60}px"></div><span style="font-size:10px;color:var(--mute)">${"EFMAMJJASOND"[i]}</span></div>`).join("")}</div></div>`;
}
function htmlInsignias(){
  const pas=pasadas(),stat={};
  for(const s of pas)for(const a of asis(s.id).filter(a=>a.estado==="voy")){const o=stat[a.device]||(stat[a.device]={n:a.nombre,sal:0,km:0,des:0,mad:0,bares:new Set()});o.sal++;o.km+=+s.km||0;o.des+=+s.desnivel||0;if((s.hora||"9")<"08:00")o.mad++;if(s.almuerzo_id)o.bares.add(s.almuerzo_id)}
  D.resenas.forEach(r=>{const o=stat[r.device];if(o)o.res=(o.res||0)+1});
  const arr=Object.values(stat);if(!arr.length)return `<h2>Insignias</h2><div class="empty">Las insignias aparecen cuando haya salidas pasadas con gente apuntada.</div>`;
  const top=(k,f)=>arr.slice().sort((a,b)=>f(b)-f(a))[0];
  const ins=[["🚴","Más salidas",top("sal",o=>o.sal),o=>o.sal+" salidas"],["🛣","Más kilómetros",top("km",o=>o.km),o=>Math.round(o.km).toLocaleString("es-ES")+" km"],["⛰","Más desnivel",top("des",o=>o.des),o=>o.des.toLocaleString("es-ES")+" m"],["🥖","Rey del almuerzo",top("bares",o=>o.bares.size),o=>o.bares.size+" bares"],["🌅","Madrugador",top("mad",o=>o.mad),o=>o.mad+" salidas antes de las 8"],["⭐","Crítico gastronómico",top("res",o=>o.res||0),o=>(o.res||0)+" reseñas"],["🛂","Pasaporte",top("pas",o=>visitados(Object.keys(stat).find(k=>stat[k]===o)).size),o=>visitados(Object.keys(stat).find(k=>stat[k]===o)).size+" bares"]];
  return `<h2>Insignias</h2><div class="medal">${ins.map(([e,t,o,f])=>`<div><b>${e}</b>${t}<br><strong>${esc(o.n)}</strong><br><span class="muted">${f(o)}</span></div>`).join("")}</div>
  <h2>Ranking de salidas</h2><div class="card"><table class="tbl"><tr><th></th><th>Socia</th><th style="text-align:right">Salidas</th><th style="text-align:right">Km</th></tr>${arr.sort((a,b)=>b.sal-a.sal||b.km-a.km).slice(0,15).map((o,i)=>`<tr><td>${i+1}</td><td>${esc(o.n)}</td><td style="text-align:right">${o.sal}</td><td style="text-align:right">${Math.round(o.km).toLocaleString("es-ES")}</td></tr>`).join("")}</table><div class="muted" style="font-size:12px;margin-top:6px">Km de las salidas a las que te apuntaste con «Voy».</div></div>`;
}

/* ---------- rutas, fijas ---------- */
/* rutas del club: buscar por los pueblos por los que pasan */
const nrmTxt=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().trim();
let FRUTA="";const PRUTA={};
async function pueblosZona(caja){let c=null;try{c=JSON.parse(LS("ccmm-pueblos")||"null")}catch(_){}
  const dentro=c&&c.b&&c.b[0]<=caja[0]&&c.b[1]<=caja[1]&&c.b[2]>=caja[2]&&c.b[3]>=caja[3];
  if(c&&dentro&&Date.now()-c.t<30*864e5)return c.l;
  const q=`[out:json][timeout:20];node["place"~"^(city|town|village|hamlet)$"]["name"](${caja.join(",")});out 1500;`;
  for(const u of ["https://overpass.private.coffee/api/interpreter","https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter"]){
    try{const ac=new AbortController(),to=setTimeout(()=>ac.abort(),20000);const r=await fetch(u,{method:"POST",signal:ac.signal,headers:{"Content-Type":"application/x-www-form-urlencoded"},body:"data="+encodeURIComponent(q)});clearTimeout(to);if(!r.ok)continue;const j=await r.json();
      const l=(j.elements||[]).map(e=>({n:e.tags.name,la:e.lat,lo:e.lon,t:e.tags.place}));LS("ccmm-pueblos",JSON.stringify({t:Date.now(),b:caja,l}));return l}catch(_){}}
  return c?c.l:null}
async function pueblosDeRutas(){const rs=D.rutas.filter(r=>r.gpx_url);const gs={};await Promise.all(rs.map(async r=>{gs[r.id]=await gpx(r.gpx_url)}));
  let s=90,w=180,n=-90,e=-180;Object.values(gs).forEach(g=>g&&g.pts.forEach(p=>{s=Math.min(s,p[0]);n=Math.max(n,p[0]);w=Math.min(w,p[1]);e=Math.max(e,p[1])}));
  if(s>n)return {};const caja=[+(s-0.02).toFixed(3),+(w-0.02).toFixed(3),+(n+0.02).toFixed(3),+(e+0.02).toFixed(3)];
  const ps=await pueblosZona(caja);if(!ps)return null;const out={};
  rs.forEach(r=>{const g=gs[r.id];if(!g||!g.pts.length)return;const k=r.gpx_url;if(PRUTA[k]){out[r.id]=PRUTA[k];return}
    const pts=g.pts.filter((_,i)=>i%3===0),res=[];
    ps.forEach(p=>{const lim=p.t==="city"||p.t==="town"?1.2:0.7;if(p.la<s-0.02||p.la>n+0.02)return;let best=1e9,bi=0;pts.forEach((q,i)=>{const d=dist([p.la,p.lo],q);if(d<best){best=d;bi=i}});if(best<=lim)res.push({n:p.n,i:bi})});
    const vistos=new Set();out[r.id]=PRUTA[k]=res.sort((a,b)=>a.i-b.i).map(x=>x.n).filter(x=>!vistos.has(x)&&vistos.add(x))});
  return out}
function vRutas(){const rs=rutasOrd();
  $("view").innerHTML=`<h2>Rutas del club</h2><div class="card f" style="padding:10px 12px"><label>¿Por qué pueblo quieres pasar?<input id="rBus" list="rPue" value="${esc(FRUTA)}" placeholder="Cirat, Villahermosa, Lucena…" autocomplete="off"></label><datalist id="rPue"></datalist><div class="muted" id="rBusI" style="font-size:12px">Buscando los pueblos de cada ruta…</div></div><div id="rLista"></div><button class="btn" data-act="nuevaruta" style="width:100%">Añadir ruta del club</button>`;
  let PR={};
  const pinta=()=>{const q=nrmTxt($("rBus")?.value||"");FRUTA=$("rBus")?.value||"";const xs=rs.filter(r=>!q||nrmTxt(r.nombre).includes(q)||(PR[r.id]||[]).some(p=>nrmTxt(p).includes(q)));
    $("rLista").innerHTML=xs.map(r=>{const b=bar(r.almuerzo_id),pu=PR[r.id]||[];return `<div class="card"><div class="row">${badge(r.modalidad||"Carretera",44)}<div class="grow"><b>${esc(r.nombre)}</b><div class="muted">${r.km?esc(r.km)+" km":""}${r.desnivel?" · "+esc(r.desnivel)+" m":""}${b?" · almuerzo en "+esc(b.nombre):""}</div>${(()=>{const vs=vals(v=>v.ruta_id===r.id);return vs.length?`<div style="margin-top:3px">${resVal(vs)}</div>`:""})()}</div></div>${pu.length?`<div class="rpue">📍 ${pu.map(p=>q&&nrmTxt(p).includes(q)?`<b>${esc(p)}</b>`:esc(p)).join(" · ")}</div>`:""}${r.descripcion?`<p style="margin:8px 0 0">${esc(r.descripcion)}</p>`:""}<div class="btns" style="margin-top:8px"><button class="btn sm p" data-usar="${esc(r.id)}">Programar salida</button>${r.gpx_url?`<a class="btn sm" href="${esc(safeUrl(r.gpx_url))}" download>GPX</a>`:""}${safeUrl(r.enlace)?`<a class="btn sm" href="${esc(r.enlace)}" target="_blank" rel="noopener">Strava</a>`:""}${puedo(r)?`<button class="btn sm" data-editr="${esc(r.id)}">Editar</button>`:""}</div></div>`}).join("")||`<div class="empty">Ninguna ruta del club pasa por «${esc($("rBus").value)}».</div>`};
  pinta();$("rBus").oninput=pinta;
  pueblosDeRutas().then(r=>{if(!$("rBusI"))return;if(r===null){$("rBusI").innerHTML=`No se han podido cargar los pueblos ahora. <button class="btn sm" id="rRe">Reintentar</button>`;$("rRe").onclick=vRutas;return}
    PR=r;const todos=[...new Set(Object.values(r).flat())].sort((a,b)=>a.localeCompare(b,"es"));$("rPue").innerHTML=todos.map(p=>`<option value="${esc(p)}">`).join("");
    $("rBusI").textContent=todos.length?`Escribe un pueblo: ${todos.length} pueblos en las rutas del club.`:"";pinta()})}
function formRuta(r){F={gpx:r?.gpx_url||null,mod:r?.modalidad||"Carretera"};const al=D.bares.filter(b=>b.tipo!=="cerveza");
  $("pane").innerHTML=`<h2>${r?"Editar ruta":"Nueva ruta del club"}</h2><form class="f" id="fR"><label>Nombre<input id="rN" required maxlength="80" value="${esc(r?.nombre||"")}"></label><div class="two"><label>Km<input id="rK" type="number" value="${esc(r?.km||"")}"></label><label>Desnivel<input id="rD" type="number" value="${esc(r?.desnivel||"")}"></label></div><label>Almuerzo habitual<select id="rA"><option value="">—</option>${al.slice().sort(ordBar).map(b=>optBar(b,r?.almuerzo_id===b.id)).join("")}</select></label><label>GPX<input type="file" id="rG" accept=".gpx,application/gpx+xml,application/xml,text/xml"></label><div class="muted" id="rGi">${F.gpx?"Tiene GPX.":""}</div><label>Enlace (Strava, Wikiloc…)<input id="rE" type="url" value="${esc(r?.enlace||"")}"></label><label>Descripción<textarea id="rX" maxlength="500">${esc(r?.descripcion||"")}</textarea></label><div class="btns"><button type="button" class="btn" data-close>Cancelar</button>${r&&puedo(r)?`<button type="button" class="btn r" id="rDel">Borrar</button>`:""}<button class="btn p">Guardar</button></div></form>`;$("sheet").classList.add("on");
  $("rG").onchange=async e=>{const f=e.target.files[0];if(!f)return;$("rGi").textContent="Subiendo…";try{F.gpx=await subir("gpx",f,"gpx","application/gpx+xml");const g=await gpx(F.gpx);if(g){$("rK").value=$("rK").value||g.km.toFixed(0);$("rD").value=$("rD").value||g.up}$("rGi").textContent="GPX cargado."}catch(err){$("rGi").textContent=err.message}};
  if($("rDel"))$("rDel").onclick=async()=>{if(!confirmar("¿Borrar esta ruta del club?"))return;await del("rutas",r.id);cerrar();recargar("rutas")};
  $("fR").onsubmit=async e=>{e.preventDefault();const row={modalidad:F.mod,nombre:$("rN").value.trim(),km:$("rK").value||null,desnivel:$("rD").value||null,almuerzo_id:$("rA").value||null,gpx_url:F.gpx,enlace:safeUrl($("rE").value.trim())||null,descripcion:$("rX").value.trim()||null};try{if(r)await upd("rutas",r.id,row);else await ins("rutas",{...row,autor:me.nombre});cerrar();recargar("rutas");toast("Ruta guardada")}catch(err){toast(err.message)}}}
function vFijas(){$("view").innerHTML=`<h2>Salidas fijas</h2><div class="muted" style="margin-bottom:10px">Se crean solas en el calendario cada semana. Quien quiera, se apunta.</div>${D.fijas.map(f=>`<div class="card row">${badge(f.modalidad||"Carretera",44)}<div class="grow"><b>${esc(f.nombre)}</b><div class="muted">${DIAS[f.dia_semana]} · ${esc(f.hora||"")} · ${esc(ruta(f.ruta_id)?.nombre||"ruta libre")}${f.activa===false?" · pausada":""}</div></div>${puedo(f)?`<button class="btn sm" data-fija="${esc(f.id)}">${f.activa===false?"Reanudar":"Pausar"}</button><button class="btn sm r" data-delfija="${esc(f.id)}" aria-label="Borrar">×</button>`:""}</div>`).join("")||`<div class="empty">No hay salidas fijas.</div>`}<button class="btn p" data-act="nuevafija" style="width:100%">Crear salida fija</button>`}
function formFija(){$("pane").innerHTML=`<h2>Nueva salida fija</h2><form class="f" id="fFi"><label>Nombre<input id="fiN" required maxlength="60" placeholder="Domingo de carretera"></label><div class="two"><label>Día<select id="fiD">${DIAS.map((d,i)=>`<option value="${i}" ${i===0?"selected":""}>${d}</option>`).join("")}</select></label><label>Hora<input type="time" id="fiH" value="08:00"></label></div><input type="hidden" id="fiM" value="Carretera"><label>Ruta del club (opcional)<select id="fiR"><option value="">Libre</option>${D.rutas.map(r=>`<option value="${esc(r.id)}">${esc(r.nombre)}</option>`).join("")}</select></label><label>Punto de salida<input id="fiP" value="Pl. España, Montanejos"></label><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Crear</button></div></form>`;$("sheet").classList.add("on");
  $("fFi").onsubmit=async e=>{e.preventDefault();try{await ins("fijas",{nombre:$("fiN").value.trim(),dia_semana:+$("fiD").value,hora:$("fiH").value,modalidad:$("fiM").value,ruta_id:$("fiR").value||null,punto:$("fiP").value.trim(),autor:me.nombre});cerrar();D.fijas=await api("fijas?select=*");await materializarFijas();route();toast("Salida fija creada")}catch(err){toast(err.message)}}}

/* ---------- marchas ---------- */
function vMarchas(){const ev=D.eventos.slice().sort((a,b)=>a.fecha.localeCompare(b.fecha)).filter(e=>e.fecha>=hoyISO());
  $("view").innerHTML=`<h2>Viajes, marchas y eventos</h2>${htmlViajes()}${ev.map(e=>{const ap=D.evento_apuntados.filter(x=>x.evento_id===e.id),yo=ap.some(x=>x.device===me.device);return `<div class="card"><div class="row sp"><div><b>${esc(e.nombre)}</b><div class="muted">${esc(fDia(e.fecha))} · ${esc(e.lugar||"")}</div></div>${safeUrl(e.enlace)?`<a href="${esc(e.enlace)}" target="_blank" rel="noopener">Web</a>`:""}</div><div class="ppl" style="margin:8px 0">${ap.map(x=>`<span>${esc(x.autor)}</span>`).join("")||`<span class="n">Nadie del club se ha apuntado</span>`}</div><button class="btn sm ${yo?"p":""}" data-ev="${esc(e.id)}">${yo?"Voy ✓":"Yo voy"}</button>${puedo(e)?` <button class="btn sm r" data-delev="${esc(e.id)}">Borrar</button>`:""}${htmlViajeEvento(e)}</div>`}).join("")||`<div class="empty">No hay marchas apuntadas.</div>`}<button class="btn p" data-act="nuevoevento" style="width:100%">Añadir marcha o evento</button>`;if(ENTRANDO)setTimeout(guela,400)}
function formEvento(){$("pane").innerHTML=`<h2>Marcha o evento</h2><form class="f" id="fE"><label>Nombre<input id="eN" required maxlength="80"></label><div class="two"><label>Fecha<input type="date" id="eF" required></label><span></span><input type="hidden" id="eM" value="Carretera"></div><label>Lugar<input id="eL" maxlength="60"></label><label>Web de inscripción<input id="eW" type="url"></label><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Guardar</button></div></form>`;$("sheet").classList.add("on");
  $("fE").onsubmit=async e=>{e.preventDefault();const nrm=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");const ya=D.eventos.find(x=>nrm(x.nombre)===nrm($("eN").value)&&x.fecha===$("eF").value);if(ya){toast("Esa marcha ya está apuntada ese día");return}try{await ins("eventos",{nombre:$("eN").value.trim(),fecha:$("eF").value,modalidad:$("eM").value,lugar:$("eL").value.trim()||null,enlace:safeUrl($("eW").value.trim())||null,autor:me.nombre}).then(r=>avisaNuevo("marcha",r));cerrar();recargar("eventos")}catch(err){toast(err.message)}}}



function htmlCuenta(){const g=k=>(D.datos_club||[]).find(x=>x.clave===k)?.valor||"";const c=g("cuenta");if(!CLUB_CONSTITUIDO)return "";
  return `<div class="card cuenta"><div class="row sp"><div><div class="muted">💶 Cuenta del club</div><b class="iban">${esc(c||"Sin cuenta guardada")}</b>${g("titular")?`<div class="muted">${esc(g("titular"))}</div>`:""}</div></div><div class="row" style="gap:8px;margin-top:8px">${c?`<button class="btn sm p" data-copiar="${esc(c)}">Copiar</button>`:""}${(me.junta||me.dev)?`<button class="btn sm" data-editcuenta>Cambiar</button>`:""}</div></div>`}
document.addEventListener("click",async e=>{const ec=e.target.closest("[data-encoche]");if(ec){const sid=(location.hash.match(/#salida-(.+)/)||[])[1];if(sid){try{await setAsis(sid,null,{en_coche:ec.dataset.encoche||null});toast(ec.dataset.encoche?"Apuntada en el coche":"Ya no vas en ese coche")}catch(err){toast(err.message)}}return}const gp=e.target.closest("[data-gps]");if(gp){try{const bl=await fetch(gp.dataset.gps).then(r=>r.blob());const fl=new File([bl],(gp.dataset.gpsn||"ruta").replace(/[^\wáéíóúñü -]/gi,"").trim()+".gpx",{type:"application/gpx+xml"});if(navigator.canShare&&navigator.canShare({files:[fl]})){await navigator.share({files:[fl],title:gp.dataset.gpsn})}else{const a=document.createElement("a");a.href=URL.createObjectURL(fl);a.download=fl.name;a.click();toast("GPX descargado: ábrelo con Garmin Connect, Komoot o Wahoo")}}catch(err){if(err.name!=="AbortError")toast("No se pudo enviar el GPX")}return}const lt=e.target.closest("[data-letra]");if(lt){LS("ccmm-grande",lt.dataset.letra||null);route();return}const b=e.target.closest("[data-copiar]");if(b){try{await navigator.clipboard.writeText(b.dataset.copiar.replace(/\s+/g," "));toast("Cuenta copiada")}catch(_){toast(b.dataset.copiar)}return}
  if(e.target.closest("[data-editcuenta]")){const g=k=>(D.datos_club||[]).find(x=>x.clave===k)?.valor||"";const c=prompt("Número de cuenta del club (IBAN)",g("cuenta"));if(c===null)return;const t=prompt("Titular",g("titular")||"CC MONTANEJOS");if(t===null)return;
    try{await api("datos_club",{method:"POST",body:[{clave:"cuenta",valor:c.trim()},{clave:"titular",valor:t.trim()}],prefer:"resolution=merge-duplicates"});recargar("datos_club");toast("Cuenta guardada")}catch(err){toast(err.message)}}});

/* ---------- viajes del club (casa rural, noches, gastos compartidos) ---------- */
const nochesViaje=v=>{const r=[];if(!v.fecha_ini||!v.fecha_fin)return r;let d=parseD(v.fecha_ini);const f=parseD(v.fecha_fin);while(d<f){r.push(isoOf(d));d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)}return r};
const nocheTxt=f=>{const d=parseD(f);return DIAS[d.getDay()].slice(0,3)+" "+d.getDate()};
const fechasViaje=v=>v.fecha_ini===v.fecha_fin?fDia(v.fecha_ini):fDia(v.fecha_ini)+" – "+fDia(v.fecha_fin);
const cts=n=>Math.round((+n||0)*100);
const compsDe=a=>Array.isArray(a&&a.acompanantes)?a.acompanantes.filter(x=>x&&x.n):[];
function personasViaje(ap){const r=[];ap.forEach(a=>{r.push({k:a.device,n:a.nombre,due:a.device,no:a.noches||[],a,acomp:false});compsDe(a).forEach((x,i)=>r.push({k:a.device+"#"+i,n:x.n,due:a.device,no:a.noches||[],a,acomp:true}))});return r}
function alojsViaje(v){const xs=(D.viaje_alojamientos||[]).filter(x=>x.viaje_id===v.id).sort((a,b)=>String(a.creado).localeCompare(String(b.creado)));
  const main=v.alojamiento||+v.coste_aloj>0?[{id:"",nombre:v.alojamiento||"Alojamiento",direccion:v.direccion,enlace:v.enlace,plazas:v.plazas,coste:v.coste_aloj,paga_device:v.device,paga_nombre:v.autor,device:v.device,main:true}]:[];return main.concat(xs)}
const enAloj=(p,l)=>(p.a.alojamiento_id||"")===l.id;
function cuentasViaje(v){const ap=D.viaje_apuntados.filter(a=>a.viaje_id===v.id),gs=D.viaje_gastos.filter(g=>g.viaje_id===v.id),ps=D.viaje_pagos.filter(p=>p.viaje_id===v.id);
  const P=personasViaje(ap),L=alojsViaje(v),nom={},bal={};const pon=(d,n)=>{if(!d)return;if(n&&!nom[d])nom[d]=n;if(!(d in bal))bal[d]=0};
  ap.forEach(a=>pon(a.device,a.nombre));
  const due=k=>String(k).split("#")[0];
  // cada alojamiento lo adelanta quien lo pagó y se reparte entre los que duermen allí, por noches
  let aloj=0;const porAloj={};
  L.forEach(l=>{const c0=cts(l.coste);const gp=P.filter(p=>enAloj(p,l));porAloj[l.id]=gp;if(!(c0>0)||!gp.length)return;aloj+=c0;const pay=l.paga_device||v.device;pon(pay,l.paga_nombre||v.autor);bal[pay]+=c0;
    const tot=gp.reduce((n,p)=>n+p.no.length,0);let resto=c0;gp.forEach((p,i)=>{const c=i===gp.length-1?resto:Math.round(c0*(tot?p.no.length/tot:1/gp.length));resto-=c;bal[p.due]-=c})});
  gs.forEach(g=>{const imp=cts(g.importe);pon(g.paga_device,g.paga_nombre);bal[g.paga_device]+=imp;const en=(g.entre&&g.entre.length?g.entre:P.map(p=>p.k));if(!en.length){bal[g.paga_device]-=imp;return}
    let resto=imp;en.forEach((k,i)=>{const d=due(k);pon(d);const c=i===en.length-1?resto:Math.round(imp/en.length);resto-=c;bal[d]-=c})});
  ps.forEach(p=>{pon(p.de_device,p.de_nombre);pon(p.a_device,p.a_nombre);bal[p.de_device]+=cts(p.importe);bal[p.a_device]-=cts(p.importe)});
  // mínimo de pagos: el que más debe paga al que más tiene que cobrar
  const deu=Object.keys(bal).filter(d=>bal[d]<-1).map(d=>[d,-bal[d]]).sort((a,b)=>b[1]-a[1]),acr=Object.keys(bal).filter(d=>bal[d]>1).map(d=>[d,bal[d]]).sort((a,b)=>b[1]-a[1]);
  const tr=[];let i=0,j=0;while(i<deu.length&&j<acr.length){const x=Math.min(deu[i][1],acr[j][1]);if(x>1)tr.push({de:deu[i][0],a:acr[j][0],c:x});deu[i][1]-=x;acr[j][1]-=x;if(deu[i][1]<=1)i++;if(acr[j][1]<=1)j++}
  const alojCoste=L.reduce((n,l)=>n+cts(l.coste),0),gastoTotal=gs.reduce((n,g)=>n+cts(g.importe),0)+aloj;
  return {ap,P,L,porAloj,gs,ps,nom,bal,tr,aloj,alojCoste,gastoTotal}}
const nomK=(c,k)=>{if(!String(k).includes("#"))return nomV(c,k);const p=c.P.find(x=>x.k===k);return p?p.n+" (con "+nomV(c,p.due)+")":"Acompañante"};
const masN=(c,d)=>{const n=compsDe(c.ap.find(a=>a.device===d)).length;return n?" +"+n:""};
const nPers=v=>personasViaje(D.viaje_apuntados.filter(a=>a.viaje_id===v.id)).length;
const nomV=(c,d)=>d===me.device?"Tú":(c.nom[d]||"Alguien");
const diasViaje=v=>{const r=[];if(!v.fecha_ini||!v.fecha_fin)return r;let d=parseD(v.fecha_ini);const f=parseD(v.fecha_fin);while(d<=f){r.push(isoOf(d));d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)}return r};
const masDias=(f,n)=>{const d=parseD(f);d.setDate(d.getDate()+n);return isoOf(d)};
const difDias=(a,b)=>Math.round((parseD(b)-parseD(a))/864e5);
const evViaje=v=>v&&v.evento_id?D.eventos.find(e=>e.id===v.evento_id):null;
const orgsV=v=>[v.device].concat(Array.isArray(v.organizadores)?v.organizadores:[]);
const orgV=v=>orgsV(v).includes(me.device)||!!me.junta||!!me.dev;
const VT=[["viaje","🏡","Viaje"],["plan","🗓","Plan"],["zona","📍","Zona"],["cuentas","💶","Cuentas"],["listas","🧳","Listas"],["fotos","📸","Fotos"]];
const VTAB={};
const SITIO={rest:["🍽","Restaurantes"],bar:["☕","Bares"],super:["🛒","Súper"],bici:["🔧","Taller bici"],farm:["💊","Farmacias"],gas:["⛽","Gasolineras"],agua:["🚰","Fuentes"],puerto:["⛰","Puertos y collados"],otro:["📍","Otros"]};
const PLAN={ruta:["🚴","Ruta"],almuerzo:["🥐","Almuerzo"],comida:["🍽","Comida"],cena:["🍷","Cena"],visita:["📍","Visita"],viaje:["🚗","Viaje"],otro:["📝","Otro"]};
const CHECK=["Licencia federativa","DNI","Tarjeta sanitaria","Casco y gafas","Zapatillas y calas","Maillot y culotte de recambio","Chubasquero o cortavientos","Manguitos y perneras","Cámaras, bomba y herramienta","Cargadores (GPS, luces, móvil)","Geles y barritas","Ropa de calle y neceser"];
const mapsQ=(n,extra)=>"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent([n,extra].filter(Boolean).join(", "));
const mapsLL=(la,lo)=>"https://www.google.com/maps/search/?api=1&query="+la+","+lo;
const pasoV=v=>D.viaje_apuntados.filter(a=>a.viaje_id===v.id);
async function apV(v,row){return api("viaje_apuntados?viaje_id=eq."+v.id+"&device=eq."+encodeURIComponent(me.device),{method:"PATCH",body:row})}

/* posición del alojamiento (Nominatim) y sitios de la zona (OpenStreetMap) */
const GEOV={};
async function geoViaje(v){if(v.lat&&v.lon)return [+v.lat,+v.lon];
  const qs=[[v.alojamiento,v.direccion].filter(Boolean).join(", "),v.direccion,v.destino].filter(Boolean);if(!qs.length)return null;
  const k="ccmm-geo|"+qs.join("|");if(GEOV[k])return GEOV[k];const c=LS(k);if(c){try{return GEOV[k]=JSON.parse(c)}catch(_){}}
  for(const q of qs){try{const j=await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=es&countrycodes=es,ad,fr,pt&q="+encodeURIComponent(q)).then(r=>r.json());
    if(j&&j[0]){const p=[+(+j[0].lat).toFixed(5),+(+j[0].lon).toFixed(5)];LS(k,JSON.stringify(p));GEOV[k]=p;if(v.device===me.device)upd("viajes",v.id,{lat:p[0],lon:p[1]}).then(()=>{v.lat=p[0];v.lon=p[1]}).catch(()=>{});return p}}catch(_){}}
  return null}
const tipoOSM=t=>t.mountain_pass==="yes"||t.natural==="saddle"?"puerto":t.shop==="bicycle"?"bici":t.shop==="supermarket"||t.shop==="convenience"?"super":({restaurant:"rest",bar:"bar",cafe:"bar",pub:"bar",pharmacy:"farm",fuel:"gas",drinking_water:"agua"})[t.amenity]||"";
const ZONAV={};
async function sitiosZona(p){const k=p.map(x=>(+x).toFixed(3)).join(",");if(ZONAV[k])return ZONAV[k];
  try{const c=JSON.parse(sessionStorage.getItem("ccmm-zona|"+k)||"null");if(c)return ZONAV[k]=c}catch(_){}
  const A=r=>`(around:${r},${p[0]},${p[1]})`;
  const q=`[out:json][timeout:20];(nwr["amenity"~"^(restaurant|bar|cafe|pub|pharmacy|fuel)$"]${A(8000)};nwr["shop"~"^(bicycle|supermarket|convenience)$"]${A(8000)};nwr["amenity"="drinking_water"]${A(3000)};node["mountain_pass"="yes"]["name"]${A(25000)};);out center tags 700;`;
  for(const u of ["https://overpass.private.coffee/api/interpreter","https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter"]){
    try{const ac=new AbortController(),to=setTimeout(()=>ac.abort(),20000);const r=await fetch(u,{method:"POST",signal:ac.signal,headers:{"Content-Type":"application/x-www-form-urlencoded"},body:"data="+encodeURIComponent(q)});clearTimeout(to);if(!r.ok)continue;const j=await r.json();
      const out=(j.elements||[]).map(e=>{const t=e.tags||{},la=e.lat??e.center?.lat,lo=e.lon??e.center?.lon,ti=tipoOSM(t);if(!ti||la==null)return null;
        const n=t.name||(ti==="agua"?"Fuente":"");if(!n)return null;
        return {id:e.type[0]+e.id,ti,n,la,lo,tel:t.phone||t["contact:phone"]||"",h:t.opening_hours||"",pueblo:t["addr:city"]||"",alt:t.ele||"",d:dist(p,[la,lo])}}).filter(Boolean).sort((a,b)=>a.d-b.d);
      try{sessionStorage.setItem("ccmm-zona|"+k,JSON.stringify(out))}catch(_){}return ZONAV[k]=out}catch(_){}}
  throw new Error("Los servidores de OpenStreetMap van lentos ahora mismo.")}

/* tiempo previsto en el destino (Open-Meteo) */
const WXV={};
async function wxViaje(p){const k=p.join(",");if(!WXV[k])WXV[k]=fetch("https://api.open-meteo.com/v1/forecast?latitude="+p[0]+"&longitude="+p[1]+"&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_gusts_10m_max&timezone=Europe%2FMadrid&forecast_days=16").then(r=>r.json()).then(j=>{const o={},d=j.daily||{};(d.time||[]).forEach((f,i)=>o[f]={c:d.weather_code[i],tx:Math.round(d.temperature_2m_max[i]),tn:Math.round(d.temperature_2m_min[i]),p:d.precipitation_probability_max[i]??0,r:Math.round(d.wind_gusts_10m_max[i]||0)});return o}).catch(()=>null);return WXV[k]}
const wxDia=w=>w?`<span class="vwx">${WCODE(w.c)[0]} ${w.tn}–${w.tx}° · 💧${w.p}%${w.r>=45?` · <b style="color:#c62828">💨${w.r}</b>`:""}</span>`:"";

/* lista de viajes (en Viajes, marchas y eventos) */
function htmlViajes(){const hoy=hoyISO(),vs=(D.viajes||[]).filter(v=>v.fecha_fin>=hoy).sort((a,b)=>a.fecha_ini.localeCompare(b.fecha_ini)),pas=(D.viajes||[]).filter(v=>v.fecha_fin<hoy).sort((a,b)=>b.fecha_ini.localeCompare(a.fecha_ini)).slice(0,3);
  const it=v=>{const ap=pasoV(v),yo=ap.some(a=>a.device===me.device),ev=evViaje(v),np=nPers(v);return `<div class="item viaje" data-go="#viaje-${esc(v.id)}"><span style="font-size:28px">🏡</span><div class="grow"><div class="t">${esc(v.nombre)}</div><div class="muted">${esc(fechasViaje(v))}${v.destino?" · "+esc(v.destino):""}</div>${ev?`<div class="muted">🏁 ${esc(ev.nombre)}</div>`:""}<div class="muted">${np} persona${np===1?"":"s"}${v.plazas?" de "+v.plazas+" plazas":""}${yo?" · <b style='color:var(--g)'>vas ✓</b>":""}${v.fecha_limite&&v.fecha_limite>=hoy?" · apuntarse hasta el "+esc(fCorta(v.fecha_limite)):""}</div></div><span>›</span></div>`};
  return `<h3 style="margin:4px 0 8px">🏡 Viajes del club</h3>${vs.map(it).join("")||`<div class="muted" style="margin-bottom:8px">No hay ningún viaje en marcha.</div>`}${pas.length?`<details style="margin-bottom:8px"><summary class="muted">Viajes pasados</summary>${pas.map(it).join("")}</details>`:""}<button class="btn" data-nuevoviaje style="width:100%;margin-bottom:18px">🏡 Organizar un viaje</button><h3 style="margin:4px 0 8px">🏁 Marchas y eventos</h3>`}
const viajesDeEvento=e=>(D.viajes||[]).filter(v=>v.evento_id===e.id);
function htmlViajeEvento(e){const vs=viajesDeEvento(e);return `<div class="vev">${vs.map(v=>`<a class="btn sm" href="#viaje-${esc(v.id)}">🏡 ${esc(v.nombre)} ›</a>`).join("")}${vs.length?"":`<button class="btn sm" data-viajeev="${esc(e.id)}">🏡 Organizar viaje para esta marcha</button>`}</div>`}

/* crear, editar o copiar un viaje */
function formViaje(v,op){v=v||{};op=op||{};const copia=!!op.copia,ev0=op.evento||null;
  const pre=Object.assign({},v);if(copia){pre.fecha_ini="";pre.fecha_fin="";pre.fecha_limite="";pre.nombre=v.nombre;pre.evento_id=null}
  if(ev0){pre.nombre="Viaje a "+ev0.nombre;pre.destino=ev0.lugar||"";pre.fecha_ini=masDias(ev0.fecha,-1);pre.fecha_fin=ev0.fecha;pre.evento_id=ev0.id}
  const val=k=>esc(pre[k]??""),editar=!!v.id&&!copia;
  const evs=D.eventos.filter(e=>e.fecha>=hoyISO()||e.id===pre.evento_id).sort((a,b)=>a.fecha.localeCompare(b.fecha));
  $("pane").innerHTML=`<h2>${editar?"Editar viaje":copia?"Copiar viaje":"Organizar un viaje"}</h2>${copia?`<p class="muted">Se copian los sitios elegidos, el plan, las habitaciones y la lista de cosas. Solo tienes que poner las fechas nuevas.</p>`:""}<form class="f" id="fV"><label>Nombre del viaje<input id="vN" required maxlength="80" value="${val("nombre")}" placeholder="Fin de semana en el Pirineo"></label>
  <label>Marcha o evento al que vais (opcional)<select id="vEv"><option value="">Ninguno</option>${evs.map(e=>`<option value="${esc(e.id)}" ${e.id===pre.evento_id?"selected":""}>${esc(e.nombre)} · ${esc(fCorta(e.fecha))}</option>`).join("")}</select></label>
  <label>Destino<input id="vDe" maxlength="80" value="${val("destino")}" placeholder="Benasque (Huesca)"></label><div class="two"><label>Llegada<input type="date" id="vI" required value="${val("fecha_ini")}"></label><label>Vuelta<input type="date" id="vF" required value="${val("fecha_fin")}"></label></div>
  <label>Alojamiento<input id="vA" maxlength="100" value="${val("alojamiento")}" placeholder="Casa rural El Molino"></label><label>Dirección (para el mapa y los sitios de la zona)<input id="vDi" maxlength="140" value="${val("direccion")}"></label><label>Web o reserva del alojamiento<input id="vW" type="url" value="${val("enlace")}" placeholder="https://…"></label>
  <div class="two"><label>Plazas<input id="vP" type="number" min="1" max="99" value="${val("plazas")}"></label><label>Coste total alojamiento (€)<input id="vC" type="number" min="0" step="0.01" value="${val("coste_aloj")}"></label></div><p class="muted" style="margin-top:-4px">El alojamiento lo adelantas tú y la app lo reparte según las noches que duerme cada uno.</p>
  <label>Apuntarse hasta el<input type="date" id="vL" value="${val("fecha_limite")}"></label><label>Bizum o cuenta para pagarte (opcional)<input id="vCu" maxlength="60" value="${val("cuenta")}" placeholder="Bizum 600 000 000"></label>
  <div class="two"><label>Hora de salida<input type="time" id="vSh" value="${val("salida_hora")}"></label><label>Punto de salida<input id="vSp" maxlength="60" value="${esc(pre.salida_punto??"Pl. España, Montanejos")}"></label></div>
  <details ${pre.checkin||pre.wifi||pre.tel_casa||pre.normas?"open":""}><summary><b>Datos de la casa</b> <span class="muted">(solo los ven las apuntadas)</span></summary><div class="f" style="margin-top:8px"><div class="two"><label>Entrada<input id="vCi" maxlength="30" value="${val("checkin")}" placeholder="Viernes desde las 17:00"></label><label>Salida<input id="vCo" maxlength="30" value="${val("checkout")}" placeholder="Domingo a las 12:00"></label></div><div class="two"><label>Teléfono de la casa<input id="vTc" type="tel" maxlength="30" value="${val("tel_casa")}"></label><label>Wifi<input id="vWi" maxlength="60" value="${val("wifi")}" placeholder="Red / contraseña"></label></div><label>Normas y avisos<textarea id="vNo" rows="3" maxlength="1000" placeholder="Las bicis en el garaje, no se puede fumar…">${val("normas")}</textarea></label></div></details>
  <label>Información (plan, qué llevar…)<textarea id="vT" rows="4" maxlength="3000">${val("descripcion")}</textarea></label><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p" id="vOk">${editar?"Guardar":"Crear viaje"}</button></div></form>`;$("sheet").classList.add("on");
  $("fV").onsubmit=async e=>{e.preventDefault();const ini=$("vI").value,fin=$("vF").value;if(fin<ini){toast("La vuelta no puede ser antes de la llegada");return}
    const nz=x=>x.trim()||null;
    const row={nombre:$("vN").value.trim(),evento_id:$("vEv").value||null,destino:nz($("vDe").value),fecha_ini:ini,fecha_fin:fin,alojamiento:nz($("vA").value),direccion:nz($("vDi").value),enlace:safeUrl($("vW").value.trim())||null,plazas:+$("vP").value||null,coste_aloj:+$("vC").value||null,fecha_limite:$("vL").value||null,cuenta:nz($("vCu").value),descripcion:nz($("vT").value),salida_hora:$("vSh").value||null,salida_punto:nz($("vSp").value),checkin:nz($("vCi").value),checkout:nz($("vCo").value),tel_casa:nz($("vTc").value),wifi:nz($("vWi").value),normas:nz($("vNo").value)};
    if(editar&&(row.direccion!==(v.direccion||null)||row.destino!==(v.destino||null)||row.alojamiento!==(v.alojamiento||null))){row.lat=null;row.lon=null}
    if(copia){row.lat=v.lat||null;row.lon=v.lon||null}
    $("vOk").disabled=true;
    try{if(editar){await upd("viajes",v.id,row);cerrar();await recargar("viajes");toast("Viaje guardado");return}
      const r=await ins("viajes",Object.assign(row,{autor:me.nombre}));const id=r?.[0]?.id;
      if(id){await ins("viaje_apuntados",{viaje_id:id,nombre:me.nombre,noches:nochesViaje(row)}).catch(()=>{});
        if(copia){const off=difDias(v.fecha_ini,ini),mapaS={};
          for(const s of D.viaje_sitios.filter(x=>x.viaje_id===v.id)){const n=await ins("viaje_sitios",{viaje_id:id,osm_id:s.osm_id,tipo:s.tipo,nombre:s.nombre,lat:s.lat,lon:s.lon,tel:s.tel,pueblo:s.pueblo,nota:s.nota,estado:"idea",autor:me.nombre}).catch(()=>null);if(n?.[0])mapaS[s.id]=n[0].id}
          for(const p of D.viaje_plan.filter(x=>x.viaje_id===v.id)){const f=masDias(p.fecha,off);if(f<ini||f>fin)continue;await ins("viaje_plan",{viaje_id:id,fecha:f,hora:p.hora,tipo:p.tipo,titulo:p.titulo,sitio_id:mapaS[p.sitio_id]||null,ruta_id:p.ruta_id,gpx_url:p.gpx_url,km:p.km,desnivel:p.desnivel,nota:p.nota,autor:me.nombre}).catch(()=>{})}
          for(const c of D.viaje_cosas.filter(x=>x.viaje_id===v.id))await ins("viaje_cosas",{viaje_id:id,texto:c.texto,autor:me.nombre}).catch(()=>{});
          const mapaA={};for(const l of (D.viaje_alojamientos||[]).filter(x=>x.viaje_id===v.id)){const n=await ins("viaje_alojamientos",{viaje_id:id,nombre:l.nombre,direccion:l.direccion,enlace:l.enlace,plazas:l.plazas,autor:me.nombre}).catch(()=>null);if(n?.[0])mapaA[l.id]=n[0].id}
          for(const h of D.viaje_habitaciones.filter(x=>x.viaje_id===v.id))await ins("viaje_habitaciones",{viaje_id:id,alojamiento_id:h.alojamiento_id?(mapaA[h.alojamiento_id]||null):null,nombre:h.nombre,camas:h.camas}).catch(()=>{})}
        avisoViaje(id,"nuevo")}
      cerrar();await recargar("viajes","viaje_apuntados","viaje_sitios","viaje_plan","viaje_cosas","viaje_habitaciones","viaje_alojamientos");if(id)location.hash="#viaje-"+id;toast("Viaje creado y avisado al club")}
    catch(err){toast(err.message);$("vOk").disabled=false}}}
function avisoViaje(id,accion,texto){return fetch(CFG.url+"/functions/v1/avisar",{method:"POST",headers:{"Content-Type":"application/json",apikey:CFG.key,"x-club":me.club,"x-device":me.device},body:JSON.stringify({tipo:"viaje",viaje_id:id,accion,texto,nombre:me.nombre,club:me.club,device:me.device})}).then(r=>r.json()).catch(()=>({}))}

const chipP=p=>`<span class="${p.acomp?"acomp":p.k===me.device?"yo":""}">${esc(p.n)}${p.acomp?` <small>(${esc(p.a.nombre.split(" ")[0])})</small>`:""}</span>`;
function htmlRol(v,org){const soy=orgsV(v).includes(me.device),admin=!soy&&org,nombres=orgsV(v).map(d=>d===me.device?"tú":(pasoV(v).find(a=>a.device===d)?.nombre||(d===v.device?v.autor:"")||"")).filter(Boolean);
  const li=(i,t)=>`<li><span>${i}</span><span>${t}</span></li>`;
  const todos=[["✅","<b>Apúntate</b> y marca las noches que te quedas (pestaña Viaje)."],["👫","¿Vienes con tu pareja o un amigo? Añádelo en <b>«Vienen conmigo»</b>: cuenta para camas, coche y cuentas, y lo suyo se te cobra a ti."],["🏠","Elige <b>dónde duermes</b> y tu <b>habitación</b>. Si la compartes, mete a tus compañeras con <b>«+ Poner a…»</b>."],["🚗","Ofrece tu <b>coche</b> (plazas y portabicis) o súbete al de otro."],["🍽","En el <b>Plan</b>, apúntate a las comidas y cenas con «Me apunto»."],["💡","En <b>Zona</b>, propón restaurantes o sitios que te gusten."],["💶","En <b>Cuentas</b>, apunta lo que pagues: la app dice quién paga a quién."],["🗳","Vota, di «Lo llevo yo» en las Listas y sube tus fotos."]];
  const suyo=[["✏️","Edita el viaje: fechas, plazas, plazo y datos de la casa."],["🏠","Crea los alojamientos y sus habitaciones, y coloca a cualquiera."],["🗓","Monta el plan: rutas, comidas, cenas y horarios."],["✅","Marca los sitios como reservados."],["📣","Manda avisos al móvil a las que van y crea votaciones."],["👑","Nombra a otras organizadoras (botón de abajo)."]];
  return `<details class="vrol${org?" org":""}"><summary><span>${org?"👑 Eres organizadora":"🙋 Eres participante"}</span><span class="vrolv">Cómo funciona ›</span></summary>
  <div class="vrolb"><div class="vrolt">${org?"Como organizadora, además de lo de todos:":"Lo que puedes hacer tú:"}</div><ul>${(org?suyo:todos).map(x=>li(...x)).join("")}</ul>
  <div class="vrolt">${org?"Y lo que hace cada participante:":"Lo demás lo hace la organizadora:"}</div><ul class="sec">${(org?todos:suyo.slice(0,5)).map(x=>li(...x)).join("")}</ul>
  <div class="muted" style="margin-top:6px">👑 Organiza: <b>${esc(nombres.join(", ")||v.autor||"")}</b></div>${soy||me.junta||me.dev?`<button class="btn sm" data-vorgs style="margin-top:8px">👑 Organizadoras</button>`:""}</div></details>`}
function formAloj(v,c){$("pane").innerHTML=`<h2>Añadir alojamiento</h2><form class="f" id="fAl"><label>Nombre<input id="alN" required maxlength="80" placeholder="Casa rural La Font · Apartamento 2"></label><label>Dirección<input id="alD" maxlength="140"></label><label>Web o reserva<input id="alW" type="url" placeholder="https://…"></label><div class="two"><label>Plazas<input id="alP" type="number" min="1" max="99"></label><label>Coste total (€)<input id="alC" type="number" min="0" step="0.01"></label></div><label>Lo ha pagado<select id="alPa">${c.ap.map(a=>`<option value="${esc(a.device)}" ${a.device===me.device?"selected":""}>${esc(a.nombre)}</option>`).join("")}</select></label><p class="muted">El coste se reparte solo entre las que duermen aquí, según sus noches.</p><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Guardar</button></div></form>`;$("sheet").classList.add("on");
  $("fAl").onsubmit=async e=>{e.preventDefault();const pa=c.ap.find(a=>a.device===$("alPa").value);try{await ins("viaje_alojamientos",{viaje_id:v.id,nombre:$("alN").value.trim(),direccion:$("alD").value.trim()||null,enlace:safeUrl($("alW").value.trim())||null,plazas:+$("alP").value||null,coste:+$("alC").value||null,paga_device:pa?.device||me.device,paga_nombre:pa?.nombre||me.nombre,autor:me.nombre});cerrar();await recargar("viaje_alojamientos");toast("Alojamiento añadido")}catch(err){toast(err.message)}}}
function formPoner(v,c,hab,al){const x=D.viaje_habitaciones.find(h=>h.id===hab);const q=c.P.filter(p=>p.a.habitacion===hab).length,libre=(x?.camas||0)-q;
  const cand=c.ap.filter(a=>a.habitacion!==hab);
  $("pane").innerHTML=`<h2>¿Quién duerme en ${esc(x?.nombre||"la habitación")}?</h2><p class="muted">Quedan ${libre} cama${libre===1?"":"s"}. Sus acompañantes van con ellas.</p><form class="f" id="fPo"><div class="vchk">${cand.map(a=>`<label class="chip"><input type="checkbox" data-pon="${esc(a.device)}"> ${esc(a.nombre)}${masN(c,a.device)}</label>`).join("")||`<span class="muted">No queda nadie por colocar.</span>`}</div><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Guardar</button></div></form>`;$("sheet").classList.add("on");
  $("pane").querySelectorAll("[data-pon]").forEach(i=>i.onchange=()=>i.parentElement.classList.toggle("on",i.checked));
  $("fPo").onsubmit=async e=>{e.preventDefault();const sel=[...$("pane").querySelectorAll("[data-pon]")].filter(i=>i.checked).map(i=>i.dataset.pon);if(!sel.length){cerrar();return}
    const n=sel.reduce((s,d)=>s+1+compsDe(c.ap.find(a=>a.device===d)).length,0);if(n>libre&&!confirm(`Sois ${n} y quedan ${libre} camas. ¿Los pongo igualmente?`))return;
    try{for(const d of sel)await api("rpc/viaje_mover",{method:"POST",body:{p_viaje:v.id,p_device:d,p_hab:hab,p_aloj:al||null}});cerrar();await recargar("viaje_apuntados");toast("Habitación repartida")}catch(err){toast(err.message)}}}
function formOrgs(v){const ap=pasoV(v),os=orgsV(v);
  $("pane").innerHTML=`<h2>Organizadoras</h2><p class="muted">Pueden hacer los mismos cambios que tú. Elige entre las apuntadas.</p><form class="f" id="fOr"><div class="vchk">${ap.map(a=>`<label class="chip${os.includes(a.device)?" on":""}"><input type="checkbox" data-org="${esc(a.device)}" ${os.includes(a.device)?"checked":""} ${a.device===v.device?"disabled":""}> ${esc(a.nombre)}${a.device===v.device?" (creó el viaje)":""}</label>`).join("")}</div><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Guardar</button></div></form>`;$("sheet").classList.add("on");
  $("pane").querySelectorAll("[data-org]").forEach(i=>i.onchange=()=>i.parentElement.classList.toggle("on",i.checked));
  $("fOr").onsubmit=async e=>{e.preventDefault();const sel=[...$("pane").querySelectorAll("[data-org]")].filter(i=>i.checked&&i.dataset.org!==v.device).map(i=>i.dataset.org);try{await upd("viajes",v.id,{organizadores:sel});cerrar();await recargar("viajes");toast("Organizadoras guardados")}catch(err){toast(err.message)}}}

/* ficha del viaje con pestañas */
function vViaje(id){const v=(D.viajes||[]).find(x=>x.id===id);if(!v){location.hash="#marchas";return}marcaViajeVisto(v);
  if(mapa){mapa.remove();mapa=null}
  const tab=VTAB[id]||"viaje",c=cuentasViaje(v),mia=c.ap.find(a=>a.device===me.device),org=orgV(v),ev=evViaje(v);
  let h=`<h2>🏡 ${esc(v.nombre)}</h2><div class="muted" style="margin:-4px 0 8px">${esc(fechasViaje(v))}${v.destino?" · "+esc(v.destino):""} · organiza ${esc(v.device===me.device?"tú":v.autor||"")}</div>`;
  if(ev){const ea=D.evento_apuntados.filter(x=>x.evento_id===ev.id),yo=ea.some(x=>x.device===me.device);h+=`<div class="card vmarcha"><div class="row sp"><div><b>🏁 ${esc(ev.nombre)}</b><div class="muted">${esc(fDia(ev.fecha))}${ev.lugar?" · "+esc(ev.lugar):""} · ${ea.length} del club inscrito${ea.length===1?"":"s"}</div></div>${safeUrl(ev.enlace)?`<a class="btn sm" href="${esc(ev.enlace)}" target="_blank" rel="noopener">Inscripción</a>`:""}</div><button class="btn sm ${yo?"p":""}" data-ev="${esc(ev.id)}" style="margin-top:8px">${yo?"Corro la marcha ✓":"Yo corro la marcha"}</button></div>`}
  h+=htmlRol(v,org);
  h+=`<div class="chips vtabs">${VT.map(([k,i,t])=>`<button class="chip${k===tab?" on":""}" data-vtab="${k}">${i} ${t}</button>`).join("")}</div><div id="vTab"></div>`;
  $("view").innerHTML=h;
  if(ENTRANDO&&RUTA_PREV!=="marchas")setTimeout(guela,400);ENTRANDO=false;
  $("view").querySelectorAll("[data-vtab]").forEach(b=>b.onclick=()=>{VTAB[id]=b.dataset.vtab;vViaje(id)});
  {const bo=$("view").querySelector("[data-vorgs]");if(bo)bo.onclick=e=>{e.preventDefault();formOrgs(v)}}
  ({viaje:tabViaje,plan:tabPlan,zona:tabZona,cuentas:tabCuentas,listas:tabListas,fotos:tabFotos})[tab](v,c,mia,org)}
const ponTab=(html)=>{$("vTab").innerHTML=html};
const btnV=(s,f)=>{$("vTab").querySelectorAll(s).forEach(b=>b.onclick=async ev=>{ev.preventDefault();try{await f(b)}catch(err){toast(err.message)}})};

/* pestaña Viaje: ficha, tiempo, casa, noches, coches y habitaciones */
function tabViaje(v,c,mia,org){const ns=nochesViaje(v),hoy=hoyISO(),cerrado=v.fecha_limite&&v.fecha_limite<hoy,lleno=v.plazas&&c.P.length>=v.plazas;
  const totN=c.P.reduce((n,p)=>n+p.no.length,0),porNoche=c.alojCoste&&totN?c.alojCoste/totN/100:0,varios=c.L.length>1;
  const mapaU=v.lat&&v.lon?mapsLL(v.lat,v.lon):(v.direccion||v.alojamiento?mapsQ(v.alojamiento,v.direccion||v.destino):"");
  let h=`<div class="card"><h3>El viaje</h3>${varios?`<div style="margin-top:6px">🛏 <b>${c.L.length} alojamientos</b> <span class="muted">· más abajo, en «Dónde dormimos»</span></div>`:v.alojamiento?`<div style="margin-top:6px">🛏 <b>${esc(v.alojamiento)}</b>${v.direccion?`<div class="muted">${esc(v.direccion)}</div>`:""}</div>`:""}<div class="row" style="gap:8px;flex-wrap:wrap;margin:8px 0">${safeUrl(v.enlace)?`<a class="btn sm" href="${esc(v.enlace)}" target="_blank" rel="noopener">Ver alojamiento</a>`:""}${mapaU?`<a class="btn sm" href="${esc(mapaU)}" target="_blank" rel="noopener">📍 Cómo llegar</a>`:""}</div>
  <div class="kpis vk"><div><b>${c.P.length}${v.plazas?"/"+v.plazas:""}</b><span>${c.P.length>c.ap.length?"personas":"apuntadas"}</span></div><div><b>${c.alojCoste?eur(c.alojCoste/100):"—"}</b><span>alojamiento</span></div><div><b>${porNoche?eur(porNoche):"—"}</b><span>noche y persona</span></div></div>
  ${v.fecha_limite?`<div class="plazo${cerrado?" pas":""}">⏰ ${cerrado?"Plazo cerrado el ":"Apuntarse hasta el "}${esc(fDia(v.fecha_limite))}</div>`:""}${v.salida_hora||v.salida_punto?`<div style="margin-top:8px">🚗 Salida${v.salida_hora?" a las <b>"+esc(v.salida_hora)+"</b>":""}${v.salida_punto?" desde "+esc(v.salida_punto):""}</div>`:""}${v.descripcion?`<p style="white-space:pre-wrap;margin-top:8px">${esc(v.descripcion)}</p>`:""}</div>`;
  h+=`<div class="card"><h3>🌦 El tiempo en ${esc(v.destino||"el destino")}</h3><div id="vWx" class="muted" style="margin-top:6px">Cargando previsión…</div></div>`;
  if(v.checkin||v.checkout||v.tel_casa||v.wifi||v.normas)h+=`<div class="card"><h3>🔑 Datos de la casa</h3>${mia||org?`${v.checkin?`<div class="jrow"><span class="grow">Entrada</span><b>${esc(v.checkin)}</b></div>`:""}${v.checkout?`<div class="jrow"><span class="grow">Salida</span><b>${esc(v.checkout)}</b></div>`:""}${v.tel_casa?`<div class="jrow"><span class="grow">Teléfono</span><a class="btn sm" href="tel:${esc(v.tel_casa.replace(/\s/g,""))}">📞 ${esc(v.tel_casa)}</a></div>`:""}${v.wifi?`<div class="jrow"><span class="grow">Wifi</span><b>${esc(v.wifi)}</b></div>`:""}${v.normas?`<p style="white-space:pre-wrap;margin-top:6px">${esc(v.normas)}</p>`:""}`:`<div class="muted" style="margin-top:6px">Apúntate al viaje para ver los datos de la casa.</div>`}</div>`;
  // noches
  h+=`<div class="card"><h3>${ns.length?"Quién duerme cada noche":"Quién va"}</h3>${ns.map(n=>{const q=c.P.filter(p=>p.no.includes(n));return `<div class="vnoche"><b>${esc(nocheTxt(n))}</b><span class="muted">${q.length} persona${q.length===1?"":"s"}</span><div class="ppl">${q.map(p=>chipP(p)).join("")||`<span class="n">Nadie</span>`}</div></div>`}).join("")}${!ns.length?`<div class="ppl" style="margin-top:6px">${c.P.map(p=>chipP(p)).join("")||`<span class="n">Nadie todavía</span>`}</div>`:""}
  <div class="vmio"><b>${mia?"Tu reserva":"¿Te apuntas?"}</b>${ns.length?`<div class="vchk">${ns.map(n=>`<label class="chip${!mia||(mia.noches||[]).includes(n)?" on":""}"><input type="checkbox" data-vnoche="${n}" ${!mia||(mia.noches||[]).includes(n)?"checked":""}> ${esc(nocheTxt(n))}</label>`).join("")}</div><div class="muted">Marca las noches que te quedas.</div>`:""}
  ${mia?`<div class="vacomp"><b>Vienen conmigo</b><div class="ppl" style="margin:6px 0">${compsDe(mia).map((x,i)=>`<span class="acomp">${esc(x.n)} <button class="x" data-vdelacomp="${i}" aria-label="Quitar">×</button></span>`).join("")||`<span class="n">Nadie</span>`}</div><button class="btn sm" data-vacomp>+ Añadir pareja o amiga</button><div class="muted" style="font-size:12px;margin-top:4px">Duermen las mismas noches que tú y lo suyo te lo cobran a ti.</div></div>`:""}
  <div class="btns" style="margin-top:8px">${mia?`<button class="btn p" data-vapunta>Guardar mis noches</button><button class="btn r" data-vborrarme>Ya no voy</button>`:(cerrado&&!org?`<div class="muted">El plazo para apuntarse ha terminado.</div>`:lleno&&!org?`<div class="muted">No quedan plazas.</div>`:`<button class="btn p" data-vapunta>Me apunto</button>`)}</div></div></div>`;
  // coches
  const cs=c.ap.filter(a=>a.coche);
  h+=`<div class="card"><h3>🚗 Coches</h3>${cs.map(d=>{const van=c.ap.filter(a=>a.en_coche===d.device),lib=(d.plazas_coche||0)-van.reduce((n,a)=>n+1+compsDe(a).length,0)-compsDe(d).length,bic=van.length+1,pb=d.portabicis||0,mio=mia?.en_coche===d.device,yoOcupo=1+compsDe(mia).length;
    return `<div class="jrow"><span class="grow"><b>${esc(d.nombre)}</b><div class="muted">${lib>0?lib+" plaza"+(lib>1?"s":"")+" libre"+(lib>1?"s":""):"Completo"} · 🚲 portabicis ${pb?Math.max(0,pb-bic)+" de "+pb+" libres":"no lleva"}${van.length||compsDe(d).length?" · con "+compsDe(d).map(x=>esc(x.n)).concat(van.map(a=>esc(a.nombre)+masN(c,a.device))).join(", "):""}</div></span>${mia&&!mia.coche&&d.device!==me.device?(mio?`<button class="btn sm" data-vcoche="">Bajarme</button>`:lib>=yoOcupo?`<button class="btn sm p" data-vcoche="${esc(d.device)}">Voy con ella${yoOcupo>1?" (somos "+yoOcupo+")":""}</button>`:""):""}</div>`}).join("")||`<div class="muted" style="margin-top:6px">Nadie ha ofrecido coche todavía.</div>`}
  ${mia?`<div class="btns" style="margin-top:8px"><button class="btn sm" data-vllevo>${mia.coche?`Llevo coche (${mia.plazas_coche||0} plazas, ${mia.portabicis||0} bicis) · cambiar`:"Llevo mi coche"}</button>${mia.coche?`<button class="btn sm r" data-vnollevo>Ya no lo llevo</button>`:""}</div>`:""}
  ${mia&&!mia.coche&&!mia.en_coche&&cs.length?`<div class="muted" style="margin-top:6px">Todavía no has elegido coche.</div>`:""}</div>`;
  // dónde dormimos: alojamientos y sus habitaciones
  const hsAll=D.viaje_habitaciones.filter(x=>x.viaje_id===v.id).sort((a,b)=>String(a.nombre).localeCompare(String(b.nombre),"es",{numeric:true}));
  const sinAloj=c.P.filter(p=>!c.L.some(l=>enAloj(p,l)));
  if(c.L.length||org)h+=`<div class="card"><h3>🏠 Dónde dormimos</h3>${c.L.map(l=>{const gp=c.porAloj[l.id]||[],lib=l.plazas?l.plazas-gp.length:null,mio=mia&&(mia.alojamiento_id||"")===l.id,hs=hsAll.filter(x=>(x.alojamiento_id||"")===l.id),noches=gp.reduce((n,p)=>n+p.no.length,0);
    return `<div class="valoj"><div class="row sp"><div><b>${esc(l.nombre)}</b>${l.direccion?`<div class="muted">${esc(l.direccion)}</div>`:""}<div class="muted">${gp.length} persona${gp.length===1?"":"s"}${l.plazas?" de "+l.plazas+" plazas":""}${+l.coste?" · "+eur(l.coste)+(noches?" · "+eur(l.coste/noches)+" noche y persona":"")+" · pagó "+esc(nomV(c,l.paga_device||v.device)):""}</div></div>${!l.main&&org?`<button class="btn sm r" data-vdelaloj="${esc(l.id)}" aria-label="Quitar alojamiento">×</button>`:""}</div>
    <div class="ppl" style="margin:6px 0">${gp.map(p=>chipP(p)).join("")||`<span class="n">Nadie todavía</span>`}</div>
    <div class="row" style="gap:6px;flex-wrap:wrap">${mia&&c.L.length>1?(mio?`<span class="vres">Te quedas aquí ✓</span>`:(lib===null||lib>=1+compsDe(mia).length)?`<button class="btn sm p" data-valoj="${esc(l.id)}">Me quedo aquí</button>`:`<span class="muted">Completo</span>`):""}${(l.direccion||l.nombre)&&!l.main?`<a class="btn sm" href="${esc(mapsQ(l.nombre,l.direccion||v.destino))}" target="_blank" rel="noopener">📍 Maps</a>`:""}${safeUrl(l.enlace)&&!l.main?`<a class="btn sm" href="${esc(l.enlace)}" target="_blank" rel="noopener">Web</a>`:""}</div>
    ${hs.map(x=>{const q=c.P.filter(p=>p.a.habitacion===x.id),libre=(x.camas||0)-q.length,mh=mia?.habitacion===x.id;
      return `<div class="vhab"><span class="grow"><b>🛏 ${esc(x.nombre)}</b> <span class="muted">· ${q.length}/${x.camas||0} camas</span><div class="ppl" style="margin-top:4px">${q.map(p=>chipP(p)).join("")||`<span class="n">Libre</span>`}</div></span><span class="vhb">${mia?(mh?`<button class="btn sm" data-vhab="|">Salir</button>`:libre>=1+compsDe(mia).length?`<button class="btn sm p" data-vhab="${esc(x.id)}|${esc(l.id)}">Aquí</button>`:""):""}${(mh||org)&&libre>0?`<button class="btn sm" data-vponer="${esc(x.id)}|${esc(l.id)}">+ Poner a…</button>`:""}${org?`<button class="btn sm r" data-vdelhab="${esc(x.id)}" aria-label="Borrar habitación">×</button>`:""}</span></div>`}).join("")}
    ${org?`<button class="btn sm" data-vnuevahab="${esc(l.id)}" style="margin-top:6px">+ Habitación</button>`:""}</div>`}).join("")||`<div class="muted" style="margin-top:6px">Pon el alojamiento en «Editar viaje» o añade uno aquí.</div>`}
  ${sinAloj.length&&c.L.length?`<div class="muted" style="margin-top:8px">Sin alojamiento elegido: ${sinAloj.map(p=>esc(p.n)).join(", ")}</div>`:""}
  ${org?`<button class="btn sm" data-vnuevaaloj style="margin-top:10px">+ Añadir ${c.L.length?"otro ":""}alojamiento</button>`:""}${mia&&hsAll.length&&!mia.habitacion?`<div class="muted" style="margin-top:6px">Todavía no has elegido habitación. Si compartes con alguien, entra en una habitación libre y usa «+ Poner a…».</div>`:""}</div>`;
  h+=`<div class="btns">${org?`<button class="btn" data-vmsg>📣 Avisar a las que van</button>`:""}<button class="btn" data-vwa>Compartir por WhatsApp</button></div><div class="btns" style="margin-top:8px">${org?`<button class="btn" data-veditar>Editar viaje</button>`:""}<button class="btn" data-vcopiar>📋 Copiar viaje</button>${org?`<button class="btn r" data-vborrar>Borrar viaje</button>`:""}</div>`;
  ponTab(h);
  $("vTab").querySelectorAll("[data-vnoche]").forEach(i=>i.onchange=()=>i.parentElement.classList.toggle("on",i.checked));
  btnV("[data-vapunta]",async()=>{const sel=[...$("vTab").querySelectorAll("[data-vnoche]")].filter(i=>i.checked).map(i=>i.dataset.vnoche);if(ns.length&&!sel.length){toast("Marca al menos una noche, o pulsa «Ya no voy»");return}
    await api("viaje_apuntados",{method:"POST",body:{viaje_id:v.id,device:me.device,nombre:me.nombre,noches:sel},prefer:"resolution=merge-duplicates"});await recargar("viaje_apuntados");toast(mia?"Noches guardadas":"¡Apuntada al viaje!")});
  btnV("[data-vborrarme]",async()=>{if(!confirm("¿Seguro que ya no vas?"))return;await api("viaje_apuntados?viaje_id=eq."+v.id+"&device=eq."+encodeURIComponent(me.device),{method:"DELETE"});await recargar("viaje_apuntados");toast("Te has borrado del viaje")});
  btnV("[data-vllevo]",async()=>{const p=prompt("¿Cuántas plazas libres llevas, sin contarte a ti?",mia.plazas_coche??3);if(p===null)return;const b=prompt("¿Cuántas bicis caben en tu portabicis (contando la tuya)? Pon 0 si no llevas.",mia.portabicis??(+p+1));if(b===null)return;
    await apV(v,{coche:true,plazas_coche:Math.max(0,parseInt(p)||0),portabicis:Math.max(0,parseInt(b)||0),en_coche:null});await recargar("viaje_apuntados");toast("Coche apuntado")});
  btnV("[data-vnollevo]",async()=>{await apV(v,{coche:false,plazas_coche:null,portabicis:null});await recargar("viaje_apuntados")});
  btnV("[data-vcoche]",async b=>{await apV(v,{en_coche:b.dataset.vcoche||null});await recargar("viaje_apuntados");toast(b.dataset.vcoche?"Vas en su coche":"Te has bajado del coche")});
  btnV("[data-vhab]",async b=>{const[hb,al]=b.dataset.vhab.split("|");await apV(v,hb?{habitacion:hb,alojamiento_id:al||null}:{habitacion:null});await recargar("viaje_apuntados")});
  btnV("[data-valoj]",async b=>{await apV(v,{alojamiento_id:b.dataset.valoj||null,habitacion:null});await recargar("viaje_apuntados");toast("Alojamiento elegido")});
  btnV("[data-vnuevahab]",async b=>{const n=prompt("Nombre de la habitación (p. ej. Hab. 1 · doble)");if(!n||!n.trim())return;const k=parseInt(prompt("¿Cuántas camas (personas)?","2"))||2;await ins("viaje_habitaciones",{viaje_id:v.id,alojamiento_id:b.dataset.vnuevahab||null,nombre:n.trim().slice(0,40),camas:k});await recargar("viaje_habitaciones")});
  btnV("[data-vdelhab]",async b=>{if(!confirm("¿Borrar esta habitación?"))return;await del("viaje_habitaciones",b.dataset.vdelhab);await recargar("viaje_habitaciones","viaje_apuntados")});
  btnV("[data-vnuevaaloj]",()=>formAloj(v,c));
  btnV("[data-vdelaloj]",async b=>{if(!confirm("¿Quitar este alojamiento? Las que estaban en él quedan sin alojamiento elegido."))return;await del("viaje_alojamientos",b.dataset.vdelaloj);await recargar("viaje_alojamientos","viaje_habitaciones","viaje_apuntados")});
  btnV("[data-vponer]",b=>formPoner(v,c,...b.dataset.vponer.split("|")));
  btnV("[data-vacomp]",async()=>{const n=prompt("Nombre de tu pareja o amiga (p. ej. Marta)");if(!n||!n.trim())return;await apV(v,{acompanantes:compsDe(mia).concat({n:n.trim().slice(0,30)})});await recargar("viaje_apuntados");toast("Añadido")});
  btnV("[data-vdelacomp]",async b=>{const xs=compsDe(mia);xs.splice(+b.dataset.vdelacomp,1);await apV(v,{acompanantes:xs});await recargar("viaje_apuntados")});
  btnV("[data-veditar]",()=>formViaje(v));
  btnV("[data-vcopiar]",()=>formViaje(v,{copia:true}));
  btnV("[data-vborrar]",async()=>{if(!confirm("¿Borrar el viaje con todo lo que tiene (apuntadas, gastos, plan…)? No se puede deshacer."))return;await del("viajes",v.id);location.hash="#marchas";await recargar("viajes","viaje_apuntados","viaje_gastos","viaje_pagos","viaje_sitios","viaje_plan","viaje_cosas","viaje_habitaciones","viaje_alojamientos","viaje_plan_ap");toast("Viaje borrado")});
  btnV("[data-vmsg]",async()=>{const t=prompt("Aviso para las apuntadas al viaje (les llega al móvil):");if(!t||!t.trim())return;const r=await avisoViaje(v.id,"msg",t.trim().slice(0,200));toast(r&&r.ok?"Aviso enviado a "+(r.enviados||0)+" móvil"+(r.enviados===1?"":"es"):"No se pudo enviar el aviso")});
  btnV("[data-vwa]",()=>compartir(`🏡 ${v.nombre}\n${fechasViaje(v)}${v.destino?" · "+v.destino:""}${evViaje(v)?"\n🏁 "+evViaje(v).nombre:""}${v.alojamiento?"\n🛏 "+v.alojamiento:""}${porNoche?"\n💶 "+eur(porNoche)+" por noche y persona":""}${v.fecha_limite?"\n⏰ Apuntarse hasta el "+fCorta(v.fecha_limite):""}\nApúntate en la app: ${location.href.split("#")[0]}#viaje-${v.id}`));
  // tiempo
  (async()=>{const el=()=>$("vWx");const p=await geoViaje(v);if(!el())return;if(!p){el().textContent="Pon el destino o la dirección del alojamiento para ver la previsión.";return}
    const w=await wxViaje(p);if(!el())return;const ds=diasViaje(v);if(!w){el().textContent="No se ha podido cargar la previsión.";return}
    const hay=ds.filter(d=>w[d]);el().classList.remove("muted");
    el().innerHTML=hay.length?`<div class="vwxd">${ds.map(d=>{const x=w[d];return `<div><small>${esc(nocheTxt(d))}</small>${x?`<span>${WCODE(x.c)[0]}</span><b>${x.tn}–${x.tx}°</b><small style="color:${x.p>=40?"#1e6fd9":"inherit"}">💧${x.p}%</small><small style="color:${x.r>=45?"#c62828":"inherit"}">💨${x.r}</small>`:`<span>·</span><small>sin previsión</small>`}</div>`}).join("")}</div>`:`<div class="muted">Aún falta mucho: la previsión sale unos 10–15 días antes del viaje.</div>`})()}

/* pestaña Plan: cada día, con rutas y comidas */
function tabPlan(v,c,mia,org){const ds=diasViaje(v),ps=D.viaje_plan.filter(p=>p.viaje_id===v.id),ev=evViaje(v),ss=D.viaje_sitios.filter(s=>s.viaje_id===v.id);
  const sit=id=>ss.find(s=>s.id===id);
  let h="";ds.forEach(d=>{const xs=ps.filter(p=>p.fecha===d).sort((a,b)=>String(a.hora||"99").localeCompare(String(b.hora||"99")));
    h+=`<div class="card vdia"><div class="row sp"><h3>${esc(fDia(d))}</h3><span data-wxd="${d}"></span></div>${ev&&ev.fecha===d?`<div class="vplan"><span class="vpi">🏁</span><div class="grow"><b>${esc(ev.nombre)}</b><div class="muted">La marcha${ev.lugar?" · "+esc(ev.lugar):""}</div></div></div>`:""}
    ${xs.map(p=>{const s=sit(p.sitio_id),r=p.ruta_id?D.rutas.find(x=>x.id===p.ruta_id):null,g=p.gpx_url||r?.gpx_url,km=p.km||r?.km,de=p.desnivel||r?.desnivel;
      return `<div class="vplan"><span class="vpi">${(PLAN[p.tipo]||PLAN.otro)[0]}</span><div class="grow">${p.hora?`<span class="vh">${esc(p.hora.slice(0,5))}</span> `:""}<b>${esc(p.titulo)}</b>${s?`<div class="muted">📍 ${esc(s.nombre)}${s.estado==="reservado"?" · ✅ reservado":""}</div>`:""}${km||de?`<div class="muted">${km?esc(km)+" km":""}${km&&de?" · ":""}${de?esc(de)+" m+":""}</div>`:""}${p.nota?`<div class="muted" style="white-space:pre-wrap">${esc(p.nota)}</div>`:""}
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">${s?`<a class="btn sm" href="${esc(s.lat?mapsLL(s.lat,s.lon):mapsQ(s.nombre,s.pueblo||v.destino))}" target="_blank" rel="noopener">Maps</a>`:""}${g?`<button class="btn sm" data-vverruta="${esc(p.id)}">🗺 Ver ruta</button><button class="btn sm" data-gps="${esc(g)}" data-gpsn="${esc(p.titulo)}">Enviar al GPS</button>`:""}${org?`<button class="btn sm" data-vedplan="${esc(p.id)}">Editar</button>`:""}</div>${p.tipo!=="ruta"&&p.tipo!=="viaje"?htmlPlanAp(p,c,mia):""}<div class="vmapa" id="vm-${esc(p.id)}" hidden></div></div></div>`}).join("")||(ev&&ev.fecha===d?"":`<div class="muted" style="margin-top:6px">Nada previsto todavía.</div>`)}</div>`});
  h+=org?`<button class="btn p" data-vnplan style="width:100%">+ Añadir al plan</button>`:`<div class="muted">El plan lo monta la organizadora. Tú puedes apuntarte a las comidas, cenas y actividades.</div>`;
  ponTab(h);
  btnV("[data-vnplan]",()=>formPlan(v));
  btnV("[data-vplanap]",async b=>{const id=b.dataset.vplanap;if(b.dataset.yo){await api("viaje_plan_ap?plan_id=eq."+id+"&device=eq."+encodeURIComponent(me.device),{method:"DELETE"})}else{await api("viaje_plan_ap",{method:"POST",body:{plan_id:id,viaje_id:v.id,device:me.device,nombre:me.nombre,personas:1+compsDe(mia).length},prefer:"resolution=merge-duplicates"})}await recargar("viaje_plan_ap")});
  btnV("[data-vedplan]",b=>formPlan(v,ps.find(x=>x.id===b.dataset.vedplan)));
  btnV("[data-vverruta]",async b=>{const p=ps.find(x=>x.id===b.dataset.vverruta),el=$("vm-"+p.id);if(!el.hidden){el.hidden=true;return}el.hidden=false;
    const g=await gpx(p.gpx_url||D.rutas.find(x=>x.id===p.ruta_id)?.gpx_url);if(!g||!g.pts.length){el.textContent="No se ha podido leer el GPX.";return}
    if(mapa){mapa.remove();mapa=null}$("vTab").querySelectorAll(".vmapa").forEach(x=>{if(x!==el){x.hidden=true;x.innerHTML=""}});
    mapa=nuevoMapa(el);if(!mapa)return;const ln=L.polyline(g.pts.map(q=>[q[0],q[1]]),{color:"#d9342b",weight:4}).addTo(mapa);mapa.fitBounds(ln.getBounds(),{padding:[16,16]})});
  (async()=>{const p=await geoViaje(v);if(!p)return;const w=await wxViaje(p);if(!w)return;document.querySelectorAll("[data-wxd]").forEach(e=>{e.innerHTML=wxDia(w[e.dataset.wxd])})})()}
function htmlPlanAp(p,c,mia){const xs=(D.viaje_plan_ap||[]).filter(x=>x.plan_id===p.id),tot=xs.reduce((n,x)=>n+(x.personas||1),0),yo=xs.some(x=>x.device===me.device);
  return `<div class="vplanap"><span>👥 ${tot?`<b>${tot}</b> persona${tot===1?"":"s"}`:"Nadie se ha apuntado todavía"}${xs.length?" · "+xs.map(x=>esc(x.nombre)+((x.personas||1)>1?" +"+((x.personas||1)-1):"")).join(", "):""}</span>${mia?`<button class="btn sm${yo?"":" p"}" data-vplanap="${esc(p.id)}" ${yo?'data-yo="1"':""}>${yo?"No voy":"Me apunto"+(compsDe(mia).length?" (somos "+(1+compsDe(mia).length)+")":"")}</button>`:""}</div>`}
function formPlan(v,p){p=p||{};const ds=diasViaje(v),ss=D.viaje_sitios.filter(s=>s.viaje_id===v.id);let gx=p.gpx_url||null;
  $("pane").innerHTML=`<h2>${p.id?"Editar":"Añadir al plan"}</h2><form class="f" id="fP"><div class="two"><label>Día<select id="pD">${ds.map(d=>`<option value="${d}" ${d===p.fecha?"selected":""}>${esc(fDia(d))}</option>`).join("")}</select></label><label>Hora<input type="time" id="pH" value="${esc((p.hora||"").slice(0,5))}"></label></div>
  <label>Qué es<select id="pT">${Object.entries(PLAN).map(([k,[i,t]])=>`<option value="${k}" ${k===(p.tipo||"ruta")?"selected":""}>${i} ${t}</option>`).join("")}</select></label><label>Título<input id="pN" required maxlength="80" value="${esc(p.titulo||"")}" placeholder="Puerto de la Bonaigua · Cena en Casa Pepe…"></label>
  <label>Sitio (de los elegidos en la pestaña Zona)<select id="pS"><option value="">—</option>${ss.map(s=>`<option value="${esc(s.id)}" ${s.id===p.sitio_id?"selected":""}>${(SITIO[s.tipo]||SITIO.otro)[0]} ${esc(s.nombre)}</option>`).join("")}</select></label>
  <div id="pRuta"><label>Ruta del club<select id="pR"><option value="">—</option>${D.rutas.map(r=>`<option value="${esc(r.id)}" ${r.id===p.ruta_id?"selected":""}>${esc(r.nombre)}</option>`).join("")}</select></label><label>…o sube un GPX<input type="file" id="pG" accept=".gpx,application/gpx+xml"></label><div class="muted" id="pGi">${gx?"GPX cargado.":""}</div><div class="two"><label>Km<input id="pK" type="number" step="0.1" value="${esc(p.km||"")}"></label><label>Desnivel (m)<input id="pDe" type="number" value="${esc(p.desnivel||"")}"></label></div></div>
  <label>Notas<textarea id="pO" rows="2" maxlength="500">${esc(p.nota||"")}</textarea></label><div class="btns">${p.id?`<button type="button" class="btn r" id="pDel">Borrar</button>`:""}<button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Guardar</button></div></form>`;$("sheet").classList.add("on");
  const verR=()=>{$("pRuta").hidden=$("pT").value!=="ruta"};verR();$("pT").onchange=verR;
  $("pG").onchange=async e=>{const f=e.target.files[0];if(!f)return;$("pGi").textContent="Subiendo GPX…";try{gx=await subir("gpx",f,"gpx","application/gpx+xml");const g=await gpx(gx);if(g){$("pK").value=g.km.toFixed(1);$("pDe").value=g.up}$("pGi").textContent=g?`GPX cargado: ${g.km.toFixed(1)} km y ${g.up} m+`:"GPX subido."}catch(err){$("pGi").textContent=err.message}};
  if($("pDel"))$("pDel").onclick=async()=>{if(!confirm("¿Quitar esto del plan?"))return;try{await del("viaje_plan",p.id);cerrar();await recargar("viaje_plan")}catch(err){toast(err.message)}};
  $("fP").onsubmit=async e=>{e.preventDefault();const ru=$("pT").value==="ruta";
    const row={fecha:$("pD").value,hora:$("pH").value||null,tipo:$("pT").value,titulo:$("pN").value.trim(),sitio_id:$("pS").value||null,ruta_id:ru?($("pR").value||null):null,gpx_url:ru?gx:null,km:ru?(+$("pK").value||null):null,desnivel:ru?(parseInt($("pDe").value)||null):null,nota:$("pO").value.trim()||null};
    try{if(p.id)await upd("viaje_plan",p.id,row);else await ins("viaje_plan",Object.assign(row,{viaje_id:v.id,autor:me.nombre}));cerrar();await recargar("viaje_plan");toast("Plan guardado")}catch(err){toast(err.message)}}}

/* pestaña Zona: sitios elegidos y sitios cercanos de OpenStreetMap */
let ZTAB="rest";
function tabZona(v,c,mia,org){const ss=D.viaje_sitios.filter(s=>s.viaje_id===v.id).sort((a,b)=>(a.estado==="reservado"?0:1)-(b.estado==="reservado"?0:1)||String(a.nombre).localeCompare(String(b.nombre)));
  let h=`<div class="card"><h3>⭐ Elegidos y propuestas</h3>${ss.map(s=>`<div class="vsitio"><span class="vpi">${(SITIO[s.tipo]||SITIO.otro)[0]}</span><div class="grow"><b>${esc(s.nombre)}</b> ${s.estado==="reservado"?`<span class="vres">✅ Reservado</span>`:`<span class="videa">💡 Idea</span>`}${s.nota?`<div class="muted" style="white-space:pre-wrap">${esc(s.nota)}</div>`:""}<div class="muted" style="font-size:12px">${s.estado==="reservado"?"Lo reservó":"Lo propuso"} ${esc(s.device===me.device?"tú":s.autor||"")}</div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><a class="btn sm" href="${esc(s.tipo==="agua"||s.tipo==="puerto"?mapsLL(s.lat,s.lon):mapsQ(s.nombre,s.pueblo||v.destino))}" target="_blank" rel="noopener">Ver en Google Maps</a>${s.tel?`<a class="btn sm" href="tel:${esc(s.tel.replace(/\s/g,""))}">📞 Llamar</a>`:""}${org?`<button class="btn sm" data-vedsit="${esc(s.id)}">${s.estado==="reservado"?"Editar":"Reservar / nota"}</button>`:""}${s.device===me.device||org?`<button class="btn sm r" data-vdelsit="${esc(s.id)}" aria-label="Quitar">×</button>`:""}</div></div></div>`).join("")||`<div class="muted" style="margin-top:6px">Toca «⭐ Lo elegimos» en cualquier sitio de abajo, o añade uno a mano.</div>`}
  <button class="btn sm" data-vsitmano style="margin-top:8px">+ ${org?"Añadir":"Proponer"} un sitio a mano</button></div>
  <div class="card"><h3>📍 Por la zona</h3><div class="chips" style="margin:8px 0">${Object.entries(SITIO).filter(([k])=>k!=="otro").map(([k,[i,t]])=>`<button class="chip${k===ZTAB?" on":""}" data-ztab="${k}">${i} ${t}</button>`).join("")}</div><div id="vZmap" class="vmapa"></div><div id="vZl" class="muted">Buscando sitios cerca del alojamiento…</div><div class="muted" style="font-size:12px;margin-top:8px">Datos de OpenStreetMap. Puede faltar algún sitio: añádelo a mano.</div></div>`;
  ponTab(h);
  btnV("[data-vsitmano]",()=>formSitio(v,null,org));
  btnV("[data-vedsit]",b=>formSitio(v,ss.find(x=>x.id===b.dataset.vedsit)));
  btnV("[data-vdelsit]",async b=>{if(!confirm("¿Quitar este sitio de los elegidos?"))return;await del("viaje_sitios",b.dataset.vdelsit);await recargar("viaje_sitios")});
  $("vTab").querySelectorAll("[data-ztab]").forEach(b=>b.onclick=()=>{ZTAB=b.dataset.ztab;$("vTab").querySelectorAll("[data-ztab]").forEach(x=>x.classList.toggle("on",x===b));pintaZona()});
  let P=null,TODOS=null,capa=null;
  const pintaZona=()=>{const el=$("vZl");if(!el||!TODOS)return;const xs=TODOS.filter(s=>s.ti===ZTAB).slice(0,ZTAB==="agua"?15:30);
    const elegido=s=>ss.find(x=>x.osm_id===s.id);
    el.classList.remove("muted");
    el.innerHTML=xs.map(s=>`<div class="vsitio"><span class="vpi">${SITIO[s.ti][0]}</span><div class="grow"><b>${esc(s.n)}</b> <span class="muted">· ${s.d<1?Math.round(s.d*1000)+" m":s.d.toFixed(1).replace(".",",")+" km"}${s.alt?" · "+esc(s.alt)+" m":""}</span>${s.pueblo?`<div class="muted">${esc(s.pueblo)}</div>`:""}${s.h?`<div class="muted" style="font-size:12px">🕒 ${esc(s.h)}</div>`:""}
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><a class="btn sm" href="${esc(s.ti==="agua"||s.ti==="puerto"?mapsLL(s.la,s.lo):mapsQ(s.n,s.pueblo||v.destino))}" target="_blank" rel="noopener">Ver en Google Maps</a>${s.tel?`<a class="btn sm" href="tel:${esc(s.tel.replace(/\s/g,""))}">📞</a>`:""}${elegido(s)?`<span class="vres">⭐ Elegido</span>`:`<button class="btn sm p" data-velegir="${esc(s.id)}">${org?"⭐ Lo elegimos":"💡 Proponer"}</button>`}</div></div></div>`).join("")||`<div class="muted">No aparece ninguno cerca en OpenStreetMap.</div>`;
    el.querySelectorAll("[data-velegir]").forEach(b=>b.onclick=async()=>{const s=TODOS.find(x=>x.id===b.dataset.velegir);b.disabled=true;
      try{await ins("viaje_sitios",{viaje_id:v.id,osm_id:s.id,tipo:s.ti,nombre:s.n,lat:s.la,lon:s.lo,tel:s.tel||null,pueblo:s.pueblo||v.destino||null,estado:"idea",autor:me.nombre});toast(org?"⭐ Añadido a los elegidos":"💡 Propuesto: la organizadora decide si se reserva");await recargar("viaje_sitios")}catch(err){toast(err.message);b.disabled=false}});
    if(mapa&&window.L){if(capa)capa.remove();capa=L.layerGroup(xs.map(s=>L.marker([s.la,s.lo],{icon:pin("#3a8f2b",SITIO[s.ti][0])}).bindPopup(esc(s.n)))).addTo(mapa)}};
  (async()=>{try{P=await geoViaje(v);if(!$("vZl"))return;if(!P){$("vZl").textContent="Pon el destino o la dirección del alojamiento (Editar viaje) para ver los sitios de la zona.";$("vZmap").hidden=true;return}
    if(mapa){mapa.remove();mapa=null}mapa=nuevoMapa($("vZmap"),P,13);if(mapa)L.marker(P,{icon:pin("#d9342b","🏡")}).addTo(mapa);
    TODOS=await sitiosZona(P);if($("vZl"))pintaZona()}catch(err){const el=$("vZl");if(el){el.innerHTML=esc(err.message)+` <button class="btn sm" id="vZr">Reintentar</button>`;$("vZr").onclick=()=>tabZona(v,c,mia,org)}}})()}
function formSitio(v,s,org=true){s=s||{};
  $("pane").innerHTML=`<h2>${s.id?esc(s.nombre):"Añadir un sitio"}</h2><form class="f" id="fS">${s.id?"":`<label>Nombre<input id="sN" required maxlength="80" placeholder="Restaurante Casa Pepe"></label><div class="two"><label>Tipo<select id="sT">${Object.entries(SITIO).map(([k,[i,t]])=>`<option value="${k}">${i} ${t}</option>`).join("")}</select></label><label>Pueblo<input id="sP" maxlength="60" value="${esc(v.destino||"")}"></label></div><label>Teléfono<input id="sTe" type="tel" maxlength="30"></label>`}
  ${org?`<label>Estado<select id="sE"><option value="idea" ${s.estado!=="reservado"?"selected":""}>💡 Idea (aún sin reservar)</option><option value="reservado" ${s.estado==="reservado"?"selected":""}>✅ Reservado</option></select></label>`:""}
  <label>Nota<textarea id="sO" rows="3" maxlength="300" placeholder="Cena del sábado 21:00, reservado para 12 a nombre de Juanmi">${esc(s.nota||"")}</textarea></label><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Guardar</button></div></form>`;$("sheet").classList.add("on");
  $("fS").onsubmit=async e=>{e.preventDefault();const row={estado:$("sE")?$("sE").value:"idea",nota:$("sO").value.trim()||null};
    try{if(s.id)await upd("viaje_sitios",s.id,row);else await ins("viaje_sitios",Object.assign(row,{viaje_id:v.id,nombre:$("sN").value.trim(),tipo:$("sT").value,pueblo:$("sP").value.trim()||null,tel:$("sTe").value.trim()||null,autor:me.nombre}));cerrar();await recargar("viaje_sitios");toast("Guardado")}catch(err){toast(err.message)}}}

/* pestaña Cuentas: gastos compartidos y quién paga a quién */
function tabCuentas(v,c,mia,org){const ns=nochesViaje(v),yoEn=!!mia||c.gs.some(g=>g.paga_device===me.device),mio=c.bal[me.device]||0;
  let h=`<div class="card"><div class="row sp"><h3>💶 Gastos compartidos</h3>${c.gastoTotal?`<b>${eur(c.gastoTotal/100)}</b>`:""}</div>${c.L.filter(l=>+l.coste>0&&(c.porAloj[l.id]||[]).length).map(l=>`<div class="jrow"><span class="grow">🛏 ${esc(c.L.length>1?l.nombre:"Alojamiento")}<div class="muted">Pagó ${esc(nomV(c,l.paga_device||v.device))} · entre los ${(c.porAloj[l.id]||[]).length} que duermen allí, por noches</div></span><b>${eur(l.coste)}</b></div>`).join("")}${c.gs.slice().sort((a,b)=>b.creado.localeCompare(a.creado)).map(g=>{const en=g.entre&&g.entre.length?g.entre:null;return `<div class="jrow"><span class="grow">${esc(g.concepto)}<div class="muted">Pagó ${esc(nomV(c,g.paga_device))} · ${!en||(en.length===c.P.length&&c.P.every(p=>en.includes(p.k)))?"entre todas":"entre "+en.length+": "+en.map(k=>esc(nomK(c,k))).join(", ")}</div></span><b>${eur(g.importe)}</b>${g.device===me.device||org?`<button class="btn sm r" data-vdelg="${esc(g.id)}" aria-label="Borrar gasto">×</button>`:""}</div>`}).join("")}${!c.aloj&&!c.gs.length?`<div class="muted">Aún no hay gastos. Apunta la compra, las cenas, la gasolina…</div>`:""}
  ${c.ap.length?`<button class="btn p" data-vgasto style="width:100%;margin-top:10px">+ Apuntar un gasto</button>`:""}</div>`;
  h+=`<div class="card"><h3>🧮 Cuentas</h3>${yoEn?`<div class="vsaldo ${mio>1?"pos":mio<-1?"neg":""}">${mio>1?"Te deben "+eur(mio/100):mio<-1?"Debes "+eur(-mio/100):"Estás en paz ✓"}</div>`:""}
  ${c.tr.length?`<div class="muted" style="margin:6px 0">Para quedar en paz basta con ${c.tr.length} pago${c.tr.length>1?"s":""}:</div>${c.tr.map(t=>`<div class="jrow"><span class="grow"><b>${esc(nomV(c,t.de))}${masN(c,t.de)}</b> → <b>${esc(nomV(c,t.a))}</b></span><b>${eur(t.c/100)}</b>${t.de===me.device||t.a===me.device||org?`<button class="btn sm p" data-vpagado="${esc(t.de)}|${esc(t.a)}|${t.c}">Pagado</button>`:""}</div>`).join("")}`:`<div class="muted" style="margin-top:6px">${c.gastoTotal?"Todo pagado. ¡Cuentas claras!":"Cuando haya gastos, aquí verás quién paga a quién."}</div>`}
  ${v.cuenta?`<div class="cuenta" style="margin-top:10px"><div class="muted">Para pagar a ${esc(v.autor||"la organizadora")}</div><b>${esc(v.cuenta)}</b> <button class="btn sm" data-copiar="${esc(v.cuenta)}">Copiar</button></div>`:""}
  ${c.ps.length?`<details style="margin-top:10px"><summary class="muted">Pagos hechos (${c.ps.length})</summary>${c.ps.map(p=>`<div class="jrow"><span class="grow">${esc(nomV(c,p.de_device))} → ${esc(nomV(c,p.a_device))}<div class="muted">${esc(new Date(p.creado).toLocaleDateString("es-ES"))}</div></span><b>${eur(p.importe)}</b>${p.device===me.device||org?`<button class="btn sm r" data-vdelp="${esc(p.id)}" aria-label="Deshacer pago">×</button>`:""}</div>`).join("")}</details>`:""}
  <div class="muted" style="margin-top:8px;font-size:12px">La app solo lleva la cuenta: el dinero se paga por Bizum o transferencia.</div></div>`;
  ponTab(h);
  btnV("[data-vgasto]",()=>formGastoViaje(v,c,ns));
  btnV("[data-vdelg]",async b=>{if(!confirm("¿Borrar este gasto?"))return;await del("viaje_gastos",b.dataset.vdelg);await recargar("viaje_gastos")});
  btnV("[data-vdelp]",async b=>{if(!confirm("¿Deshacer este pago?"))return;await del("viaje_pagos",b.dataset.vdelp);await recargar("viaje_pagos")});
  btnV("[data-vpagado]",async b=>{const[de,a,cc]=b.dataset.vpagado.split("|");if(!confirm(`¿Confirmas que ${nomV(c,de)} ha pagado ${eur(cc/100)} a ${nomV(c,a)}?`))return;
    await ins("viaje_pagos",{viaje_id:v.id,de_device:de,de_nombre:c.nom[de]||"",a_device:a,a_nombre:c.nom[a]||"",importe:cc/100});await recargar("viaje_pagos");toast("Pago anotado")})}
function formGastoViaje(v,c,ns){const ap=c.ap,P=c.P;
  $("pane").innerHTML=`<h2>Apuntar un gasto</h2><form class="f" id="fG"><label>Concepto<input id="gC" required maxlength="80" placeholder="Compra del súper, cena del sábado…"></label><div class="two"><label>Importe (€)<input id="gI" type="number" min="0.01" step="0.01" required inputmode="decimal"></label><label>Pagó<select id="gP">${ap.map(a=>`<option value="${esc(a.device)}" ${a.device===me.device?"selected":""}>${esc(a.device===me.device?"Yo ("+a.nombre+")":a.nombre)}</option>`).join("")}</select></label></div>
  <div><b style="font-size:14px">Entre quién se reparte</b><div class="vchk" style="margin:6px 0"><button type="button" class="chip on" data-gq="">Todas</button>${ns.map(n=>`<button type="button" class="chip" data-gq="n:${n}">Noche del ${esc(nocheTxt(n))}</button>`).join("")}${c.L.length>1?c.L.map(l=>`<button type="button" class="chip" data-gq="a:${esc(l.id)}">Los de ${esc(l.nombre)}</button>`).join(""):""}</div><div class="vchk">${P.map(p=>`<label class="chip on"><input type="checkbox" data-gen="${esc(p.k)}" checked> ${esc(p.n)}${p.acomp?` <small>(${esc(p.a.nombre.split(" ")[0])})</small>`:""}</label>`).join("")}</div><div class="muted" style="font-size:12px">Lo de los acompañantes se le cobra a la socia que los trae.</div></div>
  <div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Guardar gasto</button></div></form>`;$("sheet").classList.add("on");
  const cks=()=>[...$("pane").querySelectorAll("[data-gen]")];
  cks().forEach(i=>i.onchange=()=>i.parentElement.classList.toggle("on",i.checked));
  $("pane").querySelectorAll("[data-gq]").forEach(b=>b.onclick=()=>{const q=b.dataset.gq;$("pane").querySelectorAll("[data-gq]").forEach(x=>x.classList.toggle("on",x===b));cks().forEach(i=>{const p=P.find(x=>x.k===i.dataset.gen);i.checked=!q||(q.startsWith("n:")?p.no.includes(q.slice(2)):(p.a.alojamiento_id||"")===q.slice(2));i.parentElement.classList.toggle("on",i.checked)})});
  $("fG").onsubmit=async e=>{e.preventDefault();const sel=cks().filter(i=>i.checked).map(i=>i.dataset.gen);if(!sel.length){toast("Elige al menos una persona");return}
    const p=ap.find(a=>a.device===$("gP").value);
    try{await ins("viaje_gastos",{viaje_id:v.id,concepto:$("gC").value.trim(),importe:Math.round(+$("gI").value*100)/100,paga_device:p.device,paga_nombre:p.nombre,entre:sel,autor:me.nombre});cerrar();await recargar("viaje_gastos");toast("Gasto apuntado")}catch(err){toast(err.message)}}}

/* pestaña Listas: qué lleva cada uno, mi lista y votaciones del viaje */
function tabListas(v,c,mia,org){const cs=D.viaje_cosas.filter(x=>x.viaje_id===v.id).sort((a,b)=>String(a.creado).localeCompare(String(b.creado))),kc="ccmm-check-"+v.id;
  let chk={};try{chk=JSON.parse(LS(kc)||"{}")}catch(_){}const mias=Array.isArray(chk._extra)?chk._extra:[];const items=CHECK.concat(mias);
  const vs=D.votaciones.filter(x=>x.viaje_id===v.id).sort((a,b)=>String(b.creado).localeCompare(String(a.creado)));
  let h=`<div class="card"><h3>🧺 Qué lleva cada uno</h3>${cs.map(x=>`<div class="jrow"><span class="grow">${esc(x.texto)}<div class="muted">${x.lleva_device?(x.lleva_device===me.device?"<b style='color:var(--g)'>Lo llevas tú</b>":"Lo lleva "+esc(x.lleva_nombre||"")):"Nadie todavía"}</div></span>${mia?(x.lleva_device===me.device?`<button class="btn sm" data-vlleva="${esc(x.id)}|">Ya no</button>`:!x.lleva_device?`<button class="btn sm p" data-vlleva="${esc(x.id)}|1">Lo llevo yo</button>`:""):""}${x.device===me.device||org?`<button class="btn sm r" data-vdelcosa="${esc(x.id)}" aria-label="Quitar">×</button>`:""}</div>`).join("")||`<div class="muted" style="margin-top:6px">Apunta lo que hace falta: hornillo, herramientas, compra común, altavoz…</div>`}
  ${mia||org?`<form class="row" id="fCo" style="gap:8px;margin-top:8px"><input id="coT" maxlength="60" placeholder="Añadir cosa…" style="flex:1"><button class="btn sm p">Añadir</button></form>`:""}</div>`;
  h+=`<div class="card"><h3>✅ Mi lista para no olvidar nada</h3><div class="muted" style="font-size:12px">Solo la ves tú, en este móvil.</div>${items.map((t,i)=>`<label class="vcheck${chk[t]?" ok":""}"><input type="checkbox" data-vchk="${esc(t)}" ${chk[t]?"checked":""}> <span>${esc(t)}</span>${i>=CHECK.length?`<button type="button" class="btn sm r" data-vchkdel="${esc(t)}" aria-label="Quitar">×</button>`:""}</label>`).join("")}
  <form class="row" id="fCh" style="gap:8px;margin-top:8px"><input id="chT" maxlength="50" placeholder="Añadir a mi lista…" style="flex:1"><button class="btn sm">Añadir</button></form></div>`;
  h+=`<div class="card"><h3>🗳 Votaciones del viaje</h3>${vs.length?"":`<div class="muted" style="margin-top:6px">¿Dónde cenamos el sábado? ¿Ruta larga o corta? Votad aquí.</div>`}</div>${vs.map(x=>htmlVotacion(x)+(puedo(x)||org?`<div style="margin:-6px 0 12px;text-align:right"><button class="btn sm r" data-delvot="${esc(x.id)}">Borrar votación</button></div>`:"")).join("")}${org?`<button class="btn" data-vvot style="width:100%">+ Nueva votación</button>`:""}`;
  ponTab(h);
  btnV("[data-vlleva]",async b=>{const[id,yo]=b.dataset.vlleva.split("|");await upd("viaje_cosas",id,yo?{lleva_device:me.device,lleva_nombre:me.nombre}:{lleva_device:null,lleva_nombre:null});await recargar("viaje_cosas")});
  btnV("[data-vdelcosa]",async b=>{await del("viaje_cosas",b.dataset.vdelcosa);await recargar("viaje_cosas")});
  if($("fCo"))$("fCo").onsubmit=async e=>{e.preventDefault();const t=$("coT").value.trim();if(!t)return;try{await ins("viaje_cosas",{viaje_id:v.id,texto:t,autor:me.nombre});await recargar("viaje_cosas")}catch(err){toast(err.message)}};
  const guarda=()=>LS(kc,JSON.stringify(chk));
  $("vTab").querySelectorAll("[data-vchk]").forEach(i=>i.onchange=()=>{chk[i.dataset.vchk]=i.checked;guarda();i.parentElement.classList.toggle("ok",i.checked)});
  $("vTab").querySelectorAll("[data-vchkdel]").forEach(b=>b.onclick=e=>{e.preventDefault();chk._extra=mias.filter(x=>x!==b.dataset.vchkdel);delete chk[b.dataset.vchkdel];guarda();tabListas(v,c,mia,org)});
  $("fCh").onsubmit=e=>{e.preventDefault();const t=$("chT").value.trim();if(!t||items.includes(t))return;chk._extra=mias.concat(t);guarda();tabListas(v,c,mia,org)};
  btnV("[data-vvot]",()=>{$("pane").innerHTML=`<h2>Nueva votación del viaje</h2><form class="f" id="fVo"><label>Pregunta<input id="voP" required maxlength="120" placeholder="¿Dónde cenamos el sábado?"></label><label>Opciones, una por línea<textarea id="voO" rows="4" required placeholder="Casa Pepe\nEl Rincón"></textarea></label><p class="muted">Se avisa al móvil solo a las apuntadas al viaje.</p><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Publicar</button></div></form>`;$("sheet").classList.add("on");
    $("fVo").onsubmit=async e=>{e.preventDefault();const op=$("voO").value.split("\n").map(x=>x.trim()).filter(Boolean);if(op.length<2){toast("Pon al menos dos opciones");return}
      try{const pr=$("voP").value.trim();await ins("votaciones",{viaje_id:v.id,pregunta:pr,opciones:op,cierra:v.fecha_fin,autor:me.nombre});avisoViaje(v.id,"msg","🗳 Nueva votación: "+pr);cerrar();await recargar("votaciones");toast("Votación publicada")}catch(err){toast(err.message)}}})}

/* pestaña Fotos: álbum y crónica del viaje */
function tabFotos(v,c,mia,org){const fs=D.fotos.filter(f=>f.viaje_id===v.id),ps=D.viaje_plan.filter(p=>p.viaje_id===v.id),rut=ps.filter(p=>p.tipo==="ruta"),ss=D.viaje_sitios.filter(s=>s.viaje_id===v.id),ev=evViaje(v);
  const km=rut.reduce((n,p)=>n+(+(p.km||D.rutas.find(r=>r.id===p.ruta_id)?.km)||0),0),de=rut.reduce((n,p)=>n+(+(p.desnivel||D.rutas.find(r=>r.id===p.ruta_id)?.desnivel)||0),0);
  const noches=c.P.reduce((n,p)=>n+p.no.length,0),acabado=v.fecha_fin<hoyISO();
  const txt=`🏡 ${v.nombre}\n📅 ${fechasViaje(v)}${v.destino?" · "+v.destino:""}${ev?"\n🏁 "+ev.nombre:""}\n👥 ${c.ap.length} del club${c.P.length>c.ap.length?" y "+(c.P.length-c.ap.length)+" acompañante"+(c.P.length-c.ap.length>1?"s":""):""}${noches?" · "+noches+" noches dormidas":""}${rut.length?"\n🚴 "+rut.length+" ruta"+(rut.length>1?"s":"")+(km?" · "+Math.round(km)+" km":"")+(de?" · "+de+" m+":""):""}${ss.filter(s=>s.tipo==="rest"&&s.estado==="reservado").length?"\n🍽 Comimos en: "+ss.filter(s=>s.tipo==="rest"&&s.estado==="reservado").map(s=>s.nombre).join(", "):""}${c.gastoTotal?"\n💶 "+eur(c.gastoTotal/100)+" en total · "+eur(c.gastoTotal/100/Math.max(1,c.P.length))+" por persona de media":""}${fs.length?"\n📸 "+fs.length+" fotos":""}${v.cronica?"\n\n"+v.cronica:""}`;
  let h=`<div class="card"><div class="row sp"><h3>📸 Álbum del viaje${fs.length?" · "+fs.length:""}</h3><label class="btn sm p" style="display:flex;align-items:center">Subir<input type="file" accept="image/*" multiple hidden data-fotos="v:${esc(v.id)}"></label></div>${fs.length?`<div style="margin-top:10px">${htmlGal(ordenFotos(fs))}</div>`:`<div class="muted" style="margin-top:6px">Sube aquí las fotos del viaje. También saldrán en Fotos del club.</div>`}</div>
  <div class="card"><h3>📰 Crónica del viaje</h3>${acabado?"":`<div class="muted" style="margin:4px 0">Se completa sola con lo que vais apuntando. Al volver, añade unas líneas.</div>`}<p style="white-space:pre-wrap;margin-top:8px">${esc(txt)}</p><div class="btns" style="margin-top:8px">${org?`<button class="btn sm" data-vcron>${v.cronica?"Editar mis líneas":"Escribir unas líneas"}</button>`:""}<button class="btn sm p" data-vcronwa>Compartir crónica</button></div></div>`;
  ponTab(h);
  btnV("[data-vcron]",async()=>{const t=prompt("Unas líneas para la crónica del viaje:",v.cronica||"");if(t===null)return;await upd("viajes",v.id,{cronica:t.trim().slice(0,1500)||null});await recargar("viajes")});
  btnV("[data-vcronwa]",()=>compartir(txt))}
document.addEventListener("click",e=>{if(e.target.closest("[data-nuevoviaje]"))formViaje();const b=e.target.closest("[data-viajeev]");if(b){const ev=D.eventos.find(x=>x.id===b.dataset.viajeev);if(ev)formViaje(null,{evento:ev})}});


/* aviso de viaje en la pantalla de inicio */
const hashTxt=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h.toString(36)};
const delViaje=(t,v)=>(D[t]||[]).filter(x=>x.viaje_id===v.id);
function fotoViaje(v){const P={plan:delViaje("viaje_plan",v),sit:delViaje("viaje_sitios",v),gas:delViaje("viaje_gastos",v),ap:delViaje("viaje_apuntados",v),vot:D.votaciones.filter(x=>x.viaje_id===v.id),cos:delViaje("viaje_cosas",v),fot:D.fotos.filter(x=>x.viaje_id===v.id)};
  const {lat,lon,...ficha}=v;
  return {h:hashTxt(JSON.stringify([ficha,P,delViaje("viaje_habitaciones",v),delViaje("viaje_pagos",v),delViaje("viaje_alojamientos",v)])),d:hoyISO(),ids:Object.fromEntries(Object.entries(P).map(([k,xs])=>[k,xs.map(x=>String(x.id||x.device))]))}}
function vistosViaje(){try{return JSON.parse(LS("ccmm-vfoto")||"{}")}catch(_){return {}}}
function marcaViajeVisto(v){const s=vistosViaje();s[v.id]=fotoViaje(v);const ks=Object.keys(s);if(ks.length>30)delete s[ks[0]];LS("ccmm-vfoto",JSON.stringify(s))}
function novedadesViaje(v){const s=vistosViaje()[v.id];if(!s)return null;const f=fotoViaje(v);if(f.h===s.h)return "";
  const n=k=>f.ids[k].filter(x=>!(s.ids[k]||[]).includes(x)).length,p=[];
  const add=(k,uno,var_)=>{const x=n(k);if(x)p.push(x===1?uno:x+" "+var_)};
  add("ap","1 apuntada nueva","apuntadas nuevas");add("plan","1 cosa nueva en el plan","cosas nuevas en el plan");add("sit","1 sitio elegido","sitios elegidos");add("gas","1 gasto nuevo","gastos nuevos");add("vot","1 votación nueva","votaciones nuevas");add("cos","1 cosa más que llevar","cosas más que llevar");add("fot","1 foto nueva","fotos nuevas");
  return p.length?p.slice(0,3).join(" · "):"Hay cambios en el viaje"}
function htmlViajeInicio(){const hoy=hoyISO(),vs=(D.viajes||[]).filter(v=>v.fecha_fin>=hoy).sort((a,b)=>a.fecha_ini.localeCompare(b.fecha_ini));if(!vs.length)return "";
  const en=vs.filter(v=>v.fecha_ini<=hoy),prox=vs.find(v=>v.fecha_ini>hoy&&difDias(hoy,v.fecha_ini)<=60);
  const vis=vistosViaje(),lista=en.concat(prox?[prox]:[]),NOV={};
  lista.forEach(v=>{const s=vis[v.id];if(!s)return;const nv=novedadesViaje(v);if(nv)NOV[v.id]=nv;else if(v.fecha_ini<=hoy&&s.d!==hoy)NOV[v.id]=""});
  const it=v=>{const ap=pasoV(v),yo=ap.some(a=>a.device===me.device),ev=evViaje(v),cur=v.fecha_ini<=hoy;
    let sub;
    if(cur){const ps=D.viaje_plan.filter(p=>p.viaje_id===v.id&&p.fecha===hoy).sort((a,b)=>String(a.hora||"99").localeCompare(String(b.hora||"99")));const ahora=new Date().toTimeString().slice(0,5),sig=ps.find(p=>!p.hora||p.hora.slice(0,5)>=ahora);
      sub=ev&&ev.fecha===hoy?`🏁 Hoy es la ${esc(ev.nombre)}`:sig?`Ahora: ${sig.hora?esc(sig.hora.slice(0,5))+" · ":""}${esc(sig.titulo)}`:v.fecha_fin===hoy?"Último día · ¡buen viaje de vuelta!":"Mira el plan de hoy"}
    else{const n=difDias(hoy,v.fecha_ini),plazo=v.fecha_limite&&v.fecha_limite>=hoy;
      sub=`${esc(fCorta(v.fecha_ini))}${v.destino?" · "+esc(v.destino):""} · ${n===1?"mañana":"faltan "+n+" días"} · ${nPers(v)} persona${nPers(v)===1?"":"s"}`+(yo?" · <b>vas ✓</b>":plazo?` · <b>apúntate hasta el ${esc(fCorta(v.fecha_limite))}</b>`:"")}
    return `<a class="vibanner${cur?" cur":""}" href="#viaje-${esc(v.id)}"><span class="vbi">🏡</span><span class="grow"><small>${NOV[v.id]?"🔔 Novedades en el viaje":cur?"Viaje en curso":"Próximo viaje del club"}</small><b>${esc(v.nombre)}</b>${ev&&!cur?`<span class="vbe">🏁 ${esc(ev.nombre)}</span>`:""}<span class="vbs">${sub}</span>${NOV[v.id]?`<span class="vbn">${esc(NOV[v.id])}</span>`:""}</span><span>›</span></a>`};
  const peq=v=>`<a class="vichip${v.fecha_ini<=hoy?" cur":""}" href="#viaje-${esc(v.id)}">🏡 <b>${esc(v.nombre)}</b> · ${v.fecha_ini<=hoy?"en curso":difDias(hoy,v.fecha_ini)===1?"mañana":"en "+difDias(hoy,v.fecha_ini)+" días"} ›</a>`;
  const grande=v=>!vis[v.id]||v.id in NOV,grandes=lista.filter(grande),chicos=lista.filter(v=>!grande(v));
  return grandes.map(it).join("")+(chicos.length?`<div class="vichips">${chicos.map(peq).join("")}</div>`:"")}

/* ---------- espacio del club: fotos, aviso de límite, descargar y borrar ---------- */
const mb=b=>(b/1048576).toLocaleString("es-ES",{maximumFractionDigits:b<10485760?1:0})+" MB";
const MESL=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const mesTxt=m=>MESL[+m.slice(5,7)-1]+" "+m.slice(0,4);
const mesFoto=f=>(metaFoto(f).d||(f.creado?isoOf(new Date(f.creado)):"")||"").slice(0,7);
const espacioApi=fn=>fetch(CFG.url+"/rest/v1/rpc/"+fn[0],{method:"POST",headers:H({"x-dev":me.dev||""}),body:JSON.stringify(fn[1]||{})}).then(async r=>{if(!r.ok){let t="";try{t=(await r.json()).message}catch(_){}throw new Error(t||"Error "+r.status)}const x=await r.text();return x?JSON.parse(x):null});
async function borrarFotos(ids,sueltos){const r=await fetch(CFG.url+"/functions/v1/avisar",{method:"POST",headers:H({"x-dev":me.dev||""}),body:JSON.stringify(sueltos?{tipo:"fotos_borrar",sueltos:true,club:me.club}:{tipo:"fotos_borrar",ids:ids.map(String),club:me.club})});const j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw new Error(j.error==="permiso"?"No tienes permiso para borrar esas fotos.":"No se han podido borrar.");return j}
let JSZIPP=null;const jszip=()=>JSZIPP||(JSZIPP=new Promise((ok,ko)=>{if(window.JSZip)return ok(window.JSZip);const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";s.onload=()=>ok(window.JSZip);s.onerror=()=>{JSZIPP=null;ko(new Error("No se pudo preparar el ZIP"))};document.head.appendChild(s)}));
async function zipFotos(fs,nombre,btn){const Z=await jszip(),z=new Z(),usados={};let n=0;
  for(const f of fs){const m=metaFoto(f),base=[(m.d||String(f.creado||"").slice(0,10)),m.t,f.autor?"("+f.autor+")":""].filter(Boolean).join(" ").replace(/[^\wáéíóúñüÁÉÍÓÚÑÜ() .-]/g,"").slice(0,80)||"foto";let nm=base+".jpg",k=2;while(usados[nm])nm=base+" "+(k++)+".jpg";usados[nm]=1;
    try{const b=await fetch(urlLimpia(f.url)).then(r=>{if(!r.ok)throw 0;return r.blob()});z.file(nm,b);n++}catch(_){}
    if(btn)btn.textContent="Preparando "+n+" de "+fs.length+"…"}
  const blob=await z.generateAsync({type:"blob"}),file=new File([blob],nombre+".zip",{type:"application/zip"});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:nombre});return n}}catch(e){if(e.name==="AbortError")return n}
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);return n}
async function pintaEspacio(el){if(!el)return;el.innerHTML=`<div class="card"><h3>💾 Espacio del club</h3><div class="muted">Calculando…</div></div>`;
  let e;try{e=await espacioApi(["espacio_club"])}catch(err){if(!el.isConnected)return;el.innerHTML=`<div class="card"><h3>💾 Espacio del club</h3><div class="muted">${esc(err.message)}</div></div>`;return}
  LS("ccmm-esp",JSON.stringify({t:Date.now(),b:(e.buckets||[]).reduce((n,x)=>n+(+x.bytes||0),0),lim:+e.limite_mb||800}));
  if(!el.isConnected)return;
  const arch=(e.buckets||[]).reduce((n,x)=>n+(+x.bytes||0),0),lim=(+e.limite_mb||800)*1048576,fot=(e.buckets||[]).find(x=>x.b==="fotos"),barra=(v,t,c)=>`<div class="esbar"><i style="width:${Math.min(100,v/t*100)}%;background:${c}"></i></div>`;
  const porMes={};D.fotos.forEach(f=>{const k=mesFoto(f);if(k)(porMes[k]=porMes[k]||[]).push(f)});
  const tam={};(e.meses||[]).forEach(x=>tam[x.mes]=x);
  const meses=Object.keys(porMes).sort().reverse();
  el.innerHTML=`<div class="card"><h3>💾 Espacio del club</h3>
  <div class="esfila"><span>📷 Fotos, GPX y documentos</span><b>${mb(arch)} de 1.000 MB</b></div>${barra(arch,1048576000,arch>lim?"#c62828":"var(--g)")}
  <div class="esfila"><span>🗂 Datos (salidas, socios, viajes…)</span><b>${mb(+e.db||0)} de 500 MB</b></div>${barra(+e.db||0,524288000,"#1e6fd9")}
  <div class="muted" style="margin-top:6px">${(e.buckets||[]).map(x=>`${x.b}: ${x.n} archivo${x.n==1?"":"s"} · ${mb(+x.bytes||0)}`).join(" · ")}</div>
  ${arch>lim?`<div class="aviso" style="margin-top:8px">⚠️ Habéis pasado el límite de aviso (${mb(lim)}). Descarga las fotos antiguas y bórralas para liberar espacio.</div>`:""}
  <form class="row" id="esL" style="gap:8px;margin-top:10px;align-items:center"><span class="grow">Avisarme cuando pasen de</span><input id="esN" type="number" min="50" max="1000" step="50" value="${Math.round(lim/1048576)}" style="width:90px"><span>MB</span><button class="btn sm">Guardar</button></form>
  ${e.sueltos&&+e.sueltos.n?`<div class="esfila" style="margin-top:10px"><span>🧹 ${e.sueltos.n} archivo${e.sueltos.n==1?"":"s"} de fotos ya borradas · ${mb(+e.sueltos.bytes||0)}</span><button class="btn sm" id="esS">Limpiar</button></div>`:""}</div>
  <div class="card"><h3>📷 Fotos por mes</h3><div class="muted" style="margin:4px 0 8px">Descarga un mes en un ZIP para pasárselo a las socias (WhatsApp, Drive…). Después puedes borrarlo de la app para liberar espacio.</div>
  ${meses.map(m=>`<div class="esmes"><span class="grow"><b>${esc(mesTxt(m))}</b><div class="muted">${porMes[m].length} foto${porMes[m].length===1?"":"s"}${tam[m]?" · "+mb(+tam[m].bytes||0):""}</div></span><button class="btn sm" data-eszip="${m}">⬇️ Descargar</button><button class="btn sm r" data-esdel="${m}">🗑 Borrar</button></div>`).join("")||`<div class="muted">Todavía no hay fotos.</div>`}</div>`;
  el.querySelector("#esL").onsubmit=async ev=>{ev.preventDefault();try{await espacioApi(["guardar_limite_fotos",{mb:+el.querySelector("#esN").value||800}]);toast("Límite guardado");pintaEspacio(el)}catch(err){toast(err.message)}};
  if(el.querySelector("#esS"))el.querySelector("#esS").onclick=async()=>{if(!confirm("Quitar los archivos de fotos que ya se borraron de la app. No afecta a ninguna foto que se vea. ¿Seguimos?"))return;try{const j=await borrarFotos([],true);toast("Limpiados "+j.archivos+" archivos");pintaEspacio(el)}catch(err){toast(err.message)}};
  el.querySelectorAll("[data-eszip]").forEach(b=>b.onclick=async()=>{const m=b.dataset.eszip,t=b.textContent;b.disabled=true;try{const n=await zipFotos(porMes[m],"Fotos club "+m,b);toast(n+" fotos en el ZIP")}catch(err){toast(err.message)}b.disabled=false;b.textContent=t});
  el.querySelectorAll("[data-esdel]").forEach(b=>b.onclick=async()=>{const m=b.dataset.esdel,fs=porMes[m];if(!confirm(`¿Borrar las ${fs.length} fotos de ${mesTxt(m)}? Desaparecen de la app y no se pueden recuperar. ¿Las has descargado antes?`))return;
    b.disabled=true;try{let tot=0;for(let i=0;i<fs.length;i+=400){const j=await borrarFotos(fs.slice(i,i+400).map(f=>f.id));tot+=j.borradas||0}toast(tot+" fotos borradas");await recargar("fotos")}catch(err){toast(err.message);b.disabled=false}})}
function htmlAvisoEspacio(){if(!me.dev&&!me.junta)return "";let c=null;try{c=JSON.parse(LS("ccmm-esp")||"null")}catch(_){}
  if(!c||Date.now()-c.t>12*36e5)espacioApi(["espacio_club"]).then(e=>{LS("ccmm-esp",JSON.stringify({t:Date.now(),b:(e.buckets||[]).reduce((n,x)=>n+(+x.bytes||0),0),lim:+e.limite_mb||800}))}).catch(()=>{});
  if(!c||c.b<=c.lim*1048576)return "";
  return `<a class="pbanner" href="${me.dev?"#dev":"#junta"}">💾 <b>Las fotos ocupan ${mb(c.b)}</b> · has puesto el aviso en ${c.lim} MB. Toca para descargar y liberar espacio ›</a>`}

/* ---------- calendario del club ---------- */
let calSel="";
function eventosDia(){const m={},add=(f,o)=>{if(!f)return;(m[f]=m[f]||[]).push(o)};
  D.salidas.filter(x=>x.estado!=="cancelada").forEach(x=>add(x.fecha,{c:"#3a8f2b",i:"🚴",t:x.titulo,h:(x.hora||"").slice(0,5),u:"#salida-"+x.id}));
  D.eventos.forEach(x=>add(x.fecha,{c:"#7b1fa2",i:"🏁",t:x.nombre,h:x.lugar||"",u:"#marchas"}));
  (D.viajes||[]).forEach(v=>{let d=parseD(v.fecha_ini);const f=parseD(v.fecha_fin);while(d<=f){add(isoOf(d),{c:"#0b7a75",i:"🏡",t:v.nombre,h:v.destino||"",u:"#viaje-"+v.id});d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)}if(v.fecha_limite)add(v.fecha_limite,{c:"#d9822b",i:"⏰",t:"Apuntarse al viaje: "+v.nombre,h:"",u:"#viaje-"+v.id})});
  D.avisos.filter(x=>x.fecha_limite).forEach(x=>add(x.fecha_limite,{c:"#d9822b",i:"⏰",t:"Plazo: "+x.titulo,h:"",u:"#club"}));
  D.pedidos.filter(x=>x.fecha_limite&&x.abierto).forEach(x=>add(x.fecha_limite,{c:"#1e6fd9",i:"👕",t:"Cierra el pedido: "+x.titulo,h:"",u:"#pedido-"+x.id}));
  D.votaciones.filter(x=>x.cierra&&!x.salida_id&&!x.viaje_id).forEach(x=>add(x.cierra,{c:"#8a6d3b",i:"🗳",t:"Cierra la encuesta: "+x.pregunta,h:"",u:"#club"}));
  return m}
function vCal(id){const hoy=hoyISO(),ym=/^\d{4}-\d{2}$/.test(id||"")?id:hoy.slice(0,7);const [Y,M]=ym.split("-").map(Number);
  const ev=eventosDia(),primero=new Date(Y,M-1,1),dias=new Date(Y,M,0).getDate(),off=(primero.getDay()+6)%7;
  const mv=k=>{const d=new Date(Y,M-1+k,1);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")};
  if(!calSel||calSel.slice(0,7)!==ym)calSel=ym===hoy.slice(0,7)?hoy:"";
  let g="";for(let i=0;i<off;i++)g+=`<div></div>`;
  for(let d=1;d<=dias;d++){const f=ym+"-"+String(d).padStart(2,"0"),e=ev[f]||[];g+=`<button class="cd${f===hoy?" hoy":""}${f===calSel?" sel":""}${f<hoy?" pas":""}" data-cd="${f}"><span>${d}</span><i>${e.slice(0,4).map(x=>`<b style="background:${x.c}"></b>`).join("")}</i></button>`}
  const lista=f=>{const e=ev[f]||[];return `<h3 style="margin:14px 0 8px">${esc(fDia(f))}</h3>`+(e.map(x=>`<a class="item" href="${x.u}" style="text-decoration:none;color:inherit"><span style="font-size:22px">${x.i}</span><div class="grow"><div class="t">${esc(x.t)}</div>${x.h?`<div class="muted">${esc(x.h)}</div>`:""}</div><span>›</span></a>`).join("")||`<div class="muted">Nada programado este día.</div>`)};
  const prox=Object.keys(ev).filter(f=>f>=hoy&&f!==calSel).sort().slice(0,6);
  $("view").innerHTML=`<h2>Calendario del club</h2><div class="calhead"><a class="btn sm" href="#cal-${mv(-1)}">‹</a><b>${(m=>m[0].toUpperCase()+m.slice(1))(primero.toLocaleDateString("es-ES",{month:"long"}))} ${Y}</b><a class="btn sm" href="#cal-${mv(1)}">›</a></div><div class="calgrid">${["L","M","X","J","V","S","D"].map(x=>`<div class="cdw">${x}</div>`).join("")}${g}</div><div class="callead"><span><b style="background:#3a8f2b"></b>Salidas</span><span><b style="background:#7b1fa2"></b>Marchas</span><span><b style="background:#0b7a75"></b>Viajes</span><span><b style="background:#d9822b"></b>Plazos</span><span><b style="background:#1e6fd9"></b>Pedidos</span></div><div id="calDia">${calSel?lista(calSel):""}</div>${`<h3 style="margin:16px 0 8px">Próximamente</h3>${prox.map(f=>(ev[f]).map(x=>`<a class="item" href="${x.u}" style="text-decoration:none;color:inherit"><span style="font-size:22px">${x.i}</span><div class="grow"><div class="t">${esc(x.t)}</div><div class="muted">${esc(fDia(f))}${x.h?" · "+esc(x.h):""}</div></div><span>›</span></a>`).join("")).join("")||`<div class="muted">No hay nada más programado.</div>`}`}`;
  document.querySelectorAll("[data-cd]").forEach(b=>b.onclick=()=>{calSel=b.dataset.cd;vCal(ym)})}



function htmlCoches(s,voy,mia){const cs=voy.filter(a=>a.coche&&(a.plazas_coche||0)>0);if(!cs.length)return "";
  const yoCond=!!mia?.coche,yoVoy=mia?.estado==="voy";
  return `<div class="card"><h3 style="margin-bottom:8px">🚗 Coches</h3>${cs.map(c=>{const van=voy.filter(a=>a.en_coche===c.device),lib=(c.plazas_coche||0)-van.length,mio=mia?.en_coche===c.device;
    return `<div class="jrow"><span class="grow"><b>${esc(c.nombre)}</b><div class="muted">${lib>0?lib+" plaza"+(lib>1?"s":"")+" libre"+(lib>1?"s":""):"Completo"}${van.length?" · con "+van.map(a=>esc(a.nombre)).join(", "):""}</div></span>${yoVoy&&!yoCond&&c.device!==me.device?(mio?`<button class="btn sm" data-encoche="">Bajarme</button>`:lib>0?`<button class="btn sm p" data-encoche="${esc(c.device)}">Voy en su coche</button>`:""):""}</div>`}).join("")}${!yoVoy?`<div class="muted" style="margin-top:6px">Apúntate a la salida para pedir sitio en un coche.</div>`:""}</div>`}


/* ---------- valoración de rutas ---------- */
const ETQ=["Bonita","Dura","Buen asfalto","Mal asfalto","Mucho tráfico","Para repetir"];
const vals=f=>(D.valoraciones||[]).filter(f);
function resVal(vs){if(!vs.length)return "";const m=vs.reduce((n,v)=>n+(v.nota||0),0)/vs.length,c={};vs.forEach(v=>(v.etiquetas||[]).forEach(e=>c[e]=(c[e]||0)+1));
  const top=Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([e,n])=>esc(e)+(n>1?" ×"+n:"")).join(" · ");
  return `<span class="estr">${"★".repeat(Math.round(m))}${"☆".repeat(5-Math.round(m))}</span> <b>${m.toLocaleString("es-ES",{maximumFractionDigits:1})}</b> <span class="muted">(${vs.length} opinión${vs.length>1?"es":""})${top?" · "+top:""}</span>`}
let VAL=null;
function htmlValorar(s,mia){if(s.estado==="cancelada"||s.fecha>hoyISO())return "";const todas=vals(v=>v.salida_id===s.id),mio=todas.find(v=>v.device===me.device);
  const puedoV=mia?.estado==="voy";if(!puedoV&&!todas.length)return "";
  if(!VAL||VAL.sid!==s.id)VAL={sid:s.id,nota:mio?.nota||0,et:new Set(mio?.etiquetas||[]),edit:!mio};
  let h=`<div class="card" id="cardVal"><h3 style="margin-bottom:6px">⭐ ¿Qué tal la ruta?</h3>${todas.length?`<div style="margin-bottom:8px">${resVal(todas)}</div>`:""}`;
  if(puedoV){if(VAL.edit)h+=`<div class="vstars">${[1,2,3,4,5].map(n=>`<button data-vnota="${n}" class="${n<=VAL.nota?"on":""}">★</button>`).join("")}</div><div class="vchips">${ETQ.map(e=>`<button class="btn sm ${VAL.et.has(e)?"p":""}" data-vetq="${esc(e)}">${esc(e)}</button>`).join("")}</div><input id="vCom" maxlength="200" placeholder="Comentario (opcional)" value="${esc(mio?.comentario||"")}" style="width:100%;margin:8px 0"><button class="btn p" data-vguarda style="width:100%">Guardar valoración</button>`;
    else{const mv=mio||{nota:VAL.nota,etiquetas:[...VAL.et]};h+=`<div class="muted">Tu nota: ${"★".repeat(mv.nota||0)}${mv.etiquetas?.length?" · "+mv.etiquetas.map(esc).join(", "):""}</div><button class="btn sm" data-vedit style="margin-top:6px">Cambiar</button>`}}
  return h+`</div>`}
document.addEventListener("click",async e=>{const n=e.target.closest("[data-vnota]"),t=e.target.closest("[data-vetq]");
  if(n&&VAL){VAL.nota=+n.dataset.vnota;route();return}
  if(t&&VAL){const k=t.dataset.vetq;VAL.et.has(k)?VAL.et.delete(k):VAL.et.add(k);route();return}
  if(e.target.closest("[data-vedit]")&&VAL){VAL.edit=true;route();return}
  if(e.target.closest("[data-vguarda]")&&VAL){if(!VAL.nota){toast("Pon de 1 a 5 estrellas");return}const s=D.salidas.find(x=>x.id===VAL.sid);
    try{await ups("valoraciones",{id:VAL.sid+":"+me.device,salida_id:VAL.sid,ruta_id:s?.ruta_id||null,nombre:me.nombre,nota:VAL.nota,etiquetas:[...VAL.et],comentario:($("vCom")?.value||"").trim()||null});VAL.edit=false;toast("¡Gracias por valorar!");recargar("valoraciones")}catch(err){toast(err.message)}}});
function pendValorar(){const lim=new Date(Date.now()-4*864e5).toISOString().slice(0,10),hoy=hoyISO();
  return D.salidas.filter(s=>s.estado!=="cancelada"&&s.fecha<hoy&&s.fecha>=lim&&D.asistencias.some(a=>a.salida_id===s.id&&a.device===me.device&&a.estado==="voy")&&!vals(v=>v.salida_id===s.id&&v.device===me.device).length).sort((a,b)=>b.fecha.localeCompare(a.fecha))[0]}
function htmlFotosAnio(a){const M=["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"],por={};
  D.fotos.forEach(f=>{const d=metaFoto(f).d||String(f.creado||"").slice(0,10);if(!d.startsWith(String(a)))return;const m=+d.slice(5,7)-1,vo=f.salida_id?asis(f.salida_id).filter(x=>x.estado==="voy").length:0;const sc=vo*1000+(metaFoto(f).t?100:0);if(!por[m]||sc>por[m].sc||(sc===por[m].sc&&String(f.creado)>String(por[m].f.creado)))por[m]={f,sc}});
  const ks=Object.keys(por).map(Number).sort((x,y)=>x-y);if(!ks.length)return "";
  return `<h2>El año en fotos</h2><div class="afotos">${ks.map(m=>{const f=por[m].f,t=metaFoto(f).t;return `<button data-foto="${esc(f.id)}"><img loading="lazy" src="${esc(urlLimpia(f.url))}" alt=""><span><b>${M[m]}</b>${t?`<small>${esc(t)}</small>`:""}</span></button>`}).join("")}</div>`}


/* ---------- crónica automática ---------- */
async function cronicaAuto(s,km,des){const voy=asis(s.id).filter(a=>a.estado==="voy"),b=bar(s.almuerzo_id),c=bar(s.cerveza_id),r=ruta(s.ruta_id);
  const it=k=>D.comentarios.filter(x=>x.salida_id===s.id&&x.texto.startsWith("["+k+"]")).map(x=>x.texto.slice(5).trim());
  const pick=a=>a[Math.floor(Math.random()*a.length)];km=km||+s.km_real||+s.km||0;des=des||+s.desnivel_real||+s.desnivel||0;
  let wx="";try{const R=await meteo(s);if(R&&!R.fuera){wx=`El tiempo acompañó ${R.p>=60?"poco: hubo agua":R.r>=45?"a medias, con rachas de "+R.r+" km/h":"bien"}, con ${R.tmin}–${R.tmax} °C. `}}catch(_){}
  const fd=fDia(s.fecha).toLowerCase();const ini=pick([`El ${fd} salimos`,`Este ${fd.split(",")[0]} nos juntamos`,`El ${fd} nos echamos a la carretera`]);
  const quien=voy.length?`${voy.length} ciclista${voy.length>1?"s":""}`:"unos cuantos";
  let t=`${ini} ${quien} desde ${s.punto||"Montanejos"}${s.hora?" a las "+s.hora.slice(0,5):""} para hacer «${s.titulo}»`;
  t+=km?`: ${String(km).replace(".",",")} km${des?" y "+des+" m de desnivel":""}. `:". ";
  t+=wx;
  if(b)t+=pick([`Almorzamos en ${b.nombre}${b.pueblo?" ("+pueb(b)+")":""}, como debe ser. `,`Parada obligatoria en ${b.nombre} para almorzar. `,`El almuerzo, en ${b.nombre}. `]);
  if(c)t+=`Y la cerveza de después, en ${c.nombre}. `;
  const inc=it("inc"),ane=it("ane");if(inc.length)t+=`Incidencias: ${inc.join("; ")}. `;if(ane.length)t+=`Lo mejor del día: ${ane.join("; ")}. `;
  const vs=vals(v=>v.salida_id===s.id);if(vs.length){const m=vs.reduce((n,v)=>n+v.nota,0)/vs.length,et={};vs.forEach(v=>(v.etiquetas||[]).forEach(e=>et[e]=(et[e]||0)+1));const top=Object.entries(et).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0].toLowerCase());t+=`La ruta se llevó un ${m.toLocaleString("es-ES",{maximumFractionDigits:1})} sobre 5${top.length?" (" +top.join(", ")+")":""}. `}
  if(voy.length)t+=`\n\nFuimos: ${voy.map(a=>a.nombre).join(", ")}.`;
  return t.replace(/\.\./g,".").trim()}

/* ---------- detector de caídas ---------- */
const CAIDA={on:false,sid:null,imp:0,buf:[],wl:null,alarma:false};
function motionCaida(e){const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;const g=Math.sqrt(a.x*a.x+a.y*a.y+a.z*a.z),t=Date.now();
  if(g>30&&!CAIDA.alarma){CAIDA.imp=t;CAIDA.buf=[]}
  if(CAIDA.imp&&t-CAIDA.imp>1500){CAIDA.buf.push(g);if(t-CAIDA.imp>21500){const n=CAIDA.buf.length,m=CAIDA.buf.reduce((x,y)=>x+y,0)/n,sd=Math.sqrt(CAIDA.buf.reduce((x,y)=>x+(y-m)**2,0)/n);CAIDA.imp=0;CAIDA.buf=[];if(sd<0.8)alarmaCaida()}}}
async function activarCaida(sid){try{if(typeof DeviceMotionEvent!=="undefined"&&DeviceMotionEvent.requestPermission){const p=await DeviceMotionEvent.requestPermission();if(p!=="granted"&&plataforma().ios){toast("Sin permiso de movimiento no puede funcionar");return}}}catch(_){}
  if(typeof DeviceMotionEvent==="undefined"){toast("Este móvil no da datos de movimiento");return}
  CAIDA.on=true;CAIDA.sid=sid;window.addEventListener("devicemotion",motionCaida);toast("🛡 Detector activo. Deja la app abierta.");route();try{navigator.wakeLock?.request("screen").then(w=>CAIDA.wl=w).catch(()=>{})}catch(_){}}
function pararCaida(){CAIDA.on=false;window.removeEventListener("devicemotion",motionCaida);try{CAIDA.wl?.release()}catch(_){}CAIDA.wl=null;route()}
function alarmaCaida(){if(CAIDA.alarma)return;CAIDA.alarma=true;let n=30;const d=document.createElement("div");d.className="caida";d.innerHTML=`<div><div style="font-size:60px">🆘</div><b>¿Estás bien?</b><p>Parece que te has caído. Si no respondes, avisaremos al grupo con tu ubicación en <span id="cdN">30</span> s.</p><button class="btn p" id="cdOk" style="width:100%;min-height:64px;font-size:22px">Estoy bien</button><button class="btn r" id="cdYa" style="width:100%;margin-top:10px">Avisar ya</button></div>`;document.body.appendChild(d);
  let ctx=null;try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(_){}
  const pita=()=>{try{navigator.vibrate&&navigator.vibrate([400,200,400]);if(ctx){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=880;o.connect(g);g.connect(ctx.destination);g.gain.value=.3;o.start();o.stop(ctx.currentTime+.35)}}catch(_){}};
  const fin=()=>{clearInterval(iv);d.remove();CAIDA.alarma=false;try{ctx&&ctx.close()}catch(_){}};
  const avisa=()=>{fin();enviarGrupo(CAIDA.sid,"caida")};
  const iv=setInterval(()=>{n--;const e=document.getElementById("cdN");if(e)e.textContent=n;pita();if(n<=0)avisa()},1000);pita();
  d.querySelector("#cdOk").onclick=()=>{fin();toast("Menos mal 😅")};d.querySelector("#cdYa").onclick=avisa}
async function enviarGrupo(sid,motivo){let la=null,lo=null;try{const p=await Promise.race([posicion(),new Promise((_,ko)=>setTimeout(()=>ko(new Error("t")),9000))]);la=p[0];lo=p[1]}catch(_){}
  try{const r=await fetch(CFG.url+"/functions/v1/avisar",{method:"POST",headers:{"Content-Type":"application/json",apikey:CFG.key,"x-club":me.club,"x-device":me.device},body:JSON.stringify({tipo:"grupo",salida_id:sid,motivo,nombre:me.nombre,lat:la,lon:lo,club:me.club,device:me.device})});const j=await r.json();toast(j.enviados?"Aviso enviado al grupo":"No se pudo avisar: llama al 112 si hace falta")}catch(_){toast("Sin conexión: llama al 112 si hace falta")}}
document.addEventListener("click",e=>{const b=e.target.closest("[data-caida]");if(!b)return;CAIDA.on?pararCaida():activarCaida(b.dataset.caida)});

/* ---------- rutas que pasan por un bar ---------- */
async function rutasQuePasan(b){if(!b)return[];const out=[];for(const r of D.rutas){let ok=r.almuerzo_id===b.id,d=null;if(!ok&&b.lat&&r.gpx_url){const g=await gpx(r.gpx_url);if(g&&g.pts.length){d=Math.min(...g.pts.filter((_,i)=>i%3===0).map(p=>dist([b.lat,b.lon],p)));ok=d<=0.7}}if(ok)out.push(r)}return out}
async function rutasPorBar(id){const b=bar(id),v=$("view");if(!b||!v||(location.hash||"")!=="#bar-"+id)return;v.querySelectorAll(".rbar").forEach(x=>x.remove());const box=document.createElement("div");box.className="card rbar";box.innerHTML=`<h3>🚴 Rutas del club que pasan por aquí</h3><div class="muted">Buscando…</div>`;v.appendChild(box);
  const rs=await rutasQuePasan(b);if(!box.isConnected)return;box.innerHTML=`<h3 style="margin-bottom:6px">🚴 Rutas del club que pasan por aquí</h3>`+(rs.length?rs.map(r=>`<div class="jrow"><span class="grow"><b>${esc(r.nombre)}</b><div class="muted">${r.km?esc(r.km)+" km":""}${r.desnivel?" · "+esc(r.desnivel)+" m":""}</div></span><button class="btn sm p" data-usar="${esc(r.id)}">Programar</button></div>`).join(""):`<div class="muted">Ninguna ruta del club pasa por este bar todavía.</div>`)}

/* ---------- mapa de calor ---------- */
async function vCalor(){const a=new Date().getFullYear();$("view").innerHTML=`<h2>🔥 Por dónde rodamos</h2><div class="muted" id="caTxt" style="margin-bottom:8px">Cargando rutas…</div><div class="mapbig" id="mapC" style="height:68vh"></div>`;
  mapa=nuevoMapa("mapC");if(!mapa)return;const urls=new Set();D.rutas.forEach(r=>r.gpx_url&&urls.add(r.gpx_url));D.salidas.filter(x=>x.fecha.startsWith(String(a))&&x.estado!=="cancelada").forEach(x=>{x.gpx_url&&urls.add(x.gpx_url);x.gpx_real&&urls.add(x.gpx_real)});
  let n=0,bb=null;for(const u of urls){const g=await gpx(u);if(!g||!g.pts.length||!mapa)continue;const pl=L.polyline(g.pts.map(p=>[p[0],p[1]]),{color:"#ff3d00",weight:5,opacity:.28,lineCap:"round"}).addTo(mapa);bb=bb?bb.extend(pl.getBounds()):pl.getBounds();n++}
  if(!mapa)return;if(bb)mapa.fitBounds(bb,{padding:[20,20]});const t=$("caTxt");if(t)t.textContent=n?`${n} recorridos superpuestos. Cuanto más intenso el rojo, más veces hemos pasado por ahí.`:"Todavía no hay rutas con GPX para dibujar."}

/* ---------- bolsa de material ---------- */
const TMAT=["Vendo","Regalo","Presto","Busco"],CMAT={Vendo:"#1e6fd9",Regalo:"#2e7d32",Presto:"#7b1fa2",Busco:"#e08a00"};let fMat="";
function vBolsa(){const xs=D.material.filter(m=>!fMat||m.tipo===fMat).sort((a,b)=>(a.cerrado-b.cerrado)||String(b.creado).localeCompare(String(a.creado)));
  $("view").innerHTML=`<h2>🔄 Bolsa de material</h2><p class="muted" style="margin-top:-6px">Vende, regala, presta o busca material entre socias.</p><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">${["",...TMAT].map(t=>`<button class="btn sm ${fMat===t?"p":""}" data-fmat="${t}">${t||"Todo"}</button>`).join("")}</div>
  ${xs.map(m=>`<div class="card mat${m.cerrado?" cerr":""}">${m.foto?`<img src="${esc(m.foto)}" alt="" data-src="${esc(m.foto)}">`:""}<div class="grow"><span class="tag" style="background:${CMAT[m.tipo]||"#777"}">${esc(m.tipo)}</span>${m.cerrado?` <span class="tag" style="background:#999">Cerrado</span>`:""}<div style="font-weight:700;margin-top:4px">${esc(m.titulo)}${m.precio?` · <span style="color:var(--gd)">${esc(m.precio)}</span>`:""}</div>${m.descripcion?`<div style="white-space:pre-wrap;margin-top:3px">${esc(m.descripcion)}</div>`:""}<div class="muted" style="margin-top:4px">${esc(m.autor||"")}</div>${puedo(m)?`<div class="btns" style="margin-top:6px"><button class="btn sm" data-matc="${esc(m.id)}">${m.cerrado?"Reabrir":"Marcar como cerrado"}</button><button class="btn sm r" data-matd="${esc(m.id)}">Borrar</button></div>`:""}</div></div>`).join("")||`<div class="empty">No hay nada en la bolsa todavía.</div>`}
  <button class="btn p" data-act="nuevomat" style="width:100%">+ Poner algo en la bolsa</button>`;
  document.querySelectorAll("[data-fmat]").forEach(b=>b.onclick=()=>{fMat=b.dataset.fmat;vBolsa()});
  document.querySelectorAll("[data-matc]").forEach(b=>b.onclick=async()=>{const m=D.material.find(x=>x.id===b.dataset.matc);try{await upd("material",m.id,{cerrado:!m.cerrado});recargar("material")}catch(e){toast(e.message)}});
  document.querySelectorAll("[data-matd]").forEach(b=>b.onclick=async()=>{if(!confirm("¿Borrar este anuncio?"))return;try{await del("material",b.dataset.matd);recargar("material")}catch(e){toast(e.message)}});
  document.querySelector('[data-act="nuevomat"]').onclick=formMat}
function formMat(){$("pane").innerHTML=`<h2>Poner en la bolsa</h2><form class="f" id="fMa"><div class="two"><label>Tipo<select id="maT">${TMAT.map(t=>`<option>${t}</option>`).join("")}</select></label><label>Precio (opcional)<input id="maP" maxlength="20" placeholder="20 €"></label></div><label>Qué es<input id="maN" required maxlength="80" placeholder="Rodillo, ruedas 29&quot;, maillot talla M…"></label><label>Detalles (opcional)<textarea id="maD" rows="3" maxlength="500" placeholder="Estado, talla, cómo contactar…"></textarea></label><label>Foto (opcional)<input type="file" id="maF" accept="image/*"></label><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p" id="maOk">Publicar</button></div></form>`;$("sheet").classList.add("on");
  $("fMa").onsubmit=async e=>{e.preventDefault();$("maOk").disabled=true;try{let foto=null;const f=$("maF").files[0];if(f)foto=await subir("fotos",await reducir(f,1200),"jpg","image/jpeg");await ins("material",{titulo:$("maN").value.trim(),tipo:$("maT").value,precio:$("maP").value.trim()||null,descripcion:$("maD").value.trim()||null,foto,autor:me.nombre});cerrar();recargar("material");toast("Publicado en la bolsa")}catch(err){toast(err.message);$("maOk").disabled=false}}}

/* ---------- panel de la junta ---------- */
async function vJunta(){if(!me.junta){$("view").innerHTML=`<div class="empty">Solo para la junta. Activa el modo junta en Ajustes.</div>`;return}
  $("view").innerHTML=`<h2>Panel del grupo</h2><div class="muted">Cargando…</div>`;
  let subs=[];try{subs=await api("rpc/junta_avisos",{method:"POST",body:{}})||[]}catch(_){}
  const con=new Set(subs.map(x=>x.device)),soc=visibles().filter(x=>!String(x.device).startsWith("pre-"));
  const lim=new Date(Date.now()-90*864e5).toISOString().slice(0,10),pas=D.salidas.filter(x=>x.fecha>=lim&&x.fecha<=hoyISO()&&x.estado!=="cancelada").map(x=>x.id);
  const sal=d=>D.asistencias.filter(a=>a.device===d&&a.estado==="voy"&&pas.includes(a.salida_id)).length;
  const dias=v=>v?Math.floor((Date.now()-new Date(v))/864e5):null;
  const fila=x=>{const d=dias(x.visto);return {x,d,av:con.has(x.device),n:sal(x.device)}};
  const L=soc.map(fila).sort((a,b)=>(b.d??9999)-(a.d??9999));
  const nAv=L.filter(r=>r.av).length,act=L.filter(r=>r.d!==null&&r.d<=30).length;
  const tx=d=>d===null?"sin datos":d===0?"hoy":d===1?"ayer":"hace "+d+" días";
  $("view").innerHTML=`<h2>Panel del grupo</h2><div class="kpis"><div><b>${soc.length}</b><span>socias en la app</span></div><div><b>${nAv}</b><span>con avisos</span></div><div><b>${act}</b><span>activos 30 días</span></div><div><b>${pas.length}</b><span>salidas 90 días</span></div></div>
  ${L.length-nAv?`<div class="card" style="background:#fff4d6"><b>${L.length-nAv} socias no reciben avisos.</b><div class="muted">Mándales el vídeo o la guía y que entren en ⚙ → Instrucciones y prueba.</div></div>`:""}
  <div class="card"><h3 style="margin-bottom:6px">Socias</h3><div class="muted" style="margin-bottom:6px">Primero las que llevan más tiempo sin abrir la app. 🔔 = recibe avisos.</div>${L.map(r=>`<div class="jrow"><span class="grow"><b>${esc(r.x.nombre)}</b><div class="muted">Última vez: ${tx(r.d)} · ${r.n} salida${r.n===1?"":"s"} en 90 días</div></span><span title="${r.av?"Recibe avisos":"Sin avisos"}" style="font-size:20px">${r.av?"🔔":"🔕"}</span></div>`).join("")}</div>
  <p class="muted">La «última vez» se registra desde el 14 de diciembre de 2026. Las que salen «sin datos» no han abierto la app desde entonces.</p><div id="espacio"></div>`;pintaEspacio($("espacio"))}

/* ---------- documentos del club (actas, estatutos, normas) ---------- */
const TIPOSDOC=["Acta","Estatutos","Normas","Seguro de RC","Otro"];let filtroDoc="";
function vDocs(){const ds=(D.documentos||[]).filter(d=>!filtroDoc||d.tipo===filtroDoc).sort((a,b)=>(b.fecha||b.creado||"").localeCompare(a.fecha||a.creado||""));
  $("view").innerHTML=`<h2>Documentos del club</h2><div class="chips" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">${["",...TIPOSDOC].map(t=>`<button class="btn sm ${filtroDoc===t?"p":""}" data-fdoc="${t}">${t?(t==="Acta"?"Actas":t==="Otro"?"Otros":t==="Seguro de RC"?"Seguros":t):"Todos"}</button>`).join("")}</div>${ds.map(d=>`<div class="card row"><a href="${esc(d.url)}" target="_blank" rel="noopener" class="grow" style="display:flex;gap:12px;align-items:center;text-decoration:none;color:inherit"><span style="font-size:30px">${d.tipo==="Seguro de RC"?"🛡":/\.pdf$/i.test(d.url)?"📄":"🖼"}</span><span><b>${esc(d.titulo)}</b><div class="muted">${esc(d.tipo)}${d.fecha?" · "+esc(new Date(d.fecha+"T12:00:00").toLocaleDateString("es-ES",{day:"numeric",month:"long",year:"numeric"})):""}</div></span></a>${(me.junta||me.dev)?`<button class="btn sm r" data-deldoc="${esc(d.id)}">Borrar</button>`:""}</div>`).join("")||`<div class="empty">Todavía no hay documentos.</div>`}${(me.junta||me.dev)?`<button class="btn p" data-act="nuevodoc" style="width:100%">Subir documento</button>`:`<div class="muted" style="text-align:center">Los documentos los sube la junta. Toca uno para abrirlo.</div>`}`;
  document.querySelectorAll("[data-fdoc]").forEach(b=>b.onclick=()=>{filtroDoc=b.dataset.fdoc;vDocs()});
  document.querySelectorAll("[data-deldoc]").forEach(b=>b.onclick=async()=>{if(!confirm("¿Borrar este documento?"))return;try{await del("documentos",b.dataset.deldoc);recargar("documentos")}catch(e){toast(e.message)}});
  const nb=document.querySelector('[data-act="nuevodoc"]');if(nb)nb.onclick=formDoc}
function formDoc(){$("pane").innerHTML=`<h2>Subir documento</h2><form class="f" id="fD"><label>Título<input id="dT" required maxlength="100" placeholder="Acta de la asamblea · Seguro de RC 2027…"></label><div class="two"><label>Tipo<select id="dY">${TIPOSDOC.map(t=>`<option>${t}</option>`).join("")}</select></label><label>Fecha<input type="date" id="dF" value="${hoyISO()}"></label></div><label>Archivo (PDF o foto)<input type="file" id="dA" accept="application/pdf,image/jpeg,image/png" required></label><p class="muted">Máximo 15 MB. Lo podrán abrir todas las socias.</p><div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p" id="dB">Subir</button></div></form>`;$("sheet").classList.add("on");
  $("fD").onsubmit=async e=>{e.preventDefault();const f=$("dA").files[0];if(!f)return;if(f.size>15*1048576){toast("El archivo pasa de 15 MB");return}
    $("dB").disabled=true;$("dB").textContent="Subiendo…";
    try{const ext=f.type==="application/pdf"?"pdf":f.type==="image/png"?"png":"jpg";const url=await subir("documentos",f,ext,f.type);
      avisaNuevo("documento",await ins("documentos",{titulo:$("dT").value.trim(),tipo:$("dY").value,fecha:$("dF").value||null,url,autor:me.nombre}));cerrar();recargar("documentos");toast("Documento subido")}
    catch(err){toast(err.message);$("dB").disabled=false;$("dB").textContent="Subir"}}}

/* ---------- pedidos de equipación (totalmente editables) ---------- */
const PRESETS=[["Maillot manga corta",45,"XS,S,M,L,XL,XXL,3XL"],["Maillot manga larga",55,"XS,S,M,L,XL,XXL,3XL"],["Culotte corto con tirantes",60,"XS,S,M,L,XL,XXL"],["Culotte largo invierno",75,"XS,S,M,L,XL,XXL"],["Chaleco cortavientos",40,"XS,S,M,L,XL,XXL"],["Chaqueta invierno",85,"XS,S,M,L,XL,XXL"],["Cortavientos",45,"XS,S,M,L,XL,XXL"],["Calcetines",10,"36-39,40-43,44-47"],["Manguitos",18,"S/M,L/XL"],["Perneras",22,"S/M,L/XL"],["Guantes",20,"S,M,L,XL"],["Braga de cuello",10,"Única"],["Gorra ciclista",15,"Única"],["Bidón",8,"Única"],["Camiseta de paseo",18,"S,M,L,XL,XXL"],["Sudadera",35,"S,M,L,XL,XXL"]];
const eur=n=>{const x=Math.round((+n||0)*100)/100,d=x%1?2:0;return x.toLocaleString("es-ES",{minimumFractionDigits:d,maximumFractionDigits:2})+" €"};
function vPedidos(){$("view").innerHTML=`<h2>Pedidos de equipación</h2>${D.pedidos.slice().sort((a,b)=>b.creado.localeCompare(a.creado)).map(p=>{const ls=D.pedido_lineas.filter(l=>l.pedido_id===p.id);return `<div class="item" data-go="#pedido-${esc(p.id)}"><div class="grow"><div class="t">${esc(p.titulo)}</div><div class="muted">${p.abierto?"Abierto":"Cerrado"}${p.fecha_limite?" · hasta el "+esc(fDia(p.fecha_limite)):""} · ${(p.prendas||[]).length} artículos · ${ls.reduce((n,l)=>n+(l.cantidad||1),0)} pedidos</div></div><span>›</span></div>`}).join("")||`<div class="empty">No hay pedidos.</div>`}<button class="btn p" data-act="nuevopedido" style="width:100%">Crear pedido</button>`}
function vPedido(id){const p=D.pedidos.find(x=>x.id===id);if(!p){location.hash="#pedidos";return}const ls=D.pedido_lineas.filter(l=>l.pedido_id===id),mias=ls.filter(l=>l.device===me.device);
  const precio=n=>(p.prendas||[]).find(x=>x.nombre===n)?.precio||0;
  const res={};ls.forEach(l=>{const k=[l.prenda,l.opcion,l.talla].filter(Boolean).join(" · ");res[k]=(res[k]||0)+(l.cantidad||1)});
  const porSocio={};ls.forEach(l=>{const o=porSocio[l.autor]||(porSocio[l.autor]={n:0,e:0});o.n+=l.cantidad||1;o.e+=precio(l.prenda)*(l.cantidad||1)});
  const total=mias.reduce((n,l)=>n+precio(l.prenda)*(l.cantidad||1),0),totalClub=ls.reduce((n,l)=>n+precio(l.prenda)*(l.cantidad||1),0);
  const gestiona=puedo(p);
  $("view").innerHTML=`<h2>${esc(p.titulo)}</h2>${p.descripcion?`<p style="white-space:pre-wrap">${esc(p.descripcion)}</p>`:""}${p.fecha_limite?`<div class="muted" style="margin-bottom:8px">Fecha límite: ${esc(fDia(p.fecha_limite))}</div>`:""}
  <div class="card"><h3>Artículos</h3><table class="tbl">${(p.prendas||[]).map(x=>`<tr><td style="width:64px">${x.foto?`<button data-src="${esc(x.foto)}" aria-label="Ver foto de ${esc(x.nombre)}" style="padding:0;border:0;background:none;cursor:pointer"><img src="${esc(x.foto)}" alt="" style="width:56px;height:56px;border-radius:10px;object-fit:cover;display:block"></button>`:""}</td><td><b>${esc(x.nombre)}</b>${x.opciones?.length?`<div class="muted">${esc(x.opciones.join(", "))}</div>`:""}${x.nota?`<div class="muted">${esc(x.nota)}</div>`:""}</td><td class="muted">${esc((x.tallas||[]).join(", "))}</td><td style="text-align:right;white-space:nowrap">${x.precio?eur(x.precio):""}</td></tr>`).join("")}</table></div>
  ${p.abierto?`<div class="card"><h3>Añadir a mi pedido</h3><form class="f" id="fL" style="margin-top:8px"><label>Artículo<select id="lP">${(p.prendas||[]).map(x=>`<option>${esc(x.nombre)}</option>`).join("")}</select></label><div class="two"><label>Talla<select id="lT"></select></label><label>Cantidad<input id="lC" type="number" min="1" value="1"></label></div><label id="lOw">Modelo / color<select id="lO"></select></label><label>Nota (nombre en la prenda, etc.)<input id="lN" maxlength="80"></label><button class="btn p">Añadir</button></form></div>`:`<div class="aviso">Pedido cerrado.</div>`}
  <div class="card"><h3>Mi pedido${total?" · "+eur(total):""}</h3>${mias.map(l=>`<div class="row sp cm"><span>${esc(l.prenda)}${l.opcion?" · "+esc(l.opcion):""} · ${esc(l.talla||"")} × ${l.cantidad}${l.nota?` <span class="muted">(${esc(l.nota)})</span>`:""}</span>${p.abierto?`<button class="btn sm r" data-dell="${esc(l.id)}">Quitar</button>`:""}</div>`).join("")||`<div class="muted">Nada todavía.</div>`}</div>
  ${gestiona?`<div class="card"><h3>Resumen para el proveedor · ${ls.reduce((n,l)=>n+(l.cantidad||1),0)} uds · ${eur(totalClub)}</h3><table class="tbl">${Object.entries(res).sort().map(([k,n])=>`<tr><td>${esc(k)}</td><td style="text-align:right">${n}</td></tr>`).join("")}</table>
   <h3 style="margin-top:12px">Por socia (para cobrar)</h3><table class="tbl">${Object.entries(porSocio).sort().map(([k,o])=>`<tr><td>${esc(k)}</td><td>${o.n} uds</td><td style="text-align:right">${eur(o.e)}</td></tr>`).join("")}</table>
   <div class="btns" style="margin-top:10px"><button class="btn sm" data-copiaped="${esc(p.id)}">Copiar resumen</button><button class="btn sm" data-act="editpedido">Editar artículos y precios</button><button class="btn sm" data-ped="${esc(p.id)}">${p.abierto?"Cerrar pedido":"Reabrir pedido"}</button><button class="btn sm r" data-delped="${esc(p.id)}">Borrar</button></div></div>`:""}`;
  $("view").dataset.pid=p.id;
  const fill=()=>{const pr=(p.prendas||[]).find(x=>x.nombre===$("lP").value);$("lT").innerHTML=(pr?.tallas?.length?pr.tallas:["Única"]).map(t=>`<option>${esc(t)}</option>`).join("");$("lO").innerHTML=(pr?.opciones||[]).map(t=>`<option>${esc(t)}</option>`).join("");$("lOw").hidden=!(pr?.opciones||[]).length};
  if($("fL")){fill();$("lP").onchange=fill;$("fL").onsubmit=async e=>{e.preventDefault();try{await ins("pedido_lineas",{pedido_id:id,prenda:$("lP").value,talla:$("lT").value,opcion:$("lOw").hidden?null:$("lO").value,nota:$("lN").value.trim()||null,cantidad:+$("lC").value||1,autor:me.nombre});recargar("pedido_lineas");toast("Añadido a tu pedido")}catch(err){toast(err.message)}}}}
function filaPrenda(x={}){return `<div class="card" style="padding:10px;margin-bottom:8px" data-fila><input type="hidden" data-k="foto" value="${esc(x.foto||"")}"><div class="row"><label style="width:56px;height:56px;border-radius:10px;background:#f0f2ec;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer;flex:none" aria-label="Foto del artículo">${x.foto?`<img src="${esc(x.foto)}" alt="" style="width:100%;height:100%;object-fit:cover">`:`<span style="font-size:12px;color:var(--mute);text-align:center">+ foto</span>`}<input type="file" accept="image/*" hidden data-fotoprenda></label><input class="grow" data-k="nombre" placeholder="Artículo" value="${esc(x.nombre||"")}" style="padding:10px;border:1px solid var(--line);border-radius:10px;font-size:16px"><input data-k="precio" type="number" step="0.01" placeholder="€" value="${esc(x.precio??"")}" style="width:80px;padding:10px;border:1px solid var(--line);border-radius:10px;font-size:16px"><button type="button" class="btn sm r" data-quita aria-label="Quitar artículo">×</button></div>
 <input data-k="tallas" placeholder="Tallas separadas por comas" value="${esc((x.tallas||[]).join(","))}" style="width:100%;margin-top:6px;padding:10px;border:1px solid var(--line);border-radius:10px;font-size:16px">
 <input data-k="opciones" placeholder="Modelos o colores (opcional), separados por comas" value="${esc((x.opciones||[]).join(","))}" style="width:100%;margin-top:6px;padding:10px;border:1px solid var(--line);border-radius:10px;font-size:16px">
 <input data-k="nota" placeholder="Nota (tejido, fecha de entrega…)" value="${esc(x.nota||"")}" style="width:100%;margin-top:6px;padding:10px;border:1px solid var(--line);border-radius:10px;font-size:16px"></div>`}
function formPedido(p){
  $("pane").innerHTML=`<h2>${p?"Editar pedido":"Nuevo pedido"}</h2><form class="f" id="fP"><label>Título<input id="pT" required maxlength="80" value="${esc(p?.titulo||"")}" placeholder="Equipación 2027"></label><label>Descripción<textarea id="pD" maxlength="800" placeholder="Forma de pago, proveedor, cuándo llega…">${esc(p?.descripcion||"")}</textarea></label><label>Fecha límite<input type="date" id="pF" value="${esc(p?.fecha_limite||"")}"></label>
  <div class="lbl" style="margin:4px 0">Artículos</div><div id="filas">${(p?.prendas||[]).map(filaPrenda).join("")}</div>
  <button type="button" class="btn" id="pAdd">+ Añadir artículo en blanco</button>
  <div class="lbl" style="margin:4px 0">Añadir rápido</div><div class="chips" style="flex-wrap:wrap">${PRESETS.map((x,i)=>`<button type="button" class="chip" data-pre="${i}">+ ${esc(x[0])}</button>`).join("")}</div>
  <div class="muted">Los precios y tallas de «añadir rápido» son orientativos: cámbialos por los del proveedor.</div>
  <div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">${p?"Guardar cambios":"Crear pedido"}</button></div></form>`;$("sheet").classList.add("on");
  if(!p)$("filas").innerHTML=PRESETS.slice(0,3).map(x=>filaPrenda({nombre:x[0],precio:x[1],tallas:x[2].split(",")})).join("");
  $("filas").onchange=async e=>{if(!("fotoprenda" in e.target.dataset))return;const f=e.target.files[0];if(!f)return;const fila=e.target.closest("[data-fila]");toast("Subiendo foto…");try{const url=await subir("fotos",await reducir(f,1000,.82),"jpg","image/jpeg");fila.querySelector('[data-k="foto"]').value=url;e.target.parentElement.querySelector("span,img")?.remove();e.target.parentElement.insertAdjacentHTML("afterbegin",`<img src="${esc(url)}" alt="" style="width:100%;height:100%;object-fit:cover">`);toast("Foto lista")}catch(err){toast(err.message)}};
  $("pAdd").onclick=()=>$("filas").insertAdjacentHTML("beforeend",filaPrenda());
  $("fP").onclick=e=>{const q=e.target.closest("[data-quita]");if(q){q.closest("[data-fila]").remove();return}const pr=e.target.closest("[data-pre]");if(pr){const x=PRESETS[+pr.dataset.pre];$("filas").insertAdjacentHTML("beforeend",filaPrenda({nombre:x[0],precio:x[1],tallas:x[2].split(",")}));toast(x[0]+" añadido")}};
  $("fP").onsubmit=async e=>{e.preventDefault();const lst=t=>t.split(",").map(x=>x.trim()).filter(Boolean);
    const prendas=[...$("filas").querySelectorAll("[data-fila]")].map(f=>{const v=k=>f.querySelector(`[data-k="${k}"]`).value.trim();return{nombre:v("nombre"),precio:v("precio")===""?null:+v("precio"),tallas:lst(v("tallas")),opciones:lst(v("opciones")),nota:v("nota")||null,foto:v("foto")||null}}).filter(x=>x.nombre);
    if(!prendas.length){toast("Añade al menos un artículo");return}
    const row={titulo:$("pT").value.trim(),descripcion:$("pD").value.trim()||null,fecha_limite:$("pF").value||null,prendas};
    try{if(p)await upd("pedidos",p.id,row);else{const [n]=avisaNuevo("pedido",await ins("pedidos",{...row,autor:me.nombre}));cerrar();await recargar("pedidos");location.hash="#pedido-"+n.id;return}cerrar();recargar("pedidos");toast("Pedido guardado")}catch(err){toast(err.message)}};
}

/* ---------- socios ---------- */
function vSocias(){const yo=D.socios.find(s=>s.device===me.device);
  $("view").innerHTML=`<h2>Socias</h2><div class="card"><h3>Mi ficha</h3><form class="f" id="fS" style="margin-top:8px"><div class="row" style="align-items:center;gap:10px"><span id="sPrev">${yo?.foto?`<img src="${esc(yo.foto)}" alt="" style="width:64px;height:64px;border-radius:32px;object-fit:cover">`:""}</span><label class="btn sm" style="display:flex;align-items:center">${yo?.foto?"Cambiar foto":"Poner foto"}<input type="file" accept="image/*" hidden id="sFo"></label>${yo?.foto?`<button type="button" class="btn sm r" id="sQf">Quitar foto</button>`:""}</div><div class="muted" style="font-size:13px;margin-top:4px">📸 Pon una foto <b>tuya</b>: es la que verán todas al lado de tu nombre cuando te apuntes a una salida.</div><label>Nombre<input id="sNo" required maxlength="40" value="${esc(yo?.nombre||me.nombre)}"></label><label>Mis bicis<input id="sBi" maxlength="100" value="${esc(yo?.bicis||"")}" placeholder="Orbea Orca, Specialized Levo…"></label><input type="hidden" id="sMo" value="Carretera"><label>Sobre mí<input id="sBo" maxlength="140" value="${esc(yo?.bio||"")}"></label><div class="muted">No pongas datos de salud ni teléfono: esto lo ve todo el club.</div><button class="btn p">Guardar ficha</button></form></div>
  ${visibles().filter(s=>s.device!==me.device&&!s.device.startsWith("pre-")).sort((a,b)=>a.nombre.localeCompare(b.nombre)).map(s=>`<div class="card row">${s.foto?`<img src="${esc(s.foto)}" alt="" style="width:52px;height:52px;border-radius:26px;object-fit:cover">`:`<div style="width:52px;height:52px;border-radius:26px;background:#eaf4df;display:flex;align-items:center;justify-content:center;font-weight:700">${esc(s.nombre[0]||"?")}</div>`}<div class="grow"><b>${esc(s.nombre)}</b><div class="muted">${esc([s.bicis].filter(Boolean).join(" · "))}</div>${s.bio?`<div style="font-size:14px">${esc(s.bio)}</div>`:""}</div></div>`).join("")}`;
  let foto=yo?.foto||null;
  $("sFo").onchange=async e=>{const f=e.target.files[0];if(!f)return;const prev=URL.createObjectURL(f);
    if(!confirmar(`Esta foto saldrá al lado de «${$("sNo").value.trim()||me.nombre}» en todas las salidas a las que te apuntes.\n\n¿Es una foto tuya?`)){e.target.value="";return}
    try{foto=await subir("fotos",await reducir(f,600,.8),"jpg","image/jpeg");$("sPrev").innerHTML=`<img src="${prev}" alt="" style="width:64px;height:64px;border-radius:32px;object-fit:cover">`;toast("Foto lista, pulsa Guardar")}catch(err){toast(err.message)}};
  if($("sQf"))$("sQf").onclick=()=>{foto=null;$("sPrev").innerHTML="";$("sQf").remove();toast("Foto quitada, pulsa Guardar")};
  $("fS").onsubmit=async e=>{e.preventDefault();const n=$("sNo").value.trim();try{await api("socios",{method:"POST",body:{device:me.device,nombre:n,foto,bicis:$("sBi").value.trim()||null,modalidad:enSombra(yo)?"sombra":($("sMo").value||null),bio:$("sBo").value.trim()||null},prefer:"resolution=merge-duplicates,return=representation"});me.nombre=n;LS("ccmm-nombre",n);recargar("socios");toast("Ficha guardada")}catch(err){toast(err.message)}}}

/* ---------- ajustes ---------- */
function vAjustes(){$("view").innerHTML=`<h2>Ajustes</h2><div class="card f"><label>Tu nombre<input id="aN" value="${esc(me.nombre)}" maxlength="40"></label><button class="btn p" data-act="guardanombre">Guardar nombre</button></div>
  <div class="card"><h3>Tamaño de letra</h3><p class="muted">Agranda todo el texto de la app en este móvil.</p><div class="btns"><button class="btn ${LS("ccmm-grande")?"":"p"}" data-letra="">Normal</button><button class="btn ${LS("ccmm-grande")?"p":""}" data-letra="1">Grande</button></div></div>
  <div class="card"><h3>Avisos al móvil</h3><p class="muted">${LS("ccmm-push")?"Activados en este móvil.":"No activados en este móvil."}</p><a class="btn" href="#avisosapp" style="display:flex;align-items:center;justify-content:center;text-decoration:none">Instrucciones y prueba</a></div>
  <div class="card"><b>Aquí todas podéis modificarlo todo</b><p class="muted" style="margin:4px 0 0">Cualquiera puede editar o borrar lo que ha puesto otra. Cuidado al borrar: no se puede recuperar.</p></div>
  <div class="card"><h3>Compartir la app</h3><button class="btn" data-act="invitar" style="width:100%">Invitar por WhatsApp</button></div>
  <button class="btn r" data-act="salir" style="width:100%">Cerrar sesión en este móvil</button>
  ${me.dev?`<a href="#dev" class="devon">🔓 Modo desarrollador ACTIVO · entrar</a>`:`<a href="#dev" class="muted" style="display:block;text-align:center;margin-top:22px;font-size:13px">🔒 Modo desarrollador</a>`}`}

/* ---------- desarrollador (solo con el código de desarrollador) ---------- */
const devApi=(fn,body={})=>fetch(CFG.url+"/rest/v1/rpc/"+fn,{method:"POST",headers:H({"x-dev":me.dev||""}),body:JSON.stringify(body)}).then(async r=>{if(!r.ok){let t="";try{t=(await r.json()).message}catch(_){}throw new Error(t||"Error "+r.status)}const x=await r.text();return x?JSON.parse(x):null});
const MESES=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const fCum=d=>{const[m,dd]=d.split("-").map(Number);return dd+" de "+MESES[m-1]};
const aDia=t=>{const m=(t||"").trim().match(/^(\d{1,2})\/(\d{1,2})$/);if(!m)return null;const d=+m[1],mm=+m[2];if(mm<1||mm>12||d<1||d>[31,29,31,30,31,30,31,31,30,31,30,31][mm-1])return null;return String(mm).padStart(2,"0")+"-"+String(d).padStart(2,"0")};
async function vDev(){setTimeout(async()=>{let L=[];try{L=await devApi("dev_con_tel")||[]}catch(_){}const st=new Set(L.map(x=>typeof x==="string"?x:x.dev_con_tel||x));document.querySelectorAll("[data-telchk]").forEach(e=>{const ok=st.has(e.dataset.telchk);e.innerHTML=ok?'<b style="color:#2e7d32">📱 vinculado</b>':'<b style="color:#b35c00">⏳ pendiente</b>'})},60);
  if(!me.dev){$("view").innerHTML=`<h2>Desarrollador</h2><div class="card f"><input id="dC" type="password" placeholder="Código" autocomplete="off"><button class="btn p" id="dOk">Entrar</button><p class="err" id="dErr"></p></div>`;
    $("dOk").onclick=async()=>{me.dev=$("dC").value.trim();try{await devApi("dev_cumples");LS("ccmm-dev",me.dev);$("devTag").hidden=false;toast("Modo desarrollador activado");vDev()}catch(_){me.dev=null;$("dErr").textContent="Código incorrecto."}};return}
  let xs=[];try{xs=(await devApi("dev_cumples"))||[]}catch(e){me.dev=null;LS("ccmm-dev",null);vDev();return}
  xs.sort((a,b)=>a.dia.localeCompare(b.dia)||a.nombre.localeCompare(b.nombre));
   setTimeout(()=>{const b=$("dSombra");if(b)b.onclick=async()=>{const yo=D.socios.find(s=>s.device===me.device),ya=enSombra(yo);try{await api("socios",{method:"POST",body:{device:me.device,nombre:yo?.nombre||me.nombre,modalidad:ya?"Carretera":"sombra"},prefer:"resolution=merge-duplicates,return=representation"});await recargar("socios");toast(ya?"Vuelves a ser visible":"Estás en la sombra 👻");vDev()}catch(err){toast(err.message)}}},0);
  const yoS=D.socios.find(s=>s.device===me.device);
   $("view").innerHTML=`<h2>Desarrollador</h2><div id="espacio"></div><div class="card"><h3>👻 En la sombra</h3><p class="muted">${enSombra(yoS)?"Estás oculto: no sales en la lista de socias, ni en los contactos de «Salgo sola», ni en los recuentos. Sigues pudiendo editarlo todo.":"Ahora sales como una socia más. Si te ocultas, las demás no te verán en las listas, pero podrás seguir editándolo todo."}</p><button class="btn ${enSombra(yoS)?"":"p"}" id="dSombra" style="width:100%">${enSombra(yoS)?"Volver a ser visible":"Ocultarme"}</button></div><h2>Cumpleaños</h2>
  <div class="card f"><h3 id="dTit">Añadir cumpleaños</h3><input id="dNo" maxlength="40" placeholder="Nombre (como entra en la app)"><div class="two"><label>Día<select id="dD"><option value="">—</option>${[...Array(31)].map((_,i)=>`<option value="${i+1}">${i+1}</option>`).join("")}</select></label><label>Mes<select id="dM"><option value="">—</option>${MESES.map((m,i)=>`<option value="${i+1}">${m}</option>`).join("")}</select></label></div><input type="hidden" id="dAn"><button class="btn p" id="dGu">Guardar</button><p class="err" id="dErr"></p>
  <p class="muted" style="margin:0">Nadie del club ve estas fechas. La víspera a las 20:00 llega «Mañana es el cumpleaños de…» a todas menos a ella, y el día a las 7:00 «Hoy es el cumpleaños de…», también a todas menos a ella. Para que a ella no le llegue ninguno, el nombre tiene que coincidir con el que usa en la app.</p></div>
  <div class="card">${xs.length?xs.map(x=>`<div class="row sp cm"><span><b>${esc(x.nombre)}</b> <span class="muted">${fCum(x.dia)}</span></span><span><button class="btn sm" data-ded="${esc(x.nombre)}" data-dia="${esc(x.dia)}">Editar</button> <button class="btn sm r" data-dbo="${esc(x.nombre)}">Borrar</button></span></div>`).join(""):'<p class="muted">Todavía no hay cumpleaños.</p>'}</div>
  ${(()=>{const norm=x=>String(x||"").trim().toLowerCase();const conC=new Set(xs.map(x=>norm(x.nombre)));const reales=D.socios.filter(s=>!String(s.device).startsWith("pre-"));const cuenta={};reales.forEach(s=>{const n=norm(s.nombre);cuenta[n]=(cuenta[n]||0)+1});
    const ss=reales.slice().sort((a,b)=>a.nombre.localeCompare(b.nombre));const vistos=new Set(ss.map(s=>norm(s.nombre)));
    const ultima=dv=>{const f=[...D.asistencias.filter(a=>a.device===dv).map(a=>a.creado||""),...D.comentarios.filter(c=>c.device===dv).map(c=>c.creado||"")].filter(Boolean).sort().pop();return f?String(f).slice(0,10):""};
    return `<h3 style="margin:18px 0 6px">Socias en la app (${ss.length})</h3><div class="card">${ss.length?ss.map(s=>{const rep=cuenta[norm(s.nombre)]>1,u=ultima(s.device),yo=s.device===me.device;return `<div class="row sp cm" style="align-items:center"><span><b>${esc(s.nombre)}</b>${yo?' <span class="muted">(tú, este móvil)</span>':""}${enSombra(s)?' <span class="muted">👻 en la sombra</span>':""}${rep?' <span style="color:#c62828;font-size:12px;font-weight:700">⚠ repetido</span>':""}<br><span class="muted" style="font-size:12px"><span data-telchk="${esc(s.device)}">…</span>${s.creado?" · alta "+esc(String(s.creado).slice(0,10)):""}${u?" · última actividad "+esc(u):""}</span></span><span style="display:flex;gap:6px">${conC.has(norm(s.nombre))?'<span class="muted" style="font-size:12px">🎂 ✓</span>':`<button class="btn sm" data-dnu="${esc(s.nombre)}">+ 🎂</button>`}<button class="btn sm" data-dren="${esc(s.device)}" data-dbn="${esc(s.nombre)}" aria-label="Cambiar nombre">✏️</button>${yo?"":`<button class="btn sm r" data-dbs="${esc(s.device)}" data-dbn="${esc(s.nombre)}">🗑</button>`}</span></div>`}).join(""):'<p class="muted">Nadie todavía.</p>'}</div>
    <p class="muted">⚠ «Repetido» quiere decir que hay dos fichas con el mismo nombre: puede ser la misma persona en dos móviles o dos personas distintas que se llaman igual. Borra la que no tenga actividad. Si borras la ficha de un móvil que se sigue usando, vuelve a aparecer la próxima vez que esa persona abra la app.</p>
    ${xs.filter(x=>!vistos.has(norm(x.nombre))).length?`<div class="card"><b>Cumpleaños sin socia en la app</b><div class="muted" style="margin-top:4px">${xs.filter(x=>!vistos.has(norm(x.nombre))).map(x=>esc(x.nombre)).join(", ")}</div></div>`:""}`})()}
  <h3 style="margin:18px 0 6px">🎯 Reto del mes</h3><div class="card f"><div class="two"><label>Mes<input type="month" id="rtM" value="${mesAct()}"></label><label>Objetivo (km entre todas)<input id="rtO" type="number" inputmode="numeric" value="${D.retos.find(r=>r.mes===mesAct())?.objetivo||""}" placeholder="2000"></label></div><label>Texto (opcional)<input id="rtT" maxlength="80" placeholder="2.000 km entre todas antes de Reyes"></label><button class="btn p" id="rtG">Guardar reto</button></div>
  <button class="btn" id="dSal" style="width:100%">Salir del modo desarrollador</button>`;
  $("view").querySelectorAll("[data-dren]").forEach(b=>b.onclick=async()=>{const n=window.prompt("Nombre que debe tener en la app:",b.dataset.dbn);if(n===null||!n.trim()||n.trim()===b.dataset.dbn)return;
    try{await devApi("dev_renombrar_socio",{p_device:b.dataset.dren,p_nombre:n.trim()});if(b.dataset.dren===me.device){me.nombre=n.trim();LS("ccmm-nombre",me.nombre)}toast("Nombre cambiado a «"+n.trim()+"»");await recargar("socios","asistencias")}catch(e){toast(/function|schema|404|Could not find/i.test(e.message)?"Falta activar el cambio de nombre en Supabase: díselo a Claude.":e.message)}});
  $("view").querySelectorAll("[data-dbs]").forEach(b=>b.onclick=async()=>{if(!confirmar("¿Borrar la ficha de «"+b.dataset.dbn+"» (móvil "+b.dataset.dbs.slice(-5)+")?"))return;try{await devApi("dev_borrar_socio",{p_device:b.dataset.dbs});toast("Ficha borrada");await recargar("socios")}catch(e){toast(/function|schema|404|Could not find/i.test(e.message)?"Falta activar el borrado en Supabase: díselo a Claude.":e.message)}});
  $("view").querySelectorAll("[data-dnu]").forEach(b=>b.onclick=()=>{$("dTit").textContent="Añadir cumpleaños";$("dNo").value=b.dataset.dnu;$("dAn").value="";$("dD").focus();window.scrollTo(0,0)});
  $("dGu").onclick=async()=>{const n=$("dNo").value.trim(),d=aDia($("dD").value+"/"+$("dM").value);if(!n||!d){$("dErr").textContent="Pon el nombre, el día y el mes.";return}
    try{await devApi("dev_guardar_cumple",{p_nombre:n,p_dia:d,p_antes:$("dAn").value||null});toast("Cumpleaños guardado");await cargarCumplesHoy();vDev()}catch(e){$("dErr").textContent=e.message}};
  $("view").querySelectorAll("[data-ded]").forEach(b=>b.onclick=()=>{$("dTit").textContent="Editar cumpleaños";$("dNo").value=b.dataset.ded;$("dAn").value=b.dataset.ded;const[m,d]=b.dataset.dia.split("-");$("dD").value=String(+d);$("dM").value=String(+m);window.scrollTo(0,0)});
  $("view").querySelectorAll("[data-dbo]").forEach(b=>b.onclick=async()=>{if(!confirmar("¿Borrar el cumpleaños de "+b.dataset.dbo+"?"))return;try{await devApi("dev_borrar_cumple",{p_nombre:b.dataset.dbo});toast("Borrado");await cargarCumplesHoy();vDev()}catch(e){toast(e.message)}});
  $("rtG").onclick=async()=>{const m=$("rtM").value,o=+$("rtO").value;if(!m||!o){toast("Pon el mes y el objetivo");return}
    try{const r=await fetch(CFG.url+"/rest/v1/retos",{method:"POST",headers:H({"x-dev":me.dev||"",Prefer:"resolution=merge-duplicates,return=representation"}),body:JSON.stringify({mes:m,objetivo:o,texto:$("rtT").value.trim()||null})});if(!r.ok)throw new Error((await r.json()).message);toast("Reto guardado");await recargar("retos")}catch(e){toast(e.message)}};
  pintaEspacio($("espacio"));
  $("dSal").onclick=()=>{me.dev=null;LS("ccmm-dev",null);$("devTag").hidden=true;toast("Has salido del modo desarrollador");location.hash="#ajustes"};
}

/* ---------- acciones ---------- */
const cerrar=()=>$("sheet").classList.remove("on");
document.addEventListener("submit",e=>{const f=e.target;if(!f.closest("#pane"))return;if(f.dataset.env&&Date.now()-f.dataset.env<2000){e.preventDefault();e.stopImmediatePropagation();return}f.dataset.env=Date.now()},true);
const confirmar=t=>window.confirm?window.confirm(t):true;
function formCancelar(sid){const s=D.salidas.find(x=>x.id===sid);if(!s)return;const M=["🌧 Lluvia","💨 Viento","🥶 Frío o hielo","👥 Pocas apuntadas","🚧 Carretera cortada","🙋 La organizadora no puede"];
  $("pane").innerHTML=`<h2>Cancelar «${esc(s.titulo)}»</h2><p class="muted" style="margin-top:0">Se avisará a todo el club. Di por qué, así nadie se queda con la duda.</p><form class="f" id="fCa"><div class="motivos">${M.map(m=>`<button type="button" class="chip" data-m="${esc(m)}">${esc(m)}</button>`).join("")}</div><label>Motivo<textarea id="caM" maxlength="160" placeholder="Ej.: rachas de 90 km/h en Ragudo"></textarea></label><div class="btns"><button type="button" class="btn" data-close>Volver</button><button class="btn r">Cancelar salida</button></div></form>`;$("sheet").classList.add("on");
  $("pane").querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{const t=$("caM");t.value=t.value&&!M.some(m=>t.value===m)?t.value:b.dataset.m;$("pane").querySelectorAll("[data-m]").forEach(x=>x.classList.toggle("on",x===b))});
  $("fCa").onsubmit=async e=>{e.preventDefault();const m=$("caM").value.trim()||null;try{await upd("salidas",sid,{estado:"cancelada",motivo_cancel:m});cerrar();avisar("cancelada",sid);recargar("salidas");toast("Salida cancelada y aviso enviado")}catch(err){toast(err.message)}}}
function irEnCoche(sid){const s=D.salidas.find(x=>x.id===sid);if(!s||s.estado==="cancelada")return;const cur=D.asistencias.find(a=>a.id===sid+":"+me.device)||{};
  $("pane").innerHTML=`<h2>🚗 Voy en coche</h2><p class="muted" style="margin-top:0">«${esc(s.titulo)}» · ${esc(fDia(s.fecha))}. ¿Cuántas plazas libres llevas para las compañeras?</p><div class="plazas">${[0,1,2,3,4,5,6].map(n=>`<button type="button" class="chip${(cur.coche?cur.plazas_coche||0:3)===n?" on":""}" data-pl="${n}">${n===0?"Voy lleno":n}</button>`).join("")}</div><div class="btns">${cur.coche?`<button type="button" class="btn" id="cSin">Ya no llevo coche</button>`:`<button type="button" class="btn" data-close>Volver</button>`}<button type="button" class="btn p" id="cOk">Guardar</button></div>`;$("sheet").classList.add("on");
  let n=cur.coche?cur.plazas_coche||0:3;$("pane").querySelectorAll("[data-pl]").forEach(b=>b.onclick=()=>{n=+b.dataset.pl;$("pane").querySelectorAll("[data-pl]").forEach(x=>x.classList.toggle("on",x===b))});
  const go=async(coche)=>{try{$("cOk").disabled=true;await setAsis(sid,"voy",{coche,plazas_coche:coche?n:null});cerrar();toast(!coche?"Quitado el coche":n?`Apuntada en coche con ${n} plaza${n>1?"s":""} libre${n>1?"s":""} 🚗`:"Apuntada en coche 🚗");if(location.hash.startsWith("#salida"))route()}catch(err){$("cOk").disabled=false;toast(err.message)}};
  $("cOk").onclick=()=>go(true);if($("cSin"))$("cSin").onclick=()=>go(false)}
async function accionPendiente(){const q=new URLSearchParams(location.search),acc=q.get("acc"),sid=q.get("sid");if(!acc||!sid)return;history.replaceState(null,"",location.pathname+"#salida-"+sid);
  try{if(acc==="coche")await irEnCoche(sid);else if(acc==="voy"){await setAsis(sid,"voy");toast("¡Apuntada!")}route()}catch(err){toast(err.message)}}
async function setAsis(sid,estado,extra={}){const id=sid+":"+me.device,cur=D.asistencias.find(a=>a.id===id)||{};await ups("asistencias",{id,salida_id:sid,nombre:me.nombre,estado:estado||cur.estado,coche:cur.coche||false,plazas_coche:cur.plazas_coche||null,material:cur.material||null,...("primera" in cur?{primera:cur.primera||false}:{}),...extra});await recargar("asistencias")}
function ics(s){const d=s.fecha.replace(/-/g,""),h=(s.hora||"08:00").replace(":","")+"00",b=bar(s.almuerzo_id);
  const t=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//CC Montanejos Woman//ES","BEGIN:VEVENT","UID:"+s.id+"@ccmontanejos-mujeres","DTSTAMP:"+new Date().toISOString().replace(/[-:]/g,"").slice(0,15)+"Z","DTSTART;TZID=Europe/Madrid:"+d+"T"+h,"DURATION:PT5H","SUMMARY:🚴 "+s.titulo,"LOCATION:"+(s.punto||"Montanejos").replace(/,/g,"\\,"),"DESCRIPTION:"+((b?"Almuerzo en "+b.nombre+". ":"")+location.href.split("#")[0]+"#salida-"+s.id).replace(/,/g,"\\,"),"BEGIN:VALARM","TRIGGER:-PT12H","ACTION:DISPLAY","DESCRIPTION:Mañana salida del club","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"text/calendar"}));a.download="salida-"+s.fecha+".ics";document.body.appendChild(a);a.click();a.remove()}
function compartir(txt){if(navigator.share)navigator.share({text:txt}).catch(()=>{});else location.href="https://wa.me/?text="+encodeURIComponent(txt)}

document.addEventListener("click",async e=>{
  const go=e.target.closest("[data-go]");if(go&&!e.target.closest("button,a,input,label")){location.hash=go.dataset.go;return}
  const t=e.target.closest("button,[data-close]");if(!t)return;
  const sid=$("view").dataset.sid,s=D.salidas.find(x=>x.id===sid);
  try{
  if(t.dataset.close!==undefined)return cerrar();
  if(t.dataset.mod){filtroMod=t.dataset.mod;return vSalidas()}
  if(t.dataset.tb){tipoBar=t.dataset.tb;return vBares()}
  if(t.dataset.grupo)return avisoGrupo(t.dataset.gsal,t.dataset.grupo);
  if(t.dataset.quien!==undefined)return toast("🚴 "+t.dataset.quien);
  if(t.dataset.foto)return verFoto(t.dataset.foto);
  if(t.dataset.src){$("lbImg").src=t.dataset.src;$("lbCap").innerHTML="";return $("lb").classList.add("on")}
  if(t.dataset.asis){if(t.dataset.asis==="no"){const sx=D.salidas.find(x=>x.id===sid),wd=sx?parseD(sx.fecha).getDay():-1;(wd===0||wd===6?fornas:rajao)()}const antes=asis(sid).filter(a=>a.estado==="voy"&&a.device!==me.device).length,yaIba=asis(sid).some(a=>a.device===me.device&&a.estado==="voy");await setAsis(sid,t.dataset.asis);if(t.dataset.asis==="voy"&&!yaIba){const sx=D.salidas.find(x=>x.id===sid);if(antes+1>=10)record(antes+1);else if(pocoTiempo(sx))masVale();else if(sx?.almuerzo_id)pagaFornas()}return}
  if(t.dataset.voto){const[vid,o]=t.dataset.voto.split(":");await ups("votos",{id:vid+":"+me.device,votacion_id:vid,opcion:+o,autor:me.nombre});return recargar("votos")}
  if(t.dataset.delc){await del("comentarios",t.dataset.delc);return recargar("comentarios")}
  if(t.dataset.mm){modoMapa=t.dataset.mm;$("mmTxt").textContent="Toca en el mapa el sitio exacto.";return}
  if(t.dataset.delz){await del("zonas",t.dataset.delz);return recargar("zonas")}
  if(t.dataset.delf){await del("fuentes",t.dataset.delf);return recargar("fuentes")}
  if(t.dataset.dela){await del("avisos",t.dataset.dela);return recargar("avisos")}
  if(t.dataset.usar){formSalida(null);$("sRuta").value=t.dataset.usar;$("sRuta").onchange();return}
  if(t.dataset.editr)return formRuta(ruta(t.dataset.editr));
  if(t.dataset.fija){const f=D.fijas.find(x=>x.id===t.dataset.fija);await upd("fijas",f.id,{activa:f.activa===false});return recargar("fijas")}
  if(t.dataset.delfija){if(!confirmar("¿Borrar esta salida fija? Las salidas ya creadas se quedan."))return;await del("fijas",t.dataset.delfija);return recargar("fijas")}
  if(t.dataset.ev){const id=t.dataset.ev+":"+me.device;if(D.evento_apuntados.some(x=>x.id===id))await del("evento_apuntados",id);else await ins("evento_apuntados",{id,evento_id:t.dataset.ev,autor:me.nombre});return recargar("evento_apuntados")}
  if(t.dataset.delev){const ev=D.eventos.find(x=>x.id===t.dataset.delev),n=D.evento_apuntados.filter(x=>x.evento_id===t.dataset.delev).length;if(!confirmar(`¿Borrar «${ev?.nombre||"esta marcha"}»?${n?" Tiene "+n+" apuntada"+(n>1?"s":"")+".":""}`))return;await del("eventos",t.dataset.delev);return recargar("eventos","viajes")}
  if(t.dataset.alm)return formAlm(t.dataset.alm);
  if(t.dataset.tag)return formTag(t.dataset.tag,sid);
  if(t.dataset.delvot){if(!confirmar("¿Borrar la encuesta?"))return;await del("votaciones",t.dataset.delvot);return recargar("votaciones")}
  if(t.dataset.listabar)return formLista(t.dataset.listabar);
  if(t.dataset.copialista){const lid=t.dataset.copialista,l=D.listas.find(x=>x.id===lid)||{fecha:D.salidas.find(x=>"sal-"+x.id===lid)?.fecha};const b=bar(l.bar_id||D.salidas.find(x=>"sal-"+x.id===lid)?.almuerzo_id);navigator.clipboard?.writeText(textoLista(l,b,D.lista_apuntados.filter(a=>a.lista_id===lid))).then(()=>toast("Lista copiada"));return}
  if(t.dataset.cierra){const l=D.listas.find(x=>x.id===t.dataset.cierra);await upd("listas",l.id,{cerrada:!l.cerrada});return recargar("listas")}
  if(t.dataset.dellista){if(!confirmar("¿Borrar la lista?"))return;await del("listas",t.dataset.dellista);location.hash="#bares";return recargar("listas")}
  if(t.dataset.dell){await del("pedido_lineas",t.dataset.dell);return recargar("pedido_lineas")}
  if(t.dataset.delped){if(!confirmar("¿Borrar el pedido y todo lo pedido?"))return;await del("pedidos",t.dataset.delped);location.hash="#pedidos";return recargar("pedidos")}
  if(t.dataset.copiaped){const p=D.pedidos.find(x=>x.id===t.dataset.copiaped),ls=D.pedido_lineas.filter(l=>l.pedido_id===p.id);const res={};ls.forEach(l=>{const k=[l.prenda,l.opcion,l.talla].filter(Boolean).join(" · ");res[k]=(res[k]||0)+(l.cantidad||1)});navigator.clipboard?.writeText(p.titulo+"\n"+Object.entries(res).sort().map(([k,n])=>n+" × "+k).join("\n")+"\n\nPor socia:\n"+ls.map(l=>"· "+l.autor+": "+[l.prenda,l.opcion,l.talla].filter(Boolean).join(" ")+" ×"+(l.cantidad||1)+(l.nota?" ("+l.nota+")":"")).join("\n")).then(()=>toast("Resumen copiado"));return}
  if(t.dataset.ped){const p=D.pedidos.find(x=>x.id===t.dataset.ped);await upd("pedidos",p.id,{abierto:!p.abierto});return recargar("pedidos")}
  const a=t.dataset.act;if(!a)return;
  ({volver:()=>atras(),yo:async()=>{if(!mapa)return;toast("Buscando tu ubicación…");try{const[la,lo]=await posicion();if(mapa){mapa.setView([la,lo],15);L.circleMarker([la,lo],{radius:8,color:"#fff",weight:3,fillColor:"#1e6fd9",fillOpacity:1}).addTo(mapa)}}catch(err){toast(err.message)}},rapida:()=>formRapida(),sos:()=>vSOS(),aqui:()=>marcarAqui(),nueva:()=>formSalida(null),editar:()=>formSalida(s),nuevobar:()=>formBar(null),editbar:()=>formBar(bar($("view").dataset.bid)),nuevaruta:()=>formRuta(null),nuevafija:formFija,nuevoevento:formEvento,nuevopedido:()=>formPedido(null),editpedido:()=>formPedido(D.pedidos.find(x=>x.id===$("view").dataset.pid)),nuevalista:()=>formLista(null),resumen:()=>formResumen(s),waresumen:()=>compartir(textoResumen(s)),nuevaencuesta:formEncuesta,
   async delbar(){if(!confirmar("¿Borrar este sitio y sus reseñas?"))return;await del("bares",$("view").dataset.bid);location.hash="#bares";recargar("bares")},
   cancelar(){formCancelar(sid)},
   async reactivar(){await upd("salidas",sid,{estado:"activa",motivo_cancel:null});avisar("cambio",sid);recargar("salidas")},
   async borrar(){if(!confirmar("¿Borrar la salida para siempre?"))return;const conGente=asis(sid).some(a=>a.estado==="voy"&&a.device!==me.device);await del("salidas",sid);location.hash="#salidas";recargar("salidas");if(conGente)noAprueba()},
   async coche(){const cur=D.asistencias.find(x=>x.id===sid+":"+me.device);const n=window.prompt?prompt("¿Cuántas plazas libres llevas? (0 = no llevo coche)",cur?.plazas_coche||3):"3";if(n===null)return;await setAsis(sid,null,{coche:+n>0,plazas_coche:+n||null})},
   async material(){$("pane").innerHTML=`<h2>¿Qué material llevas?</h2><div class="btns">${MATERIAL.map(m=>`<button class="btn" data-mat="${m}">${m}</button>`).join("")}</div><div class="btns" style="margin-top:10px"><button class="btn" data-mat="">Nada</button><button class="btn" data-close>Cerrar</button></div>`;$("sheet").classList.add("on")},
   ics:()=>ics(s),
   wa(){const b=bar(s.almuerzo_id);compartir(`🚴 ${s.titulo}\n📅 ${fDia(s.fecha)} a las ${s.hora||""}\n📍 ${s.punto||"Montanejos"}${s.km?"\n📏 "+s.km+" km"+(s.desnivel?" · "+s.desnivel+" m+":""):""}${b?"\n🥖 Almuerzo en "+b.nombre:""}\n👉 Apúntate: ${location.href.split("#")[0]}#salida-${s.id}`)},
   async push(){try{await activarPush();toast("Avisos activados");vAvisosApp()}catch(err){$("pErr").textContent=err.message}},
   async probar(){const out=$("pErr");out.textContent="Comprobando…";const L=[];const ok=(b,t)=>L.push((b?"✅ ":"❌ ")+t);
     const pl=plataforma();const inst=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
     ok(inst||!pl.ios,"App abierta desde el icono"+(pl.ios&&!inst?" (en iPhone es obligatorio)":""));
     const soporta="serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;ok(soporta,"El navegador admite avisos");
     if(soporta){ok(Notification.permission==="granted","Permiso de avisos: "+Notification.permission);
       try{const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,r)=>setTimeout(()=>r(new Error("tarda")),6000))]);ok(true,"Servicio de avisos instalado");
         let sub=await reg.pushManager.getSubscription();
         if(Notification.permission==="granted"){try{await activarPush();sub=await reg.pushManager.getSubscription();ok(true,"Suscripción guardada en el servidor")}catch(e){ok(false,"Guardar suscripción: "+e.message)}}
         ok(!!sub,"Suscripción en este móvil"+(sub?" ("+new URL(sub.endpoint).host+")":""));
       }catch(e){ok(false,"Servicio de avisos: "+e.message)}}
     try{const r=await fetch(CFG.url+"/functions/v1/avisar",{method:"POST",headers:{"Content-Type":"application/json",apikey:CFG.key,"x-club":me.club,"x-device":me.device},body:JSON.stringify({tipo:"prueba",club:me.club,device:me.device})});const t=await r.text();let j={};try{j=JSON.parse(t)}catch(_){}
       ok(r.ok&&j.enviados>0,"Servidor: "+r.status+" · enviados "+(j.enviados??"-")+(j.fallos?" · fallos "+JSON.stringify(j.fallos):"")+(j.error?" · "+j.error:""));
     }catch(e){ok(false,"Servidor: "+e.message)}
     out.style.whiteSpace="pre-wrap";out.textContent=L.join("\n")+"\n\nSi algo sale con ❌, hazle una captura y mándamela."},
   async instalar(){if(deferredInstall){deferredInstall.prompt();deferredInstall=null}},
   copiar(){navigator.clipboard?.writeText(location.href.split("#")[0]).then(()=>toast("Enlace copiado")).catch(()=>toast(location.href.split("#")[0]))},
   nuevoaviso(){$("pane").innerHTML=`<h2>Publicar en el tablón</h2><form class="f" id="fA"><label>Título<input id="aT" required maxlength="80"></label><label>Texto<textarea id="aX" maxlength="4000" rows="10"></textarea></label><label>Fecha límite (opcional)<input type="date" id="aL"></label><p class="muted" style="margin-top:-6px">Si pones fecha límite, la app avisará al móvil dos días antes.</p>${(me.junta||me.dev)?`<label class="row"><input type="checkbox" id="aF" style="width:auto"> Fijar arriba</label>`:""}<div class="btns"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Publicar</button></div></form>`;$("sheet").classList.add("on");$("fA").onsubmit=async ev=>{ev.preventDefault();if($("aX").value.trim().length>1500)tocho();await ins("avisos",{titulo:$("aT").value.trim(),texto:$("aX").value.trim()||null,fijado:!!$("aF")?.checked,fecha_limite:$("aL").value||null,autor:me.nombre}).then(r=>avisaNuevo("tablon",r));cerrar();recargar("avisos")}},
   guardanombre(){me.nombre=$("aN").value.trim()||me.nombre;LS("ccmm-nombre",me.nombre);toast("Nombre guardado")},
   invitar(){compartir("🚴 App del Club Ciclista Montanejos Woman: salidas, almuerzos y fotos.\n👉 "+location.href.split("#")[0]+"\nPídeme el código del club. Instálala en la pantalla de inicio para recibir los avisos de salidas.")},
   salir(){LS("ccmm-club",null);location.reload()}
  })[a]?.();
  }catch(err){toast(err.message)}
});
document.addEventListener("click",async e=>{const m=e.target.closest("[data-mat]");if(!m)return;const sid=$("view").dataset.sid;cerrar();await setAsis(sid,null,{material:m.dataset.mat||null})});
document.addEventListener("submit",async e=>{if(e.target.id!=="fCom")return;e.preventDefault();const t=$("tCom").value.trim();if(!t)return;try{const cs=$("view").dataset.sid;await ins("comentarios",{salida_id:cs,texto:t,autor:me.nombre});await recargar("comentarios");const ult=D.comentarios.filter(c=>c.salida_id===cs).sort((a,b)=>String(b.creado).localeCompare(String(a.creado))).slice(0,3);if(ult.length===3&&ult.every(c=>c.device===me.device))callao()}catch(err){toast(err.message)}});
document.addEventListener("change",async e=>{if(!("fotos" in e.target.dataset))return;const files=[...e.target.files];e.target.value="";if(!files.length)return;formFotos(files,e.target.dataset.fotos)});
$("lbX").onclick=()=>$("lb").classList.remove("on");
$("sheet").onclick=e=>{if(e.target.id==="sheet")cerrar()};
$("bAjustes").onclick=()=>location.hash="#ajustes";
let deferredInstall=null;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e});

/* ---------- entrada ---------- */
function preguntaYo(n){return new Promise(ok0=>{let hecho=false;const ok=v=>{if(hecho)return;hecho=true;ob.disconnect();ok0(v)};const ob=new MutationObserver(()=>{if(!$("sheet").classList.contains("on"))ok(null)});setTimeout(()=>ob.observe($("sheet"),{attributes:true,attributeFilter:["class"]}),50);$("pane").innerHTML=`<h2>Ya hay un «${esc(n)}» en la app</h2><p style="margin-top:0">¿Eres tú entrando desde otro móvil o navegador?</p>
  <div class="btns" style="flex-direction:column"><button class="btn p" id="pyYo" style="min-height:50px">Sí, soy yo</button><button class="btn" id="pyOtro" style="min-height:50px">No, soy otra persona</button></div>
  <form class="f" id="pyF" hidden style="margin-top:12px"><label>Escribe tu nombre con apellido, para que no os confundan<input id="pyN" required maxlength="40" value="${esc(n)} "></label><button class="btn p">Entrar</button></form>`;$("sheet").classList.add("on");
  $("pyYo").onclick=()=>{ok("yo");cerrar()};$("pyOtro").onclick=()=>{$("pyF").hidden=false;$("pyN").focus()};
  $("pyF").onsubmit=e=>{e.preventDefault();const v=$("pyN").value.trim();if(!v||v.toLowerCase()===n.trim().toLowerCase()){$("pyN").focus();return}ok(v);cerrar()}})}
async function hashTel(t){const d=String(t||"").replace(/\D/g,"").slice(-9);if(d.length<9)return null;const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("ccm|"+d));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
function pideTel(){return new Promise(res=>{$("pane").innerHTML=`<h2>📱 Tu móvil</h2><p>Escríbelo una sola vez. Sirve para reconocerte aunque entres desde otro móvil y que no se dupliquen las socias.</p><p class="muted">Se guarda cifrado y nadie puede verlo.</p><form class="f" id="tlF"><input id="tlN" type="tel" inputmode="tel" autocomplete="tel" placeholder="6XX XXX XXX" required><div class="muted" id="tlE"></div><button class="btn p" style="width:100%">Continuar</button></form>`;$("sheet").classList.add("on");
  let hecho=false;const iv=setInterval(()=>{if(!$("sheet").classList.contains("on")&&!hecho){hecho=true;clearInterval(iv);res(null)}},500);
  $("tlF").onsubmit=async e=>{e.preventDefault();const h=await hashTel($("tlN").value);if(!h){$("tlE").textContent="Pon los 9 números del móvil.";return}hecho=true;clearInterval(iv);cerrar();res(h)}})}
async function vincularTel(h){if(!h)return false;let r=null;try{r=await api("rpc/vincular_tel",{method:"POST",body:{h,n:me.nombre||null}})}catch(_){return false}
  LS("ccmm-tel","1");if(r&&r.device&&r.device!==me.device){me.device=r.device;LS("ccmm-device",r.device);me.nombre=r.nombre;LS("ccmm-nombre",r.nombre);LS("ccmm-push",null);toast("Hola, "+r.nombre+": te hemos reconocido 👋");await cargar();return true}return false}
async function entrar(club,silencio){
  if(!CFG.url)throw new Error("La app aún no está configurada.");
  const ok=(async()=>{const ac=new AbortController(),to=setTimeout(()=>ac.abort(),20000);let r;try{r=await fetch(CFG.url+"/rest/v1/rpc/es_socio",{method:"POST",signal:ac.signal,headers:{apikey:CFG.key,"Content-Type":"application/json","x-club":club},body:"{}"})}catch(_){throw new Error("No hay conexión. Prueba en un rato.")}finally{clearTimeout(to)}
    if(!r.ok)throw new Error("No hay conexión. Prueba en un rato.");const ok=await r.json().catch(()=>null);if(ok===false){if(silencio){LS("ccmm-club",null);LS("ccmm-copia",null);$("gate").classList.remove("off");$("gErr").textContent="El código del club ha cambiado: pídeselo a una compañera."}throw new Error("Ese no es el código del grupo.")}if(ok!==true)throw new Error("No hay conexión. Prueba en un rato.")})();
  if(silencio){await Promise.all([ok,cargar().then(c=>{if(c)route()})]);}
  else{await ok;me.club=club;LS("ccmm-club",club);$("gate").classList.add("off");
  $("view").innerHTML=`<div class="empty">Cargando…</div>`;await cargar();}
  if(!LS("ccmm-tel")){const h=TELG?await hashTel(TELG):null;TELG=null;await vincularTel(h||await pideTel())}
  {const mia=D.socios.find(s=>s.device===me.device);if(mia&&mia.nombre&&mia.nombre!==me.nombre){me.nombre=mia.nombre;LS("ccmm-nombre",mia.nombre)}}
  if(!D.socios.some(s=>s.device===me.device)){const igual=D.socios.find(s=>!String(s.device).startsWith("pre-")&&s.nombre.trim().toLowerCase()===me.nombre.trim().toLowerCase());
    if(igual){const r=await preguntaYo(igual.nombre);if(r==="yo"){me.device=igual.device;LS("ccmm-device",me.device);me.nombre=igual.nombre;LS("ccmm-nombre",me.nombre);toast("Hola de nuevo, "+igual.nombre);route();return}if(r){me.nombre=r;LS("ccmm-nombre",r)}}}
  if(!D.socios.some(s=>s.device===me.device)){const pre=D.socios.find(s=>s.device.startsWith("pre-")&&s.nombre.trim().toLowerCase()===me.nombre.trim().toLowerCase());api("socios",{method:"POST",body:{device:me.device,nombre:me.nombre},prefer:"resolution=ignore-duplicates"}).catch(()=>{})}
  route();
}
$("gNom").value=me.nombre;
$("gForm").onsubmit=async e=>{e.preventDefault();me.nombre=$("gNom").value.trim();TELG=$("gTel").value;const h=await hashTel(TELG);if(!h){$("gErr").textContent="Pon tu móvil (9 números).";return}LS("ccmm-nombre",me.nombre);$("gBtn").disabled=true;$("gErr").textContent="";
  try{const cod=$("gCod").value.trim().toLowerCase();
    if(!cod)throw new Error("Pon también el código del grupo.");
    {if(!me.nombre)throw new Error("Pon tu nombre.");await entrar(cod)}}catch(err){$("gErr").textContent=err.message}$("gBtn").disabled=false};
{const p=plataforma();if(p.ios&&!p.instalada){const g=$("gIos");g.hidden=false;g.innerHTML=p.safari?`<b>Para recibir avisos en iPhone</b>, instálala: botón Compartir › «Añadir a pantalla de inicio», y ábrela desde el icono.`:`<b>Para instalarla en iPhone</b>, ábrela en Safari (menú › Abrir en Safari) y luego Compartir › «Añadir a pantalla de inicio».`}}
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
const quieto=()=>!$("sheet").classList.contains("on")&&!$("lb").classList.contains("on")&&(!document.activeElement||document.activeElement===document.body)&&(location.hash||"").indexOf("#mapa")!==0;
setInterval(()=>{if(!document.hidden&&me.club&&quieto())cargar().then(c=>{if(c&&quieto())route()}).catch(()=>{})},120000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&me.club&&Date.now()-ULTCARGA>20000)cargar().then(c=>{if(c&&quieto())route()}).catch(()=>{})});
if(me.club&&me.nombre){if(leeCopia()){$("gate").classList.add("off");try{route()}catch(_){}entrar(me.club,true).then(accionPendiente).catch(err=>toast(err.message+" Estás viendo los últimos datos guardados."))}
  else entrar(me.club).then(accionPendiente).catch(err=>{$("gErr").textContent=err.message})}
}
