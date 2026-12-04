/* Pidemás Motorizado · Mi contrato y Mis boletas.
   - Lee los contratos y boletas que Pidemás le carga a este motorizado.
   - Firma del contrato: DNI + domicilio + firma con el dedo.
   Usa pdFirmar / pdVerDoc / pdContrato (pd-docs.js). */
(function(){
  if(window.pdDocsMoto)return;
  const B='docs-motorizados';
  const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const cli=()=>{try{return (typeof db!=='undefined'&&db)||window.db||null}catch(e){return window.db||null}};
  const aviso=t=>{try{if(window.pdVentana)return window.pdVentana({ic:'i',titulo:t,botones:[{k:'1',t:'Entendido',c:'o'}],cancelar:false})}catch(e){}alert(t)};
  const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const per=p=>{const [y,m,q]=String(p||'').split('-').map(Number);return y&&m?(q===1?'1.ª':'2.ª')+' quincena de '+MES[m-1]+' '+y:String(p||'')};
  const hoy=()=>new Date().toLocaleDateString('en-CA',{timeZone:'America/Lima'});
  const dias=f=>Math.round((new Date(f+'T00:00:00-05:00')-new Date(hoy()+'T00:00:00-05:00'))/864e5);
  const fl=s=>window.pdContrato?window.pdContrato.fLarga(s):s;
  let mid=null,C=[],Bo=[],Pa=[],cargado=0,cargando=null;
  window.__pdDocsEst=window.__pdDocsEst||{c:'Tu contrato de trabajo',b:'Tus boletas de pago',pend:false};

  async function cargar(forzar){
    const d=cli();if(!d||!d.auth)return;
    if(!forzar&&Date.now()-cargado<110000)return;
    if(cargando)return cargando;
    cargando=(async()=>{try{
      const s=await d.auth.getSession();if(!s||!s.data||!s.data.session)return;
      if(!mid){const r=await d.rpc('mi_motorizado_id');mid=r&&r.data||null}if(!mid)return;
      const [c,b,pa]=await Promise.all([d.from('contratos_motorizado').select('*').eq('motorizado_id',mid).neq('estado','anulado').order('inicio',{ascending:false}),
        d.from('boletas_motorizado').select('*').eq('motorizado_id',mid).order('creado_en',{ascending:false}),
        d.from('control_sueldos').select('id,fecha,monto,descripcion,periodo,comprobante,comprobante_tipo,comprobante_visto_en,metodo,recibido_confirmado_en').eq('motorizado_id',mid).eq('tipo','pago').order('fecha',{ascending:false}).limit(40)]);
      C=c.data||[];Bo=b.data||[];Pa=(pa&&pa.data)||[];cargado=Date.now();estado();
    }catch(e){}finally{cargando=null}})();
    return cargando;
  }
  function vigente(){const h=hoy();return C.find(z=>z.estado==='firmado'&&z.inicio<=h&&z.fin>=h)||null}
  function pendiente(){return C.find(z=>z.estado==='pendiente')||null}
  function estado(){
    const p=pendiente(),v=vigente(),u=C[0];let c;
    if(p)c='Pendiente de firma · tócalo para firmar';
    else if(v){const d=dias(v.fin);c=d<=15?'Vence en '+d+(d===1?' día':' días'):'Vigente hasta el '+fl(v.fin)}
    else if(u&&u.estado==='firmado'&&u.inicio>hoy())c='Firmado · empieza el '+fl(u.inicio);
    else if(u&&u.estado==='firmado')c='Venció el '+fl(u.fin);
    else c='Aún no tienes contrato';
    const efe=Pa.filter(x=>(x.metodo==='efectivo'||(x.metodo==='yape'&&!x.comprobante))&&!x.recibido_confirmado_en);
    const nuevas=Bo.filter(x=>!x.visto_en).length+Pa.filter(x=>x.comprobante&&!x.comprobante_visto_en).length+efe.length;
    const b=nuevas?nuevas+(nuevas===1?' documento nuevo':' documentos nuevos')+' · tócalo para verlo':Bo.length||Pa.length?'Boletas y capturas de tus pagos':'Aún no tienes boletas ni pagos';
    window.__pdDocsEst={c,b,pend:!!p,nuevas};
    if(p&&!sessionStorage.getItem('pdContratoAviso')){sessionStorage.setItem('pdContratoAviso','1');setTimeout(avisarFirma,1500)}
    else if(efe.length){const k='pdEfeAviso:'+efe.map(x=>x.id).join(',');if(!sessionStorage.getItem(k)){sessionStorage.setItem(k,'1');setTimeout(()=>avisarEfectivo(efe),1800)}}
  }
  /* Pago de sueldo en efectivo: el motorizado confirma que lo recibió (queda como constancia) */
  async function avisarEfectivo(L){
    if(!window.pdVentana||document.getElementById('pdPermGate'))return;
    const t=L.reduce((a,x)=>a+Number(x.monto||0),0);
    const v=await window.pdVentana({ic:'i',titulo:'Confirma tu pago',html:`<p>Pidemás registró ${L.length===1?'un pago':L.length+' pagos'} de tu sueldo (efectivo o Yape) por <b>S/ ${t.toFixed(2)}</b>. Confirma que lo recibiste para que quede la constancia.</p>`,botones:[{k:'s',t:'Revisar y confirmar',c:'o'},{k:'n',t:'Más tarde'}],cancelar:false});
    if(v==='s')abrirBoletas();
  }
  async function confirmarEfectivo(x){
    const txt='¿Recibiste S/ '+Number(x.monto||0).toFixed(2)+(x.metodo==='yape'?' por Yape':' en efectivo')+'?\n'+(x.descripcion||'Pago de sueldo');
    let si=false;if(window.pdVentana){si=(await window.pdVentana({ic:'i',titulo:'Confirmar pago recibido',html:`<p>${E(txt).replace('\n','<br>')}</p><p style="color:#6B5E55;font-size:14px">Confirma solo si ya tienes el dinero en la mano.</p>`,botones:[{k:'s',t:'Sí, lo recibí',c:'o'},{k:'n',t:'Todavía no'}],cancelar:false}))==='s'}else si=confirm(txt);
    if(!si)return false;
    const r=await cli().rpc('moto_confirmar_pago_sueldo',{p_id:x.id});if(r.error){aviso('No se pudo confirmar: '+r.error.message);return false}
    x.recibido_confirmado_en=r.data||new Date().toISOString();estado();return true}
  async function avisarFirma(){
    if(!window.pdVentana||document.getElementById('pdPermGate'))return;
    const v=await window.pdVentana({ic:'i',titulo:'Tienes un contrato para firmar',html:'<p>Pidemás te envió tu contrato de trabajo. Léelo y fírmalo con el dedo desde tu app.</p>',botones:[{k:'s',t:'Leer y firmar',c:'o'},{k:'n',t:'Más tarde'}],cancelar:false});
    if(v==='s')abrirContrato();
  }
  const url=async p=>{if(!p)return '';const r=await cli().storage.from(B).createSignedUrl(p,3600);return r&&r.data&&r.data.signedUrl||''};

  /* ---------- Mi contrato ---------- */
  async function abrirContrato(id){
    await cargar(true);
    if(!C.length){aviso('Todavía no tienes contrato. Cuando Pidemás te lo envíe, aparecerá aquí para que lo firmes.');return}
    const z=id?C.find(x=>x.id===id):(pendiente()||vigente()||C[0]);if(!z)return;
    const [ue,ut]=await Promise.all([url(z.firma_empresa),url(z.firma_trabajador)]);
    const html=window.pdContrato.completo(z,{empresa:ue,trabajador:ut});
    let pie=null;
    if(z.estado==='pendiente'){
      pie=document.createElement('div');
      pie.innerHTML=`<style>.fm{display:flex;flex-direction:column;gap:10px;font-family:Inter,system-ui,sans-serif}.fm label{font-size:13px;font-weight:700;color:#4A3F38;display:block;margin-bottom:4px}.fm input[type=text],.fm input[inputmode]{width:100%;box-sizing:border-box;height:48px;border:1.5px solid #E3CFC2;border-radius:14px;padding:0 14px;font:600 16px Inter,system-ui,sans-serif;color:#1F1A17;background:#fff;-webkit-user-select:text;user-select:text}.fm .ck{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;color:#4A3F38;line-height:1.35}.fm .ck input{width:22px;height:22px;flex:0 0 22px;accent-color:#C4410C;margin:0}.fm button{height:52px;border:0;border-radius:16px;background:#C4410C;color:#fff;font:800 16px Inter,system-ui,sans-serif}.fm button[disabled]{opacity:.45}.fm .er{display:none;color:#B42318;background:#FDECEC;border-radius:12px;padding:8px 10px;font-size:13.5px}.fm .mini{font-size:12.5px;color:#6B5E55;margin:0}</style>
        <div class="fm"><b style="font-size:17px;color:#1F1A17">Firma tu contrato</b><p class="mini">Después de leerlo, completa tus datos y firma con el dedo.</p>
        <div><label for="fDni">Tu DNI</label><input id="fDni" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="8 números" value="${E((z.datos||{}).dni||'')}"></div>
        <div><label for="fDom">Tu domicilio</label><input id="fDom" type="text" autocomplete="street-address" placeholder="Ej.: Urb. Miraflores Mz B Lt 7, Castilla"></div>
        <label class="ck"><input type="checkbox" id="fOk"><span>Leí el contrato, estoy de acuerdo y decido firmarlo por medios electrónicos en esta app.</span></label>
        <div class="er" id="fEr"></div>
        <button type="button" id="fBt" disabled>Firmar contrato</button></div>`;
      const q=s=>pie.querySelector(s),bt=q('#fBt'),er=q('#fEr');
      const val=()=>{bt.disabled=!(q('#fOk').checked&&q('#fDni').value.replace(/\D/g,'').length===8&&q('#fDom').value.trim().length>=6)};
      pie.addEventListener('input',val);pie.addEventListener('change',val);
      bt.onclick=async()=>{er.style.display='none';
        const firma=await window.pdFirmar({titulo:'Tu firma',texto:'Firma con el dedo como en tu DNI. Esta firma va en tu contrato.',boton:'Firmar contrato'});if(!firma)return;
        bt.disabled=true;bt.textContent='Firmando…';
        try{const d=cli(),path='contratos/'+mid+'/firma-'+Date.now().toString(36)+'.png';
          const up=await d.storage.from(B).upload(path,firma,{contentType:'image/png'});if(up.error)throw up.error;
          const r=await d.rpc('moto_firmar_contrato',{p_id:z.id,p_dni:q('#fDni').value,p_domicilio:q('#fDom').value,p_firma:path,p_dispositivo:navigator.userAgent.slice(0,300)});
          if(r.error)throw r.error;
          vista.cerrar();await cargar(true);
          if(window.pdVentana)await window.pdVentana({ic:'ok',titulo:'¡Contrato firmado!',html:'<p>Ya está guardado. Puedes verlo y descargarlo cuando quieras en Inicio › Mi contrato.</p>',botones:[{k:'1',t:'Ver mi contrato',c:'o'}],cancelar:false});
          abrirContrato(z.id);
        }catch(e){er.textContent=String(e&&e.message||e||'No se pudo firmar. Inténtalo de nuevo.');er.style.display='block';bt.textContent='Firmar contrato';val()}};
    }
    const otros=C.length>1?C.filter(x=>x.id!==z.id):[];
    if(otros.length&&!pie){pie=document.createElement('div');pie.innerHTML=`<div style="font:600 13px Inter,system-ui,sans-serif;color:#6B5E55">Otros contratos: ${otros.map(x=>`<a href="#" data-c="${x.id}" style="color:#9A330A;font-weight:800">N.° ${String(x.numero).padStart(4,'0')} (${E(fl(x.inicio))})</a>`).join(' · ')}</div>`;
      pie.addEventListener('click',e=>{const a=e.target.closest('[data-c]');if(!a)return;e.preventDefault();vista.cerrar();abrirContrato(a.dataset.c)})}
    const vista=window.pdVerDoc({titulo:'Contrato N.° '+String(z.numero).padStart(4,'0'),archivo:'contrato-'+String(z.numero).padStart(4,'0'),html,pie});
    try{cli().rpc('moto_doc_visto',{p_tipo:'contrato',p_id:z.id})}catch(e){}
  }

  /* ---------- Mis boletas ---------- */
  async function abrirBoletas(){
    await cargar(true);
    const lista=document.createElement('div');
    const pPer=k2=>{const a=String(k2||'').split('_')[0];if(!/^\d{4}-\d{2}-\d{2}$/.test(a))return '';const [y,mo,d]=a.split('-').map(Number);return (d<=15?'1.ª':'2.ª')+' quincena de '+MES[mo-1]+' '+y};
    const tit=t=>`<div style="font:800 12px Inter,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#9A8578;margin:6px 4px 10px">${t}</div>`;
    const pinta=()=>{lista.innerHTML=tit('Boletas de pago')+(Bo.length?Bo.map(x=>`<button type="button" data-b="${x.id}" style="width:100%;display:flex;align-items:center;gap:12px;text-align:left;background:#fff;border:1px solid #F1E4DA;border-radius:16px;padding:12px;margin:0 0 10px;font-family:Inter,system-ui,sans-serif;cursor:pointer">
        <span style="flex:0 0 44px;height:44px;border-radius:14px;background:#FDEBDF;color:#C4410C;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px">${/pdf/.test(x.tipo||'')?'PDF':'FOTO'}</span>
        <span style="flex:1;min-width:0"><b style="display:block;font-size:16px;color:#1F1A17">${E(per(x.periodo))}</b><span style="font-size:13px;color:#6B5E55">${x.visto_en?'Subida el '+E(new Date(x.creado_en).toLocaleDateString('es-PE',{timeZone:'America/Lima',day:'numeric',month:'long'})):'<b style="color:#C4410C">Nueva</b> · tócala para verla'}</span></span>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#9A8578" stroke-width="2.2" stroke-linecap="round"><path d="m9 6 6 6-6 6"/></svg></button>`).join(''):`<div style="font:600 14px Inter,system-ui,sans-serif;color:#6B5E55;text-align:center;padding:20px 12px;background:#fff;border-radius:16px;border:1px dashed #E3CFC2;margin-bottom:10px">Aún no tienes boletas. Cuando Pidemás suba tu boleta de cada quincena, aparecerá aquí.</div>`)
      +tit('Pagos de tu sueldo')+(Pa.length?Pa.map(x=>`<button type="button" data-p="${x.id}" style="width:100%;display:flex;align-items:center;gap:12px;text-align:left;background:#fff;border:1px solid #F1E4DA;border-radius:16px;padding:12px;margin:0 0 10px;font-family:Inter,system-ui,sans-serif;cursor:pointer">
        <span style="flex:0 0 44px;height:44px;border-radius:14px;background:#E6F4EA;color:#15803D;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px">S/</span>
        <span style="flex:1;min-width:0"><b style="display:block;font-size:16px;color:#1F1A17">S/ ${Number(x.monto||0).toFixed(2)} · ${E(x.descripcion||'Pago de sueldo')}</b><span style="font-size:13px;color:#6B5E55">${E(pPer(x.periodo))}${pPer(x.periodo)?' · ':''}${(x.metodo==='efectivo'||(x.metodo==='yape'&&!x.comprobante))?(x.recibido_confirmado_en?(x.metodo==='yape'?'Yape':'Efectivo')+' · confirmaste que lo recibiste':'<b style="color:#C4410C">'+(x.metodo==='yape'?'Yape':'Efectivo')+'</b> · confirma que lo recibiste'):x.comprobante?(x.comprobante_visto_en?'Yape · ver captura del pago':'<b style="color:#C4410C">Captura nueva</b> · tócala'):'Sin confirmar todavía'}</span>${(x.metodo==='efectivo'||(x.metodo==='yape'&&!x.comprobante))&&!x.recibido_confirmado_en?`<span data-cf="${x.id}" role="button" style="display:inline-flex;margin-top:8px;align-items:center;justify-content:center;height:38px;padding:0 14px;border-radius:12px;background:#C4410C;color:#fff;font-weight:800;font-size:14px">Confirmar que lo recibí</span>`:''}</span>
        ${x.comprobante?'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#9A8578" stroke-width="2.2" stroke-linecap="round"><path d="m9 6 6 6-6 6"/></svg>':''}</button>`).join(''):`<div style="font:600 14px Inter,system-ui,sans-serif;color:#6B5E55;text-align:center;padding:20px 12px;background:#fff;border-radius:16px;border:1px dashed #E3CFC2">Aún no hay pagos registrados.</div>`)};
    pinta();
    const v=window.pdVerDoc({titulo:'Mis boletas y pagos',html:''});
    const doc=v.raiz.querySelector('.doc');doc.style.background='transparent';doc.style.boxShadow='none';doc.style.padding='4px 0';doc.appendChild(lista);
    lista.addEventListener('click',async e=>{
      const cf=e.target.closest('[data-cf]');if(cf){const x=Pa.find(z=>z.id===cf.dataset.cf);if(x&&await confirmarEfectivo(x))pinta();return}
      const pb=e.target.closest('[data-p]');if(pb){const x=Pa.find(z=>z.id===pb.dataset.p);if(!x||!x.comprobante)return;
        const u=await url(x.comprobante);if(!u){aviso('No se pudo abrir la captura. Revisa tu internet.');return}
        try{cli().rpc('moto_comprobante_visto',{p_id:x.id}).then(()=>{x.comprobante_visto_en=new Date().toISOString();pinta();estado()})}catch(_){}
        if(/pdf/.test(x.comprobante_tipo||''))window.open(u,'_blank','noopener');else window.pdVerDoc({titulo:'Pago S/ '+Number(x.monto||0).toFixed(2),html:`<img src="${E(u)}" alt="Captura del pago" style="width:100%;height:auto;display:block">`});return}
      const b=e.target.closest('[data-b]');if(!b)return;const x=Bo.find(z=>z.id===b.dataset.b);if(!x)return;
      const u=await url(x.archivo);if(!u){aviso('No se pudo abrir la boleta. Revisa tu internet.');return}
      try{cli().rpc('moto_doc_visto',{p_tipo:'boleta',p_id:x.id}).then(()=>{x.visto_en=new Date().toISOString();pinta();estado()})}catch(_){}
      if(/pdf/.test(x.tipo||''))window.open(u,'_blank','noopener');
      else window.pdVerDoc({titulo:per(x.periodo),html:`<img src="${E(u)}" alt="Boleta" style="width:100%;height:auto;display:block">`});
    });
  }

  window.pdDocsMoto={contrato:abrirContrato,boletas:abrirBoletas,cargar};
  setTimeout(()=>cargar(true),3500);setInterval(()=>cargar(false),120000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')cargar(false)});
})();
