/* Pidemás Motorizado · avisa a Pidemás que la app está abierta (para ver en el admin qué motorizados están conectados). */
(function(){
  if(window.__pdLatidoMoto)return;window.__pdLatidoNeg=1;
  const movil=/android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent||'');
  const app=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;
  let ult=0;
  async function latir(){
    if(document.visibilityState!=='visible')return;
    if(Date.now()-ult<50000)return;
    let cli=null;try{cli=(typeof db!=='undefined'&&db)||window.db||null}catch(e){cli=window.db||null}if(!cli||!cli.auth||!cli.rpc)return;
    try{const s=await cli.auth.getSession();if(!s||!s.data||!s.data.session)return;
      ult=Date.now();await cli.rpc('pd_latido_motorizado',{p_movil:movil,p_app:app()})}catch(e){}
  }
  setTimeout(latir,4000);setInterval(latir,60000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(latir,1500)});
})();
