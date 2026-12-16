/* Pidemás: «Ver su panel» desde el admin.
   Con ?ver=<id del motorizado> la app se abre con la sesión del admin (mismo dominio), como si fuera ese motorizado,
   y en SOLO LECTURA: no se guarda nada (ni pedidos, ni caja, ni GPS, ni avisos push). */
(function(){
  /* Con ?actuar=<id>&pedido=<id> (desde «Hacer el pedido por…» del admin) la app SÍ guarda: Pidemás hace los pasos del pedido en nombre del motorizado.
     Igual no se guarda el GPS, ni los avisos push, ni cambios del perfil del motorizado. */
  var qs=new URLSearchParams(location.search),act=qs.get('actuar'),pedAct=qs.get('pedido')||'',ver=act||qs.get('ver');
  if(!act){try{if(ver)sessionStorage.setItem('pdVerMoto',ver);else ver=sessionStorage.getItem('pdVerMoto')}catch(_){}}
  if(!ver||!/^[0-9a-f-]{36}$/i.test(ver))return;
  var S=window.supabase;if(!S||!S.createClient)return;
  var ESCRIBE=!!act;
  window.__pdVer={id:ver,nombre:'',actuar:ESCRIBE,pedido:pedAct};
  document.documentElement.classList.add('pdVer');
  /* las alertas que obligan al motorizado a responder (efectivo, avisos) no tapan la vista de Pidemás */
  try{var st=document.createElement('style');st.textContent='html.pdVer #pdEfectivoMoto,html.pdVer #pdAlertaMoto,html.pdVer #pdPermGate{display:none!important}';(document.head||document.documentElement).appendChild(st)}catch(_){}
  var MSG='Solo lectura: estás viendo este panel desde Pidemás.';
  var RO={data:null,error:{message:MSG,code:'solo_lectura'}};
  var ultAviso=0;
  function aviso(){var n=Date.now();if(n-ultAviso<2500)return;ultAviso=n;try{var t=document.createElement('div');t.textContent=MSG;t.style.cssText='position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 14px);transform:translateX(-50%);z-index:2147483647;background:#1F1A17;color:#FFFFFF;font:700 14px PdInter,Inter,system-ui,sans-serif;padding:12px 16px;border-radius:14px;max-width:88vw;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.25)';document.body.appendChild(t);setTimeout(function(){t.remove()},2600)}catch(_){}}
  function fake(res){var p=Promise.resolve(res);var h={get:function(t,k){if(k==='then')return p.then.bind(p);if(k==='catch')return p.catch.bind(p);if(k==='finally')return p.finally.bind(p);return function(){return new Proxy({},h)}}};return new Proxy({},h)}
  function bloqueo(){aviso();return fake(RO)}
  /* sin GPS ni permisos de notificación: nada del teléfono de Pidemás se guarda como si fuera del motorizado */
  try{var g=navigator.geolocation;if(g){g.watchPosition=function(){return 0};g.getCurrentPosition=function(ok,err){if(err)setTimeout(function(){err({code:1,message:MSG})},0)}}}catch(_){}
  try{if(window.PushManager)PushManager.prototype.subscribe=function(){return Promise.reject(new Error(MSG))}}catch(_){}

  var meta=null,metaP=null;
  function cargarMeta(c){if(metaP)return metaP;metaP=(async function(){
    var r=await c.auth.getSession();var s=r&&r.data&&r.data.session;if(!s)return null;
    var adm=null;try{var a=await c.rpc('es_admin');adm=a&&a.data===true}catch(_){}
    if(!adm)return null;
    var m=await c.from('motorizados').select('*').eq('id',ver).maybeSingle();
    if(!m||!m.data||!m.data.usuario_id)return null;
    meta={uid:m.data.usuario_id,nombre:m.data.nombre_completo||'Motorizado',adminUid:s.user.id,perfil:{id:m.data.usuario_id,nombre_completo:m.data.nombre_completo||'',telefono:m.data.telefono||'',rol:'motorizado',activo:m.data.activo!==false,foto_url:m.data.foto_url||null}};window.__pdVer.nombre=meta.nombre;banda();return meta})();return metaP}
  function cambiar(s){if(!s||!meta)return null;var u=Object.assign({},s.user,{id:meta.uid});return Object.assign({},s,{user:u})}

  function envolverAuth(c){var A=c.auth;return new Proxy(A,{get:function(t,k){
    if(k==='getSession')return async function(){await cargarMeta(c);var r=await A.getSession();var s=r&&r.data&&r.data.session;return {data:{session:meta?cambiar(s):null},error:null}};
    if(k==='getUser')return async function(){await cargarMeta(c);var r=await A.getSession();var s=r&&r.data&&r.data.session;var ss=meta?cambiar(s):null;return {data:{user:ss?ss.user:null},error:ss?null:{message:'Sin sesión'}}};
    if(k==='onAuthStateChange')return function(cb){return A.onAuthStateChange(function(ev,s){cargarMeta(c).then(function(){try{cb(ev,meta?cambiar(s):null)}catch(_){}})})};
    if(k==='signInWithPassword'||k==='signInWithOtp'||k==='signUp'||k==='signInWithOAuth')return async function(){return {data:{user:null,session:null},error:{message:'Para ver el panel de un motorizado, primero entra al admin de Pidemás en este teléfono.'}}};
    if(k==='signOut')return async function(){salir();return {error:null}};
    if(k==='updateUser')return async function(){aviso();return RO};
    var v=t[k];return typeof v==='function'?v.bind(t):v}})}

  function envolver(c){
    var auth=envolverAuth(c);
    var storage=ESCRIBE?c.storage:new Proxy(c.storage,{get:function(t,k){if(k==='from')return function(b){var B=t.from(b);return new Proxy(B,{get:function(tt,kk){if(['upload','update','remove','move','copy','uploadToSignedUrl'].indexOf(kk)>=0)return function(){aviso();return Promise.resolve(RO)};var v=tt[kk];return typeof v==='function'?v.bind(tt):v}})};var v=t[k];return typeof v==='function'?v.bind(t):v}});
    var baseFrom=c.from.bind(c),baseRpc=c.rpc.bind(c),otros={};
    /* otras partes de la app reemplazan db.from/db.rpc con su propia versión: se guardan aparte y siempre terminan en las nuestras */
    return new Proxy(c,{set:function(t,k,v){otros[k]=v;return true},get:function(t,k){
      if(Object.prototype.hasOwnProperty.call(otros,k))return otros[k];
      if(k==='auth')return auth;
      if(k==='storage')return storage;
      if(k==='from')return function(tb){if(tb==='perfiles'&&meta){/* el admin no puede leer perfiles ajenos: se arma con los datos del motorizado */var pf=new Proxy({},{get:function(o,kk){if(['insert','update','upsert','delete'].indexOf(kk)>=0)return bloqueo;if(kk==='then'||kk==='catch'||kk==='finally'){var pr=Promise.resolve({data:pf.__uno?meta.perfil:[meta.perfil],error:null});return pr[kk].bind(pr)}if(kk==='single'||kk==='maybeSingle')return function(){pf.__uno=1;return pf};if(kk==='__uno')return o.__uno;return function(){return pf}},set:function(o,kk,v){o[kk]=v;return true}});return pf}var b=baseFrom(tb);if(ESCRIBE&&['motorizados','perfiles','suscripciones_push','push_suscripciones','ubicaciones_motorizado'].indexOf(tb)<0)return b;return new Proxy(b,{get:function(bb,kk){if(['insert','update','upsert','delete'].indexOf(kk)>=0)return bloqueo;var v=bb[kk];return typeof v==='function'?v.bind(bb):v}})};
      if(k==='rpc')return function(n){if(n==='mi_motorizado_id')return fake({data:ver,error:null});if(n==='es_admin')return baseRpc.apply(null,arguments);if(n==='pd_latido_motorizado')return fake(RO);return ESCRIBE?baseRpc.apply(null,arguments):bloqueo()};
      if(k==='functions')return ESCRIBE?t.functions:{invoke:function(){aviso();return Promise.resolve(RO)}};
      var v=t[k];return typeof v==='function'?v.bind(t):v}});
  }
  var orig=S.createClient;
  S.createClient=function(url,key,opt){opt=Object.assign({},opt||{});opt.auth=Object.assign({},opt.auth||{},{storageKey:'pidemas-admin-sesion',persistSession:true,autoRefreshToken:true});return envolver(orig.call(this,url,key,opt))};

  window.__pdVerSalir=function(){salir()};
  function salir(){if(ESCRIBE&&window.parent!==window){try{window.parent.postMessage({pdActuarCerrar:1},location.origin)}catch(_){}return}try{sessionStorage.removeItem('pdVerMoto')}catch(_){}location.href='/admin/'}
  function banda(){if(ESCRIBE&&window.parent!==window)return;/* dentro del admin ya hay una barra con «volver» */function poner(){if(document.getElementById('pdVerBanda'))return;var b=document.createElement('div');b.id='pdVerBanda';b.setAttribute('role','status');
      b.style.cssText='position:fixed;left:50%;'+(ESCRIBE?'top:calc(env(safe-area-inset-top,0px) + 8px);':'bottom:calc(env(safe-area-inset-bottom,0px) + 92px);')+'transform:translateX(-50%);z-index:2147483647;display:flex;align-items:center;gap:10px;background:#1F1A17;color:#FFFFFF;border-radius:999px;padding:6px 6px 6px 14px;font:700 13.5px PdInter,Inter,system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:94vw';
      var t=document.createElement('span');if(ESCRIBE){b.style.background='#FDEBDF';b.style.color='#9A330A';b.style.border='1.5px solid #EBB896'}t.textContent=ESCRIBE?'Haciendo el pedido por '+String(meta?meta.nombre:'').split(' ')[0]:'Viendo a '+(meta?meta.nombre:'')+' · solo lectura';t.style.cssText='white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
      var x=document.createElement('button');x.type='button';x.textContent=ESCRIBE?'Volver al admin':'Salir';x.style.cssText='height:30px;padding:0 12px;border:0;border-radius:999px;background:#FFFFFF;color:#1F1A17;font:800 13px PdInter,Inter,system-ui,sans-serif;cursor:pointer';x.onclick=salir;
      b.appendChild(t);b.appendChild(x);document.body.appendChild(b)}
    if(document.body)poner();else document.addEventListener('DOMContentLoaded',poner)}

  /* «Hacer el pedido por…»: abre los pasos de ese pedido apenas cargan los pedidos del motorizado */
  if(ESCRIBE&&/^[0-9a-f-]{36}$/i.test(pedAct)){var tries=0,abierto=0,tm=setInterval(function(){tries++;if(tries>80){clearInterval(tm);return}
    var P=window.PdPasos;if(P&&P.isOpen&&P.isOpen()){if(++abierto>=3){clearInterval(tm);vigilarCierre()}return}abierto=0;
    if(tries<4)return;/* espera que la app termine de arrancar */
    var L=[];try{L=(typeof orders!=='undefined'&&Array.isArray(orders))?orders:[]}catch(_){}
    var o=L.find(function(x){return String(x.id)===pedAct});if(!o)return;
    var t=String(o.tipo_servicio||'').toLowerCase();
    var f=/encomienda|compra|recojo/.test(t)?window.pdAbrirPasosMotoSvc:window.pdAbrirPasosMoto;
    if(typeof f==='function'&&tries%3===0)try{f(pedAct)}catch(_){}},500)}
  /* al cerrar los pasos del pedido se vuelve al admin */
  function vigilarCierre(){var n=0,tc=setInterval(function(){var P=window.PdPasos;if(P&&P.isOpen&&P.isOpen()){n=0;return}if(++n>=2){clearInterval(tc);salir()}},400)}
})();
