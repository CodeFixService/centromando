/* Copia reducida: se edita en centromando/nucleo/impresora.js */
(function(){"use strict";const SERV=["000018f0-0000-1000-8000-00805f9b34fb","e7810a71-73ae-499d-8c15-faa9aef0c3f2","49535343-fe7d-4ae5-8fa9-9fafd205e455","0000ff00-0000-1000-8000-00805f9b34fb","0000fe\
e7-0000-1000-8000-00805f9b34fb","0000ae30-0000-1000-8000-00805f9b34fb"],K_PAPEL="cfx:impresora:papel",K_ID="cfx:impresora:id",lee=k=>{try{return localStorage.getItem(k)}catch{return null}},anota=(k,v)=>{
try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}},soportado=!!(navigator.bluetooth&&navigator.bluetooth.requestDevice),papel=mm=>(mm&&anota(K_PAPEL,String(mm)),lee(K_PAPEL)==="\
80"?80:58),PC850={á:160,é:130,í:161,ó:162,ú:163,ñ:164,Ñ:165,ü:129,Ü:154,"¿":168,"¡":173,Á:181,É:144,Í:214,Ó:224,Ú:233,"°":248,º:167,ª:166,"×":158,"−":45,"–":45,"—":45,"·":250};
function bytes(s){const o=[];for(const ch of String(s??"")){if(PC850[ch]!=null){o.push(PC850[ch]);continue}const c=ch.normalize("NFD").charCodeAt(0);c>=32&&c<127&&o.push(c)}return o}const ancho=s=>bytes(
s).length,corta=(s,n)=>{let r="";for(const ch of String(s)){if(ancho(r+ch)>n)break;r+=ch}return r};function envolver(s,n){const out=[];let l="";return String(s||"").split(/\s+/).filter(Boolean).forEach(
w=>{for(;ancho(w)>n;)l&&(out.push(l),l=""),out.push(corta(w,n)),w=w.slice(corta(w,n).length);l?ancho(l+" "+w)<=n?l+=" "+w:(out.push(l),l=w):l=w}),l&&out.push(l),out}function fila(iz,de,n){const d=String(
de||""),libre=n-ancho(d)-1,ls=envolver(iz,Math.max(8,libre));ls.length||ls.push("");const u=ls.pop();return ls.concat([u+" ".repeat(Math.max(1,n-ancho(u)-ancho(d)))+d])}function ticket(m,mm){const n=mm===
80?48:32,o=[27,64,27,116,2],cmd=(...b)=>o.push(...b),lin=s=>{o.push(...bytes(s),10)},centro=s=>{cmd(27,97,1),envolver(s,n).forEach(lin),cmd(27,97,0)},raya=()=>lin("-".repeat(n));return cmd(27,97,1,29,
33,17,27,69,1),envolver(m.negocio,n/2).forEach(lin),cmd(29,33,0,27,69,0),[m.rut&&"RUT "+m.rut,m.giro,m.direccion].filter(Boolean).forEach(centro),raya(),cmd(27,69,1),centro(m.titulo),cmd(27,69,0),fila(
"Fecha",m.fecha,n).forEach(lin),fila("Hora",m.hora,n).forEach(lin),m.cliente&&fila("Cliente",m.cliente,n).forEach(lin),raya(),m.items.forEach(i=>fila(i[0],i[1],n).forEach(lin)),raya(),m.descuento&&fila(
"Descuento",m.descuento,n).forEach(lin),cmd(27,69,1,29,33,1),fila("TOTAL",m.total,n).forEach(lin),cmd(29,33,0,27,69,0),m.medio&&fila("Pago",m.medio,n).forEach(lin),m.entrega&&envolver(m.entrega,n).forEach(
lin),m.folio&&(raya(),cmd(27,69,1),centro("Boleta electrónica SII N° "+m.folio),cmd(27,69,0)),lin(""),centro("Gracias por tu compra"),m.folio||centro("No es boleta electrónica"),cmd(10,10,10,29,86,
66,0),new Uint8Array(o)}let CAR=null;async function buscarCaracteristica(server){const servicios=await server.getPrimaryServices();for(const s of servicios){let cs=[];try{cs=await s.getCharacteristics()}catch{
continue}const c=cs.find(x=>x.properties.writeWithoutResponse||x.properties.write);if(c)return c}throw new Error("Esa impresora no recibe datos por Bluetooth. Elige otra o revisa que sea térmica.")}async function conectar(nueva){
if(CAR&&!nueva&&CAR.service.device.gatt.connected)return CAR;let dev=null;if(!nueva&&navigator.bluetooth.getDevices&&lee(K_ID))try{dev=(await navigator.bluetooth.getDevices()).find(d=>d.id===lee(K_ID))||
null}catch{dev=null}dev||(dev=await navigator.bluetooth.requestDevice({acceptAllDevices:!0,optionalServices:SERV})),anota(K_ID,dev.id);const server=await dev.gatt.connect();return CAR=await buscarCaracteristica(
server),CAR}async function enviar(c,datos){const sin=c.properties.writeWithoutResponse&&c.writeValueWithoutResponse;for(let i=0;i<datos.length;i+=100){const trozo=datos.slice(i,i+100);sin?await c.writeValueWithoutResponse(
trozo):c.writeValueWithResponse?await c.writeValueWithResponse(trozo):await c.writeValue(trozo),await new Promise(r=>setTimeout(r,sin?30:5))}}const MSJ_NO="Este teléfono no puede imprimir por Bluetoot\
h desde la web (iPhone no deja). Usa Chrome en Android o en un computador, o toca 🖨️ Imprimir o guardar PDF.";async function imprimir(m,opc){if(!soportado)throw new Error(MSJ_NO);const datos=ticket(
m,papel());try{await enviar(await conectar(opc&&opc.nueva),datos)}catch(e){if(window.CFX_ERRORES&&CFX_ERRORES.falla(e,"impresora"),e&&e.name==="NotFoundError")throw new Error("No elegiste impresora. E\
nciéndela, acércala y vuelve a tocar 🖨️ Impresora Bluetooth.");if(e&&/GATT|disconnect|network/i.test(e.message||"")){CAR=null,await enviar(await conectar(!0),datos);return}throw e}}function olvidar(){
anota(K_ID,null);try{CAR&&CAR.service.device.gatt.disconnect()}catch{}CAR=null}window.CFX_IMPRESORA={soportado,imprimir,papel,olvidar,ticket,MSJ_NO}})();
