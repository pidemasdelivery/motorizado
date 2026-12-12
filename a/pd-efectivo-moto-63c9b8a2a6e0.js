/* Dinero que Pidemás le da al motorizado (para una compra, encomienda, sencillo…):
   aparece en grande, encima de todo, hasta que confirme que lo recibió.
   «Todavía no me llega» lo oculta 2 minutos y vuelve a salir. Confirma con la RPC moto_confirmar_caja. */
(function(){
  if(window.__pdEfectivoMoto)return;window.__pdEfectivoMoto=true;
  const cli=()=>(typeof db!=='undefined'&&db)||window.db||null;
  const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const M=n=>'S/ '+(Math.round((Number(n)||0)*100)/100).toFixed(2);
  const luego={};let abierta=null,buscando=false;
  function sonar(){try{navigator.vibrate&&navigator.vibrate([300,120,300,120,600])}catch(_){}
    try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const ac=new A();[0,0.3].forEach((t,i)=>{const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=i?1046:784;g.gain.setValueAtTime(0.0001,ac.currentTime+t);g.gain.exponentialRampToValueAtTime(0.35,ac.currentTime+t+0.02);g.gain.exponentialRampToValueAtTime(0.0001,ac.currentTime+t+0.26);o.connect(g);g.connect(ac.destination);o.start(ac.currentTime+t);o.stop(ac.currentTime+t+0.3)});setTimeout(()=>ac.close(),1200)}catch(_){}}
  function datos(x){const d=String(x.descripcion||''),yape=String(x.metodo||'').toLowerCase()==='yape';
    const pe=(d.match(/#[0-9A-F]{6,8}/i)||[''])[0].toUpperCase();
    const para=/PARA PAGAR AL RECOGER/i.test(d)?'para pagar al recoger':/PARA (LA )?COMPRA/i.test(d)?'para la compra':/PARA (LA )?ENCOMIENDA/i.test(d)?'para la encomienda':/sencillo|vuelto/i.test(d)?'de sencillo para vueltos':'para tu caja';
    return {yape,pe,para}}
  function mostrar(x){
    abierta=x.id;const {yape,pe,para}=datos(x);
    const d=document.createElement('div');d.id='pdEfectivoMoto';
    d.style.cssText='position:fixed;inset:0;margin:0;border:0;width:100%;height:100%;max-width:none;max-height:none;overflow:auto;z-index:2147483646;background:rgba(31,26,23,.6);display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;font-family:PdInter,Inter,system-ui,sans-serif';
    d.innerHTML=`<div role="alertdialog" aria-modal="true" aria-labelledby="pdEfT" style="width:100%;max-width:420px;background:#FFFFFF;border-radius:24px;padding:22px 20px 18px;box-shadow:0 20px 50px rgba(0,0,0,.3);display:flex;flex-direction:column;gap:10px;text-align:center;box-sizing:border-box">
      <span style="align-self:center;width:68px;height:68px;border-radius:50%;background:#E9F6EE;color:#1F6F43;display:flex;align-items:center;justify-content:center"><svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/></svg></span>
      <span style="font-size:12.5px;font-weight:800;letter-spacing:.08em;color:#1F6F43">PIDEMÁS TE DIO DINERO</span>
      <b id="pdEfT" style="font-size:34px;line-height:1.1;color:#1F1A17">${M(x.monto)}</b>
      <span style="font-size:16.5px;line-height:1.4;color:#1F1A17;font-weight:700">${yape?'Por Yape':'En efectivo'} ${E(para)}${pe?' <span style="white-space:nowrap">'+E(pe)+'</span>':''}</span>
      <span style="font-size:14.5px;line-height:1.45;color:#6B5E55">${yape?'Revisa tu Yape: confirma solo si ya te llegó.':'Confirma solo si ya lo tienes en la mano.'} Se suma a tu caja. Si tocas «No me llegó», te volvemos a preguntar en 1 minuto.</span>
      <button type="button" data-k="si" style="height:58px;border:0;border-radius:16px;background:#1F6F43;color:#FFFFFF;font:800 17px PdInter,Inter,system-ui,sans-serif;cursor:pointer;margin-top:6px">Sí, me llegó</button>
      <button type="button" data-k="no" style="height:48px;border:1.5px solid #F1E4DA;border-radius:14px;background:#FFFFFF;color:#6B5E55;font:700 15px PdInter,Inter,system-ui,sans-serif;cursor:pointer">No me llegó</button>
      <span data-err style="display:none;font-size:14px;color:#B42318"></span></div>`;
    const cerrar=()=>{try{d.hidePopover&&d.hidePopover()}catch(_){}d.remove();abierta=null};
    d.querySelector('[data-k="no"]').onclick=()=>{luego[x.id]=Date.now()+60e3;cerrar();setTimeout(buscar,500)};
    d.querySelector('[data-k="si"]').onclick=async ev=>{const b=ev.currentTarget;if(b.disabled)return;b.disabled=true;b.textContent='Confirmando…';
      try{const r=await cli().rpc('moto_confirmar_caja',{p_id:x.id});if(r&&r.error)throw r.error;cerrar();
        try{window.dispatchEvent(new CustomEvent('pd-caja-cambio'))}catch(_){}setTimeout(buscar,600)}
      catch(e){b.disabled=false;b.textContent='Sí, me llegó';const s=d.querySelector('[data-err]');s.style.display='block';s.textContent='No se pudo confirmar: '+String(e&&e.message||e)}};
    if('popover' in d)d.setAttribute('popover','manual');document.body.appendChild(d);try{d.showPopover&&d.showPopover()}catch(_){}sonar();
  }
  async function buscar(){
    if(buscando||abierta||document.hidden)return;if(document.getElementById('pdAlertaMoto')){setTimeout(buscar,3000);return}
    const c=cli();if(!c)return;buscando=true;
    try{const desde=new Date(Date.now()-3*864e5).toISOString();
      const r=await c.from('movimientos_caja').select('id,monto,descripcion,metodo,pedido_id,creado_en').eq('tipo','ingreso').not('metodo','is',null).is('recibido_confirmado_en',null).is('comprobante_url',null).gte('creado_en',desde).order('creado_en',{ascending:true}).limit(10);
      const x=((r&&r.data)||[]).find(m=>Number(m.monto)>0&&!(luego[m.id]>Date.now()));
      if(x&&!abierta)mostrar(x)}catch(_){}finally{buscando=false}
  }
  setInterval(buscar,15000);setTimeout(buscar,3500);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(buscar,500)});
  try{navigator.serviceWorker&&navigator.serviceWorker.addEventListener('message',()=>setTimeout(buscar,400))}catch(_){}
})();
