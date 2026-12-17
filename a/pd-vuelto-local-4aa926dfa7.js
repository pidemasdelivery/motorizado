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
  }};
  addEventListener('click',async e=>{
    const b=e.composedPath().find(n=>n.dataset&&n.dataset.vl);if(!b)return;
    e.stopImmediatePropagation();e.preventDefault();
    const id=b.dataset.vl,m=Number(b.dataset.m);if(b.disabled)return;
    const ok=await (window.pdConfirmar?window.pdConfirmar('¿El local te dio '+M(m)+' para el vuelto? Se suma a tu caja y se avisa a Pidemás.'):Promise.resolve(true));
    if(!ok)return;b.disabled=true;b.textContent='Guardando…';
    try{const r=await D().rpc('pd_moto_vuelto_local',{p_pedido:id,p_monto:m});if(r.error)throw r.error;est[id]=true;
      try{window.pdExito&&window.pdExito('Vuelto sumado a tu caja')}catch(_){}}
    catch(x){const t=String(x&&x.message||x);if(/Ya reportaste/.test(t))est[id]=true;else{b.disabled=false;b.textContent='El local me dio el vuelto';(window.pdAviso||alert)('No se pudo guardar: '+t)}}
    dibujar();
  },true);
})();
