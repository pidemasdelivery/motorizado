/* ===== Pidemás · Motorizado · servicios por pasos =====
   Recojo y entrega, compra y encomienda con la misma vista por pasos que los pedidos de tienda.
   Usa las mismas acciones que ya tenía la app (aceptar, en camino, en agencia, cobrar, entregar). */
(function(){
  /* Foto con cámara (botón): la foto se toma o cambia solo tocando la cámara al pie de ella */
  const FCB_CSS='<style>.pdFc{position:relative;display:block;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent;border-radius:18px;border:1px solid #F1E4DA;background:#FDEBDD center/cover no-repeat;margin:0}button.pdFc{appearance:none;-webkit-appearance:none;padding:0;font:inherit;width:100%;color:inherit;min-height:0;height:auto}.pdFc .fcV{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:12px 60px 12px 14px;text-align:center;color:#6B5E55;font-size:14px;font-weight:700;line-height:1.35}.pdFc .fcCam{position:absolute;right:10px;bottom:10px;width:48px;height:48px;border-radius:50%;background:#C4410C;color:#FFFFFF;border:3px solid #FFFFFF;box-shadow:0 4px 12px rgba(196,65,12,.32);display:flex;align-items:center;justify-content:center;box-sizing:border-box}.pdFc .fcCam svg{width:22px;height:22px;display:block}.pdFc .fcOk{position:absolute;left:10px;top:10px;padding:4px 10px;border-radius:999px;background:#15803D;color:#FFFFFF;font-size:12px;font-weight:800}.pdFc:active{opacity:.92}</style>';
  const FCB_CAM='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
  const fcb=(u,ph,act,al,ok)=>`${FCB_CSS}<button type="button" class="pdFc" data-act="${act}" aria-label="${al}" style="aspect-ratio:16/10;${u?`background-image:url('${String(u).replace(/'/g,'%27').replace(/"/g,'&quot;')}');`:''}">${u?(ok?`<span class="fcOk">${ok}</span>`:''):`<span class="fcV">${ph}</span>`}<span class="fcCam">${FCB_CAM}</span></button>`;
  if(window.__pdPasosSvc||!window.PdPasos)return;window.__pdPasosSvc=1;
  const U=PdPasos.util,E=U.E,M=U.money;
  const L=()=>{try{return Array.isArray(orders)?orders:[]}catch(e){return []}};

  /* Servicios combinados: pedidos con el mismo grupo_servicio van juntos */
  function grupoH(o){if(!o||!o.grupo_servicio)return '';const G=L().filter(x=>x&&x.grupo_servicio===o.grupo_servicio&&String(x.id)!==String(o.id));if(!G.length)return '';
    const N={recojo_entrega:'Recojo y entrega',compra:'Compra',encomienda:'Encomienda'};
    return `<div style="border-radius:18px;border:1.5px solid #EBB896;background:#FFFFFF;padding:12px 14px;margin:0 0 12px;display:flex;flex-direction:column;gap:8px"><b style="font-size:15px;color:#9A330A">Servicio combinado</b><span style="font-size:14px;color:#6B5E55;line-height:1.4">Este pedido va junto con ${G.length>1?'estos servicios':'este servicio'} del mismo cliente:</span>${G.map(x=>`<button type="button" data-act="grp" data-id="${E(x.id)}" style="display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;min-height:48px;padding:8px 12px;border-radius:14px;border:1.5px solid #F1E4DA;background:#FFFFFF;font:inherit;font-size:15px;color:#1F1A17;text-align:left;cursor:pointer"><span style="flex:1;min-width:0"><b>${E(N[x.tipo_servicio]||'Pedido')}</b> · ${E(U.ref(x.id))}</span><span style="font-size:14px;font-weight:800;color:#C4410C">Ver</span></button>`).join('')}</div>`}
  const D=()=>{try{return db}catch(e){return window.db}};
  const ME=()=>{try{return moto}catch(e){return null}};
  /* quién cobra: moto (efectivo), pidemas (Yape o al final: el motorizado no cobra), pagado */
  const cobraDe=o=>{const c=String(o&&o.cobra||'');if(c)return c;const pm=String(o.pago_servicio_momento||'').toLowerCase();if(o.pago_acordado==='pagado'||pm==='pagado')return 'pagado';if(pm==='al_final'||String(o.metodo_pago||'').toLowerCase()==='yape')return 'pidemas';return 'moto'};
  const cobraPd=o=>cobraDe(o)==='pidemas';
  const tipo=o=>{const t=String(o?.tipo_servicio||'').toLowerCase();return t.includes('encomienda')?'enc':t.includes('compra')?'compra':t.includes('recojo')?'recojo':''};
  const esSvc=o=>!!o&&!!tipo(o);
  const st=o=>String(o?.estado||'').toLowerCase().trim();
  const yape=o=>String(o.metodo_pago||'').toLowerCase()==='yape';
  const efectivo=o=>!yape(o)&&String(o.metodo_pago||'').toLowerCase()!=='plim';
  const aCobrarD=o=>o.pago_acordado==='solo_delivery'?Number(o.costo_delivery||0):Number(o.total||0);
  /* Recojo y entrega: el local puede mandar a cobrar su pedido (cobro_pedido), aparte del delivery. Se cobran juntos al entregar pero se registran por separado */
  const cPed=o=>tipo(o)==='recojo'?Math.max(0,Number(o.cobro_pedido)||0):0;
  const cPedOk=o=>!!o.cobro_pedido_en;
  /* Recojo y entrega con compras: el motorizado compra en otros lugares, lo paga de su caja y al entregar cobra lo gastado (aparte del servicio) */
  const CMP=o=>tipo(o)==='recojo'&&Array.isArray(o.compras_recojo)?o.compras_recojo.filter(Boolean):[];
  const cmpFalta=o=>CMP(o).filter(x=>!x.comprado_en).length;
  const cCmp=o=>CMP(o).length&&!alFinal(o)?Math.max(0,Number(o.compras_total)||0):0;
  const cCmpOk=o=>!!o.compras_cobro_en;
  const cExt=o=>cPed(o)+cCmp(o);
  const metExt=o=>o.cobro_pedido_metodo||o.compras_cobro_metodo;
  const prepago=o=>cobraDe(o)==='pagado'||(tipo(o)==='compra'?false:(o.pago_acordado==='pagado'||(o.pago_confirmado===true&&!(Number(o.monto_recibido)>0))));
  /* compra: solo efectivo o Yape, y siempre se cobra (compra + servicio) al entregar */
  const compraCobrada=o=>tipo(o)==='compra'&&o.pago_confirmado===true&&Number(o.monto_recibido)>0;
  const momento=o=>{const m=String(o.pago_servicio_momento||'').toLowerCase();if(m)return m;if(o.pago_confirmado===true)return 'pagado';return yape(o)?'recojo_yape':'recojo_efectivo'};
  const alRecoger=o=>cobraDe(o)!=='moto'?false:typeof window.pdCobraAlRecoger==='function'?!!window.pdCobraAlRecoger(o):false;
  const cobroRecPend=o=>alRecoger(o)&&o.pago_confirmado!==true&&Number(o.total)>0&&!['asignado','entregado','cancelado'].includes(st(o));
  const alFinal=o=>cobraPd(o)||String(o.pago_servicio_momento||'').toLowerCase()==='al_final';
  const delEnt=o=>tipo(o)!=='enc'&&!alFinal(o)&&!alRecoger(o)&&!prepago(o)&&aCobrarD(o)>0;
  const aCobrar=o=>Math.round(((delEnt(o)?aCobrarD(o):0)+cExt(o))*100)/100;
  const cobroEntrega=o=>tipo(o)!=='enc'&&(delEnt(o)||cExt(o)>0);
  const cobradoEnt=o=>(!delEnt(o)||o.pago_confirmado===true)&&(!cPed(o)||cPedOk(o))&&(!cCmp(o)||cCmpOk(o));
  /* solo el pedido (el delivery ya se pagó aparte): el motorizado elige efectivo o Yape para ese cobro; la prueba del Yape se guarda aparte */
  const soloPed=o=>cExt(o)>0&&!delEnt(o);
  const pmYape=o=>soloPed(o)?((dr(o.id).pm||'efectivo')==='yape'):yape(o);
  const qPed=o=>soloPed(o)?{dest:'pedido',titulo:'Prueba del Yape del pedido'}:undefined;
  const servicio=o=>Number(o.costo_delivery)>0?Number(o.costo_delivery):(Number(o.subtotal)>0?Math.max(0,Number(o.total)-Number(o.subtotal)):Number(o.total)||0);
  /* compra ya pagada por el cliente en la tienda: el motorizado no paga nada, solo recoge, y al entregar cobra solo el delivery */
  const cPagada=o=>tipo(o)==='compra'&&/compra ya pagada/i.test(String(o.observaciones||''));
  const sinMonto=o=>tipo(o)==='compra'&&!(Number(o.subtotal)>0)&&!(cPagada(o)&&lugaresCompra(o).every(q=>q.hecho));
  const draft=id=>{const d=window.__pidemasCashDrafts||{};return d[String(id)]||''};
  const setDraft=(id,v)=>{(window.__pidemasCashDrafts=window.__pidemasCashDrafts||{})[String(id)]=v};
  const extra=o=>{try{return typeof extractRecojoEntregaExtra==='function'?extractRecojoEntregaExtra(o.observaciones):{}}catch(e){return {}}};
  /* lista de productos: una línea por producto (cantidad + producto); también separa listas viejas escritas con comas */
  const IT_Q=/^(\d+(?:[.,/]\d+)?(?:\s*(?:kg|kilos?|kilogramos?|g|gr|gramos?|l|lt|litros?|ml|unid\.?|unidades?|und\.?|docenas?|paquetes?|bolsas?|cajas?|sobres?|latas?|botellas?|six ?packs?|porciones?|platos?|cuartos?|medios?))?)\s*(?:x|×|-|:)?\s+(.+)$/i;
  function itLineas(t){t=String(t||'').trim();if(!t)return [];let L=t.split(/\r?\n/).map(x=>x.replace(/^[\s•·\-*]+/,'').trim()).filter(Boolean);
    if(L.length===1&&/,/.test(L[0])){const p=L[0].split(/\s*[,;]\s*(?=\d)/).map(x=>x.trim()).filter(Boolean);if(p.length>1)L=p}return L}
  function itRows(t){const L=itLineas(t);if(!L.length)return '';let sum=0,np=0;
    const rows=L.map(x=>{let pr='';const pm=x.match(/^(.*?[A-Za-zÁÉÍÓÚáéíóúÑñ].*?)\s*(?:·|-|=|:)?\s*(?:S\/\.?\s*)?(\d+(?:[.,]\d{1,2})?)\s*$/);if(pm){pr=Number(pm[2].replace(',','.'));x=pm[1].trim();sum+=pr;np++}
      const m=x.match(IT_Q);return `<div style="display:flex;gap:10px;align-items:baseline;font-size:15.5px;line-height:1.45;color:#1F1A17"><span style="flex:1;min-width:0;overflow-wrap:anywhere;color:#1F1A17">${m?`<b style="font-weight:800">${E(m[1])}</b> `:''}${E(m?m[2]:x)}</span>${pr!==''?`<b style="flex:none;font-weight:800;color:#1F1A17">S/ ${pr.toFixed(2)}</b>`:''}</div>`});
    return rows.join('')+(np>1?`<div style="display:flex;gap:10px;align-items:baseline;font-size:15.5px;border-top:1px solid #F1E4DA;padding-top:6px;color:#1F1A17"><span style="flex:1">Total</span><b style="font-weight:800">S/ ${sum.toFixed(2)}</b></div>`:'')}
  /* tarjeta de persona/lugar: solo nombre, dirección (si hay) y botones Ir · Llamar · WhatsApp */
  function pCard(nom,dir,ref,mapa,tel,wa,borde){const d=String(dir||'').replace(/https?:\/\/\S+/g,'').trim(),r=String(ref||'').trim();
    return `<div class="sum" style="gap:10px${borde?';border-color:#C4410C':''}">`+U.who(nom||'Cliente',d?E(d)+(r?'<br>Ref.: '+E(r):''):'','',true)+U.contact(mapa||'',tel||'',wa||'')+`</div>`}
  function itCard(lbl,t){const r=itRows(t);if(!r)return '';return `<div class="sum" style="gap:8px"><div class="lbl">${lbl}</div>`+r+`</div>`}
  const link=v=>{const t=String(v||'').trim();if(!t)return '';return /^https?:\/\//i.test(t)?t:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(t)};
  const arr=v=>{if(Array.isArray(v))return v;try{const p=JSON.parse(v||'[]');return Array.isArray(p)?p:[]}catch(e){return []}};
  let abierto=null,error='',info='';
  const DR={};const dr=id=>DR[id]||(DR[id]={modo:null,monto:'',gasto:'',caja:'',pk:{}});

  /* observaciones del pedido sin lo que el sistema ya muestra en otro lugar (campos, pagos, cambios de pago, tokens): solo lo que escribió el cliente o quien lo atiende */
  function notaLibre(s){
    let t=String(s||'');
    t=t.replace(/__PIDEMAS_[A-Z_]+__\s*\{[^{}]*\}/g,' ').replace(/\[COMPROBANTE_YAPE:[^\]]*\]/gi,' ').replace(/https?:\/\/\S+/g,' ');
    t=t.replace(/CAMBIO DE PAGO:[^|]*/gi,' ');
    t=t.replace(/(?:Servicio marcado como PAGADO|Pago en efectivo|Pago por Yape|Paga quien (?:envía|recibe)|El cliente paga al final)[^|]*/gi,' ');
    t=t.replace(/(?:Pide el servicio|Varios recojos|Varias compras|Varias encomiendas|Ubicación(?: de recojo| de entrega| del cliente)?|Referencia de recojo|Pedido a nombre de|Qué se lleva|Entregar a|Compra solicitada|Monto de la compra|Comprobante|DNI\/RUC|Nombre comprobante|Razón social|Dirección fiscal|Lugar de compra|Tipo de encomienda|DNI de quien (?:envía|recibe)|¿De dónde desea la compra\?|¿Qué desea que compremos\?)\s*:[^|]*?(?=\s+(?:Pide el servicio|Ubicación|Referencia de recojo|Pedido a nombre|Qué se lleva|Entregar a|Compra solicitada|Monto de la compra|Comprobante|DNI|Nombre comprobante|Razón social|Dirección fiscal|Lugar de compra|Tipo de encomienda|CAMBIO DE PAGO)\b|\s*\||$)/gi,' ');
    t=t.replace(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+){2,}\b/g,' ');
    const SIS=/^(Creado por Pidem[aá]s|Editado por Pidem[aá]s|Pedido desde la web|Distancia:|Paga a Pidem[aá]s|El cliente le paga la compra|El cliente paga la compra y el delivery|El cliente paga el servicio)/i;/* líneas del sistema que ya se ven en el pedido */
    const L=t.split(/\||·/).map(x=>x.replace(/\s+/g,' ').trim()).filter(x=>x&&!SIS.test(x));return (window.pdNotas?pdNotas(L):L).join(' · ');
  }
  /* ---------- datos de compra (vienen escritos en las observaciones) ---------- */
  function compra(o){
    const raw=String(o.observaciones||'').replace(/__PIDEMAS_[A-Z_]+__\s*\{[^{}]*\}/g,'').replace(/\[COMPROBANTE_YAPE:[^\]]*\]/gi,'').replace(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+){2,}\b/g,'');
    const get=(...ls)=>{for(const l of ls){const x=l.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');const m=raw.match(new RegExp('(?:^|[|]\\s*)'+x+'\\s*:\\s*([^|]*)','i'));if(m&&m[1].trim())return m[1].trim()}return ''};
    const ubi=get('Ubicación','Ubicación del cliente');
    return {url:(String(o.direccion_recojo||get('Lugar de compra','¿De dónde desea la compra?')||'').match(/https?:\/\/\S+/)||[''])[0],lugar:String(o.direccion_recojo||get('Lugar de compra','¿De dónde desea la compra?')||'').replace(/https?:\/\/\S+/g,'').split('·').map(x=>x.replace(/[\s,|-]+$/,'').trim()).filter(Boolean).filter((x,i,a)=>a.findIndex(y=>y.toLowerCase()===x.toLowerCase())===i).filter((x,i,a)=>i===0||i===a.length-1).join(' · '),detalle:get('Compra solicitada','¿Qué desea que compremos?')||String(o.detalle_compra||'').trim(),mc:Number(String(get('Monto de la compra')||'').replace(/s\/\s*/i,'').replace(',','.'))||0,
      comp:get('Comprobante'),doc:get('DNI/RUC'),cnom:get('Nombre comprobante'),craz:get('Razón social'),cdir:get('Dirección fiscal'),ubi:link(ubi),
      obs:notaLibre(raw)};
  }
  function notas(o){const x=extra(o);let n=String(x.clean||'');try{if(typeof cleanDeliveryTariffFromObservaciones==='function')n=cleanDeliveryTariffFromObservaciones(n)}catch(_){}
    try{if(typeof window.pdLimpiarNotas==='function')n=window.pdLimpiarNotas(n)}catch(_){}
    n=String(n||'').replace(/(?:^|[|·])\s*Ubicaci[oó]n[^:|·]*:\s*[^|·]*/gi,'').replace(/https?:\/\/\S+/g,'').replace(/servicio marcado como PAGADO[^|·]*/ig,'').replace(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+){2,}\b/g,'').replace(/__PIDEMAS_[A-Z_]+__\s*\{[^{}]*\}/g,'').replace(/^[\s|·]+|[\s|·]+$/g,'').trim();return notaLibre(n)}

  /* ---------- encomienda: paquetes y guías ---------- */
  function paquetes(o){
    const px=arr(o.paquetes_extra).filter(x=>x&&Number(x.numero)>1);
    const ex=px.length?px.map(x=>({numero:x.numero,agencia:x.agencia,destino:x.destino,tipoPago:x.tipo_pago,recibe:x.recibe_nombre,recibeTel:x.recibe_telefono,recibeDni:x.recibe_dni}))
      :((typeof extractEncomiendaPackages==='function'?extractEncomiendaPackages(o.observaciones):[])||[]);
    const r1={recibe:o.nombre_receptor||'',recibeTel:o.telefono_receptor||'',recibeDni:o.dni_receptor||''};
    return [Object.assign({numero:1,agencia:o.agencia_destino||'',destino:o.destino_final||o.direccion_entrega||'',tipoPago:o.tipo_pago_encomienda},r1)]
      .concat(ex.map(p=>Object.assign({numero:Number(p.numero)||0,agencia:p.agencia||'',destino:p.destino||'',tipoPago:p.tipoPago},p.recibe!==undefined?{recibe:p.recibe||'',recibeTel:p.recibeTel||'',recibeDni:p.recibeDni||''}:r1)))
      .filter((p,i,a)=>p.numero&&a.findIndex(x=>x.numero===p.numero)===i);
  }
  const guardados=o=>{const g=arr(o.paquetes_envio).slice();if(!g.some(x=>Number(x.numero)===1)&&o.guia_url){const sc=String(o.clave_guia||'').trim()==='SIN_CLAVE';g.push({numero:1,guia_url:o.guia_url,clave:sc?'':String(o.clave_guia||''),sin_clave:sc||(!o.clave_guia&&String(o.observaciones||'').includes('SIN_CLAVE_GUIA_CONFIRMADO'))})}return g};
  const pkgOk=p=>!!(p&&(p.enviado_whatsapp||((p.sin_guia||(p.guia_url&&p.guia_url!=='whatsapp'&&p.guia_url!=='sin_guia'))&&(p.sin_clave||String(p.clave||'').trim()))));
  const completo=o=>{const g=guardados(o);return paquetes(o).every(p=>pkgOk(g.find(x=>Number(x.numero)===p.numero)))};
  const enAgencia=o=>o.pedido_en_agencia===true||String(o.pedido_en_agencia||'').toLowerCase()==='true';
  const pagoAg=o=>o.tipo_pago_encomienda==='pago_en_agencia';
  const cajaPago=o=>String(o.observaciones||'').includes('PAGO_ENCOMIENDA_CAJA_CONFIRMADO');
  function waAdmin(){const c=typeof window.pdYapeCfg==='function'?window.pdYapeCfg():null;let ph=String(c&&c.whatsapp_admin||'986233533').replace(/\D/g,'');if(ph.length===9)ph='51'+ph;return ph}
  function textoGuia(o,p,clave,sin){
    return ['*PIDEMÁS · GUÍA DE ENCOMIENDA*','Pedido #'+String(o.id).slice(0,8).toUpperCase(),'Paquete '+p.numero+': '+([p.agencia,p.destino].filter(Boolean).join(' → ')||'—'),
      'Clave de recojo: '+(sin?'la agencia no dio clave':clave),'Cliente: '+(o.nombre_remitente||o.nombre_cliente||'—')+((o.telefono_remitente||o.telefono_cliente)?' · '+(o.telefono_remitente||o.telefono_cliente):''),
      'Motorizado: '+String(ME()?.nombre_completo||'').trim(),'(Foto de la guía adjunta)'].join('\n');
  }
  async function marcarEnviado(o,n,sin){
    const lista=guardados(o).filter(x=>Number(x.numero)!==n&&!(x.guia_url==='whatsapp'));
    lista.push({numero:n,enviado_whatsapp:true,sin_clave:!!sin,enviado_en:new Date().toISOString()});
    lista.sort((a,b)=>a.numero-b.numero);
    const patch={paquetes_envio:lista};
    if(completo({...o,paquetes_envio:lista})){patch.guia_url='whatsapp';patch.clave_guia='ENVIADA_POR_WHATSAPP'}
    const {data,error:e}=await D().from('pedidos').update(patch).eq('id',o.id).eq('motorizado_id',ME().id).select('id').maybeSingle();
    if(e)throw new Error(e.message);if(!data)throw new Error('Supabase no confirmó el registro del envío.');
    Object.assign(o,patch);return completo(o);
  }
  const abrirWa=url=>{if(typeof window.pdOpenWhatsApp==='function')window.pdOpenWhatsApp(url);else window.open(url,'_blank')};
  /* ---------- Encomiendas con varios paquetes y agencias ---------- */
  const pagoTx=t=>t==='pago_en_agencia'?'Pago en agencia':t==='pago_a_destino'?'Pago a destino':'Pago: '+(t||'—');
  /* paquete con el mismo diseño del Admin: filas Ruta, Pago del envío, Recibe · nombre, DNI y Número */
  function pkgRows(p){const li=(k,v)=>`<div class="li"><span>${k}</span><b style="text-align:right;overflow-wrap:anywhere">${v}</b></div>`,tel=String(p.recibeTel||'').replace(/\D/g,'');
    return `<div class="lbl">Paquete ${p.numero}</div>`+li('Ruta',E([p.agencia,p.destino].filter(Boolean).join(' → ')||'—'))+li('Pago del envío',E(pagoTx(p.tipoPago)))+
      li('Recibe',E(p.recibe||'—')+([p.recibeDni?'DNI '+E(p.recibeDni):'',tel?`<a href="tel:${E(tel)}" style="color:inherit;text-decoration:none">${E(p.recibeTel)}</a>`:''].filter(Boolean).length?`<div style="font-weight:500;font-size:13.5px;color:#6B5E55">${[p.recibeDni?'DNI: '+E(p.recibeDni):'',tel?`Número: <a href="tel:${E(tel)}" style="color:inherit;text-decoration:none">${E(p.recibeTel)}</a>`:''].filter(Boolean).join('<br>')}</div>`:''))}
  const cap1=v=>String(v||'').charAt(0).toUpperCase()+String(v||'').slice(1);
  function pkgHtml(p){return `<div class="sum">${pkgRows(p)}</div>`}

  const claveAg=n=>String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
  function grupos(o){const out=[];paquetes(o).forEach(p=>{const k=claveAg(p.agencia);let g=out.find(x=>x.clave===k);if(!g)out.push(g={clave:k,agencia:p.agencia,paquetes:[]});g.paquetes.push(p)});return out}
  const procDe=(o,g)=>arr(o.agencias_proceso).find(x=>claveAg(x.agencia)===g.clave);
  /* compatibilidad: encomiendas que ya estaban en agencia con el flujo anterior (una sola agencia) */
  const legado=(o,gi)=>gi===0&&enAgencia(o)&&!arr(o.agencias_proceso).length;
  function grupoPagado(o,g,gi){const pr=procDe(o,g);return !!(pr&&pr.pago_en)||(legado(o,gi)&&cajaPago(o))||(grupos(o).length===1&&cajaPago(o))}
  function grupoListo(o,g,gi){const sv=guardados(o);const debe=g.paquetes.some(p=>p.tipoPago==='pago_en_agencia');
    return (!debe||grupoPagado(o,g,gi))&&g.paquetes.every(p=>pkgOk(sv.find(x=>Number(x.numero)===p.numero)))}
  function montoAg(o,g,gi){const pr=procDe(o,g);if(pr&&pr.pago_en)return Number(pr.pago_monto)||0;return grupoPagado(o,g,gi)?Number(o.monto_pagado_agencia)||0:null}
  function pagadoTxt(o,g,gi){const pr=procDe(o,g);if(!g.paquetes.some(p=>p.tipoPago==='pago_en_agencia'))return '';
    return grupoPagado(o,g,gi)?U.st('Pago en '+E(g.agencia||'agencia')+' registrado'+(pr&&pr.pago_monto?' · '+M(pr.pago_monto):''),'ok'):''}
  function agActual(o){const GR=grupos(o);for(let gi=0;gi<GR.length;gi++){const g=GR[gi],pr=procDe(o,g);if(((pr&&pr.llegada_en)||legado(o,gi))&&!grupoListo(o,g,gi))return {g,gi}}return null}
  function gruposOrden(o){const GR=grupos(o).map((g,gi)=>({g,gi}));const t=x=>{const pr=procDe(o,x.g);return pr&&pr.llegada_en?new Date(pr.llegada_en).getTime():legado(o,x.gi)?1:Infinity};return GR.sort((a,b)=>t(a)-t(b)||a.gi-b.gi)}
  async function guardarProceso(o,lista,extra){
    const patch=Object.assign({agencias_proceso:lista},extra||{});
    const {data,error:e}=await D().from('pedidos').update(patch).eq('id',o.id).eq('motorizado_id',ME().id).select('id').maybeSingle();
    if(e)throw new Error(e.message);if(!data)throw new Error('Supabase no confirmó el cambio. Verifica que el pedido siga asignado a ti.');
    Object.assign(o,patch);
  }
  async function llegarAgencia(o,gi){
    error='';info='';const g=grupos(o)[gi];if(!g)return;
    const act=agActual(o);if(act&&act.gi!==gi){error='Primero termina en '+(act.g.agencia||'la agencia actual')+'.';return}
    const lista=arr(o.agencias_proceso).filter(x=>claveAg(x.agencia)!==g.clave);lista.push({agencia:g.agencia,llegada_en:new Date().toISOString()});
    try{await guardarProceso(o,lista,enAgencia(o)?{}:{pedido_en_agencia:true});info='Llegaste a '+(g.agencia||'la agencia')+'. '+(g.paquetes.some(p=>p.tipoPago==='pago_en_agencia')?'Registra el pago y luego sube las guías.':'Sube las guías de sus paquetes.');try{await loadOrders()}catch(_){}}
    catch(e){error='No se pudo registrar la llegada: '+(e.message||e)}
  }
  /* corregir el pago en una agencia mientras sigues en ella (antes de terminar sus guías) */
  async function corregirPagoAgencia(o,gi){
    error='';info='';const g=grupos(o)[gi];if(!g)return;const d=dr(o.id),pr=procDe(o,g)||{};
    const pp=g.paquetes.filter(p=>p.tipoPago==='pago_en_agencia'),porPaq=pp.length>1,montos={};
    let v;if(porPaq){for(const p of pp){const x=Number(String(d['cp'+gi+'_'+p.numero]||'').trim().replace(',','.'));if(!(x>0)){error='Escribe cuánto pagaste por el paquete '+p.numero+'.';return}montos[p.numero]=Math.round(x*100)/100}
      v=Object.values(montos).reduce((a,b)=>a+b,0)}
    else v=Number(String(d['cj'+gi]||'').trim().replace(',','.'));
    if(!(v>0)){error='Escribe cuánto pagaste en '+(g.agencia||'la agencia')+'.';return}
    v=Math.round(v*100)/100;const antes=Number(pr.pago_monto)||0;
    if(Math.abs(v-antes)<0.005&&!porPaq){delete d['fix'+gi];return}
    if(!(await pdConfirmar('¿Corregir el pago en '+(g.agencia||'la agencia')+' de '+M(antes)+' a '+M(v)+'?\nSe actualiza en tu caja.')))return;
    const desc='PAGO DE ENCOMIENDA · Agencia '+(g.agencia||'');
    try{
      const {data:mv,error:me}=await D().from('movimientos_caja').update({monto:v}).eq('motorizado_id',ME().id).eq('pedido_id',o.id).eq('tipo','retiro').eq('descripcion',desc).select('id');
      if(me)throw me;if(!mv||!mv.length)throw new Error('No se encontró el pago en tu caja.');
      const lista=arr(o.agencias_proceso).map(x=>claveAg(x.agencia)===g.clave?Object.assign({},x,{pago_monto:v},porPaq?{pago_paquetes:montos}:{}):x);
      const total=Math.round(lista.reduce((a,x)=>a+(Number(x.pago_monto)||0),0)*100)/100;
      await guardarProceso(o,lista,{monto_pagado_agencia:total});delete d['fix'+gi];delete d['cj'+gi];pp.forEach(p=>delete d['cp'+gi+'_'+p.numero]);
      info='Pago en '+(g.agencia||'la agencia')+' corregido: '+M(v)+'.';
      try{await loadOrders()}catch(_){}try{window.loadCash&&window.loadCash()}catch(_){}
    }catch(e){error='No se pudo corregir: '+(e.message||e)}
  }
  async function pagarEnAgencia(o,gi){
    error='';info='';const g=grupos(o)[gi];if(!g)return;const d=dr(o.id);
    /* varios paquetes en la misma agencia: cada uno va a un cliente distinto, así que se anota lo que costó el envío de cada uno */
    const pp=g.paquetes.filter(p=>p.tipoPago==='pago_en_agencia'),porPaq=pp.length>1,montos={};
    let v;if(porPaq){for(const p of pp){const x=Number(String(d['cp'+gi+'_'+p.numero]||'').trim().replace(',','.'));if(!(x>0)){error='Escribe cuánto pagaste por el paquete '+p.numero+'.';return}montos[p.numero]=Math.round(x*100)/100}
      v=Object.values(montos).reduce((a,b)=>a+b,0)}
    else v=Number(String(d['cj'+gi]||'').trim().replace(',','.'));
    if(!(v>0)){error='Escribe cuánto pagaste en '+(g.agencia||'la agencia')+'.';return}
    if(!(await pdConfirmar('¿Registrar '+M(v)+' pagados en '+(g.agencia||'la agencia')+'? Sale de tu caja.')))return;
    const desc='PAGO DE ENCOMIENDA · Agencia '+(g.agencia||'');
    try{
      const {data:ya}=await D().from('movimientos_caja').select('id,monto').eq('motorizado_id',ME().id).eq('pedido_id',o.id).eq('tipo','retiro').eq('descripcion',desc).limit(1);
      let monto=Math.round(v*100)/100;
      if(ya&&ya.length)monto=Number(ya[0].monto)||monto;
      else{const {error:me}=await D().from('movimientos_caja').insert({motorizado_id:ME().id,pedido_id:o.id,tipo:'retiro',monto,descripcion:desc});if(me)throw me}
      const lista=arr(o.agencias_proceso).map(x=>claveAg(x.agencia)===g.clave?Object.assign({},x,{pago_monto:monto,pago_en:new Date().toISOString()},porPaq?{pago_paquetes:montos}:{}):x);
      if(!lista.some(x=>claveAg(x.agencia)===g.clave))lista.push(Object.assign({agencia:g.agencia,llegada_en:new Date().toISOString(),pago_monto:monto,pago_en:new Date().toISOString()},porPaq?{pago_paquetes:montos}:{}));
      const total=Math.round(lista.reduce((a,x)=>a+(Number(x.pago_monto)||0),0)*100)/100;
      const extra={monto_pagado_agencia:total};
      const pend=grupos(o).filter(x=>x.paquetes.some(p=>p.tipoPago==='pago_en_agencia')&&!(lista.find(y=>claveAg(y.agencia)===x.clave&&y.pago_en)));
      if(!pend.length){const obs=String(o.observaciones||''),tag='PAGO_ENCOMIENDA_CAJA_CONFIRMADO';if(!obs.includes(tag))extra.observaciones=(obs?obs+' | ':'')+tag}
      await guardarProceso(o,lista,extra);delete d['cj'+gi];pp.forEach(p=>delete d['cp'+gi+'_'+p.numero]);
      info='Pago en '+(g.agencia||'la agencia')+' registrado: '+M(monto)+'. Ahora sube las guías.';
      try{await loadOrders()}catch(_){}try{window.loadCash&&window.loadCash()}catch(_){}
    }catch(e){error='No se pudo registrar el pago: '+(e.message||e)}
  }
  function entregasExtra(o,e){
    const L=tipo(o)==='recojo'&&Array.isArray(o.puntos_entrega)?o.puntos_entrega.filter(Boolean):[];if(!L.length)return '';
    const falta=L.filter(x=>!x.entregado_en).length;
    return `<div class="lbl" style="margin-top:6px">Entregas adicionales · ${L.length-falta} de ${L.length} listas</div>`+
      (falta?U.note('Deja también estas entregas y márcalas al dejarlas. El cobro y el cierre se hacen en la entrega 1.'):'')+
      L.map(x=>{const mp=U.maps(x.lat,x.lng,x.direccion,x.ubicacion||'');return pCard(x.nombre||'Quien recibe',x.direccion,x.referencia,mp,x.telefono)+(x.que?itCard('Se lleva',x.que):'')+
        (x.entregado_en?U.st('Entregado','ok'):e>=2&&e<9?`<button type="button" class="b o" data-act="en${E(x.n)}">Ya entregué en la entrega ${E(x.n)}</button>`:'')}).join('');
  }
  /* recojo y entrega con varias entregas: marca la entrega n (2, 3…) como entregada */
  async function marcarEntrega(o,n){
    error='';info='';if(!(await pdConfirmar('¿Ya entregaste en la entrega '+n+'?')))return;
    const lista=(Array.isArray(o.puntos_entrega)?o.puntos_entrega:[]).map(x=>Number(x.n)===n?Object.assign({},x,{entregado_en:new Date().toISOString()}):x);
    const {data,error:e}=await D().from('pedidos').update({puntos_entrega:lista}).eq('id',o.id).eq('motorizado_id',ME().id).select('id').maybeSingle();
    if(e||!data){error='No se pudo marcar la entrega '+n+': '+(e?e.message:'Supabase no confirmó el cambio.');return}
    o.puntos_entrega=lista;const f=lista.filter(x=>!x.entregado_en).length;info=f?'Entrega '+n+' lista. Te falta'+(f===1?'':'n')+' '+f+'.':'Ya hiciste todas las entregas adicionales.';
    try{await loadOrders()}catch(_){}
  }
  /* marca un punto de recojo adicional como recogido */
  async function marcarPunto(o,n){
    error='';info='';
    const esC=tipo(o)==='compra';if(!(await pdConfirmar(esC?'¿Ya compraste en el lugar '+n+'?':'¿Ya recogiste en el punto '+n+'?')))return;
    const lista=(Array.isArray(o.puntos_recojo)?o.puntos_recojo:[]).map(x=>Number(x.n)===n?Object.assign({},x,{recogido_en:new Date().toISOString()}):x);
    const {data,error:e}=await D().from('pedidos').update({puntos_recojo:lista}).eq('id',o.id).eq('motorizado_id',ME().id).select('id').maybeSingle();
    if(e||!data){error='No se pudo marcar el punto '+n+': '+(e?e.message:'Supabase no confirmó el cambio.');return}
    o.puntos_recojo=lista;const f=lista.filter(x=>!x.recogido_en).length;info=esC?(f?'Lugar '+n+' listo. Te falta'+(f===1?'':'n')+' '+f+'.':'Ya compraste en los lugares adicionales. Registra cuánto gastaste en total.'):f?'Punto '+n+' recogido. Te falta'+(f===1?'':'n')+' '+f+'.':'Recogiste en todos los puntos. Ya puedes ir a entregar.';
    try{await loadOrders()}catch(_){}
  }
  /* Guía de encomienda: la foto se sube a Supabase y la clave queda guardada en el pedido */
  function achicar(file){return new Promise(res=>{try{const u=URL.createObjectURL(file),img=new Image();
    img.onload=()=>{try{const max=1600,r=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*r);c.height=Math.round(img.height*r);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>res(b&&b.size?b:file),'image/jpeg',0.82)}catch(_){res(file)}};
    img.onerror=()=>{URL.revokeObjectURL(u);res(file)};img.src=u}catch(_){res(file)}})}
  async function guardarGuia(o,n,dato){
    const lista=guardados(o).filter(x=>Number(x.numero)!==n);
    lista.push(Object.assign({numero:n},dato));lista.sort((a,b)=>a.numero-b.numero);
    const patch={paquetes_envio:lista};
    if(completo({...o,paquetes_envio:lista})){const ok=lista.filter(x=>x.guia_url&&x.guia_url!=='whatsapp'&&!x.sin_guia);
      patch.guia_url=(ok[0]&&ok[0].guia_url)||(lista.every(x=>x.sin_guia)?'sin_guia':'whatsapp');
      patch.clave_guia=lista.every(x=>x.sin_clave)?'SIN_CLAVE':lista.map(x=>x.sin_clave?'P'+x.numero+': sin clave':(lista.length>1?'P'+x.numero+': ':'')+String(x.clave||'')).join(' | ')}
    const {data,error:e}=await D().from('pedidos').update(patch).eq('id',o.id).eq('motorizado_id',ME().id).select('id').maybeSingle();
    if(e)throw new Error(e.message);if(!data)throw new Error('Supabase no confirmó el registro de la guía.');
    Object.assign(o,patch);return completo(o);
  }
  async function subirGuia(o,n){
    error='';info='';const d=dr(o.id).pk[n]||(dr(o.id).pk[n]={});
    if(!d.file&&!d.sinG){error='Toma la foto de la guía o voucher del paquete '+n+', o marca que la agencia no dio guía.';return}
    const clave=String(d.clave||'').trim();
    if(!d.sin&&!clave){error='Escribe la clave del paquete '+n+' o marca que la agencia no dio clave.';return}
    if(d.subiendo)return;d.subiendo=true;PdPasos.render();
    try{
      let url=null;
      if(!d.sinG){const {data:au}=await D().auth.getUser();const uid=au&&au.user&&au.user.id;if(!uid)throw new Error('Vuelve a iniciar sesión.');
      const blob=await achicar(d.file),path=uid+'/guias/'+o.id+'_p'+n+'_'+Date.now()+'.jpg',b=D().storage.from('fotos-motorizados');
      const up=await b.upload(path,blob,{cacheControl:'3600',upsert:false,contentType:'image/jpeg'});if(up.error)throw new Error('No se pudo subir la foto: '+up.error.message);
      url=b.getPublicUrl(path)?.data?.publicUrl;if(!url)throw new Error('No se obtuvo el enlace de la foto.')}
      const all=await guardarGuia(o,n,Object.assign({guia_url:url,clave:d.sin?'':clave,sin_clave:!!d.sin,subido_en:new Date().toISOString()},d.sinG?{sin_guia:true}:{}));
      try{if(d.url)URL.revokeObjectURL(d.url)}catch(_){}delete dr(o.id).pk[n];
      info=all?'Listo: guardaste todas las guías. Ya puedes terminar la encomienda.':'Guía del paquete '+n+' guardada. Pidemás ya la ve.';
      try{await loadOrders()}catch(_){}
    }catch(e){d.subiendo=false;error=String(e&&e.message||e)}
  }
  function compartirGuia(o,n){
    const sv=guardados(o).find(x=>Number(x.numero)===n);if(!sv)return;
    const p=paquetes(o).find(x=>x.numero===n)||{numero:n};
    const txt=textoGuia(o,p,String(sv.clave||''),!!sv.sin_clave).replace('(Foto de la guía adjunta)','Foto de la guía: '+(sv.guia_url||''));
    abrirWa('https://wa.me/'+waAdmin()+'?text='+encodeURIComponent(txt));
  }
  async function enviarGuia(o,n,chat){
    error='';info='';const d=dr(o.id).pk[n]||{};
    if(!d.file&&!chat){error='Toma la foto de la guía o voucher del paquete '+n+'.';return}
    if(!d.sin&&!String(d.clave||'').trim()){error='Escribe la clave del paquete '+n+' o marca que la agencia no dio clave.';return}
    const p=paquetes(o).find(x=>x.numero===n)||{numero:n};const txt=textoGuia(o,p,String(d.clave||'').trim(),!!d.sin);
    const done=async()=>{try{const all=await marcarEnviado(o,n,d.sin);delete dr(o.id).pk[n];info=all?'Listo: enviaste todas las guías a Pidemás. Ya puedes terminar la encomienda.':'Paquete '+n+' enviado a Pidemás.';try{await loadOrders()}catch(_){}}
      catch(e){error='Se abrió WhatsApp, pero no se pudo registrar el envío: '+(e.message||e)}};
    if(chat){abrirWa('https://wa.me/'+waAdmin()+'?text='+encodeURIComponent(txt.replace('(Foto de la guía adjunta)','(Te envío la foto de la guía)')));info='En el chat de Pidemás toca la cámara, toma la foto de la guía y envía.';await done();return}
    try{const fl=new File([d.file],'guia_paquete_'+n+'.'+(((d.file.type||'').split('/')[1]||'jpg').replace('jpeg','jpg')),{type:d.file.type||'image/jpeg'});
      if(navigator.canShare&&navigator.canShare({files:[fl]})){try{await navigator.share({files:[fl],text:txt,title:'Guía paquete '+n});await done()}catch(err){if(err&&err.name==='AbortError')error='No se envió la guía. Vuelve a tocar el botón y elige WhatsApp → Pidemás.';else{abrirWa('https://wa.me/'+waAdmin()+'?text='+encodeURIComponent(txt));await done()}}return}}catch(_){}
    abrirWa('https://wa.me/'+waAdmin()+'?text='+encodeURIComponent(txt.replace('(Foto de la guía adjunta)','(Te adjunto la foto de la guía)')));info='Adjunta la foto de la guía en el chat de WhatsApp de Pidemás.';await done();
  }

  /* ---------- cobros y compra (mismas reglas que la ventana anterior) ---------- */
  async function cobrarAlRecoger(o){
    const d=dr(o.id),modo=(momento(o)==='recojo_yape'?'yape':'efectivo'),total=Number(o.total)||0;let paga=total;
    if(modo==='efectivo'){const raw=String(d.monto||'').trim();paga=raw===''?total:Number(raw.replace(',','.'));if(!(paga>=total-0.0001)){error='El cliente debe pagar al menos '+M(total)+'.';return}}
    let vueltoDe='';if(modo==='efectivo'&&paga-total>0.004&&typeof window.pdElegirVuelto==='function'){vueltoDe=await window.pdElegirVuelto(Math.round((paga-total)*100)/100,total,paga);if(!vueltoDe)return}
    if(modo==='yape'&&window.PdYapeP){const f=PdYapeP.falta(o);if(f){error=f;return}}
    if(!(await pdConfirmar(modo==='efectivo'?`¿Registrar cobro de ${M(total)} en efectivo?`:`¿Confirmas que el cliente ya pagó ${M(total)} por Yape al QR de Pidemás? Revisa la constancia en su celular.`)))return;
    try{
      if(modo==='yape'&&window.PdYapeP)await PdYapeP.guardar(o);
      const upd={pago_confirmado:true,metodo_pago:modo,monto_recibido:Math.round(paga*100)/100,pago_servicio_momento:modo==='yape'?'recojo_yape':'recojo_efectivo'};
      const {error:ue}=await D().from('pedidos').update(upd).eq('id',o.id).eq('motorizado_id',ME().id);if(ue)throw ue;
      try{await D().from('cobros').upsert({pedido_id:o.id,motorizado_id:ME().id,monto:total,metodo_pago:modo,confirmado:true,confirmado_en:new Date().toISOString()},{onConflict:'pedido_id'})}catch(_){}
      if(modo==='efectivo'){
        const {data:prev}=await D().from('movimientos_caja').select('id').eq('motorizado_id',ME().id).eq('pedido_id',o.id).eq('tipo','ingreso').not('descripcion','ilike','INGRESO MANUAL%').not('descripcion','ilike','EFECTIVO PARA %').limit(1);
        if(!(prev&&prev.length)){const {error:me}=await D().from('movimientos_caja').insert({motorizado_id:ME().id,pedido_id:o.id,tipo:'ingreso',monto:Math.round(total*100)/100,
          descripcion:(tipo(o)==='enc'?'Cobro de encomienda':'Cobro de recojo')+' · total S/ '+total.toFixed(2)+' · cliente pagó con S/ '+paga.toFixed(2)+' · vuelto entregado S/ '+Math.max(0,paga-total).toFixed(2)+(vueltoDe?(vueltoDe==='caja'?' · VUELTO DE CAJA':' · VUELTO CON DINERO PROPIO'):'')});if(me)throw me}
      }
      Object.assign(o,upd);d.monto='';
      try{await loadOrders()}catch(_){}try{if(typeof window.loadCash==='function')await window.loadCash()}catch(_){}
    }catch(err){error='No se pudo registrar el cobro: '+(err?.message||err)}
  }
  /* Cobro al entregar con el pedido del local: se cobra junto (pedido + delivery si toca) pero se registra separado en la caja */
  async function cobrarConPedido(o){
    const id=o.id,P=cPedOk(o)?0:cPed(o),C=cCmpOk(o)?0:cCmp(o),Dl=delEnt(o)&&o.pago_confirmado!==true?aCobrarD(o):0,T=Math.round((P+C+Dl)*100)/100;
    const modo=soloPed(o)?(dr(id).pm||'efectivo'):(yape(o)?'yape':'efectivo');
    let paga=T;
    if(modo==='efectivo'){paga=Number(String(draft(id)).replace(',','.'));if(!(paga>0)){error='Escribe con cuánto te paga el cliente.';return}if(paga+0.0001<T){error='El cliente debe pagar al menos '+M(T)+'.';return}}
    else if(window.PdYapeP){const f=PdYapeP.falta(o,qPed(o));if(f){error=f;return}}
    const vuelto=modo==='efectivo'?Math.max(0,Math.round((paga-T)*100)/100):0;
    let vueltoDe='';if(vuelto>0.004&&typeof window.pdElegirVuelto==='function'){vueltoDe=await window.pdElegirVuelto(vuelto,T,paga);if(!vueltoDe)return}
    const det=[P>0?'producto '+M(P):'',C>0?'compras '+M(C):'',Dl>0?'delivery '+M(Dl):''].filter(Boolean).join(' + ');
    if(!(await pdConfirmar(modo==='efectivo'?`¿Registrar cobro de ${M(T)} en efectivo?\n(${det})`:`¿Confirmas que el cliente ya pagó ${M(T)} por Yape al QR de Pidemás?\n(${det}) Revisa la constancia en su celular.`)))return;
    try{
      if(modo==='yape'&&window.PdYapeP)await PdYapeP.guardar(o,qPed(o));
      const ahora=new Date().toISOString(),upd={};if(P>0)Object.assign(upd,{cobro_pedido_en:ahora,cobro_pedido_metodo:modo});if(C>0)Object.assign(upd,{compras_cobro_en:ahora,compras_cobro_metodo:modo});
      if(Dl>0)Object.assign(upd,{pago_confirmado:true,metodo_pago:modo,monto_recibido:Math.round((modo==='efectivo'?paga-P-C:Dl)*100)/100});
      const {error:ue}=await D().from('pedidos').update(upd).eq('id',id).eq('motorizado_id',ME().id);if(ue)throw ue;
      if(Dl>0){try{await D().from('cobros').upsert({pedido_id:id,motorizado_id:ME().id,monto:Dl,metodo_pago:modo,confirmado:true,confirmado_en:ahora},{onConflict:'pedido_id'})}catch(_){}}
      if(modo==='efectivo'){
        const {data:prev}=await D().from('movimientos_caja').select('id,descripcion').eq('motorizado_id',ME().id).eq('pedido_id',id).eq('tipo','ingreso');
        const ya=k=>(prev||[]).some(x=>String(x.descripcion||'').toUpperCase().startsWith(k));
        const vt=vuelto>0.004?' · vuelto entregado S/ '+vuelto.toFixed(2)+(vueltoDe==='caja'?' · VUELTO DE CAJA':vueltoDe?' · VUELTO CON DINERO PROPIO':''):'';
        const ins=[];
        if(Dl>0&&!ya('COBRO DE PEDIDO'))ins.push({motorizado_id:ME().id,pedido_id:id,tipo:'ingreso',monto:Dl,descripcion:'Cobro de pedido · total S/ '+Dl.toFixed(2)+' · delivery · cliente pagó con S/ '+paga.toFixed(2)+' (incluye '+[P>0?'el pedido del local S/ '+P.toFixed(2):'',C>0?'las compras S/ '+C.toFixed(2):''].filter(Boolean).join(' y ')+')'+vt});
        if(C>0&&!ya('COBRO DE COMPRAS'))ins.push({motorizado_id:ME().id,pedido_id:id,tipo:'ingreso',monto:C,descripcion:'COBRO DE COMPRAS · S/ '+C.toFixed(2)+' · lo que pagaste en las compras del pedido #'+String(id).slice(0,8).toUpperCase()+(Dl>0||P>0?'':vt)});
        if(P>0&&!ya('COBRO DEL PEDIDO DEL LOCAL'))ins.push({motorizado_id:ME().id,pedido_id:id,tipo:'ingreso',monto:P,descripcion:'COBRO DEL PEDIDO DEL LOCAL · S/ '+P.toFixed(2)+' · para '+String(o.nombre_remitente||o.nombre_cliente||'el local').replace(/[|·]/g,' ')+(Dl>0?'':vt)});
        if(ins.length){const {error:me}=await D().from('movimientos_caja').insert(ins);if(me)throw me}
      }
      Object.assign(o,upd);setDraft(id,'');
      try{await loadOrders()}catch(_){}try{if(typeof window.loadCash==='function')await window.loadCash()}catch(_){}
    }catch(err){error='No se pudo registrar el cobro: '+(err?.message||err)}
  }
  /* lugares de compra: el 1 vive en el pedido (punto1_*), los demás en puntos_recojo */
  function lugaresCompra(o){const cp=compra(o),PRc=Array.isArray(o.puntos_recojo)?o.puntos_recojo.filter(Boolean):[];
    return [{n:1,nombre:cp.lugar||'Lugar no indicado',que:cp.detalle,mc:cp.mc,obs:cp.obs,mapa:U.maps(o.latitud_recojo,o.longitud_recojo,cp.lugar,cp.url||''),hecho:(o.punto1_listo_en&&o.punto1_monto!=null?o.punto1_listo_en:null)||(Number(o.subtotal)>0?'ok':null),monto:o.punto1_monto,foto:o.punto1_foto_url}]
      .concat(PRc.map(q=>({n:Number(q.n),nombre:q.nombre,que:q.que,mc:Number(q.monto_compra)||0,obs:q.obs,costo_delivery:q.costo_delivery,mapa:U.maps(q.lat,q.lng,q.nombre,link(q.ubicacion)),hecho:(q.recogido_en&&q.monto!=null?q.recogido_en:null)||(Number(o.subtotal)>0?'ok':null),monto:q.monto,foto:q.foto_url})))}
  /* Comprobantes por WhatsApp: la foto se manda al WhatsApp del admin, ya no se sube a Supabase */
  const WA_ADMIN='51986233533';
  function waComprobante(txt,label){return `<a href="https://wa.me/${WA_ADMIN}?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener" style="display:flex;align-items:center;justify-content:center;gap:8px;width:100%;box-sizing:border-box;min-height:52px;padding:12px 14px;border-radius:14px;border:1.5px solid #1F8A4C;background:#FFFFFF;color:#15803D;font-weight:800;font-size:16px;text-decoration:none">${label||'Enviar foto de la boleta por WhatsApp'}</a><div style="font-size:13px;color:#6B5E55;text-align:center;margin-top:4px">Se abre el WhatsApp de Pidemás: adjunta ahí la foto.</div>`}
  function lugarActual(o){const L=lugaresCompra(o),cl=dr(o.id).cl||{},ed=L.find(q=>cl[q.n]&&cl[q.n].edit);if(ed)return Object.assign({edit:true},ed);const p=L.find(q=>!q.hecho);return p||null}
  function sumaLugares(o){const L=lugaresCompra(o);if(!L.every(q=>q.hecho&&q.monto!=null&&q.monto!==''))return null;return Math.round(L.reduce((a,q)=>a+(Number(q.monto)||0),0)*100)/100}
  async function guardarLugarCompra(o,n){
    error='';info='';const z=((dr(o.id).cl=dr(o.id).cl||{})[n])||{},v=Number(String(z.monto||'').replace(',','.')),q=lugaresCompra(o).find(x=>x.n===n);if(!q)return;
    if(!(v>0)&&!cPagada(o)){error='Escribe cuánto gastaste en '+(q.nombre||'el lugar '+n)+'.';return}
    if(cPagada(o)){if(!(await pdConfirmar(v>0?'¿Pagaste '+M(v)+' en '+(q.nombre||'el lugar '+n)+'?\nSale de tu caja (o del dinero que te dio Pidemás). Al cliente NO le cobras la compra: solo el delivery ('+M(servicio(o))+').':'¿Ya recogiste la compra en '+(q.nombre||'el lugar '+n)+'?\nYa estaba pagada: no sale nada de tu caja. Al entregar cobras solo el delivery ('+M(servicio(o))+').')))return;z.monto=String(v>0?v:0);z.ok=1}
    const ultimo=!z.edit&&lugaresCompra(o).filter(x=>!x.hecho&&x.n!==n).length===0;
    const tot=ultimo?Math.round(lugaresCompra(o).reduce((a,x)=>a+(x.n===n?v:(Number(x.monto)||0)),0)*100)/100:0,sv=servicio(o);
    const pre=(z.edit?'¿Corregir a ':'¿Guardar ')+M(v)+' gastado en '+(q.nombre||'el lugar '+n)+'?';const pagadaOk=z.ok;delete z.ok;
    const fin=ultimo?'\n\nCon esto se registra la compra de '+M(tot)+': sale de tu caja'+(alFinal(o)?' y el cliente le paga '+M(tot+sv)+' a Pidemás.':' y al entregar cobrarás '+M(tot+sv)+'.'):'';
    if(!pagadaOk&&!(await pdConfirmar(pre+fin)))return;
    z.subiendo=true;PdPasos.render();
    try{let url=z.edit?(q.foto||null):null;
      if(z.file){const {data:au}=await D().auth.getUser();const uid=au&&au.user&&au.user.id;if(!uid)throw new Error('Vuelve a iniciar sesión.');
        const blob=await achicar(z.file),path=uid+'/compras/'+o.id+'_l'+n+'_'+Date.now()+'.jpg',b=D().storage.from('fotos-motorizados');
        const up=await b.upload(path,blob,{cacheControl:'3600',upsert:false,contentType:'image/jpeg'});if(up.error)throw new Error('No se pudo subir la foto: '+up.error.message);
        url=b.getPublicUrl(path)?.data?.publicUrl||null}
      const ahora=new Date().toISOString(),m=Math.round(v*100)/100;let upd;
      if(n===1)upd={punto1_listo_en:ahora,punto1_monto:m,punto1_foto_url:url};
      else upd={puntos_recojo:(Array.isArray(o.puntos_recojo)?o.puntos_recojo:[]).map(x=>Number(x.n)===n?Object.assign({},x,{recogido_en:ahora,monto:m,foto_url:url}):x)};
      const {data,error:ue}=await D().from('pedidos').update(upd).eq('id',o.id).eq('motorizado_id',ME().id).select('id').maybeSingle();
      if(ue||!data)throw new Error(ue?ue.message:'Supabase no confirmó el cambio.');
      Object.assign(o,upd);try{if(z.url)URL.revokeObjectURL(z.url)}catch(_){}delete dr(o.id).cl[n];
      const f=lugaresCompra(o).filter(x=>!x.hecho).length;info=f?'Guardado. Te falta'+(f===1?'':'n')+' '+f+' lugar'+(f===1?'':'es')+'.':'';
      if(!f&&cPagada(o)){/* compra pagada por el cliente: si el motorizado pagó algo en la tienda, sale de su caja; al cliente no se le cobra */
        const T=Math.round(lugaresCompra(o).reduce((a,x)=>a+(Number(x.monto)||0),0)*100)/100;
        const {data:prev}=await D().from('movimientos_caja').select('id,monto').eq('motorizado_id',ME().id).eq('pedido_id',o.id).eq('tipo','retiro').ilike('descripcion','PAGO DE COMPRA%').limit(1);
        const desc='PAGO DE COMPRA (ya pagada por el cliente) · Pedido #'+String(o.id).slice(0,8).toUpperCase();
        if(prev&&prev.length){const {error:me}=T>0?await D().from('movimientos_caja').update({monto:T,descripcion:desc}).eq('id',prev[0].id):await D().from('movimientos_caja').delete().eq('id',prev[0].id);if(me)throw me}
        else if(T>0){const {error:me}=await D().from('movimientos_caja').insert({motorizado_id:ME().id,pedido_id:o.id,tipo:'retiro',monto:T,descripcion:desc});if(me)throw me}
        info='Compra recogida. Al entregar cobras solo el delivery ('+M(servicio(o))+').';try{await loadOrders()}catch(_){}try{if(typeof window.loadCash==='function')await window.loadCash()}catch(_){}return}
      if(!f&&sinMonto(o)){await registrarCompra(o,true);if(!error)info='Compra registrada: '+M(sumaLugares(o))+'. Ahora lleva el pedido al cliente.';return}
      try{await loadOrders()}catch(_){}
    }catch(err){error='No se pudo guardar: '+(err?.message||err);z.subiendo=false}
  }
  function cmpActual(o){const C=CMP(o),cr=dr(o.id).cr||{},ed=C.find(x=>cr[x.n]&&cr[x.n].edit);if(ed)return Object.assign({edit:true},ed);return C.find(x=>!x.comprado_en)||null}
  async function guardarCompraR(o,n){
    error='';info='';const C=CMP(o),q=C.find(x=>Number(x.n)===n);if(!q)return;const z=((dr(o.id).cr=dr(o.id).cr||{})[n])||{},v=Number(String(z.monto||'').replace(',','.')),nom=q.nombre||'la compra '+n;
    if(cCmpOk(o)){error='Las compras ya se cobraron: ya no se pueden cambiar.';return}
    if(!(v>0)){error='Escribe cuánto gastaste en '+nom+'.';return}
    const ult=C.filter(x=>!x.comprado_en&&Number(x.n)!==n).length===0,tot=Math.round(C.reduce((a,x)=>a+(Number(x.n)===n?v:(Number(x.monto)||0)),0)*100)/100;
    if(!(await pdConfirmar((z.edit?'¿Corregir a ':'¿Guardar ')+M(v)+' gastado en '+nom+'?'+(ult?'\n\nCompras: '+M(tot)+'. Sale de tu caja'+(alFinal(o)?' y el cliente se lo paga a Pidemás al final.':' y al entregar se lo cobras al cliente, aparte del servicio.'):''))))return;
    z.subiendo=true;PdPasos.render();
    try{let url=z.edit?(q.foto_url||null):null;
      if(z.file){const {data:au}=await D().auth.getUser();const uid=au&&au.user&&au.user.id;if(!uid)throw new Error('Vuelve a iniciar sesión.');
        const blob=await achicar(z.file),path=uid+'/compras/'+o.id+'_rc'+n+'_'+Date.now()+'.jpg',b=D().storage.from('fotos-motorizados');
        const up=await b.upload(path,blob,{cacheControl:'3600',upsert:false,contentType:'image/jpeg'});if(up.error)throw new Error('No se pudo subir la foto: '+up.error.message);
        url=b.getPublicUrl(path)?.data?.publicUrl||null}
      const ahora=new Date().toISOString(),m=Math.round(v*100)/100;
      const lista=(Array.isArray(o.compras_recojo)?o.compras_recojo:[]).map(x=>x&&Number(x.n)===n?Object.assign({},x,{monto:m,foto_url:url,comprado_en:x.comprado_en||ahora}):x);
      const todas=lista.filter(Boolean).every(x=>x.comprado_en),T=Math.round(lista.filter(Boolean).reduce((a,x)=>a+(Number(x.monto)||0),0)*100)/100;
      const upd={compras_recojo:lista,compras_total:todas?T:null};
      const {data,error:ue}=await D().from('pedidos').update(upd).eq('id',o.id).eq('motorizado_id',ME().id).select('id').maybeSingle();
      if(ue||!data)throw new Error(ue?ue.message:'Supabase no confirmó el cambio.');
      Object.assign(o,upd);
      if(todas){/* sale de la caja del motorizado: un solo movimiento por pedido (si corrige, se actualiza) */
        const {data:prev}=await D().from('movimientos_caja').select('id,monto').eq('motorizado_id',ME().id).eq('pedido_id',o.id).eq('tipo','retiro').ilike('descripcion','PAGO DE COMPRAS DEL RECOJO%').limit(1);
        let desc='PAGO DE COMPRAS DEL RECOJO · '+lista.filter(Boolean).length+' compra'+(lista.filter(Boolean).length>1?'s':'')+' · Pedido #'+String(o.id).slice(0,8).toUpperCase();
        {const PR=lista.filter(Boolean).reduce((a,x)=>a+(Number(x.presupuesto)||0),0);if(PR>0&&T>PR*1.2+0.004)desc+=' · SOBRE PRESUPUESTO (aprox. '+M(PR)+')'}
        if(prev&&prev.length){if(Math.abs(Number(prev[0].monto)-T)>0.004){const {error:me}=await D().from('movimientos_caja').update({monto:T,descripcion:desc}).eq('id',prev[0].id);if(me)throw me}}
        else{const {error:me}=await D().from('movimientos_caja').insert({motorizado_id:ME().id,pedido_id:o.id,tipo:'retiro',monto:T,descripcion:desc});if(me)throw me}}
      try{if(z.url)URL.revokeObjectURL(z.url)}catch(_){}delete dr(o.id).cr[n];
      const f=cmpFalta(o);info=f?'Compra guardada. Te falta'+(f===1?'':'n')+' '+f+' compra'+(f===1?'':'s')+'.':'Compras registradas: '+M(T)+'.'+(alFinal(o)?'':' Al entregar se las cobras al cliente.');
      try{await loadOrders()}catch(_){}try{if(typeof window.loadCash==='function')await window.loadCash()}catch(_){}
    }catch(err){error='No se pudo guardar la compra: '+(err?.message||err)}finally{z.subiendo=false}
  }
  async function registrarCompra(o,sinPreguntar){
    error='';{const sl=sumaLugares(o);if(sl!=null)dr(o.id).gasto=String(sl)}const v=Number(String(dr(o.id).gasto||'').replace(',','.'));if(!(v>0)){error='Escribe cuánto gastaste en la compra.';return}
    const sv=servicio(o);
    if(!sinPreguntar&&!(await pdConfirmar(alFinal(o)?`¿Registrar gasto de compra de ${M(v)}?\nSale de tu caja. No cobras al entregar: el cliente le paga ${M(v+sv)} a Pidemás.`:`¿Registrar gasto de compra de ${M(v)}?\nSale de tu caja y al entregar cobrarás al cliente ${M(v+sv)} (efectivo o Yape).`)))return;
    try{
      const {data:prev}=await D().from('movimientos_caja').select('id').eq('motorizado_id',ME().id).eq('pedido_id',o.id).eq('tipo','retiro').ilike('descripcion','PAGO DE COMPRA%').limit(1);
      if(!(prev&&prev.length)){const {error:me}=await D().from('movimientos_caja').insert({motorizado_id:ME().id,pedido_id:o.id,tipo:'retiro',monto:Math.round(v*100)/100,descripcion:'PAGO DE COMPRA · Pedido #'+String(o.id).slice(0,8).toUpperCase()+(()=>{const PR=(Array.isArray(o.compras_recojo)?o.compras_recojo:[]).filter(Boolean).reduce((a,x)=>a+(Number(x.presupuesto)||0),0)||Number(o.compra_adelanto)||0;return PR>0&&v>PR*1.2+0.004?' · SOBRE PRESUPUESTO (aprox. '+M(PR)+')':''})()});if(me)throw me}
      const upd={subtotal:Math.round(v*100)/100,costo_delivery:Math.round(sv*100)/100,total:Math.round((v+sv)*100)/100};if(o.pago_confirmado===true&&!(Number(o.monto_recibido)>0))upd.pago_confirmado=false;
      const {error:ue}=await D().from('pedidos').update(upd).eq('id',o.id).eq('motorizado_id',ME().id);if(ue)throw ue;
      Object.assign(o,upd);dr(o.id).gasto='';
      try{await loadOrders()}catch(_){}try{if(typeof window.loadCash==='function')await window.loadCash()}catch(_){}
    }catch(err){error='No se pudo registrar la compra: '+(err?.message||err)}
  }
  async function pagarAgencia(o){
    const v=String(dr(o.id).caja||'').trim();if(!(Number(v.replace(',','.'))>0)){error='Escribe cuánto pagaste en la agencia.';return}
    const i=document.createElement('input');i.id='encCaja_'+o.id;i.value=v;i.style.cssText='position:fixed;left:-9999px;top:0;opacity:0';document.body.appendChild(i);
    try{await correr('payEncomiendaFromCaja',o.id)}finally{i.remove()}
  }
  async function correr(fn,id){
    error='';info='';
    if(typeof window[fn]!=='function'){error='Esta acción no está disponible. Actualiza la app.';return}
    const box=document.getElementById('appMsg');const antes=box?box.textContent:'';
    try{await window[fn](id)}catch(e){error=String(e?.message||e)}
    const ahora=box&&!box.classList.contains('hidden')?String(box.textContent||'').trim():'';
    if(!error&&ahora&&ahora!==antes&&!/^✓|correctamente|devuelto|Encomienda marcada/i.test(ahora))error=ahora;
  }
  /* Con cuánto paga el cliente (lo anota el admin o la tienda): al iniciar el pedido avisa cuánto vuelto llevar */
  const pagaCon=o=>{try{if(typeof extractCashPayment!=='function')return 0;const p=extractCashPayment(o.observaciones,o.total);return Number(p&&p.paid)>0?Number(p.paid):0}catch(_){return 0}};
  function avisoVuelto(o,cobra,sinTotal){const pc=pagaCon(o);if(!(pc>0)||!efectivo(o)||o.pago_confirmado===true)return '';
    if(alRecoger(o)){cobra=Number(o.total)||0;sinTotal=false}/* se cobra al recoger: el «paga con» es para el servicio */
    const fila=(k,v)=>'<div class="li"><span>'+k+'</span><b>'+v+'</b></div>',vu=Math.round((pc-cobra)*100)/100;
    return '<div class="sum"><div class="lbl">Detalle del pago</div>'+(sinTotal?'':fila('Total a cobrar',M(cobra)))+fila('Paga con','Efectivo '+M(pc))+
      (sinTotal?'<span style="font-size:13px">El vuelto sale al registrar lo que gastaste.</span>':vu>0.004?'<div class="vto" style="margin-top:4px"><span>Lleva de vuelto</span><b>'+M(vu)+'</b></div>'+(window.PdVueltoLocal?PdVueltoLocal.html(o,vu):''):fila('Vuelto','No necesita'))+'</div>'}
    /* Con cuánto paga (efectivo): el mismo diseño que la tienda en todos los paneles */
  const MP_CSS='<style>.pdMp{display:flex;flex-direction:column;gap:6px}.pdMp>label{font-size:14px;font-weight:700;color:#1F1A17;margin:0;text-transform:none;letter-spacing:0}.pdMp>input{width:100%;height:54px;border-radius:14px;border:1.5px solid #F1E4DA;background:#FFFFFF;padding:0 16px;font:600 16px PdInter,Inter,system-ui,sans-serif;color:#1F1A17;outline:none;box-sizing:border-box;-webkit-appearance:none;appearance:none;margin:0;text-align:left}.pdMp>input:focus{border-color:#C4410C}.pdMpV{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:10px;padding:12px 14px;border-radius:12px;background:#E9F6EE;color:#15803D;font-weight:700;font-size:15px}.pdMpV b{font-size:17px;font-weight:800;color:#15803D;white-space:nowrap}.pdMpV.bad{background:#FDE8E8;color:#B42318}.pdMpV.bad b{color:#B42318}</style>';
  const mpNum=v=>Number(String(v??'').replace(',','.').replace(/[^\d.]/g,''))||0;
  const mpVuelto=(v,tot)=>{const m=mpNum(v),t=Number(tot)||0,S=x=>'S/ '+(Math.round(x*100)/100).toFixed(2);if(!m||!t)return '';const d=Math.round((m-t)*100)/100;
    return d<0?`<div class="pdMpV bad"><span>Le faltan</span><b>${S(-d)}</b></div>`:d>0?`<div class="pdMpV"><span>Su vuelto</span><b>${S(d)}</b></div>`:`<div class="pdMpV"><span>Paga exacto</span><b>Sin vuelto</b></div>`};
  const mpCampo=(act,val,ph,attr)=>`${MP_CSS}<div class="pdMp"><label>¿Con cuánto paga? (para el vuelto)</label><input inputmode="decimal" autocomplete="off" ${attr||`data-act="${act}"`} value="${String(val??'').replace(/"/g,'&quot;')}" placeholder="${ph||'Ej. 100'}"></div>`;
  function I_v(v,tot){const n=Number(String(v||'').replace(',','.'));
    if(!(n>0))return '<div class="vto info"><span>Escribe con cuánto paga</span><b>S/ —</b></div>';
    if(n+0.004<tot)return '<div class="vto bad"><span>Le faltan</span><b>'+M(Math.round((tot-n)*100)/100)+'</b></div>';
    const vu=Math.round((n-tot)*100)/100;return vu>0.004?'<div class="vto"><span>Su vuelto</span><b>'+M(vu)+'</b></div>':'<div class="vto"><span>Paga exacto</span><b>Sin vuelto</b></div>'}
  const qrBtn=o=>{const qn=typeof window.pdQrDePedido==='function'?window.pdQrDePedido(o.id):null;
    return `<button type="button" class="qr" data-act="qr"><span class="im"${qn&&qn.url?` style="background-image:url('${E(qn.url)}')"`:''}>${qn&&qn.url?'':'QR'}</span><span class="t"><span class="k">${qn&&qn.negocio?'Yape del negocio':'Yape de Pidemás'}</span><span class="a">${E(qn&&qn.titular||qn&&qn.nombre||'')}</span><span class="b2">${E(qn&&qn.numero||'')}</span><span class="c">Toca para agrandar</span></span></button>`};
  /* tarjeta grande de cobro (mismo diseño en recoger y en entregar) */
  const amtCard=(k,monto,pill,ok)=>`<div class="amt"${ok?' style="background:#E9F6EE;border-color:#BFE3CB"':''}><div class="k"${ok?' style="color:#15803D"':''}>${k}</div><div class="n">${M(monto)}</div>${pill?`<div style="display:inline-flex;align-self:center;margin-top:6px;padding:6px 14px;border-radius:999px;background:#FFFFFF;font-weight:800;font-size:14px;color:${ok?'#15803D':'#1F1A17'}">${pill}</div>`:''}</div>`;
  /* una sola tarjeta con delivery + pedido y el total, cuando los dos se cobran al entregar */
  const cobUno=o=>{const d=delEnt(o)&&o.pago_confirmado!==true&&!cobraPd(o)&&cobraDe(o)!=='pagado'?aCobrarD(o):0,p=cPed(o)>0&&!cPedOk(o)?cPed(o):0;if(!(d>0&&p>0))return '';
    const f=(k,v,pl)=>`<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:15.5px;color:#1F1A17;text-align:left"><span>${k}${pl?` <small style="font-size:13px;color:#6B5E55;font-weight:600">· ${pl}</small>`:''}</span><b style="white-space:nowrap">${M(v)}</b></div>`;
    return `<div class="amt"><div class="k">Cobra al entregar</div><div class="n">${M(d+p)}</div><div style="display:flex;flex-direction:column;gap:6px;align-self:stretch;width:100%;box-sizing:border-box;margin-top:10px;padding:10px 4px 0;border-top:1px solid rgba(154,51,10,.18)">`+f('Delivery',d,yape(o)?'Yape':'Efectivo')+f('Pedido',p)+`</div></div>`};
  /* cobro al recoger: mismo diseño que el cobro al entregar (encomienda, recojo y compra se ven igual) */
  function bloqueCobroRec(o){
    const d=dr(o.id),modo=(momento(o)==='recojo_yape'?'yape':'efectivo'),monto=Number(o.total)||0;
    let h=`<div class="amt"><div class="k">Cobro al cliente</div><div class="n">${M(monto)}</div></div>`+
      U.note(tipo(o)==='enc'?'Cobra antes de ir a la agencia.':(()=>{const PRx=Array.isArray(o.puntos_recojo)?o.puntos_recojo.filter(Boolean):[],q=PRx.find(x=>x.paga_aqui),n=q?q.n:1,nm=q?q.nombre:o.nombre_remitente;return PRx.length?'Cobra en el <b>punto '+E(n)+'</b>'+(nm?' ('+E(nm)+')':'')+': ahí pagan todo.':'Paga quien envía'+(nm?' ('+E(nm)+')':'')+': cobra al recoger.'})())+
      `<div class="li"><span>Forma de pago</span><b>${modo==='yape'?'Yape':'Efectivo'}</b></div>`;
    if(modo==='efectivo'){const v=d.monto||'',vals=[];[10,20,50,100,200].forEach(z=>{const r=Math.ceil(monto/z)*z;if(r>monto+0.004&&!vals.includes(r))vals.push(r)});
      h+=mpCampo('rmonto',v,'Total '+M(monto))+`<div data-vr>${mpVuelto(v,monto)}</div>`+(window.PdYapeP&&PdYapeP.despuesHtml?PdYapeP.despuesHtml(o):'')}
    else h+=qrBtn(o)+U.note('Confirma solo cuando veas la constancia del pago en el celular del cliente.')+(window.PdYapeP?PdYapeP.html(o):'');
    return h;
  }

  /* ---------- el modelo de la vista ---------- */
  function rapidos(o,quien,etapaN){
    {const eN=etapa(o);if(eN>=9||eN<0)return '';if(etapaN!=null&&!(eN===etapaN||(etapaN===3&&eN>=3)))return ''}/* mensajes rápidos solo en el paso que estás haciendo */
    const yo=String(ME()?.nombre_completo||'tu motorizado').split(' ')[0],ref=U.ref(o.id);
    const nom=quien==='rem'?(o.nombre_remitente||o.nombre_cliente):(tipo(o)==='compra'?o.nombre_cliente:(o.nombre_receptor||o.nombre_cliente));
    const tel=quien==='rem'?(o.telefono_remitente||o.telefono_cliente):(tipo(o)==='compra'?o.telefono_cliente:(o.telefono_receptor||o.telefono_cliente));
    const h='Hola'+(nom?' '+String(nom).split(' ')[0]:'')+', soy '+yo+' de *pidemas.pe* 🛵. ';
    const cob=quien!=='rem'&&cobroEntrega(o)?(efectivo(o)?' Ten listo '+M(aCobrar(o))+' en efectivo, por favor.':' Ten listo tu Yape para pagar '+M(aCobrar(o))+', por favor.'):'';
    const cobR=quien==='rem'&&cobroRecPend(o)?' Ten listo '+M(o.total)+' para el pago del servicio, por favor.':'';
    let L;
    if(quien==='rem')L=tipo(o)==='compra'?[['Estoy haciendo tu compra',h+'Ya estoy haciendo tu compra del pedido '+ref+'. Te aviso cualquier cosa.'],['No hay un producto, ¿lo cambio?',h+'No encuentro uno de los productos de tu compra '+ref+'. ¿Lo cambio por otro o lo quito?']]
      :[['Voy a recoger el paquete',h+'Ya voy a recoger tu envío '+ref+'.'+cobR],['Llego en 5 minutos a recoger',h+'Llego en unos 5 minutos a recoger tu envío '+ref+'.'+cobR],['Ya llegué, estoy afuera',h+'Ya llegué para recoger tu envío '+ref+'. Estoy afuera, ¿puedes salir?'+cobR],['No encuentro la dirección',h+'No encuentro la dirección de recojo. ¿Me envías tu ubicación o una referencia, por favor?']];
    else L=[[tipo(o)==='compra'?'Ya tengo tu compra, voy en camino':'Ya recogí el pedido, voy en camino',h+(tipo(o)==='compra'?'Ya hice tu compra ':'Ya tengo tu pedido ')+ref+' y voy en camino.'+cob],['Llego en unos 5 minutos',h+'Llego en unos 5 minutos con tu pedido '+ref+'.'+cob],['Ya llegué, estoy afuera',h+'Ya llegué, estoy afuera de tu domicilio con tu pedido '+ref+'. ¿Puedes salir a recibirlo?'+cob],['No encuentro la dirección',h+'Estoy cerca pero no encuentro tu dirección. ¿Me envías tu ubicación o una referencia, por favor?'],['Te estoy llamando',h+'Te estoy llamando para entregarte tu pedido '+ref+'. Por favor contesta o escríbeme.'],['Hay tráfico, me demoro un poco',h+'Hay bastante tráfico, me demoro unos minutos más con tu pedido '+ref+'. ¡Gracias por tu paciencia!']];
    return U.rapidos(tel,L,quien==='rem'?(tipo(o)==='compra'?'Mensajes rápidos al cliente':'Mensajes rápidos a quien envía'):'Mensajes rápidos a quien recibe');
  }
  function etapa(o){
    const s=st(o),t=tipo(o);
    if(s==='entregado')return 9;if(s==='cancelado')return -1;if(s==='asignado')return 0;
    if(t==='enc'){if(completo(o)&&enAgencia(o)&&grupos(o).every((g,gi)=>grupoListo(o,g,gi)))return 4;if(enAgencia(o))return 3;if(['en_camino','camino_entrega','en_entrega','confirmando_pago'].includes(s))return 2;return 1}
    if(['aceptado','pedido_aceptado','camino_recojo'].includes(s))return 1;
    if(['en_camino','camino_entrega'].includes(s))return 2;
    if(['en_entrega','confirmando_pago'].includes(s))return cobroEntrega(o)&&(t==='compra'?!compraCobrada(o):!cobradoEnt(o))?3:4;
    return 1;
  }
  /* Ubicación de las agencias (la que se marca en Más › Agencias o en el formulario de encomienda) */
  const AGU={d:null,p:null};
  const agClaveU=n=>String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
  function agUbi(nom){
    if(!AGU.d&&!AGU.p)AGU.p=fetch('https://escxesvzndmyfuteawey.supabase.co/storage/v1/object/public/restaurantes/config/agencias.json?t='+Date.now(),{cache:'no-store'})
      .then(r=>r.ok?r.json():{}).then(j=>{AGU.d=(j&&j.agencias)||j||{};try{if(PdPasos.isOpen())PdPasos.render()}catch(_){}}).catch(()=>{AGU.d={}});
    const u=(AGU.d||{})[agClaveU(nom)];return u&&Number.isFinite(+u.lat)&&Number.isFinite(+u.lng)&&+u.lat!==0?{lat:+u.lat,lng:+u.lng}:null;
  }
  /* punto de cada agencia: el paquete 1 usa el punto de entrega del pedido si lo tiene */
  function agPunto(o,nom,primero){const la=Number(o.latitud_entrega),lo=Number(o.longitud_entrega);if(primero&&la&&lo)return {lat:la,lng:lo};return agUbi(nom)}
  function agBotones(o,lista){
    const vistos=new Set();let h='';
    lista.forEach((nom,i)=>{nom=String(nom||'').trim();if(!nom||vistos.has(agClaveU(nom)))return;vistos.add(agClaveU(nom));
      const pt=agPunto(o,nom,i===0);
      h+=pt?`<a class="b o" style="display:flex;width:100%;box-sizing:border-box;justify-content:center" href="https://www.google.com/maps/search/?api=1&query=${pt.lat},${pt.lng}" target="_blank" rel="noopener">${(U.I&&U.I.nav)||''}Ir a la agencia ${E(nom)}</a>`
        :(AGU.d?U.note('La agencia '+E(nom)+' no tiene ubicación guardada. Márcala en Más › Agencias.'):'');
    });
    return h;
  }
  function modelo(){
    const o=L().find(x=>String(x.id)===String(abierto));if(!o)return null;
    const t=tipo(o),e=etapa(o),id=o.id,d=dr(id),x=extra(o),cp=t==='compra'?compra(o):null;
    const NOM={enc:'Encomienda',compra:'Compra',recojo:'Recojo y entrega'}[t];
    const remN=o.nombre_remitente||o.nombre_cliente||'Cliente',remT=o.telefono_remitente||o.telefono_cliente;
    const recN=t==='compra'?(o.nombre_receptor||o.nombre_cliente||o.nombre_remitente||'Cliente'):(o.nombre_receptor||('Cliente '+U.ref(o.id))),recT=t==='compra'?(o.telefono_receptor||o.telefono_cliente||o.telefono_remitente):(o.telefono_receptor||o.telefono_cliente);
    const cobro=cobroEntrega(o);
    /* recojo con compras: «Hacer la compra» es un paso propio, después de recoger */
    const hayCmp=t==='recojo'&&CMP(o).length>0,PRx=hayCmp&&Array.isArray(o.puntos_recojo)?o.puntos_recojo.filter(Boolean):[],recHecho=hayCmp&&(e>=2||(!!o.punto1_listo_en&&PRx.every(x=>x.recogido_en)));
    const titulos=t==='enc'?['Recoger los paquetes','Llevar a la agencia','Guía y clave','Terminar encomienda']
      :[t==='compra'?'Hacer la compra':'Recoger','Llevar al cliente'].concat(cobro?['Cobrar']:[]).concat(['Confirmar entrega']);
    let etapaDe=t==='enc'?[1,2,3,4]:[1,2].concat(cobro?[3]:[]).concat([4]);
    if(hayCmp){titulos.splice(1,0,'Hacer la compra');etapaDe=[1,1.5].concat(etapaDe.slice(1))}
    const pos=e>=9?99:e===-1?-1:e===0?1:(hayCmp&&e===1&&recHecho)?1.5:e;
    const steps=titulos.map((tt,i)=>({title:tt,state:pos===99||etapaDe[i]<pos?'done':etapaDe[i]===pos?'active':'locked'}));
    const S=k=>steps[etapaDe.indexOf(k)];
    if(efectivo(o)&&!draft(o.id)&&pagaCon(o)>0&&!sinMonto(o))setDraft(o.id,String(pagaCon(o)));
    const msg=(info?U.st(E(info),'ok'):'');
    /* recojo y entrega con varios puntos de recojo (el punto 1 es quien envía) */
    const PR=(t==='recojo'||t==='compra'||t==='enc')&&Array.isArray(o.puntos_recojo)?o.puntos_recojo.filter(Boolean):[],prFalta=PR.filter(x=>!x.recogido_en).length;

    /* 1 · Recoger / comprar */
    {const s=S(1);let hc='';
      if(t==='compra'){
        s.sum=(cp.lugar||'Compra')+(Number(o.subtotal)>0?' · gasto '+M(o.subtotal):'');
        const mapaLugar=cp.lugar||cp.url?U.maps(o.latitud_recojo,o.longitud_recojo,cp.lugar,cp.url||''):'';
        /* lugar de compra junto con su ubicación; el cliente (llamar / WhatsApp) va aparte */
        const irA=(u,l)=>`<a class="b o" style="display:flex;width:100%;box-sizing:border-box;justify-content:center${u?'':';opacity:.45;pointer-events:none'}"${u?` href="${E(u)}" target="_blank" rel="noopener"`:' aria-disabled="true"'}>${U.I.nav||''}${l}</a>`;
        const fotosC=o=>{const L=Array.isArray(o&&o.compra_fotos)?o.compra_fotos.filter(Boolean):[];return L.length?`<div class="lbl" style="margin-top:4px">Fotos de la compra</div><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${L.map((u,i)=>`<a href="${E(u)}" target="_blank" rel="noopener" style="display:block;aspect-ratio:1/1;border-radius:12px;overflow:hidden;border:1px solid #F1E4DA;background:#FFF9F5"><img src="${E(u)}" alt="Foto ${i+1} de la compra" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block"></a>`).join('')}</div>`:''};
        const qComp=v=>`<div style="font-size:15px;line-height:1.5;white-space:pre-line;color:#1F1A17;overflow-wrap:anywhere">${E(v||'—')}</div>`;
        /* cada lugar de compra (1, 2, 3…): el motorizado guarda lo que gastó ahí y la foto de la boleta, uno por uno */
        const LC=lugaresCompra(o),tot=LC.length,reg=Number(o.subtotal)>0,INP='min-width:3ch;border:0;border-bottom:2px dashed #C4410C;border-radius:0;background:transparent;font:inherit;letter-spacing:inherit;text-align:center;color:#1F1A17;outline:none;padding:0;margin:0;box-shadow:none';
        const dlOk=PR.length&&PR.every(x=>x.costo_delivery!=null&&x.costo_delivery!=='');
        let h=e===1&&!reg&&!cPagada(o)&&LC.filter(q=>!q.hecho).length?U.note(tot>1?'Tienes <b>'+tot+' lugares de compra</b>. Ve uno por uno: escribe cuánto gastaste, toma la foto de la boleta y desliza «Guardar compra». Al guardar el último se registra la compra sola.':'Al comprar: anota el monto y toma foto de la boleta.'):'';
        const curL=lugarActual(o);
        LC.forEach(q=>{const z=(d.cl=d.cl||{})[q.n]||(d.cl[q.n]={}),nom=q.nombre||'Lugar '+q.n,abierto=e===1&&!reg&&curL&&curL.n===q.n,sigue=e===1&&!reg&&!q.hecho&&!abierto;
          h+=pCard(nom,'','',q.mapa,o.telefono_cliente||o.telefono_remitente||'','Hola, soy el motorizado de Pidemás. Estoy en '+nom+' por tu compra '+U.ref(id)+'.',abierto&&tot>1);const h0=h.length;
          h+=`<div class="sum" style="gap:10px"><div class="lbl"${abierto&&tot>1?' style="color:#9A330A"':''}>${abierto&&tot>1?'Estás en este lugar · ':sigue?'Siguiente · ':''}${tot>1?'Compra '+q.n+' de '+tot:'Tu compra'}${q.hecho&&q.hecho!=='ok'?' · comprado '+E(U.hora(q.hecho)):''}</div>`+
            (false&&dlOk?`<div class="li"><span>Delivery de este lugar</span><b>${M(q.n===1?Math.max(0,Math.round((servicio(o)-PR.reduce((a,x)=>a+(Number(x.costo_delivery)||0),0))*100)/100):Number(q.costo_delivery))}</b></div>`:'')+
            (q.n===1&&Number(o.compra_adelanto)>0&&!q.hecho?`<div style="background:#FFF4EC;border:1.5px solid #F1C9B2;border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;gap:4px"><div class="li" style="margin:0"><span>Pidemás te dio para esta compra</span><b style="color:#C4410C">${M(Number(o.compra_adelanto))}</b></div><div class="li" style="margin:0"><span>Por cobrar al cliente</span><b>${M(Number(o.compra_adelanto))} + delivery ${M(servicio(o))} = ${M(Number(o.compra_adelanto)+servicio(o))}</b></div><span style="font-size:13px;color:#6B5E55">Si la compra cuesta otro monto, escribe el real al comprar.</span></div>`:'')+
            (cPagada(o)&&!q.hecho?`<div style="background:#E9F6EE;border:1.5px solid #CFEBDA;border-radius:14px;padding:10px 12px;font-size:14.5px;line-height:1.45;color:#0F5E2E"><b>La compra ya está pagada.</b> Al cliente <b>no</b> le cobras la compra, solo el delivery. Si pagaste algo en la tienda (con tu caja o con lo que te dio Pidemás), escribe el monto; si ya estaba pagada, deja 0.</div>`:'')+
            (q.mc>0&&!q.hecho?`<div class="li" style="margin:0"><span>Monto de la compra (aprox.)</span><b>${M(q.mc)}</b></div>`:'')+(q.n===1?fotosC(o):'')+(q.obs?`<div class="lbl" style="margin-top:4px">Observaciones</div>`+qComp(q.obs):'');
          if(q.hecho&&q.monto!=null&&!abierto){const li=(k,v,c)=>`<div class="li"><span>${k}</span><b style="text-align:right${c?';color:'+c:''}">${v}</b></div>`;
            h+=`<div style="display:flex;gap:12px;align-items:center">`+(q.foto?`<a href="${E(q.foto)}" target="_blank" rel="noopener" style="flex:0 0 84px"><img src="${E(q.foto)}" alt="Boleta del lugar ${q.n}" style="width:84px;height:84px;object-fit:cover;border-radius:12px;display:block"></a>`:'')+
              `<div style="flex:1;min-width:0;display:flex;flex-direction:column">`+(lugaresCompra(o).length>1?li('Gastado aquí',M(q.monto)):'')+li('Boleta',q.foto?'Guardada ✓':'Sin boleta',q.foto?'#15803D':'')+`</div></div>`+(e===1&&!reg&&!(curL&&curL.edit)?`<button type="button" class="b" data-act="gedit${q.n}">Me equivoqué · cambiar monto o boleta</button>`:'')}
          else if(q.hecho&&!abierto)h+=U.st('Comprado aquí','ok');
          else if(abierto){if(q.n===1&&z.monto==null&&Number(o.compra_adelanto)>0)z.monto=String(Number(o.compra_adelanto));const v=z.monto||'';
            h+=`<div class="amt"><div class="k">Total gastado en ${E(nom)}</div><div class="n" style="display:flex;justify-content:center;align-items:baseline;gap:8px"><span>S/</span><input data-act="gm${q.n}" inputmode="decimal" placeholder="0.00" aria-label="Cuánto gastaste en ${E(nom)}" value="${E(v)}" style="width:${Math.max(3,String(v).length||4)+0.6}ch;${INP}"></div><div class="pill">${cPagada(o)?'No se le cobra al cliente':'Sale de tu caja'}</div></div>`+
              waComprobante(['*BOLETA DE COMPRA*','','Pedido: *#'+String(o.id).slice(0,8).toUpperCase()+'*','Lugar: '+(q.nombre||'Lugar '+q.n),...(z.monto?['Monto: *S/ '+z.monto+'*']:[]),'','Adjunto la foto de la boleta.'].join('\n'))+
              (z.edit?`<button type="button" class="b" data-act="gcan${q.n}">Cancelar el cambio</button>`:'')}
          h+=`</div>`;if(/^<div class="sum" style="gap:10px"><div class="lbl"[^>]*>[^<]*<\/div><\/div>$/.test(h.slice(h0)))h=h.slice(0,h0)});
        {/* resumen de la compra en una sola tarjeta: qué comprar, comprobante y lo gastado */
          const li=(k,v,st2)=>`<div class="li"><span>${k}</span><b style="text-align:right${st2?';'+st2:''}">${v}</b></div>`,sub=t2=>`<div style="font-size:12.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#9A330A;margin-top:8px">${t2}</div>`;
          let rb='';LC.forEach(q=>{const r=itRows(q.que);if(r)rb+=sub(LC.length>1?'Qué comprar · '+E(q.nombre||'Lugar '+q.n):'Qué comprar')+r});
          if(cp.comp||cp.doc)rb+=sub('Comprobante')+(cp.comp?li('Tipo',E(cap1(cp.comp))):'')+(cp.doc?li(/factura/i.test(cp.comp||'')?'RUC':'DNI',E(cp.doc)):'')+(cp.cnom?li('Nombre',E(cp.cnom)):'')+(cp.craz?li('Razón social',E(cp.craz)):'')+(cp.cdir?li('Dirección fiscal',E(cp.cdir)):'');
          let nota='';
          if(e>=1&&Number(o.subtotal)>0){const sv=servicio(o),g=Number(o.subtotal)||0,ad=Number(o.compra_adelanto)||0,cp2=cPagada(o),pd=cobraPd(o),pg=cobraDe(o)==='pagado',tot=cp2?sv:g+sv;
            rb+=sub('Lo gastado')+(LC.length>1?LC.filter(q=>q.monto!=null).map(q=>li(E(q.nombre||'Lugar '+q.n),M(q.monto))).join(''):'')+li('Gastado en la compra',M(g))+
              li('Se pagó con',cp2?'El cliente ya la pagó':ad>0?'Efectivo que te dio Pidemás ('+M(ad)+')':'Tu caja')+li('Delivery',M(sv))+li(cp2?'Total a cobrar (solo delivery)':'Total del pedido',M(tot),'font-size:16px')+
              li('Lo cobra',pg?'Nadie: ya pagado':pd?'Pidemás':'Tú, al entregar',pd||pg?'color:#15803D':'color:#9A330A');
            if(!cp2&&ad<=0)nota=U.note(pd||pg?'Los '+M(g)+' salieron de tu caja. Como el pedido lo cobra Pidemás, se descuentan de lo que entregas al cuadrar.':'Los '+M(g)+' salieron de tu caja y los recuperas al cobrar los '+M(tot)+'.')}
          if(rb)h+=`<div class="sum" style="gap:6px"><div class="lbl">Resumen de la compra</div>`+rb+`</div>`+nota}
        if(e>=1&&e<9){const sv=servicio(o);
          if(Number(o.subtotal)>0){}
          else if(cPagada(o)&&lugaresCompra(o).every(q=>q.hecho))h+=U.st('Compra ya pagada · recogida. Al entregar cobras solo el delivery ('+M(sv)+')','ok');
          else{const sum=sumaLugares(o);if(sum!=null)h+=`<div class="note" data-gt>${U.I.info}<span>Gastaste <b>${M(sum)}</b> en total. Sale de tu caja y se suma al cobro: cobrarás <b>${M(sum+sv)}</b> (servicio ${M(sv)}).</span></div>`}}
        {const vcM=/Varias compras:\s*([^|]+)/i.exec(String(o.observaciones||''));if(vcM)h=U.note('<b>'+E(vcM[1].trim())+'</b>. Cada compra es un pedido aparte con su propia entrega.')+h}
        s.body=msg+avisoVuelto(o,aCobrar(o),sinMonto(o))+h;
      }else{
        s.sum=remN+(o.direccion_recojo?' · '+o.direccion_recojo:'');
        const vrM=/(?:Varios recojos|Varias encomiendas):\s*([^|]+)/i.exec(String(o.observaciones||''));
        let h=(vrM?U.note('<b>'+E(vrM[1].trim())+'</b>. Cada '+(t==='enc'?'encomienda':'recojo')+' es un pedido aparte.'):'')+pCard(remN,o.direccion_recojo,o.referencia_recojo,U.maps(o.latitud_recojo,o.longitud_recojo,o.direccion_recojo,link(x.ubicacionRecojo||o.ubicacion_recojo||o.link_recojo)),remT,'Hola, soy el motorizado de Pidemás por el pedido '+U.ref(id)+'.')+
          (o.recojo_a_nombre?`<div class="sum"><div class="li" style="margin:0"><span>Pedido a nombre de</span><b>${E(o.recojo_a_nombre)}</b></div></div>`:'')+(t==='recojo'&&o.que_se_lleva?itCard('Se recoge',o.que_se_lleva):'');
        if(PR.length){
          /* varios puntos de recojo: como con las agencias, el motorizado elige a cuál va primero */
          const tot=PR.length+1,exS=PR.reduce((a,x)=>a+(Number(x.costo_delivery)||0),0),exOk=PR.every(x=>x.costo_delivery!=null&&x.costo_delivery!=='');
          const p1={n:1,nombre:remN,que:t==='recojo'?o.que_se_lleva:null,direccion:o.direccion_recojo,referencia:o.referencia_recojo,a_nombre:o.recojo_a_nombre,telefono:remT,
            mapa:U.maps(o.latitud_recojo,o.longitud_recojo,o.direccion_recojo,link(x.ubicacionRecojo||o.ubicacion_recojo||o.link_recojo)),
            costo_delivery:exOk?Math.max(0,Math.round(((Number(o.total)||0)-exS)*100)/100):null,recogido_en:o.punto1_listo_en||(e>1?'ok':null)};
          const L=[p1].concat(PR.map(q=>Object.assign({},q,{mapa:U.maps(q.lat,q.lng,q.direccion,link(q.ubicacion))})));
          const pend=L.filter(q=>!q.recogido_en).length;
          h='';
          if(e===1&&pend>1)h+=U.note('Tienes <b>'+tot+' puntos de recojo</b>. Elige a cuál vas primero: toca «Llegué» en el punto donde estés y recoges ahí. Luego vas al siguiente.');
          L.forEach(q=>{const ok=!!q.recogido_en,aqui=e===1&&!ok&&d.ptAct===q.n,nom=q.nombre||'Punto '+q.n;
            const msgW='Hola'+(q.nombre?' '+String(q.nombre).split(' ')[0]:'')+', soy el motorizado de Pidemás. Voy a recoger el pedido '+U.ref(id)+'.';
            h+=pCard(nom,q.direccion,q.referencia,q.mapa,q.telefono,msgW,aqui)+(q.que?itCard('Se recoge',q.que):'')+
              `<div class="sum" style="gap:10px"><div class="lbl"${aqui?' style="color:#9A330A"':''}>${aqui?'Estás en este punto · ':''}Punto ${q.n} de ${tot}${ok&&q.recogido_en!=='ok'?' · recogido '+E(U.hora(q.recogido_en)):''}</div>`+
              (q.a_nombre?`<div class="li"><span>Pedido a nombre de</span><b>${E(q.a_nombre)}</b></div>`:'')+
              (false&&q.costo_delivery!=null&&q.costo_delivery!==''?`<div class="li"><span>Delivery de este punto</span><b>${E(U.money(q.costo_delivery))}</b></div>`:'')+
              (alRecoger(o)&&o.pago_confirmado!==true&&(q.n===1?!PR.some(z=>z.paga_aqui):q.paga_aqui)?U.st('Aquí cobras el servicio · '+M(o.total)+' (todos los puntos)'):'')+
              (ok?U.st('Recogido aquí','ok'):e!==1?'':aqui?`<button type="button" class="b o" data-act="pt${q.n}">Ya recogí en el punto ${q.n}</button>`:`<button type="button" class="b o" data-act="pl${q.n}">Llegué a ${E(nom)}</button>`)+`</div>`});
        }
        if(t==='recojo'&&CMP(o).length){let h='';const C=CMP(o),tot=C.length,act=cmpActual(o),INP='min-width:3ch;border:0;border-bottom:2px dashed #C4410C;border-radius:0;background:transparent;font:inherit;letter-spacing:inherit;text-align:center;color:#1F1A17;outline:none;padding:0;margin:0;box-shadow:none';
          const irA=(u,l)=>`<a class="b o" style="display:flex;width:100%;box-sizing:border-box;justify-content:center${u?'':';opacity:.45;pointer-events:none'}"${u?` href="${E(u)}" target="_blank" rel="noopener"`:' aria-disabled="true"'}>${U.I.nav||''}${l}</a>`;
          if(e===1&&cmpFalta(o))h+=U.note(recHecho?(tot>1?'<b>'+tot+' lugares de compra</b>: paga, anota el monto y toma foto de cada boleta.':'Paga, anota el monto y toma foto de la boleta.'):'Primero termina el recojo. Luego vas a hacer la compra.');
          if(Number(o.compra_adelanto)>0&&!(Number(o.compras_total)>0))h+=`<div style="background:#FFF4EC;border:1.5px solid #F1C9B2;border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;gap:4px"><div class="li" style="margin:0"><span>Pidemás te dio para las compras</span><b style="color:#C4410C">${M(Number(o.compra_adelanto))}</b></div><span style="font-size:13px;color:#6B5E55">Escribe en cada compra lo que gastaste de verdad. Al entregar cobras lo gastado más el servicio.</span></div>`;
          C.forEach(q=>{const n=Number(q.n),z=(d.cr=d.cr||{})[n]||(d.cr[n]={}),nom=q.nombre||'Compra '+n,ab=act&&Number(act.n)===n&&!cCmpOk(o)&&((e===1&&recHecho)||(e>=2&&e<9&&(!!act.edit||!act.comprado_en))),mapa=U.maps(q.lat,q.lng,q.nombre||q.direccion,link(q.ubicacion));
            h+=pCard(nom,q.direccion&&q.direccion!==q.nombre?q.direccion:'','',mapa,q.telefono||'','',ab)+itCard('Qué comprar',q.que||'—')+
              `<div class="sum" style="gap:10px"><div class="lbl"${ab?' style="color:#9A330A"':''}>${ab?'Compra pendiente · ':''}Compra ${n} de ${tot}${q.comprado_en?' · comprado '+E(U.hora(q.comprado_en)):''}</div>`+(q.presupuesto&&!q.comprado_en?`<div class="li" style="margin:0"><span>Monto aprox.</span><b>${M(q.presupuesto)}</b></div>`:'');
            if(q.comprado_en&&!ab){const li=(k,v,c)=>`<div class="li"><span>${k}</span><b style="text-align:right${c?';color:'+c:''}">${v}</b></div>`;
              h+=`<div style="display:flex;gap:12px;align-items:center">`+(q.foto_url?`<a href="${E(q.foto_url)}" target="_blank" rel="noopener" style="flex:0 0 84px"><img src="${E(q.foto_url)}" alt="Boleta de la compra ${n}" style="width:84px;height:84px;object-fit:cover;border-radius:12px;display:block"></a>`:'')+
                `<div style="flex:1;min-width:0;display:flex;flex-direction:column">`+(lugaresCompra(o).length>1?li('Gastado aquí',M(q.monto)):'')+li('Boleta',q.foto_url?'Guardada ✓':'Sin boleta',q.foto_url?'#15803D':'')+`</div></div>`+
                (e>=1&&e<9&&!cCmpOk(o)&&!(act&&act.edit)?`<button type="button" class="b" data-act="rce${n}">Me equivoqué · cambiar monto o boleta</button>`:'')}
            else if(ab){const v=z.monto==null?(act.edit?String(q.monto??''):''):z.monto;if(z.monto==null&&act.edit)z.monto=v;
              h+=`<div class="amt"><div class="k">Total gastado en ${E(nom)}</div><div class="n" style="display:flex;justify-content:center;align-items:baseline;gap:8px"><span>S/</span><input data-act="rcm${n}" inputmode="decimal" placeholder="0.00" aria-label="Cuánto gastaste en ${E(nom)}" value="${E(v)}" style="width:${Math.max(3,String(v).length||4)+0.6}ch;${INP}"></div><div class="pill">Sale de tu caja</div></div>`+
                waComprobante(['*BOLETA DE COMPRA*','','Pedido: *#'+String(o.id).slice(0,8).toUpperCase()+'*','Compra: '+(q.nombre||'Compra '+n),...(z.monto?['Monto: *S/ '+z.monto+'*']:[]),'','Adjunto la foto de la boleta.'].join('\n'))+
                (e!==1||prFalta>0||!!act.edit?`<button type="button" class="b o" data-act="rcok${n}"${z.subiendo?' disabled':''}>${z.subiendo?'Guardando…':(act.edit?'Guardar corrección':'Guardar compra en '+E(nom))}</button>`:U.note('Escribe cuánto gastaste y desliza «Guardar compra en '+E(nom)+'».'))+(act.edit?`<button type="button" class="b" data-act="rcx${n}">Cancelar el cambio</button>`:'')}
            else if(e>=1)h+=U.st(recHecho?'Pendiente · después de la compra '+(act?act.n:''):'Pendiente · después del recojo');
            h+=`</div>`});
          if(Number(o.compras_total)>0)h+=U.st('Compras registradas · gastaste '+M(o.compras_total)+(alFinal(o)?' · el cliente se lo paga a Pidemás':' · lo cobras al entregar'),'ok');hc=h}
        if(t==='recojo'){const n=String(notas(o)||'').split(/\s*·\s*/).filter(z=>z&&!/^(Pago en efectivo|Pago por Yape|Paga quien|Servicio marcado como PAGADO|Pedido a nombre de)/i.test(z)).join(' · ');if(n)h+=`<div class="sum"><div class="lbl">Notas del servicio</div><div style="font-size:15px;line-height:1.5;color:#1F1A17;overflow-wrap:anywhere">${E(n)}</div></div>`}
        if(t==='enc'){const nE=notas(o);if(nE)h+=`<div class="sum"><div class="lbl">Qué envía</div><div style="font-size:15px;line-height:1.5;color:#1F1A17;overflow-wrap:anywhere">${E(nE)}</div></div>`;const cq=compra(o),cmp=cq.comp||o.tipo_comprobante||'',doc=cq.doc||o.documento_comprobante||'';
          if((cmp&&!/no especificado/i.test(cmp))||doc)h+=`<div class="sum"><div class="lbl">Comprobante</div>${cmp?`<div class="li"><span>Tipo</span><b>${E(cap1(cmp))}</b></div>`:''}${doc?`<div class="li"><span>${/factura/i.test(cmp)?'RUC':'DNI'}</span><b>${E(doc)}</b></div>`:''}${cq.cnom?`<div class="li"><span>Nombre</span><b>${E(cq.cnom)}</b></div>`:''}${cq.craz?`<div class="li"><span>Razón social</span><b>${E(cq.craz)}</b></div>`:''}${cq.cdir?`<div class="li"><span>Dirección fiscal</span><b>${E(cq.cdir)}</b></div>`:''}</div>`}
        s.body=msg+avisoVuelto(o,aCobrar(o),false)+h;
      }
      if(hc){const s2=S(1.5);if(s2){s2.body=msg+hc;s2.locked='Se muestra al terminar el recojo';const tc=Number(o.compras_total)||0;s2.sum=tc>0?'Gastaste '+M(tc):cmpFalta(o)+' compra'+(cmpFalta(o)===1?'':'s')+' por hacer'}}
      if(hayCmp)s.sum=remN+(o.que_se_lleva?' · '+o.que_se_lleva:'');
      if(cobraPd(o))s.body+=U.st('No cobras: este pedido lo cobra Pidemás'+(cPed(o)>0?'. Solo cobras el producto contra entrega: '+M(cPed(o)):''),'ok');
      else if(cobraDe(o)==='pagado')s.body+=U.st('Ya pagado · no cobres el servicio','ok');
      else if(e>=1&&cobroRecPend(o))s.body+=bloqueCobroRec(o);
      else if(alRecoger(o)&&o.pago_confirmado===true)s.body+=amtCard('Cobrado al recoger',Number(o.total)||0,'✓ '+(yape(o)?'Yape':'Efectivo'),true);
      else if(alRecoger(o)&&Number(o.total)>0&&e<1)s.body+=amtCard('Cobro del delivery',Number(o.total)||0,'Al recoger · '+(yape(o)?'Yape':'Efectivo'))+U.note('Lo cobras a quien envía cuando recojas.');
      else if(t==='enc'&&momento(o)==='pagado')s.body+=U.st('Ya pagado · no cobres nada','ok');
      else if(t==='enc'&&momento(o)==='al_final')s.body+=U.note('No cobres ahora: el cliente paga después de recibir la guía y la clave.');
      else if(t!=='enc'&&alFinal(o))s.body+=U.st('No cobras: el cliente le paga al final a Pidemás','ok');
      /* qué se cobra al entregar, cada cobro por separado: delivery y pedido */
      if(t==='recojo'&&!hayCmp&&cobUno(o))s.body+=cobUno(o);
      else if(t==='recojo'&&!hayCmp){if(!cobraPd(o)&&cobraDe(o)!=='pagado'&&delEnt(o)&&o.pago_confirmado!==true)s.body+=amtCard('Cobro del delivery',aCobrarD(o),'Al entregar · '+(yape(o)?'Yape':'Efectivo'));
        if(cPed(o)>0&&!cPedOk(o))s.body+=amtCard('Cobro del pedido',cPed(o),'Al entregar · aparte del delivery')}
      if(e===0){/* pedido nuevo: cada paso se puede abrir para ver sus datos antes de aceptar */
        s.body+=''}else if(e===1)s.body+=rapidos(o,'rem',1);}

    if(t==='enc'){
      /* 2 · Llevar a la agencia (si hay varias agencias, el motorizado elige a cuál va primero) */
      const GR=grupos(o),fin=['entregado','cancelado'].includes(st(o));
      {const s=S(2);s.locked='Se muestra al recoger los paquetes';s.sum=GR.map(g=>g.agencia).filter(Boolean).join(' · ')||'En agencia';
        let h=msg;
        if(GR.length>1)h+=U.note('Tienes <b>'+GR.length+' agencias</b>. Elige a cuál vas primero: toca «Llegué» en la agencia donde estés y haces todo ahí (pago y guías). Luego vas a la siguiente.');
        h+=GR.map((g,gi)=>`<div class="sum" style="gap:10px"><div class="lbl">${GR.length>1?'Agencia '+(gi+1)+' de '+GR.length:'Agencia'}</div><b style="font-size:18px">${E(g.agencia||'Agencia')}</b>`+agBotones(o,[g.agencia])+
          g.paquetes.map(pkgRows).join('<div style="height:1px;background:#F1E4DA;margin:4px 0"></div>')+
          (e===2&&GR.length>1?`<button type="button" class="b o" data-act="lleg${gi}">Llegué a ${E(g.agencia||'esta agencia')}</button>`:'')+`</div>`).join('');
        s.body=h;}
      /* 3 · Guía y clave: agencia por agencia (pago de esa agencia y guías de sus paquetes) */
      {const s=S(3);s.locked='Se muestra al llegar a la agencia';s.sum='Guías enviadas a Pidemás';
        let h=msg;const g=guardados(o),act=agActual(o),orden=gruposOrden(o);
          /* lo que se pagó en la agencia por este paquete (si varios paquetes van a la misma agencia y no se anotó por paquete, se dice que va junto) */
          const pagoGuia=p=>{const ag=E(p.agencia||'la agencia');if(p.tipoPago!=='pago_en_agencia')return U.st('Envío pago a destino','ok');const GG=grupos(o),gi=GG.findIndex(x=>x.clave===claveAg(p.agencia)),gr=GG[gi],pr=(gr&&procDe(o,gr))||{},mt=gr?montoAg(o,gr,gi):null;if(mt==null)return U.st('Pago en '+ag+' pendiente');
            const pp=pr.pago_paquetes||{},n=gr.paquetes.filter(x=>x.tipoPago==='pago_en_agencia');if(pp[p.numero]!=null)return U.st('Pago en '+ag+' registrado · '+M(pp[p.numero]),'ok');
            return U.st('Pago en '+ag+' registrado · '+M(mt)+(n.length>1?' (paquetes '+n.map(x=>x.numero).join(' y ')+')':''),'ok')};
          const guiaPkg=(p,g)=>{const sv=g.find(y=>Number(y.numero)===p.numero),ruta=E([p.agencia,p.destino].filter(Boolean).join(' → ')||'Paquete');
            if(pkgOk(sv)){const foto=sv.guia_url&&sv.guia_url!=='whatsapp'?sv.guia_url:'';
              const li=(k,v,c)=>`<div class="li"><span>${k}</span><b style="text-align:right${c?';color:'+c:''}">${v}</b></div>`;
              return `<div class="sum"><div class="lbl">Paquete ${p.numero} · ${ruta}</div><div style="display:flex;gap:12px;align-items:center">`+
                (foto?`<a href="${E(foto)}" target="_blank" rel="noopener" style="flex:0 0 84px"><img src="${E(foto)}" alt="Guía del paquete ${p.numero}" style="width:84px;height:84px;object-fit:cover;border-radius:12px;display:block"></a>`:'')+
                `<div style="flex:1;min-width:0;display:flex;flex-direction:column">`+li('Clave',sv.sin_clave?'La agencia no dio clave':E(sv.clave||'—'))+li('Guía',foto?'Guardada ✓':sv.sin_guia?'La agencia no dio guía':'Por WhatsApp',sv.sin_guia?'#B42318':'#15803D')+`</div></div>`+pagoGuia(p)+
                (foto&&!fin?`<button type="button" class="b" data-act="wa${p.numero}">Compartir también por WhatsApp (opcional)</button>`:'')+`</div>`}
            if(fin)return `<div class="sum"><div class="li"><span>Paquete ${p.numero} · ${ruta}</span><b>Sin guía</b></div></div>`;
            const k=d.pk[p.numero]||(d.pk[p.numero]={});
            return `<div class="sum"><div class="lbl">Guía · paquete ${p.numero} · ${ruta}</div>
              ${k.sinG?`<div style="display:flex;gap:12px;align-items:flex-start;padding:14px;border-radius:14px;background:#FDE8E8;border:1.5px solid #F4B4AE;color:#8A1C12"><span style="flex:0 0 28px;width:28px;height:28px;border-radius:50%;background:#B42318;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:16px">!</span><span style="display:flex;flex-direction:column;gap:3px"><b style="font-size:16px;color:#8A1C12">Sin guía</b><span style="font-size:14px;line-height:1.4">Marcaste que la agencia no dio guía ni voucher. Pidemás se lo avisará al cliente.</span></span></div><button type="button" class="b soft" style="width:100%" data-act="sing${p.numero}">Sí dio guía</button>`:`<div style="font-size:14px;color:#6B5E55;line-height:1.45">Escribe la clave y toca el botón verde: se abre el WhatsApp de Pidemás y ahí mandas la foto de la guía o voucher.</div><button type="button" class="b" style="color:#B42318;border-color:#F4C7C3" data-act="sing${p.numero}">La agencia no dio guía</button>`}
              ${k.sin?`<div style="display:flex;gap:12px;align-items:flex-start;padding:14px;border-radius:14px;background:#FDE8E8;border:1.5px solid #F4B4AE;color:#8A1C12">
                <span style="flex:0 0 28px;width:28px;height:28px;border-radius:50%;background:#B42318;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:16px">!</span>
                <span style="display:flex;flex-direction:column;gap:3px"><b style="font-size:16px;color:#8A1C12">Sin clave de recojo</b><span style="font-size:14px;line-height:1.4">Marcaste que la agencia no dio clave. Pidemás se lo avisará al cliente junto con la guía.</span></span></div>
              <button type="button" class="b" data-act="sin${p.numero}">Sí dio clave · escribirla</button>`
              :`<input class="inp" data-act="clave${p.numero}" placeholder="Clave de recojo" value="${E(k.clave||'')}">
              <button type="button" class="b" style="color:#B42318;border-color:#F4C7C3" data-act="sin${p.numero}">La agencia no dio clave</button>`}
              ${k.sinG?`<button type="button" class="b o" data-act="up${p.numero}"${k.subiendo?' disabled':''}>${k.subiendo?'Guardando…':'Guardar clave (sin guía)'}</button>`:`<button type="button" class="b" style="background:#15803D;border-color:#15803D;color:#fff" data-act="up${p.numero}"${k.subiendo?' disabled':''}>Enviar guía y clave por WhatsApp</button>`}</div>`};

        const listas=[];
        orden.forEach(({g:gr,gi})=>{const pr=procDe(o,gr),lleg=!!(pr&&pr.llegada_en)||(gi===0&&enAgencia(o)&&!arr(o.agencias_proceso).length),listo=grupoListo(o,gr,gi);
          const tit=(GR.length>1?'Agencia '+(gi+1)+' · ':'')+E(gr.agencia||'Agencia');
          if(listo){h+=gr.paquetes.map(p=>guiaPkg(p,g)).join('');listas.push({gr,gi});return}
          /* La siguiente agencia solo aparece cuando la actual ya está pagada y con sus guías y claves enviadas */
          if(!lleg&&act&&!fin)return;
          if(!lleg){h+=`<div class="sum" style="gap:10px"><div class="lbl">Siguiente agencia</div><b style="font-size:18px">${tit}</b>${agBotones(o,[gr.agencia])}${gr.paquetes.map(pkgRows).join('<div style="height:1px;background:#F1E4DA;margin:4px 0"></div>')}`+
            (fin?'':`<button type="button" class="b o" data-act="lleg${gi}">Llegué a ${E(gr.agencia||'esta agencia')}</button>`)+`</div>`;return}
          h+=`<div class="sum" style="gap:10px;border-color:#C4410C"><div class="lbl" style="color:#9A330A">Estás en esta agencia</div><b style="font-size:18px">${tit}</b></div>`;
          const debe=gr.paquetes.some(p=>p.tipoPago==='pago_en_agencia'),pagado=grupoPagado(o,gr,gi);
          const fix=!!d['fix'+gi]&&pagado;
          if(debe&&(!pagado||fix)&&!fin){const ppA=gr.paquetes.filter(p=>p.tipoPago==='pago_en_agencia'),v=ppA.length>1?String(ppA.reduce((a,p)=>a+(Number(String(d['cp'+gi+'_'+p.numero]||'').replace(',','.'))||0),0)||''):(d['cj'+gi]||'');
            h+=`<div class="amt"><div class="k">Total pagado en ${E(gr.agencia||'la agencia')}</div>${ppA.length>1?`<div class="n">${v?M(Number(String(v).replace(',','.'))||0):'S/ —'}</div>`:`<div class="n" style="display:flex;justify-content:center;align-items:baseline;gap:8px"><span>S/</span><input data-act="cj${gi}" inputmode="decimal" placeholder="0.00" aria-label="Monto pagado en ${E(gr.agencia||'la agencia')}" value="${E(v)}" style="width:${Math.max(3,String(v??'').length||4)+0.6}ch;min-width:3ch;border:0;border-bottom:2px dashed #C4410C;border-radius:0;background:transparent;font:inherit;letter-spacing:inherit;text-align:center;color:#1F1A17;outline:none;padding:0;margin:0;box-shadow:none"></div>`}<div class="pill">Sale de tu caja · paquete${gr.paquetes.filter(p=>p.tipoPago==='pago_en_agencia').length>1?'s':''} ${gr.paquetes.filter(p=>p.tipoPago==='pago_en_agencia').map(p=>p.numero).join(' y ')}</div></div>`+
              (ppA.length>1?ppA.map(p=>`<div><div class="lbl">Envío del paquete ${p.numero} · ${E(p.destino||'')}</div><input class="inp" data-act="cp${gi}_${p.numero}" inputmode="decimal" placeholder="S/ 0.00" value="${E(d['cp'+gi+'_'+p.numero]||'')}"></div>`).join(''):'')+(fix?`<div class="row" style="display:flex;gap:10px"><button type="button" class="b" style="flex:1" data-act="agno${gi}">Cancelar</button><button type="button" class="b o" style="flex:1.6" data-act="agok${gi}">Guardar corrección</button></div>`+U.note('Escribe el monto correcto que pagaste. Se cambia en tu caja y en Pidemás.'):U.note((ppA.length>1?'Escribe el envío de cada paquete':'Escribe arriba cuánto pagaste')+' y desliza «Pagar envío en '+E(gr.agencia||'la agencia')+'». Se registra en tu caja como <b>Pago de encomienda · '+E(gr.agencia||'Agencia')+'</b>. Después subes las guías.'));return}
          if(debe){h+=pagadoTxt(o,gr,gi);if(!fin&&gr.paquetes.some(p=>p.tipoPago==='pago_en_agencia'))h+=`<button type="button" class="b" data-act="agfix${gi}">Me equivoqué · cambiar monto pagado en ${E(gr.agencia||'la agencia')}</button>`}
          h+=gr.paquetes.map(p=>guiaPkg(p,g)).join('');
        });
        /* Pagos en agencias (igual que en el Admin): una fila por agencia lista con su monto y horas, y el total */
        if(listas.length){let tot=0;const fila=({gr,gi})=>{const pr=procDe(o,gr)||{},debe=gr.paquetes.some(p=>p.tipoPago==='pago_en_agencia'),m=debe?montoAg(o,gr,gi)||0:0;tot+=m;
            const sub=['Paquete'+(gr.paquetes.length>1?'s ':' ')+gr.paquetes.map(p=>p.numero).join(', '),pr.llegada_en?'Llegó '+U.hora(pr.llegada_en):'',pr.pago_en?'Pagó '+U.hora(pr.pago_en):(debe?'':'Pago a destino')].filter(Boolean).join(' · ');
            return `<div style="display:flex;flex-direction:column;gap:4px;padding:10px 0;border-top:1px solid #F1E4DA"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><b style="font-size:16px">${E(gr.agencia||'Agencia')}</b><b style="font-size:17px">${debe?M(m):'—'}</b></div><span style="font-size:13px;color:#6B5E55">${E(sub)}</span></div>`};
          const filas=listas.map(fila).join('');
          if(tot>0||listas.length>1)h+=`<div class="sum"><div class="lbl">Pagos en agencias</div>${filas}<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding-top:10px;border-top:1.5px solid #E3CFC2"><b style="font-size:15px">Total pagado</b><b style="font-size:18px">${M(tot)}</b></div></div>`}
        if(!fin&&!completo(o))h+=U.note('La foto y la clave se guardan en el pedido y Pidemás las ve al instante.');
        s.body=h;}
      /* 4 · Terminar */
      {const s=S(4);s.locked='Se muestra al enviar las guías';s.sum='Encomienda terminada';s.body=msg+U.st('Guías y claves enviadas a Pidemás. Pidemás se las manda al cliente.','ok');}
    }else{
      /* 2 · Llevar al cliente */
      {const s=S(2);s.locked=t==='compra'?'Se muestra al terminar la compra':'Se muestra al recoger';s.sum=recN+(o.direccion_entrega?' · '+o.direccion_entrega:'');
        const mapa=U.maps(o.latitud_entrega,o.longitud_entrega,o.direccion_entrega,link(o.ubicacion_entrega||x.ubicacionEntrega)||(cp&&cp.ubi));
        s.body=msg+pCard(recN,o.direccion_entrega,o.referencia_entrega,mapa,recT,'')+
          (t==='recojo'&&o.que_se_lleva?itCard('Se lleva',o.que_se_lleva):'')+
          (cobroEntrega(o)&&aCobrar(o)>0?(cCmp(o)>0?(cobradoEnt(o)?amtCard('Cobrado al entregar',aCobrar(o),'✓ Cobrado',true):amtCard('Cobra al entregar',aCobrar(o),delEnt(o)?(yape(o)?'Yape':'Efectivo'):'Compras')):(cobUno(o)||(delEnt(o)&&aCobrarD(o)>0?(o.pago_confirmado===true?amtCard('Cobrado · delivery',aCobrarD(o),'✓ Cobrado',true):amtCard('Cobro del delivery',aCobrarD(o),yape(o)?'Yape':'Efectivo')):'')+(cPed(o)>0?(cPedOk(o)?amtCard('Cobrado · pedido',cPed(o),'✓ Cobrado',true):amtCard('Cobro del pedido',cPed(o),'Aparte del delivery')):''))):(alRecoger(o)||cobraDe(o)==='pagado'||alFinal(o)?U.st('No cobras nada al entregar','ok'):''))+
          (t==='compra'&&o.nombre_receptor&&o.nombre_receptor!==o.nombre_cliente?pCard(remN,'','','',remT,'Hola, soy el motorizado de Pidemás por tu compra '+U.ref(id)+'.'):'')+
          rapidos(o,'rec',2)+entregasExtra(o,e);}
      /* 3 · Cobrar */
      if(cobro){const s=S(3);s.locked='Se muestra al llegar donde el cliente';const monto=aCobrar(o);
        s.sum='Cobrado '+M(monto)+' · '+((soloPed(o)?metExt(o)==='yape':yape(o))?'Yape':'Efectivo');
        const pY=pmYape(o);
        const cpBox=cExt(o)>0?`<div class="sum"><div class="lbl">Montos · se registran por separado</div>${cPed(o)>0?`<div class="li"><span>Producto contra entrega${o.nombre_remitente?' (de '+E(o.nombre_remitente)+')':''}</span><b>${M(cPed(o))}</b></div>`:''}${cCmp(o)>0?`<div class="li"><span>Compras (lo que pagaste)</span><b>${M(cCmp(o))}</b></div>`:''}<div class="li"><span>Delivery</span><b>${delEnt(o)?M(aCobrarD(o)):'Pagado aparte'}</b></div><div class="li t"><span>Total a cobrar</span><b>${M(monto)}</b></div></div>`:'';
        if(t==='compra'?o.pago_confirmado===true:cobradoEnt(o)){s.body=msg+cpBox+U.st('Cobraste '+M(monto)+' · '+((soloPed(o)?metExt(o)==='yape':yape(o))?'Yape':'Efectivo'),'ok')+(window.PdVueltoLocal?PdVueltoLocal.tarjeta(o,!(soloPed(o)?metExt(o)==='yape':yape(o))):'')+(t==='compra'&&Number(o.subtotal)>0?`<div class="sum"><div class="lbl">Montos</div><div class="li"><span>Compra</span><b>${M(o.subtotal)}</b></div><div class="li"><span>Servicio</span><b>${M(servicio(o))}</b></div><div class="li t"><span>Total</span><b>${M(Number(o.subtotal)+servicio(o))}</b></div></div>`:'')}else{
        let h=msg+`<div class="amt"><div class="k">${soloPed(o)?(cPed(o)>0&&cCmp(o)>0?'Cobro del producto y las compras':cCmp(o)>0?'Cobro de las compras':'Cobro del pedido'):cExt(o)>0?'Cobro total':'Cobro del delivery'}</div><div class="n">${M(monto)}</div></div>`+(soloPed(o)?`<div><div class="lbl">${cPed(o)>0?'¿Cómo paga el producto?':'¿Cómo paga las compras?'}</div><div class="quick" data-act="pmod"><button type="button" data-m="efectivo" class="${pY?'':'on'}">Efectivo</button><button type="button" data-m="yape" class="${pY?'on':''}">Yape</button></div></div>`:'')+(!soloPed(o)?`<div class="li"><span>Forma de pago</span><b>${yape(o)?'Yape':'Efectivo'}</b></div>`:'');
        if(t==='compra'&&Number(o.subtotal)>0)h+=`<div class="sum"><div class="lbl">Montos</div><div class="li"><span>Compra</span><b>${M(o.subtotal)}</b></div><div class="li"><span>Servicio</span><b>${M(servicio(o))}</b></div></div>`;
        h+=cpBox;
        if(pY)h+=qrBtn(o)+U.note('Confirma solo cuando veas la constancia del pago en el celular del cliente.')+(window.PdYapeP?PdYapeP.html(o,qPed(o)):'');
        else{const v=draft(id),vals=[];[10,20,50,100,200].forEach(z=>{const r=Math.ceil(monto/z)*z;if(r>monto+0.004&&!vals.includes(r))vals.push(r)});
          h+=mpCampo('cash',v,'Total '+M(monto))+`<div data-vuelto>${mpVuelto(v,monto)}</div>`}
        if(!pY&&!soloPed(o)&&!cCmp(o)&&window.PdYapeP&&PdYapeP.despuesHtml)h+=PdYapeP.despuesHtml(o);
        s.body=h;}
        if(s.state==='locked'){/* visible desde el inicio: solo lectura, se cobra al llegar donde el cliente */
          const pYv=soloPed(o)?false:yape(o),fp=soloPed(o)?'Efectivo o Yape':(pYv?'Yape':'Efectivo');
          s.ver=1;s.locked=M(monto)+' · '+fp+(sinMonto(o)?' + la compra':'');
          s.body=`<div class="amt"><div class="k">${t==='compra'&&sinMonto(o)?'Cobro al cliente (servicio + la compra)':'Cobro al cliente al entregar'}</div><div class="n">${M(monto)}${sinMonto(o)?' + compra':''}</div></div>`+
            `<div class="li"><span>Forma de pago</span><b>${fp}</b></div>`+
            (t==='compra'?`<div class="sum"><div class="lbl">Montos</div><div class="li"><span>Compra</span><b>${Number(o.subtotal)>0?M(o.subtotal):'Lo que gastes'}</b></div><div class="li"><span>Servicio</span><b>${M(servicio(o))}</b></div></div>`:'')+
            cpBox+U.note('Cobras al llegar donde el cliente.');}}
      /* 4 · Confirmar entrega */
      {const s=S(4);s.locked=cobro?'Se muestra después de cobrar':'Se muestra al llegar donde el cliente';s.sum='Entregado';
        s.body=msg+(cobro?'':U.st(alFinal(o)?'No cobras: este pedido lo cobra Pidemás.':alRecoger(o)?'Lo cobras al recoger ('+M(Number(o.total)||0)+'): al entregar no cobras nada.':prepago(o)?'Ya está pagado: no cobres nada.':'No hay nada que cobrar.','ok'))+rapidos(o,'rec',3);}
    }

    /* no se puede deslizar si falta el monto que se necesita (se actualiza mientras escribe) */
    const nn=v=>Number(String(v??'').trim().replace(',','.'));
    const faltaY=()=>pmYape(o)&&window.PdYapeP?PdYapeP.falta(o,e===3?qPed(o):undefined):'';
    const okAg=gi=>{const g=grupos(o)[gi];if(!g)return true;const pp=g.paquetes.filter(p=>p.tipoPago==='pago_en_agencia');return pp.length>1?pp.every(p=>nn(d['cp'+gi+'_'+p.numero])>0):nn(d['cj'+gi])>0};
    const pdEsp=()=>String(o.pago_despues_estado||'')==='pendiente';
    const okCash=()=>{if(pdEsp()&&!soloPed(o))return false;if(pmYape(o))return !faltaY();const v=nn(draft(id));return v>0&&v+0.004>=aCobrar(o)};
    const hCash=()=>{if(pdEsp()&&!soloPed(o))return 'Espera que Pidemás autorice el pago después.';if(pmYape(o))return faltaY()||'';const v=nn(draft(id));return !(v>0)?'Escribe con cuánto te paga el cliente':v+0.004<aCobrar(o)?'El cliente debe pagar al menos '+M(aCobrar(o)):''};
    const modoR=()=>d.modo||(momento(o)==='recojo_yape'?'yape':'efectivo');
    const okRec=()=>{if(modoR()!=='efectivo')return !(window.PdYapeP&&PdYapeP.falta(o));const raw=String(d.monto||'').trim();return !raw||nn(raw)+0.004>=Number(o.total)};
    const hRec=()=>modoR()!=='efectivo'?((window.PdYapeP&&PdYapeP.falta(o))||''):okRec()?'':'El cliente debe pagar al menos '+M(o.total);
    const vivo=(el,ok,hint)=>{try{const r=el.getRootNode(),sl=r.querySelector('.sl');if(sl){sl.classList.toggle('off',!ok);sl.setAttribute('aria-disabled',String(!ok))}const h=sl&&sl.nextElementSibling;if(h&&h.classList.contains('hint'))h.textContent=ok?'Desliza hacia la derecha para avanzar':hint}catch(_){}};
    /* «Pide el servicio» arriba, en el mismo orden en Admin y Motorizado: quién pide, qué papel tiene y quién paga */
    const pideBox=(()=>{const ob=String(o.observaciones||''),pR=/Pide el servicio:\s*Quien recibe/i.test(ob),rc=o.nombre_receptor||'';
      const rol=t==='compra'?(rc&&rc!==o.nombre_cliente?'Manda a comprar para otra persona':'Manda a comprar para sí mismo'):t==='enc'?(pR?'Quien recibe · manda a recoger la encomienda':'Quien envía la encomienda'):(pR?'Quien recibe · manda a recoger':'Quien envía · manda a recoger y entregar');
      const qp=String(o.quien_paga||''),mo2=String(o.pago_servicio_momento||'').toLowerCase();
      const paga=mo2==='pagado'?'Ya pagado':mo2==='al_final'?'Al final a Pidemás':qp==='recibe'?(t==='compra'?'Quien recibe la compra':'Quien recibe'):qp==='envia'?(t==='compra'?'Quien manda a comprar':'Quien envía'):'Quien pide el servicio';
      const otra=t==='compra'&&rc&&rc!==o.nombre_cliente;
      if(t==='compra'){const nC=o.nombre_cliente||o.nombre_remitente||'Cliente',tC=o.telefono_cliente||o.telefono_remitente,dir=String(o.direccion_entrega||'').replace(/https?:\/\/\S+/g,'').trim(),rf=o.referencia_entrega||'';
        return `<div class="sum" style="gap:8px"><div class="lbl">Compra</div><div class="lbl" style="margin:0">1 · Quien compra</div>`+U.who(nC,'Pide la compra','',true)+(tC?U.contact(null,tC,''):'')+
          `<div style="height:1px;background:#F1E4DA;margin:4px 0"></div><div class="lbl" style="margin:0">2 · Dónde se recibe</div>`+(o.nombre_receptor&&o.nombre_receptor!==nC?U.who(o.nombre_receptor,'Recibe la compra','',true)+(o.telefono_receptor?U.contact(null,o.telefono_receptor,''):''):'')+
          `<div class="li"><span>Dirección</span><b style="text-align:right">${E(dir||'—')}</b></div>`+(rf?`<div class="li"><span>Referencia</span><b style="text-align:right">${E(rf)}</b></div>`:'')+
          `<div class="li"><span>Paga</span><b>${E(paga)}</b></div></div>`}
      if(t!=='compra'){const nE=o.nombre_remitente||o.nombre_cliente||'Quien envía',tE=o.telefono_remitente||o.telefono_cliente,nR=o.nombre_receptor||'',tR=o.telefono_receptor||'';
        return `<div class="sum" style="gap:8px"><div class="lbl">${t==='enc'?'Encomienda':'Recojo y entrega'}</div>`+
          `<div class="lbl" style="margin:0">1 · Envía</div>`+U.who(nE,t==='enc'?'Entrega la encomienda':'Entrega el pedido','',true)+(tE?U.contact(null,tE,''):'')+
          `<div style="height:1px;background:#F1E4DA;margin:4px 0"></div><div class="lbl" style="margin:0">2 · Recibe</div>`+(nR?U.who(nR,t==='enc'?'Recibe la encomienda':'Recibe el pedido','',true)+(tR?U.contact(null,tR,''):''):`<div class="li"><span>Recibe</span><b>Sin nombre registrado</b></div>`)+
          `<div class="li"><span>Paga</span><b>${E(paga)}</b></div></div>`}
      return `<div class="sum" style="gap:8px"><div class="lbl">${t==='compra'?'Quien pide la compra':t==='enc'?'Quien pide la encomienda':'Quien pide el servicio'}</div>`+U.who(o.nombre_cliente||o.nombre_remitente||'Cliente',E(rol),'',true)+(o.telefono_cliente?U.contact(null,o.telefono_cliente,''):'')+
        (otra?`<div class="lbl" style="margin-top:4px">Quien recibe la compra</div>`+U.who(rc,'Otra persona · a ella le entregas','',true)+(o.telefono_receptor?U.contact(null,o.telefono_receptor,''):''):'')+
        `<div class="li"><span>Paga</span><b>${E(paga)}</b></div></div>`})();
    /* sin «Pide el servicio» repetido: cada dato está en su paso */
    const m={kicker:NOM+' · '+U.ref(id),steps,err:error,acts:{grp:b=>{const g=b.dataset.id;try{PdPasos.close()}catch(_){}setTimeout(()=>{try{(window.pdAbrirPasosMotoSvc||window.toggleOrderDetails)(g)}catch(_){}},120)}}};m.pre=grupoH(o);;
    if(e===-1){m.title='Pedido cancelado';m.chip='Cancelado';m.chipCls='mal';steps.forEach(s=>s.state='locked');m.fin={mal:true,title:'Este pedido fue cancelado',text:o.motivo_cancelacion||'Ya no tienes que hacer nada con él.'};return m}
    if(e>=9){m.title='Entregado';m.chip='Listo';m.chipCls='ok';m.fin={title:t==='enc'?'¡Encomienda terminada!':'¡Pedido entregado!',text:o.entregado_en?'Terminado a las '+U.hora(o.entregado_en)+'.':''};return m}
    const actual=steps.findIndex(s=>s.state==='active')+1;
    m.title=e===0?'Pedido nuevo':steps[actual-1]?steps[actual-1].title:NOM;
    m.chip=e===0?'Nuevo':'Paso '+actual+' de '+steps.length;
    if(e===0){m.cta={label:'Aceptar pedido',run:()=>correr('acceptOrder',id)};m.alt=[{label:'Rechazar pedido',mal:true,run:()=>correr('rejectOrder',id)}]}
    else if(e===1){
      if(cobroRecPend(o)&&String(o.pago_despues_estado||'')==='pendiente')m.cta={label:'Esperando a Pidemás',off:true,hint:'Pediste cambiar la forma de pago. Espera que Pidemás responda.'};
      else if(cobroRecPend(o)){const modo=(momento(o)==='recojo_yape'?'yape':'efectivo');m.cta={label:modo==='yape'?'Ya pagó por Yape · '+M(o.total):'Ya cobré '+M(o.total),get off(){return !okRec()},get hint(){return hRec()},busy:'Registrando cobro…',run:()=>cobrarAlRecoger(o)}}
      else if(t==='compra'&&sinMonto(o)&&lugarActual(o)){const q=lugarActual(o),z=(d.cl||{})[q.n]||{},nom=q.nombre||'Lugar '+q.n,okG=()=>cPagada(o)||nn(((d.cl||{})[q.n]||{}).monto)>0;
        m.cta={label:cPagada(o)&&!q.edit?'Ya recogí la compra en '+nom:(q.edit?'Guardar corrección en ':'Guardar compra en ')+nom,get off(){return !okG()},get hint(){return okG()?'':'Escribe cuánto gastaste en '+nom},busy:'Guardando…',run:()=>guardarLugarCompra(o,q.n)}}
      else if(t==='compra'&&sinMonto(o))m.cta={label:'Registrar compra · '+M(sumaLugares(o)),busy:'Registrando…',run:()=>registrarCompra(o)};
      else if(prFalta&&t==='recojo')m.cta={label:'Ya recogí todo',off:true,hint:dr(o.id).ptAct?'Marca «Ya recogí» en el punto donde estás':'Toca «Llegué» en el punto de recojo donde estés'};
      else if(hayCmp&&!recHecho&&!PR.length)m.cta={label:'Ya recogí · voy a comprar',busy:'Registrando…',run:async()=>{error='';info='';const ahora=new Date().toISOString();const {data:dd,error:ee}=await D().from('pedidos').update({punto1_listo_en:ahora}).eq('id',o.id).eq('motorizado_id',ME().id).select('id').maybeSingle();if(ee||!dd){error='No se pudo registrar el recojo: '+(ee?ee.message:'Supabase no confirmó el cambio.');return}o.punto1_listo_en=ahora;info='Recojo listo. Ahora ve a hacer la compra.';try{await loadOrders()}catch(_){}}};
      else if(hayCmp&&!recHecho)m.cta={label:'Ya recogí todo',off:true,hint:'Marca «Ya recogí» en cada punto de recojo, también en el 1'};
      else if(t==='recojo'&&cmpFalta(o)){const q=cmpActual(o),nom=q&&(q.nombre||'la compra '+q.n),okG=()=>q&&nn(((d.cr||{})[q.n]||{}).monto)>0;
        m.cta={label:'Guardar compra en '+nom,get off(){return !okG()},get hint(){return okG()?'':'Escribe cuánto gastaste en '+nom},busy:'Guardando…',run:()=>guardarCompraR(o,Number(q.n))}}
      else m.cta={label:t==='enc'?'Recogí los paquetes':t==='compra'?'Compra lista · voy al cliente':hayCmp?'Compras listas · voy al cliente':PR.length?'Ya recogí todo · voy a entregar':'Ya recogí el pedido',run:()=>correr('startOrder',id)};
    }
    else if(e===2)m.cta=(t==='recojo'&&cmpFalta(o))?(()=>{const q=cmpActual(o),nom=q&&(q.nombre||'la compra '+q.n),okG=()=>q&&nn(((d.cr||{})[q.n]||{}).monto)>0;return {label:'Guardar compra en '+nom,get off(){return !okG()},get hint(){return okG()?'':'Antes de cobrar, escribe cuánto pagaste en '+nom},busy:'Guardando…',run:()=>guardarCompraR(o,Number(q.n))}})():t==='enc'?(grupos(o).length>1?{label:'Llegué a la agencia',off:true,hint:'Toca «Llegué» en la agencia a la que fuiste primero'}:{label:'Llegué a la agencia',busy:'Registrando…',run:()=>llegarAgencia(o,0)}):{label:'Llegué donde el cliente',run:()=>correr('markInDelivery',id)};
    else if(e===3&&t==='recojo'&&cmpFalta(o))m.cta=(()=>{const q=cmpActual(o),nom=q&&(q.nombre||'la compra '+q.n),okG=()=>q&&nn(((d.cr||{})[q.n]||{}).monto)>0;return {label:'Guardar compra en '+nom,get off(){return !okG()},get hint(){return okG()?'':'Antes de cobrar, escribe cuánto pagaste en '+nom},busy:'Guardando…',run:()=>guardarCompraR(o,Number(q.n))}})();
    else if(e===3){
      if(t==='enc'){const a=agActual(o);m.cta=a&&!grupoPagado(o,a.g,a.gi)&&a.g.paquetes.some(p=>p.tipoPago==='pago_en_agencia')?{label:'Pagar envío en '+(a.g.agencia||'la agencia'),get off(){return !okAg(a.gi)},get hint(){return okAg(a.gi)?'':'Escribe cuánto pagaste en '+(a.g.agencia||'la agencia')},busy:'Registrando pago…',run:()=>pagarEnAgencia(o,a.gi)}
          :{label:a?'Sube las guías de '+(a.g.agencia||'la agencia'):'Ve a la siguiente agencia',off:true,hint:a?'Toma la foto y escribe la clave de cada paquete, luego toca «Subir guía y clave»':'Toca «Llegué» cuando estés en la siguiente agencia'}}
      else if(cExt(o)>0)m.cta={label:'Ya cobré '+M(aCobrar(o)),get off(){return !okCash()},get hint(){return hCash()},busy:'Registrando cobro…',run:()=>cobrarConPedido(o)};
      else m.cta={label:'Ya cobré '+M(aCobrar(o)),get off(){return !okCash()},get hint(){return hCash()},busy:'Registrando cobro…',run:async()=>{if(efectivo(o)){const v=Number(String(draft(id)).replace(',','.'));if(!(v>0)){error='Escribe con cuánto te paga el cliente.';return}}if(yape(o)&&window.PdYapeP){const f=PdYapeP.falta(o);if(f){error=f;return}try{await PdYapeP.guardar(o)}catch(e){error=e.message||String(e);return}}await correr('confirmPayment',id)}};
    }
    else if(e===4&&t==='recojo'&&cmpFalta(o)){const q=cmpActual(o),nom=q&&(q.nombre||'la compra '+q.n),okG=()=>q&&nn(((d.cr||{})[q.n]||{}).monto)>0;m.cta={label:'Guardar compra en '+nom,get off(){return !okG()},get hint(){return okG()?'':'Antes de finalizar, escribe arriba cuánto pagaste en '+nom},busy:'Guardando…',run:()=>guardarCompraR(o,Number(q.n))}}
    else if(e===4&&t==='recojo'&&cCmp(o)>0&&!cCmpOk(o)){const C=cCmp(o);m.cta={label:'Ya cobré '+M(C)+' de la compra',busy:'Registrando cobro…',run:async()=>{if(!yape(o))setDraft(id,String(C));await cobrarConPedido(o)}}}
    else if(e===4)m.cta={label:t==='enc'?'Terminar encomienda':'Finalizar entrega',green:true,busy:'Finalizando…',run:()=>correr('deliverOrder',id)};
    if(e>=1&&typeof window.pdReportarProblema==='function')m.alt=[{label:'Tengo un problema',run:()=>window.pdReportarProblema(id)}];

    m.acts={
      cpago:async(box,ev)=>{const b=ev.target.closest('[data-m]');if(!b||b.classList.contains('on'))return;error='';try{await window.pdCambiarPago(o,b.dataset.m)}catch(e){error=String(e&&e.message||e)}PdPasos.render()},
      qr:()=>{if(typeof window.showYapeQr==='function')window.showYapeQr(id)},
      modo:(box,ev)=>{const b=ev.target.closest('[data-m]');if(!b)return;d.modo=b.dataset.m;error='';PdPasos.render()},
      rmonto:inp=>{error='';inp.value=inp.value.replace(/[^\d.,]/g,'');d.monto=inp.value;const n=inp.getRootNode().querySelector('[data-vr]');if(n)n.innerHTML=mpVuelto(inp.value,Number(o.total));inp.getRootNode().querySelectorAll('.quick[data-act="rquick"] button').forEach(b=>b.classList.toggle('on',inp.value!==''&&Number(b.dataset.v)===Number(inp.value)));vivo(inp,okRec(),hRec())},
      rquick:(box,ev)=>{const b=ev.target.closest('[data-v]');if(!b)return;error='';d.monto=b.dataset.v;const inp=box.getRootNode().querySelector('[data-act="rmonto"]');if(inp){inp.value=b.dataset.v;inp.dispatchEvent(new Event('input'))}},
      gasto:inp=>{error='';inp.value=inp.value.replace(/[^\d.,]/g,'');inp.style.width=(Math.max(3,inp.value.length||4)+0.6)+'ch';d.gasto=inp.value;const n=inp.getRootNode().querySelector('[data-gt] b');if(n)n.textContent=M((Number(inp.value.replace(',','.'))||0)+servicio(o))},
      caja:inp=>{error='';inp.value=inp.value.replace(/[^\d.,]/g,'');d.caja=inp.value;const n=inp.getRootNode().querySelector('.amt .n');if(n)n.textContent=M(Number(inp.value.replace(',','.'))||0)},
      cash:inp=>{error='';inp.value=inp.value.replace(/[^\d.,]/g,'');setDraft(id,inp.value);const n=inp.getRootNode().querySelector('[data-vuelto]');if(n)n.innerHTML=mpVuelto(inp.value,aCobrar(o));inp.getRootNode().querySelectorAll('.quick[data-act="quick"] button').forEach(b=>b.classList.toggle('on',Number(b.dataset.v)===Number(inp.value)));vivo(inp,okCash(),hCash())},
      quick:(box,ev)=>{const b=ev.target.closest('[data-v]');if(!b)return;error='';setDraft(id,b.dataset.v);const inp=box.getRootNode().querySelector('[data-act="cash"]');if(inp){inp.value=b.dataset.v;inp.dispatchEvent(new Event('input'))}}
    };
    if(window.PdYapeP)Object.assign(m.acts,PdYapeP.acts(o,e===3?qPed(o):undefined));
    m.acts.pmod=(box,ev)=>{const b=ev.target.closest('[data-m]');if(!b)return;d.pm=b.dataset.m;error='';PdPasos.render()};
    if(t==='compra')lugaresCompra(o).forEach(q=>{const n=q.n,k=()=>((d.cl=d.cl||{})[n]||(d.cl[n]={}));
      m.acts['gm'+n]=inp=>{error='';inp.value=inp.value.replace(/[^\d.,]/g,'');inp.style.width=(Math.max(3,inp.value.length||4)+0.6)+'ch';k().monto=inp.value;vivo(inp,nn(inp.value)>0,'Escribe cuánto gastaste en '+(q.nombre||'el lugar '+n))};
      m.acts['gshot'+n]=b=>{const f=b.getRootNode().querySelector('[data-act="gfile'+n+'"]');if(f)f.click()};
      m.acts['gfile'+n]=inp=>{const f=inp.files&&inp.files[0];if(!f)return;const z=k();z.file=f;try{z.url=URL.createObjectURL(f)}catch(_){}PdPasos.render()};
      m.acts['gedit'+n]=()=>{const z=k();z.edit=true;z.monto=String(q.monto??'');error='';info='';PdPasos.render()};
      m.acts['gcan'+n]=()=>{const z=k();try{if(z.url)URL.revokeObjectURL(z.url)}catch(_){}delete d.cl[n];error='';PdPasos.render()};
      m.acts['gok'+n]=async b=>{if(b.disabled)return;b.disabled=true;await guardarLugarCompra(o,n);PdPasos.render()}});
    CMP(o).forEach(q=>{const n=Number(q.n),k=()=>((d.cr=d.cr||{})[n]||(d.cr[n]={}));
      m.acts['rcm'+n]=inp=>{error='';inp.value=inp.value.replace(/[^\d.,]/g,'');inp.style.width=(Math.max(3,inp.value.length||4)+0.6)+'ch';k().monto=inp.value;vivo(inp,nn(inp.value)>0,'Escribe cuánto gastaste en '+(q.nombre||'la compra '+n))};
      m.acts['rcs'+n]=b=>{const f=b.getRootNode().querySelector('[data-act="rcf'+n+'"]');if(f)f.click()};
      m.acts['rcf'+n]=inp=>{const f=inp.files&&inp.files[0];if(!f)return;const z=k();z.file=f;try{z.url=URL.createObjectURL(f)}catch(_){}PdPasos.render()};
      m.acts['rce'+n]=()=>{const z=k();z.edit=true;z.monto=String(q.monto??'');error='';info='';PdPasos.render()};
      m.acts['rcx'+n]=()=>{const z=k();try{if(z.url)URL.revokeObjectURL(z.url)}catch(_){}delete d.cr[n];error='';PdPasos.render()};
      m.acts['rcok'+n]=async b=>{if(b.disabled)return;b.disabled=true;await guardarCompraR(o,n);PdPasos.render()}});
    if(t==='enc')grupos(o).forEach((g,gi)=>{
      m.acts['lleg'+gi]=async b=>{if(b.disabled)return;b.disabled=true;await llegarAgencia(o,gi);PdPasos.render()};
      m.acts['agfix'+gi]=()=>{error='';info='';const pr=procDe(o,g)||{},pp=pr.pago_paquetes||{};d['fix'+gi]=1;d['cj'+gi]=String(pr.pago_monto||'');g.paquetes.forEach(p=>{if(pp[p.numero]!=null)d['cp'+gi+'_'+p.numero]=String(pp[p.numero])});PdPasos.render()};
      m.acts['agno'+gi]=()=>{delete d['fix'+gi];delete d['cj'+gi];g.paquetes.forEach(p=>delete d['cp'+gi+'_'+p.numero]);error='';PdPasos.render()};
      m.acts['agok'+gi]=async b=>{if(b.disabled)return;b.disabled=true;await corregirPagoAgencia(o,gi);PdPasos.render()};
      m.acts['cj'+gi]=inp=>{error='';inp.value=inp.value.replace(/[^\d.,]/g,'');inp.style.width=(Math.max(3,inp.value.length||4)+0.6)+'ch';d['cj'+gi]=inp.value;const box=inp.parentElement&&inp.parentElement.previousElementSibling,v=Number(inp.value.replace(',','.'))||0;if(box&&box.classList.contains('amt'))box.querySelector('.n').textContent=v?M(v):'S/ —';vivo(inp,okAg(gi),'Escribe cuánto pagaste en '+(g.agencia||'la agencia'))};
      g.paquetes.forEach(p=>{m.acts['cp'+gi+'_'+p.numero]=inp=>{error='';inp.value=inp.value.replace(/[^\d.,]/g,'');d['cp'+gi+'_'+p.numero]=inp.value;
        const t=g.paquetes.filter(y=>y.tipoPago==='pago_en_agencia').reduce((a,y)=>a+(Number(String(d['cp'+gi+'_'+y.numero]||'').replace(',','.'))||0),0);let b=inp.parentElement;while(b&&!(b.classList&&b.classList.contains('amt')))b=b.previousElementSibling;const n=b&&b.querySelector('.n');if(n)n.textContent=t?M(t):'S/ —';vivo(inp,okAg(gi),'Escribe cuánto pagaste por cada paquete')}});
      m.acts['pg'+gi]=async b=>{if(b.disabled)return;b.disabled=true;await pagarEnAgencia(o,gi);PdPasos.render()};
    });
    (t==='recojo'&&Array.isArray(o.puntos_entrega)?o.puntos_entrega.filter(Boolean):[]).forEach(x=>{m.acts['en'+x.n]=async b=>{if(b.disabled)return;b.disabled=true;await marcarEntrega(o,Number(x.n));PdPasos.render()}});
    PR.forEach(x=>{m.acts['pt'+x.n]=async b=>{if(b.disabled)return;b.disabled=true;await marcarPunto(o,x.n);if(!error)dr(o.id).ptAct=null;PdPasos.render()}});
    if(PR.length){for(let n=1;n<=PR.length+1;n++)m.acts['pl'+n]=()=>{error='';info='';dr(o.id).ptAct=n;PdPasos.render()};
      m.acts['pt1']=async b=>{if(b&&b.disabled)return;if(b)b.disabled=true;error='';info='';const z=dr(o.id),esC=t==='compra';
        if(!(await pdConfirmar(esC?'¿Ya compraste en el lugar 1?':'¿Ya recogiste en el punto 1?'))){if(b)b.disabled=false;return}
        const ahora=new Date().toISOString(),{data:dd,error:ee}=await D().from('pedidos').update({punto1_listo_en:ahora}).eq('id',o.id).eq('motorizado_id',ME().id).select('id').maybeSingle();
        if(ee||!dd){error='No se pudo marcar el '+(esC?'lugar':'punto')+' 1: '+(ee?ee.message:'Supabase no confirmó el cambio.');PdPasos.render();return}
        o.punto1_listo_en=ahora;z.ptAct=null;const f=PR.filter(x=>!x.recogido_en).length;info=t==='compra'?(f?'Lugar 1 listo. Te falta'+(f===1?'':'n')+' '+f+'.':'Compraste en todos los lugares. Registra cuánto gastaste.'):f?'Punto 1 recogido. Te falta'+(f===1?'':'n')+' '+f+'.':'Recogiste en todos los puntos. Ya puedes ir a entregar.';PdPasos.render()}}
    if(t==='enc')paquetes(o).forEach(p=>{const n=p.numero,k=()=>d.pk[n]||(d.pk[n]={});
      m.acts['shot'+n]=b=>{const f=b.getRootNode().querySelector('[data-act="file'+n+'"]');if(f)f.click()};
      m.acts['file'+n]=inp=>{const f=inp.files&&inp.files[0];if(!f)return;const z=k();z.file=f;try{z.url=URL.createObjectURL(f)}catch(_){}PdPasos.render()};
      m.acts['clave'+n]=inp=>{k().clave=inp.value};
      m.acts['sin'+n]=async()=>{const z=k();
        if(!z.sin){const ok=typeof window.pdConfirmar==='function'?await window.pdConfirmar('¿La agencia no te dio clave de recojo?\nRevisa bien la guía o el voucher: muchas veces la clave viene impresa. Márcalo solo si de verdad no hay clave.'):true;if(!ok)return}
        z.sin=!z.sin;if(z.sin)z.clave='';PdPasos.render()};
      m.acts['sing'+n]=async()=>{const z=k();
        if(!z.sinG){const ok=typeof window.pdConfirmar==='function'?await window.pdConfirmar('¿La agencia no te dio guía ni voucher?\nPídela antes de irte: casi siempre la dan. Márcalo solo si de verdad no hay guía.'):true;if(!ok)return}
        z.sinG=!z.sinG;if(z.sinG){z.file=null;try{if(z.url)URL.revokeObjectURL(z.url)}catch(_){}z.url=''}PdPasos.render()};
      m.acts['up'+n]=async()=>{const z=k();if(z.sinG)await subirGuia(o,n);else await enviarGuia(o,n,true);PdPasos.render()};
      m.acts['wa'+n]=()=>compartirGuia(o,n);
    });
    return m;
  }

  function abrir(id){abierto=String(id);error='';info='';PdPasos.open(modelo,{onClose:()=>{abierto=null}})}
  window.pdAbrirPasosMotoSvc=abrir;
  window.pdEsServicioMoto=o=>esSvc(o);
  /* La tarjeta del pedido abre esta vista también en recojo, compra y encomienda. */
  function enganchar(){
    const orig=window.toggleOrderDetails;if(typeof orig!=='function'||orig.__svc)return;
    const f=function(id){const o=L().find(x=>String(x.id)===String(id));if(esSvc(o))return abrir(id);return orig.apply(this,arguments)};
    f.__svc=1;f.__pasos=orig.__pasos;f.__orig=orig.__orig||orig;window.toggleOrderDetails=f;
  }
  enganchar();setInterval(enganchar,1000);
})();
