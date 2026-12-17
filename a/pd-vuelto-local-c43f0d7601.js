/* Vuelto del local: el motorizado avisa que el local le dio el sencillo; se suma a su caja y se avisa a Pidemás */
(function(){
  if(window.PdVueltoLocal)return;
  const est={},pend={},D=()=>{try{return db}catch(e){return window.db}},M=n=>'S/ '+Number(n).toFixed(2);
  const dibujar=()=>{try{PdPasos.render()}catch(_){}};
  function cargar(id){
    if(id in est||pend[id])return;pend[id]=1;
    D().from('movimientos_caja').select('id').eq('pedido_id',id).eq('tipo','ingreso').ilike('descripcion','Vuelto del local%').limit(1)
      .then(r=>{delete pend[id];if(!r.error){est[id]=!!(r.data&&r.data.length);dibujar()}},()=>{delete pend[id]});
  }
  window.PdVueltoLocal={html(o,vu){
    if(!o||!o.id||!(vu>0.004))return '';cargar(o.id);
    if(!(o.id in est))return '';
    if(est[o.id])return '<div class="li" style="color:#15803D;font-weight:700"><span style="color:#15803D">✓ Vuelto del local en tu caja</span></div>';
    return '<button type="button" data-vl="'+o.id+'" data-m="'+vu.toFixed(2)+'" style="margin-top:6px;min-height:46px;border-radius:14px;border:1.5px solid #C4410C;background:#FFFFFF;color:#9A330A;font:inherit;font-size:15px;font-weight:800;cursor:pointer">El local me dio el vuelto</button>';
  },
  /* Pedido ya terminado: se puede reportar el vuelto que el local dio antes de la activación del botón */
  tarjeta(o,ef){
    if(!o||!o.id||ef===false||!/^(entregado|completado|finalizado)/i.test(String(o.estado||'')))return '';cargar(o.id);
    if(!(o.id in est))return '';
    if(est[o.id])return '<div class="li" style="color:#15803D;font-weight:700"><span style="color:#15803D">✓ Vuelto del local en tu caja</span></div>';
    return '<div class="sum"><div class="lbl">Vuelto del local</div><span style="font-size:14px;color:#6B5E55">¿El local te dio sencillo para el vuelto de este pedido? Escribe cuánto y se suma a tu caja.</span>'
      +'<input data-vlin inputmode="decimal" autocomplete="off" placeholder="Monto del vuelto (S/)" style="width:100%;box-sizing:border-box;height:50px;border-radius:14px;border:1.5px solid #F1E4DA;background:#FFFFFF;padding:0 16px;font:inherit;font-size:17px;font-weight:700;color:#1F1A17">'
      +'<button type="button" data-vl="'+o.id+'" data-m="" style="min-height:46px;border-radius:14px;border:1.5px solid #C4410C;background:#FFFFFF;color:#9A330A;font:inherit;font-size:15px;font-weight:800;cursor:pointer">Reportar vuelto del local</button></div>';
  }};
  addEventListener('click',async e=>{
    const b=e.composedPath().find(n=>n.dataset&&n.dataset.vl);if(!b)return;
    e.stopImmediatePropagation();e.preventDefault();
    const id=b.dataset.vl;if(b.disabled)return;let m=Number(b.dataset.m);
    if(!b.dataset.m){const i=b.parentNode.querySelector('[data-vlin]');m=Number(String(i&&i.value||'').replace(',','.'));if(!(m>0)){(window.pdAviso||alert)('Escribe cuánto vuelto te dio el local.');return}}
    const ok=await (window.pdConfirmar?window.pdConfirmar('¿El local te dio '+M(m)+' para el vuelto? Se suma a tu caja y se avisa a Pidemás.'):Promise.resolve(true));
    if(!ok)return;b.disabled=true;b.textContent='Guardando…';
    try{const r=await D().rpc('pd_moto_vuelto_local',{p_pedido:id,p_monto:m});if(r.error)throw r.error;est[id]=true;
      try{window.pdExito&&window.pdExito('Vuelto sumado a tu caja')}catch(_){}}
    catch(x){const t=String(x&&x.message||x);if(/Ya reportaste/.test(t))est[id]=true;else{b.disabled=false;b.textContent=b.dataset.m?'El local me dio el vuelto':'Reportar vuelto del local';(window.pdAviso||alert)('No se pudo guardar: '+t)}}
    dibujar();
  },true);
})();
