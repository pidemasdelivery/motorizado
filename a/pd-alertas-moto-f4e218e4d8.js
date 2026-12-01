/* Alertas rápidas del admin al motorizado («Acércate a…», «Hay un recojo en…»): aparecen en grande hasta tocar «Entendido». */
(function(){
  if(window.__pdAlertasMoto)return;window.__pdAlertasMoto=true;
  const cli=()=>(typeof db!=='undefined'&&db)||window.db||null;
  const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let abierta=null,buscando=false;
  function sonar(){try{navigator.vibrate&&navigator.vibrate([400,150,400,150,900])}catch(_){}
    try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const ac=new A();[0,0.35,0.7].forEach(t=>{const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=880;g.gain.setValueAtTime(0.0001,ac.currentTime+t);g.gain.exponentialRampToValueAtTime(0.4,ac.currentTime+t+0.02);g.gain.exponentialRampToValueAtTime(0.0001,ac.currentTime+t+0.28);o.connect(g);g.connect(ac.destination);o.start(ac.currentTime+t);o.stop(ac.currentTime+t+0.3)});setTimeout(()=>ac.close(),1500)}catch(_){}}
  function mostrar(a){
    abierta=a.id;const d=document.createElement('div');d.id='pdAlertaMoto';
    d.style.cssText='position:fixed;inset:0;margin:0;border:0;width:100%;height:100%;max-width:none;max-height:none;overflow:auto;z-index:2147483646;background:rgba(31,26,23,.55);display:flex;align-items:center;justify-content:center;padding:20px;font-family:PdInter,Inter,system-ui,sans-serif';
    d.innerHTML=`<div role="alertdialog" aria-modal="true" style="width:100%;max-width:420px;background:#fff;border-radius:24px;padding:22px 20px 18px;box-shadow:0 20px 50px rgba(0,0,0,.3);display:flex;flex-direction:column;gap:12px;text-align:center">
      <span style="align-self:center;width:64px;height:64px;border-radius:50%;background:#FDEBDF;color:#C4410C;display:flex;align-items:center;justify-content:center"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/></svg></span>
      <span style="font-size:12.5px;font-weight:800;letter-spacing:.08em;color:#C4410C">ALERTA DE PIDEMÁS</span>
      <b style="font-size:22px;line-height:1.25;color:#1F1A17">${E(a.titulo)}</b>
      ${a.cuerpo?`<span style="font-size:16px;line-height:1.45;color:#4A3F38">${E(a.cuerpo)}</span>`:''}
      <span style="font-size:13px;color:#9A8578">${E(new Date(a.creado_en).toLocaleTimeString('es-PE',{hour:'numeric',minute:'2-digit'}))}</span>
      <button type="button" style="height:56px;border:0;border-radius:16px;background:#C4410C;color:#fff;font:800 17px PdInter,Inter,sans-serif;cursor:pointer;box-shadow:0 8px 18px rgba(196,65,12,.25);margin-top:4px">Entendido</button></div>`;
    d.querySelector('button').onclick=async()=>{d.remove();abierta=null;try{await cli().rpc('moto_alerta_vista',{p_id:a.id})}catch(_){}setTimeout(buscar,300)};
    if('popover' in d)d.setAttribute('popover','manual');document.body.appendChild(d);try{d.showPopover&&d.showPopover()}catch(_){}sonar();
  }
  async function buscar(){
    if(buscando||abierta||document.hidden)return;const c=cli();if(!c)return;buscando=true;
    try{const desde=new Date(Date.now()-3*3600e3).toISOString();
      const r=await c.from('alertas_motorizado').select('id,titulo,cuerpo,creado_en').is('visto_en',null).gte('creado_en',desde).order('creado_en',{ascending:true}).limit(1);
      const a=r&&r.data&&r.data[0];if(a&&!abierta)mostrar(a)}catch(_){}finally{buscando=false}
  }
  setInterval(buscar,20000);setTimeout(buscar,4000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(buscar,500)});
  try{navigator.serviceWorker&&navigator.serviceWorker.addEventListener('message',e=>{const m=e.data||{};if(m.type==='pd-push'&&m.data&&m.data.alerta)setTimeout(buscar,300)})}catch(_){}
})();
