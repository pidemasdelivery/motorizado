/* ===== Pidemás · Motorizado · «Información del pedido» completa =====
   Agrega arriba de los pasos una tarjeta con todos los datos del pedido y, sobre todo, cómo se paga:
   cuánto cobrar, a quién, cuándo, en efectivo o Yape, con cuánto paga, vuelto, producto a cobrar o si no se cobra.
   Sirve para pedidos de tienda (negocios), creados desde el admin y pedidos de la web. */
(function(){
  if(window.__pdInfoMoto||!window.PdPasos)return;window.__pdInfoMoto=1;
  const E=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const M=n=>'S/ '+(Math.round((Number(n)||0)*100)/100).toFixed(2);
  const N=v=>{const x=Number(String(v==null?'':v).replace(',','.'));return isFinite(x)?x:0};
  const ORD=()=>{try{return Array.isArray(orders)?orders:[]}catch(_){return []}};
  const DB=()=>{try{return db}catch(_){return window.db}};
  const full={};/* pedido completo leído de la base (por id) */
  async function cargar(id){if(full[id]&&Date.now()-full[id].t<20000)return;full[id]={t:Date.now(),o:full[id]&&full[id].o};
    try{const r=await DB().from('pedidos').select('*').eq('id',id).maybeSingle();if(r&&r.data){full[id]={t:Date.now(),o:r.data};try{PdPasos.render()}catch(_){}}}catch(_){}}
  const tel9=t=>String(t||'').replace(/\D/g,'').replace(/^51(?=9\d{8}$)/,'');
  const telH=t=>{const d=tel9(t);if(!d)return '';return `<a href="tel:${d}" style="color:#C4410C;font-weight:800;text-decoration:underline">${E(d)}</a>`};
  const mapa=(la,lo,u)=>{const a=Number(la),b=Number(lo);const url=isFinite(a)&&isFinite(b)&&a&&b?'https://www.google.com/maps?q='+a+','+b:(/^https?:/.test(String(u||''))?String(u):'');return url?` <a href="${E(url)}" target="_blank" rel="noopener" style="color:#C4410C;font-weight:700;text-decoration:underline">Ver mapa</a>`:''};
  const fila=(k,v)=>v===''||v==null?'':`<div style="display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid #F5EEE8"><span style="color:#6B5E55;font-size:14px;flex:none">${E(k)}</span><span style="text-align:right;font-size:14.5px;font-weight:700;color:#1F1A17;min-width:0;overflow-wrap:anywhere">${v}</span></div>`;
  const tit=t=>`<div style="font-size:12.5px;font-weight:800;color:#6B5E55;margin:12px 0 2px">${E(t)}</div>`;
  const svcDe=o=>{const t=String(o.tipo_servicio||'').toLowerCase();if(o.negocio_id&&!/encomienda|recojo|compra/.test(t))return 'negocio';return /compra/.test(t)?'compra':/encomienda/.test(t)?'encomienda':/recojo/.test(t)?'recojo':'negocio'};
  function pago(o){
    const obs=String(o.observaciones||''),pm=String(o.pago_servicio_momento||'').toLowerCase(),met=/yape/i.test(String(o.metodo_pago||''))?'Yape':/plin/i.test(String(o.metodo_pago||''))?'Plin':/transfer/i.test(String(o.metodo_pago||''))?'Transferencia':'Efectivo';
    const sv=svcDe(o),del=N(o.costo_delivery),tot=N(o.total),cob=N(o.cobro_pedido),compras=N(o.compras_total);
    let pc=0;try{const m=obs.match(/__PIDEMAS_PAGO_EFECTIVO__(\{[^}]*\})/);if(m)pc=N(JSON.parse(m[1]).monto)}catch(_){}
    if(!pc){const m=obs.match(/Paga con:?\s*S\/\s*([\d.,]+)/i);if(m)pc=N(m[1])}
    const pagado=pm==='pagado'||/Servicio marcado como PAGADO/i.test(obs),alFin=pm==='al_final';
    const yapeOk=met==='Yape'&&o.pago_confirmado===true;
    const q=String(o.quien_paga||'').toLowerCase();
    let cuando='',quien='';
    if(sv==='recojo'){quien=q==='recibe'?'Quien recibe':'Quien envía';cuando=q==='recibe'?'al entregar':'al recoger'}
    else if(sv==='encomienda'){quien='Quien envía';cuando='al recoger'}
    else {quien='El cliente';cuando='al entregar'}
    /* servicio + producto */
    let servicio=sv==='negocio'?tot:(del||tot);if(pagado||alFin)servicio=0;
    let producto=0;if(sv==='recojo'&&cob>0)producto=cob;if(sv==='compra')producto=compras;
    const aCobrarAhora=(sv==='recojo'&&cob>0)?cob+(q==='recibe'&&!pagado&&!alFin?servicio:0):servicio+(sv==='compra'?producto:0);
    const H=[];let sum='';
    if(pagado){H.push(`<div style="padding:12px;border-radius:14px;background:#E9F6EE;color:#0F5E2E;font-weight:800">Pagado. No cobres el servicio.</div>`);sum='Pagado: no cobres'}
    else if(alFin){H.push(`<div style="padding:12px;border-radius:14px;background:#FFF4EC;color:#9A3412;font-weight:800">Paga al final a Pidemás. No le cobres el servicio.</div>`);sum='Paga al final a Pidemás: no cobres'}
    else if(yapeOk&&sv==='negocio'){H.push(`<div style="padding:12px;border-radius:14px;background:#E9F6EE;color:#0F5E2E;font-weight:800">Ya pagó por Yape. No cobres.</div>`);sum='Ya pagó por Yape'}
    else{const monto=sv==='compra'?(compras>0?M(servicio+compras):M(servicio)+' + la compra'):M(sv==='recojo'&&cob>0&&q!=='recibe'?servicio:aCobrarAhora||servicio);
      H.push(`<div style="padding:12px 14px;border-radius:14px;background:#FFF4EC;border:1px solid #F5C9A8"><div style="font-size:13px;color:#9A3412;font-weight:700">Cobrar ${E(cuando)} · ${E(quien.toLowerCase())}</div><div style="font-size:24px;font-weight:800;color:#1F1A17;margin-top:2px">${monto}</div><div style="font-size:14px;color:#6B5E55;margin-top:2px">En ${E(met)}</div></div>`);
      sum='Cobra '+monto+' en '+met.toLowerCase()+' '+cuando}
    H.push(fila('Forma de pago',E(alFin?'Al final a Pidemás':pagado?'Pagado':met)));
    if(sv==='negocio'){H.push(fila('Productos',M(N(o.subtotal))));H.push(fila('Delivery',M(del)));H.push(fila('Total',M(tot)))}
    else{H.push(fila('Delivery',del>0?M(del):'Por confirmar'));
      if(sv==='recojo')H.push(fila('Paga el delivery',E(alFin||pagado?'—':quien+' ('+cuando+')')));
      if(sv==='compra'){const ap=(obs.match(/Monto aproximado de la compra:\s*S\/\s*([\d.,]+)/)||[])[1];if(ap)H.push(fila('Compra aprox.','S/ '+E(ap)));H.push(fila('La compra',compras>0?M(compras):(alFin?'La paga a Pidemás al final':'La pagas tú y se la cobras al entregar')))}
      if(sv==='encomienda'){const tp=String(o.tipo_pago_encomienda||'');H.push(fila('Envío de la agencia',E(tp==='pago_en_agencia'?'Se paga al dejarlo en la agencia':'Lo paga quien recibe en destino')))}}
    if(cob>0){H.push(fila('Cobrar producto a quien recibe',M(cob)));H.push(fila('Total a cobrar al entregar',M(cob+(q==='recibe'&&!pagado&&!alFin?servicio:0))))}
    if(pc>0){const base=sv==='recojo'&&cob>0?cob+(q==='recibe'?servicio:0):(sv==='negocio'?tot:servicio);H.push(fila('Paga con',M(pc)));if(base>0)H.push(fila('Su vuelto',pc-base>0.004?M(pc-base):'Paga exacto'))}
    if(o.tipo_comprobante&&o.documento_comprobante)H.push(fila('Comprobante',E((o.tipo_comprobante==='factura'?'Factura':'Boleta')+' · '+o.documento_comprobante)));
    return {html:H.join(''),sum};
  }
  function infoDe(o){
    const sv=svcDe(o),H=[];const p=pago(o);
    H.push(tit('Pago'));H.push(p.html);
    if(o.programado_para){try{H.push(fila('Programado para',E(new Intl.DateTimeFormat('es-PE',{timeZone:'America/Lima',weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}).format(new Date(o.programado_para)))))}catch(_){}}
    H.push(tit('Cliente'));
    H.push(fila('Nombre',E(o.nombre_cliente||o.nombre_remitente||'—')));H.push(fila('Celular',telH(o.telefono_cliente||o.telefono_remitente)||'—'));
    if(sv==='compra'){H.push(tit('Compra'));H.push(fila('Dónde',E(o.lugar_compra||'—')));H.push(fila('Qué compra',E(o.detalle_compra||'—')))}
    if(sv==='recojo'||sv==='encomienda'){H.push(tit('Recojo'));H.push(fila('Dirección',E(o.direccion_recojo||'—')+mapa(o.latitud_recojo,o.longitud_recojo,o.ubicacion_recojo)));H.push(fila('Referencia',E(o.referencia_recojo||'')))}
    if(sv==='encomienda'){H.push(tit('Envío'));H.push(fila('Agencia',E(o.agencia_destino||'—')));H.push(fila('Destino',E(o.destino_final||'—')));H.push(fila('Tamaño',E(String(o.tipo_encomienda||'').replace(/_/g,' '))));H.push(fila('Contenido',E(o.contenido_encomienda||'')));
      H.push(fila('Recibe',E(o.nombre_receptor||'—')));H.push(fila('DNI de quien recibe',E(o.dni_receptor||'')));H.push(fila('DNI de quien envía',E(o.dni_remitente||'')));
      let px=o.paquetes_extra;try{if(typeof px==='string')px=JSON.parse(px)}catch(_){px=null}
      if(Array.isArray(px)&&px.length){px.forEach(q=>{H.push(tit('Paquete '+(q.numero||'')));H.push(fila('Agencia',E(q.agencia||'—')));H.push(fila('Destino',E(q.destino||'—')));H.push(fila('Recibe',E(q.recibe_nombre||'—')));H.push(fila('DNI',E(q.recibe_dni||'')))})}}
    if(sv!=='encomienda'){H.push(tit(sv==='negocio'?'Entrega':'Entrega'));H.push(fila('Dirección',E(o.direccion_entrega||'—')+mapa(o.latitud_entrega,o.longitud_entrega,o.ubicacion_entrega)));H.push(fila('Referencia',E(o.referencia_entrega||'')));
      if(o.nombre_receptor&&o.nombre_receptor!==o.nombre_cliente){H.push(fila('Recibe',E(o.nombre_receptor)));H.push(fila('Celular de quien recibe',telH(o.telefono_receptor)))}
      if(o.que_se_lleva)H.push(fila('Qué se lleva',E(o.que_se_lleva)))}
    let notas=String(o.observaciones||'');try{if(typeof window.pdLimpiarNotas==='function')notas=window.pdLimpiarNotas(notas)}catch(_){}
    notas=notas.replace(/__PIDEMAS_[A-Z_]+__\{[^}]*\}/g,'').replace(/\[COMPROBANTE[^\]]*\]/g,'').split('|').map(x=>x.trim()).filter(x=>x&&!/^(Pedido desde la web|Creado por Pidemás|Editado por Pidemás|Distancia|Pago (en efectivo|por Yape)|El cliente paga|Servicio marcado como PAGADO|Cobrar producto|Total a cobrar|Paga quien|Paga con|Delivery: falta|Programado para|Comprobante|DNI\/RUC|Qué se lleva|Referencia de (recojo|entrega)|Monto aproximado)/i.test(x)).join(' · ');
    if(notas){H.push(tit('Notas'));H.push(`<div style="font-size:14px;line-height:1.45;color:#1F1A17;padding:6px 0">${E(notas)}</div>`)}
    return {html:`<div style="font-family:inherit">${H.join('')}</div>`,sum:p.sum};
  }
  function pedidoDe(m){const k=String(m&&m.kicker||'').match(/#([0-9A-F]{6,8})/i);if(!k)return null;const r=k[1].toLowerCase();
    const o=ORD().find(x=>String(x.id||'').toLowerCase().startsWith(r));if(!o)return null;
    const f=full[o.id];if(!f||Date.now()-f.t>20000)cargar(o.id);return Object.assign({},o,(full[o.id]&&full[o.id].o)||{})}
  const open0=PdPasos.open;
  PdPasos.open=function(model,opts){
    const wrap=function(){const m=model.apply(this,arguments);try{if(m&&!m.info){const o=pedidoDe(m);if(o){const i=infoDe(o);m.info=i.html;m.infoSum=i.sum}}}catch(e){console.warn('info pedido',e)}return m};
    return open0.call(this,wrap,opts)};
})();
