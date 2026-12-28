/* ================= DESATOU · compartilhar uma conquista =================
   Um botão só, "Compartilhar", no troféu e na comemoração. A pessoa escolhe vídeo ou foto e manda pro story pelo
   menu do próprio celular (um site não abre o story direto: quem abre é o Instagram, depois que ela escolhe).

   Tudo é feito no aparelho, nada sobe pro servidor. O filme em 3D já vem pronto, um por metal
   (public/compartilhar/<metal>.mp4, H.264 sem quadro B, com o som). Aqui o app abre o filme, escreve a conquista em
   cima de cada quadro, grava de novo e devolve o som no lugar. A foto é a mesma cena parada (<metal>.webp).

   O que nunca aparece na arte: nome da pessoa, valor que ela tem ou deve, nome de dívida, banco. E troféu privado
   ("só você vê") não tem botão de compartilhar. */
(function(){
if(!window.VIO)return;
const {VI,B,hap,calm,E_OUT,P,V_page,sh,sb}=window.VIO;
VI('plus');VI.s.share='<path d="M8.5 9.15H7.1c-2.13 0-3.2 1-3.2 3.1v5.85c0 2.1 1.07 3.1 3.2 3.1h9.8c2.13 0 3.2-1 3.2-3.1v-5.85c0-2.1-1.07-3.1-3.2-3.1h-1.4" fill="currentColor" fill-opacity=".22"/><path d="M12 14.4V3.1M8.25 6.55 12 2.8l3.75 3.75"/>';
VI.s.baixa='<path d="M4 15.2v2.3c0 2.3 1.15 3.5 3.45 3.5h9.1c2.3 0 3.45-1.2 3.45-3.5v-2.3"/><path d="M12 3.2v11.4M8.1 10.9l3.9 3.9 3.9-3.9"/>';

/* ---------- o que vai escrito ----------
   A assinatura da marca: a palavra muda, o nome fica. "Segurou. Desatou." O título é pra quem está de fora
   entender, então não usa o apelido interno do troféu quando ele não se explica sozinho. */
const MET={b:'bronze',p:'prata',o:'ouro',l:'platina'};
const LUZ={platina:'#cebbff',ouro:'#ffce86',prata:'#c7dafa',bronze:'#ffad91'};
const corte=(o,q)=>[['Cortou'],['R$\u00a0100 a menos '+o,'R$\u00a0300 a menos '+o,'R$\u00a0500 a menos '+o],q];
const FR={ // id: [verbo por nível, título por nível, título com os valores escondidos]
 semdeliv:[['Segurou']],
 menosdeliv:corte('de delivery','Menos delivery que no mês passado'),
 menoscorr:corte('de Uber e 99','Menos Uber e 99 que no mês passado'),
 tetocomida:[['Controlou'],['Um mês dentro do teto de comida']],
 tetotransp:[['Controlou'],['Um mês dentro do teto de transporte']],
 fatura:[['Pagou'],['Fatura paga inteira']],
 fixo:[['Garantiu'],['As contas do mês já separadas']],
 quitou:[['Quitou'],['Primeira dívida quitada','Três dívidas quitadas','Zero dívida']],
 caminho:[['Avançou'],['25% das dívidas pagas','50% das dívidas pagas','75% das dívidas pagas']],
 scoreolho:[['Olhou'],['De olho no score']],
 scorefaixa:[['Melhorou'],['O score subiu de faixa','Score excelente']],
 acordo:[['Negociou','Honrou'],['Acordo de dívida fechado','Acordo pago até o fim']],
 nomelimpo:[['Limpou'],['Nome limpo']],
 faturas:[['Pagou'],['Três faturas seguidas pagas inteiras','Seis faturas seguidas pagas inteiras']],
 invest:[['Guardou'],['Investidor júnior','Investidor pleno','Investidor sênior','Investidor no nível máximo']],
 reserva:[['Guardou'],['Reserva de emergência cheia']],
 guardou:[['Guardou'],['Dinheiro guardado no mês','Um mês guardando de verdade','Mês de investidor']],
 sonho:[['Sonhou'],['Primeiro sonho no quadro']],
 rumo:[['Começou','Avançou','Realizou'],['Primeiro depósito pro sonho','Metade do sonho já guardada','Sonho realizado']],
 platina:[['Zerou'],['Vida em ordem']],
 diagratis:[['Segurou'],['Um dia inteiro sem gastar']],
 pagueprimeiro:[['Guardou'],['Pague-se primeiro']],
 discreto:[['Disfarçou'],['Discreto']],
 niver:[['Soprou'],['Mais um ano']],
 famonstro:[['Derrubou'],['Uma dívida a menos, em dupla']],
 fasonho:[['Realizou'],['Um sonho em dupla']],
 fundador:[['Fundou'],['Time fundador']]};
const escolhe=(l,i)=>l&&l.length?l[Math.min(i,l.length-1)]:'';
const semValor=s=>String(s).replace(/R\$[\s\u00a0]?\d[\d.,]*(?:[\s\u00a0]?mil)?/g,'').replace(/\s{2,}/g,' ').trim();
/* r: a conquista, l: o nível ganho. Devolve o que vai na arte, ou null se não pode sair daqui */
function dados(r,l){if(!r||!l||r.d.pv)return null;
 const f=FR[r.d.id]||[],i=l.i||0,nm=String(l.L.n||r.d.n),m=MET[l.L.t]||'ouro',q=String(l.got||TODAY);
 let t=escolhe(f[1],i)||nm;if(HIDE&&/R\$/.test(t))t=f[2]||semValor(t);
 const [a,me,d]=q.split('-').map(Number),mes=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'][me-1];
 return {k:[r.d.id,i,HIDE?1:0].join(':'),m,verbo:(escolhe(f[0],i)||'Conquistou')+'.',tit:t,
  sub:'Troféu de '+m+(mes?` · ${d} de ${mes}${a!==+TODAY.slice(0,4)?' de '+a:''}`:'')}}

/* ---------- o letreiro ----------
   Medidas numa folha de 1080 por 1920. O essencial fica entre 250 e 1660, onde o Instagram não cobre. */
const W=1080,H=1920,FPS=30,N=195,BATE=53,X0=76;
const FT='-apple-system,BlinkMacSystemFont,"SF Pro Display","Inter Display",Inter,system-ui,"Segoe UI",Roboto,sans-serif';
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)},sai=u=>1-Math.pow(1-cl(u),4.2);
/* onde cai cada letra: o ajuste entre pares é o da própria fonte, mais o aperto da marca */
function letras(x,txt,px,peso,ls){x.font=`${peso} ${px}px ${FT}`;const cs=[...txt],o=[];let ate=0;
 for(let i=0;i<cs.length;i++){ate=x.measureText(cs.slice(0,i+1).join('')).width;o.push({c:cs[i],x:ate-x.measureText(cs[i]).width+i*ls*px})}
 return {o,px,peso,w:ate+Math.max(0,cs.length-1)*ls*px}}
function cabe(x,txt,px,peso,ls,max){let l=letras(x,txt,px,peso,ls);if(l.w>max)l=letras(x,txt,Math.floor(px*max/l.w),peso,ls);return l}
/* o título em até duas linhas, com a quebra mais equilibrada */
function titulo(x,txt){const MX=764,m=px=>letras(x,txt,px,600,-.045);for(const px of [86,82,78]){const um=m(px);if(um.w<=MX)return [um]}
 const ps=txt.split(' ');for(let px=86;px>=56;px-=3){let best=null;for(let i=1;i<ps.length;i++){const a=letras(x,ps.slice(0,i).join(' '),px,600,-.045),b=letras(x,ps.slice(i).join(' '),px,600,-.045),w=Math.max(a.w,b.w);if(w<=MX&&(!best||w<best.w))best={w,l:[a,b]}}
  if(best)return best.l}
 return [cabe(x,txt,78,600,-.045,MX)]}
function prepara(D){const x=document.createElement('canvas').getContext('2d'),t=titulo(x,D.tit),px=t[0].px,y=1496-(t.length>1?6:0);
 const G={verbo:cabe(x,D.verbo,172,600,-.05,928),nome:letras(x,'Desatou.',172,600,-.05),tit:t.map((l,i)=>({l,y:y+i*px*1.03})),sub:cabe(x,D.sub,40,500,-.018,764)};
 G.ysub=G.tit[t.length-1].y+66;
 /* as palavras de cada linha entram uma depois da outra */
 let n=0;for(const L of G.tit){L.p=[];let at=null;for(const c of L.l.o){if(c.c===' '){at=null;continue}if(!at){at={i:n++,c:[]};L.p.push(at)}at.c.push(c)}}
 return G}
const rgb=(a,b,u)=>`rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*u)).join(',')})`,CLARO=[250,249,255],CINZA=[143,137,156];
function escreve(x,l,x0,y,cor){x.font=`${l.peso} ${l.px}px ${FT}`;x.fillStyle=cor;for(const c of l.o)if(c.c!==' ')x.fillText(c.c,x0+c.x,y)}
const tremor=tb=>{if(tb<0||tb>.6)return [0,0];const a=17*Math.exp(-tb*8.5);return [a*Math.sin(tb*74),a*.85*Math.cos(tb*61)]};
/* folha de apoio: soma várias posições da letra dentro do mesmo quadro (desfoque de movimento de verdade) */
let AP=null;
function borra(x,cor,y0,h,n,pinta){if(!AP){AP=document.createElement('canvas');AP.width=W;AP.height=230}const a=AP.getContext('2d');
 a.setTransform(1,0,0,1,0,0);a.globalCompositeOperation='source-over';a.clearRect(0,0,W,230);a.globalCompositeOperation='lighter';a.globalAlpha=1/n;a.setTransform(1,0,0,1,0,-y0);a.fillStyle=cor;a.textBaseline='alphabetic';
 for(let k=0;k<n;k++)pinta(a,((k+.5)/n-.5)*.5);a.globalAlpha=1;x.drawImage(AP,0,0,W,h,0,y0,W,h)}
/* f: o quadro (30 por segundo). Depois do 100 está tudo parado: é também a foto */
function letreiro(x,D,G,ic,f){const tb=(f-BATE)/FPS,[tx,ty]=tremor(tb);x.save();x.textBaseline='alphabetic';x.textAlign='left';x.translate(tx,ty);
 // 1. o verbo: aperta junto com o nó e cede o branco na batida
 const a=2.6*ss(3,13,f)*(1-ss(15,19,f));escreve(x,G.verbo,X0+a*Math.sin(f*2.9),400+a*.8*Math.sin(f*3.7+1),rgb(CLARO,CINZA,ss(BATE-1,BATE+7,f)));
 // 2. "Desatou.": as letras sobem de trás da linha, na batida
 if(f>BATE-2){const l=G.nome,I=BATE-.9,fim=f>BATE+16;
  if(fim)escreve(x,l,X0,568,rgb(CLARO,CLARO,0));
  else borra(x,rgb(CLARO,CLARO,0),568-146,190,9,(c,df)=>{c.font=`${l.peso} ${l.px}px ${FT}`;l.o.forEach((o,i)=>{const e=sai((f+df-I-i*.55)/9.5);if(e>0)c.fillText(o.c,X0+o.x,568+184*(1-e))})})}
 // 3. a conquista, palavra por palavra
 if(f>64)for(const L of G.tit){const px=L.l.px;if(f>92)escreve(x,L.l,X0,L.y,rgb(CLARO,CLARO,0));
  else borra(x,rgb(CLARO,CLARO,0),Math.round(L.y-px*.86),Math.round(px*1.14),5,(c,df)=>{c.font=`${L.l.peso} ${px}px ${FT}`;for(const p of L.p){const e=sai((f+df-65-p.i*1.7)/14);if(e>0)for(const o of p.c)c.fillText(o.c,X0+o.x,L.y+px*1.12*(1-e))}})}
 // 4. o troféu e o dia
 if(f>73){const e=sai((f-74)/14);x.globalAlpha=ss(74,82,f);escreve(x,G.sub,X0,G.ysub+16*(1-e),LUZ[D.m]);x.globalAlpha=1}
 // 5. o ícone do app
 if(ic&&f>69){const u=(f-70)/FPS,z=u<0?0:f>105?1:1-Math.exp(-u*11)*Math.cos(u*17)*.5,s=124,cx=880+s/2,cy=1428+s/2;if(u>=0){x.save();x.globalAlpha=cl(u*FPS/3+.34);x.translate(cx,cy);x.scale(z,z);x.rotate(f>105?0:-.14*Math.exp(-u*9));
   x.beginPath();if(x.roundRect)x.roundRect(-s/2,-s/2,s,s,29);else x.rect(-s/2,-s/2,s,s);x.save();x.clip();x.imageSmoothingQuality='high';x.drawImage(ic,-s/2,-s/2,s,s);x.restore();x.lineWidth=2;x.strokeStyle='rgba(255,255,255,.16)';x.stroke();x.restore()}}
 x.restore()}

/* ---------- o arquivo MP4: ler as caixas, trocar a imagem e devolver com o som no lugar ---------- */
const PAI={moov:1,trak:1,mdia:1,minf:1,stbl:1,edts:1},DV=p=>new DataView(p.buffer,p.byteOffset,p.byteLength);
function caixas(u,a,b){const d=DV(u),o=[];while(a+8<=b){let n=d.getUint32(a),h=8;const t=String.fromCharCode(u[a+4],u[a+5],u[a+6],u[a+7]);if(n===1){n=d.getUint32(a+8)*4294967296+d.getUint32(a+12);h=16}if(n<h)n=b-a;
  const c={t,p:u.subarray(a+h,Math.min(b,a+n))};if(PAI[t])c.f=caixas(u,a+h,a+n);o.push(c);a+=n}return o}
const acha=(l,...ns)=>{let c=null;for(const n of ns){c=(c?c.f:l).find(x=>x.t===n);if(!c)return null}return c};
const junta=xs=>{let n=0;for(const x of xs)n+=x.length;const r=new Uint8Array(n);n=0;for(const x of xs){r.set(x,n);n+=x.length}return r};
const u32=ns=>{const r=new Uint8Array(ns.length*4),d=DV(r);ns.forEach((n,i)=>d.setUint32(i*4,n));return r};
const caixa=(t,...ps)=>{const p=junta(ps);return junta([u32([p.length+8]),Uint8Array.from(t,c=>c.charCodeAt(0)),p])};
const serie=c=>caixa(c.t,c.f?junta(c.f.map(serie)):c.p);
function trilha(tk){const st=acha(tk.f,'mdia','minf','stbl'),dz=DV(acha(st.f,'stsz').p),fx=dz.getUint32(4),n=dz.getUint32(8),tam=Array.from({length:n},(_,i)=>fx||dz.getUint32(12+4*i));
 const dc=DV(acha(st.f,'stco').p),nc=dc.getUint32(4),sc=DV(acha(st.f,'stsc').p),ns=sc.getUint32(4),ped=[];
 for(let c=0,e=0,i=0;c<nc;c++){while(e+1<ns&&sc.getUint32(8+12*(e+1))<=c+1)e++;const q=Math.min(sc.getUint32(12+12*e),n-i);ped.push({o:dc.getUint32(8+4*c),i,q});i+=q}
 const s=acha(st.f,'stss'),ch=new Set();if(s){const d=DV(s.p);for(let i=0;i<d.getUint32(4);i++)ch.add(d.getUint32(8+4*i)-1)}
 const h=acha(tk.f,'mdia','hdlr').p;return {tk,st,tam,ped,ch,img:String.fromCharCode(h[8],h[9],h[10],h[11])==='vide'}}
function filme(u){const arv=caixas(u,0,u.length),mo=acha(arv,'moov');if(!mo)throw new Error('formato');const ts=mo.f.filter(x=>x.t==='trak').map(trilha),V=ts.find(t=>t.img),A=ts.find(t=>!t.img)||null;
 const ent=caixas(acha(V.st.f,'stsd').p,8,acha(V.st.f,'stsd').p.length)[0],cc=caixas(ent.p,78,ent.p.length).find(x=>x.t==='avcC').p,hx=b=>b.toString(16).padStart(2,'0');
 const am=[];for(const p of V.ped){let o=p.o;for(let i=p.i;i<p.i+p.q;i++){am.push(u.subarray(o,o+V.tam[i]));o+=V.tam[i]}}
 return {u,arv,mo,V,A,ent,am,cfg:{codec:'avc1.'+hx(cc[1])+hx(cc[2])+hx(cc[3]),description:cc.slice(),codedWidth:DV(ent.p).getUint16(24),codedHeight:DV(ent.p).getUint16(26)}}}
const CP={bt709:1,bt470bg:5,smpte170m:6,bt2020:9,smpte432:12},CT={bt709:1,smpte170m:6,linear:8,'iec61966-2-1':13,pq:16,hlg:18},CM={rgb:0,bt709:1,bt470bg:5,smpte170m:6,'bt2020-ncl':9};
/* q: os quadros novos {d,k}. A ordem dos pedaços de imagem e de som é a do arquivo original */
function monta(F,q,desc,cor,w,h){const {u,V,A}=F,st=V.st,poe=(s,t,p)=>{let c=s.f.find(x=>x.t===t);if(!c){c={t};s.f.push(c)}c.p=p};
 const cab=F.ent.p.slice(0,78),dv=DV(cab);dv.setUint16(24,w);dv.setUint16(26,h);const ex=[caixa('avcC',desc)];
 if(cor&&CP[cor.primaries]!=null&&CT[cor.transfer]!=null&&CM[cor.matrix]!=null)ex.push(caixa('colr',Uint8Array.from('nclx',c=>c.charCodeAt(0)),new Uint8Array([0,CP[cor.primaries],0,CT[cor.transfer],0,CM[cor.matrix],cor.fullRange?128:0])));
 poe(st,'stsd',junta([u32([0,1]),caixa('avc1',cab,...ex)]));poe(st,'stsz',u32([0,0,q.length,...q.map(x=>x.d.length)]));
 const ks=q.map((x,i)=>x.k?i+1:0).filter(Boolean);poe(st,'stss',u32([0,ks.length,...ks]));st.f=st.f.filter(x=>x.t!=='ctts');
 const tk=acha(V.tk.f,'tkhd');tk.p=tk.p.slice();const dt=DV(tk.p);dt.setUint32(tk.p.length-8,w*65536);dt.setUint32(tk.p.length-4,h*65536);
 const ped=[...V.ped.map(p=>({...p,v:1})),...(A?A.ped.map(p=>({...p,v:0})):[])].sort((a,b)=>a.o-b.o),ft=serie(acha(F.arv,'ftyp'));
 const marca=base=>{let o=base;const c=[[],[]];for(const p of ped){c[p.v].push(o);for(let i=p.i;i<p.i+p.q;i++)o+=p.v?q[i].d.length:A.tam[i]}poe(st,'stco',u32([0,c[1].length,...c[1]]));if(A)poe(A.st,'stco',u32([0,c[0].length,...c[0]]));return o-base};
 const tot=marca(0),base=ft.length+serie(F.mo).length+8;marca(base);
 const out=[ft,serie(F.mo),u32([tot+8]),Uint8Array.from('mdat',c=>c.charCodeAt(0))];
 for(const p of ped){if(p.v)for(let i=p.i;i<p.i+p.q;i++)out.push(q[i].d);else{let n=0;for(let i=p.i;i<p.i+p.q;i++)n+=A.tam[i];out.push(u.subarray(p.o,p.o+n))}}
 return out}

/* ---------- fazer o vídeo e a foto ---------- */
const NOMEV='desatou-conquista.mp4',NOMEF='desatou-conquista.jpg',SAIU=new Error('saiu');
const temVideo=()=>typeof VideoEncoder==='function'&&typeof VideoDecoder==='function'&&typeof VideoFrame==='function'&&typeof EncodedVideoChunk==='function';
const CFG=[['avc1.640028',1080,1920,9e6],['avc1.4d0028',1080,1920,9e6],['avc1.42e028',1080,1920,1e7],['avc1.64001f',720,1280,6e6],['avc1.42e01f',720,1280,6e6]];
const cfgDe=([codec,width,height,bitrate])=>({codec,width,height,bitrate,framerate:FPS,latencyMode:'quality',avc:{format:'avc'}});
async function cfgs(){const o=[];for(const c of CFG){try{if((await VideoEncoder.isConfigSupported(cfgDe(c))).supported)o.push(c)}catch{}}return o}
const img=src=>new Promise((s,n)=>{const i=new Image();i.onload=()=>(i.decode?i.decode():Promise.resolve()).then(()=>s(i),()=>s(i));i.onerror=()=>n(new Error('imagem'));i.src=src});
let ICO=null;const icone=()=>ICO||(ICO=img('/icon-512.png').catch(()=>{ICO=null;return null}));
async function baixa(url,pr,segue){try{return await baixa1(url,pr,segue)}catch(e){if(e!==SAIU)e.rede=true;throw e}}
async function baixa1(url,pr,segue){const r=await fetch(url);if(!r.ok)throw new Error('sem arquivo');const tot=+r.headers.get('content-length')||4e6;if(!r.body||!r.body.getReader)return new Uint8Array(await r.arrayBuffer());
 const le=r.body.getReader(),ps=[];let n=0;for(;;){const {done,value}=await le.read();if(!segue()){le.cancel().catch(()=>{});throw SAIU}if(done)break;ps.push(value);n+=value.length;pr(Math.min(1,n/tot))}return junta(ps)}
async function codifica(F,D,G,ic,cv,c,pr,segue){const [,w,h]=c,x=cv.getContext('2d',{alpha:false}),n=F.am.length;let erro=null,acorda=()=>{},desc=null,cor=null,ult=-1,ordem=true;const fila=[],q=[];
 const espera=()=>new Promise(r=>{const t=setTimeout(r,60);acorda=()=>{clearTimeout(t);r()}}),olha=()=>{if(erro)throw erro;if(!segue())throw SAIU};
 const dec=new VideoDecoder({output:f=>{fila.push(f);acorda()},error:e=>{erro=e;acorda()}});
 const enc=new VideoEncoder({output:(k,m)=>{const d=new Uint8Array(k.byteLength);k.copyTo(d);const dc=m&&m.decoderConfig;if(dc&&dc.description){const s=dc.description;desc=ArrayBuffer.isView(s)?new Uint8Array(s.buffer,s.byteOffset,s.byteLength).slice():new Uint8Array(s).slice();cor=dc.colorSpace||null}
   if(k.timestamp<=ult)ordem=false;ult=k.timestamp;q.push({d,k:k.type==='key'});acorda()},error:e=>{erro=e;acorda()}});
 try{dec.configure({...F.cfg,optimizeForLatency:true});enc.configure(cfgDe(c));let ent=0,fl=false,seco=0;
  const manda=()=>{if(ent<n){dec.decode(new EncodedVideoChunk({type:F.V.ch.has(ent)||!ent?'key':'delta',timestamp:Math.round(ent*1e6/FPS),data:F.am[ent]}));ent++}else if(!fl){fl=true;dec.flush().catch(()=>{})}};
  for(let i=0;i<n;i++){while(ent-i<4&&ent<n)manda();
   seco=0;while(!fila.length){olha();if(!dec.decodeQueueSize)manda();await espera();if(++seco>160)throw new Error('sem quadro')}
   olha();const f=fila.shift();x.setTransform(1,0,0,1,0,0);x.drawImage(f,0,0,cv.width,cv.height);f.close();x.setTransform(cv.width/W,0,0,cv.height/H,0,0);letreiro(x,D,G,ic,i);
   const s=new VideoFrame(cv,{timestamp:Math.round(i*1e6/FPS),duration:Math.round(1e6/FPS)});enc.encode(s,{keyFrame:i%FPS===0});s.close();pr((i+1)/n);
   seco=0;while(enc.encodeQueueSize>3){olha();await espera();if(++seco>400)throw new Error('gravador parou')}
   if(i%3===2)await new Promise(r=>setTimeout(r,0))}
  await Promise.race([enc.flush(),new Promise((_,n)=>setTimeout(()=>n(new Error('não fechou')),9000))]);olha();if(!ordem||q.length!==n||!desc)throw new Error('ordem');return monta(F,q,desc,cor,w,h)}
 finally{for(const f of fila.splice(0))f.close();for(const e of [dec,enc])try{if(e.state!=='closed')e.close()}catch{}}}
async function fazVideo(D,cv,pr,segue){const cs=await cfgs();if(!cs.length)throw new Error('sem gravador');
 const G=prepara(D),[u,ic]=await Promise.all([baixa(`/compartilhar/${D.m}.mp4`,p=>pr(p*.16),segue),icone()]);let ult=null;
 for(const c of cs){if(!segue())throw SAIU;cv.width=c[1];cv.height=c[2];try{const ps=await codifica(filme(u),D,G,ic,cv,c,p=>pr(.16+p*.84),segue);return new File(ps,NOMEV,{type:'video/mp4'})}catch(e){if(e===SAIU)throw e;ult=e;console.warn('compartilhar:',c[0],e&&e.message||e)}}
 throw ult||new Error('vídeo')}
async function fazFoto(D){const cv=document.createElement('canvas');cv.width=W;cv.height=H;const [b,ic]=await Promise.all([img(`/compartilhar/${D.m}.webp`),icone()]),x=cv.getContext('2d',{alpha:false});x.imageSmoothingQuality='high';x.drawImage(b,0,0,W,H);letreiro(x,D,prepara(D),ic,999);
 const bl=await new Promise(r=>cv.toBlob(r,'image/jpeg',.95));cv.width=cv.height=1;if(!bl)throw new Error('foto');return new File([bl],NOMEF,{type:'image/jpeg'})}

/* ---------- a página ----------
   Ao abrir, a foto sai primeiro (é rápida e já mostra a arte inteira) e em seguida o vídeo, que a pessoa vê sendo
   desenhado. O arquivo tem que estar pronto antes do toque: o iPhone só abre o menu de compartilhar dentro do toque. */
const S0={D:null,modo:'video',foto:null,video:null,uf:'',uv:'',ef:false,ev:false,pc:0,tok:0,faz:'',cv:null,som:false,fim:null,vig:0},$s=q=>sb.querySelector(q);
const SVGS=d=>`<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 9.6h2.9l4.2-3.7c.5-.4 1-.2 1 .5v11.2c0 .7-.5.9-1 .5l-4.2-3.7H4.2c-.7 0-1-.3-1-1v-2.8c0-.7.3-1 1-1Z" fill="currentColor" fill-opacity=".24"/>${d}</svg>`;
const LIG=SVGS('<path d="M15.2 9.2a3.9 3.9 0 0 1 0 5.6M17.9 6.6a7.6 7.6 0 0 1 0 10.8"/>'),DESL=SVGS('<path d="m16 9.8 4.6 4.6m0-4.6L16 14.4"/>');
const TOCAR='<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M8.6 5.5v13c0 .8.8 1.2 1.5.8l9.6-6.4c.6-.4.6-1.3 0-1.7l-9.6-6.5c-.7-.4-1.5 0-1.5.8Z" fill="currentColor"/></svg>';
const pode=f=>{try{return !!(f&&navigator.share&&navigator.canShare&&navigator.canShare({files:[f]}))}catch{return false}};
const aberta=()=>P.key==='comp'&&sh.classList.contains('on')&&!!$s('.st-tela');
function solta(){S0.tok++;for(const u of [S0.uf,S0.uv])if(u)URL.revokeObjectURL(u);Object.assign(S0,{foto:null,video:null,uf:'',uv:'',ef:false,ev:false,pc:0,faz:'',cv:null})}
function abrir(D,fim){if(!D)return;if(!S0.D||S0.D.k!==D.k)solta();
 Object.assign(S0,{D,fim:fim||S0.fim||null,modo:temVideo()&&!calm()?'video':'foto',som:false});pagina();
 /* saiu da página, por qualquer caminho: para o que estiver fazendo, solta os arquivos e segue a fila de troféus */
 clearInterval(S0.vig);S0.vig=setInterval(()=>{if(P.key==='comp'&&sh.classList.contains('on'))return;clearInterval(S0.vig);const f=S0.fim;S0.fim=null;solta();S0.D=null;if(f)try{f()}catch(x){console.warn(x)}},350)}
function pagina(){const D=S0.D;if(!D)return;
 V_page('comp','Compartilhar',`<section class="st" data-m="${D.m}"><div class="st-tela" style="background-image:url(${S0.uf||`/compartilhar/${D.m}.webp`})">
  <img class="st-im" alt="${esc(D.verbo+' Desatou. '+D.tit+'. '+D.sub)}" hidden><video class="st-vd" playsinline muted loop hidden aria-label="${esc('Vídeo: '+D.verbo+' Desatou. '+D.tit)}"></video>
  <span class="st-bar" aria-hidden="true"><i></i></span><button type="button" class="st-play" data-st="play" aria-label="Tocar o vídeo" hidden>${TOCAR}</button>
  <button type="button" class="st-som" data-st="som" hidden></button></div>
  ${temVideo()?`<div class="vq-seg st-seg" role="group" aria-label="Formato"><button type="button" data-st="modo:video">Vídeo</button><button type="button" data-st="modo:foto">Foto</button></div>`:''}
  <p class="cqv-sr" aria-live="polite"></p></section>
  <div class="vbottom st-pe"><p class="st-dica"></p>${B('data-st="vai"','','vbtn p')}</div>`,{reopen:pagina});
 if(S0.cv)$s('.st-tela').prepend(S0.cv);mostra();faz()}
/* põe na tela o que já existe: a foto, o vídeo sendo feito ou o vídeo pronto */
function mostra(){if(!aberta())return;const v=S0.modo==='video',f=v?S0.video:S0.foto,er=v?S0.ev:S0.ef,im=$s('.st-im'),vd=$s('.st-vd'),bar=$s('.st-bar'),b=$s('[data-st="vai"]'),sm=$s('.st-som'),pl=$s('.st-play');
 sb.querySelectorAll('.st-seg button').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.st==='modo:'+S0.modo)));
 if(S0.uf){const t=$s('.st-tela'),u=`url("${S0.uf}")`;if(t.style.backgroundImage!==u)t.style.backgroundImage=u;if(im.getAttribute('src')!==S0.uf)im.src=S0.uf}
 im.hidden=v||!S0.foto;if(S0.cv)S0.cv.hidden=!v||!!f&&vd.dataset.ok===S0.uv;
 bar.hidden=!v||!!er;if(!f)bar.firstElementChild.style.transform=`scaleX(${S0.pc})`;
 sm.hidden=!(v&&f);sm.innerHTML=S0.som?LIG:DESL;sm.setAttribute('aria-pressed',String(S0.som));sm.setAttribute('aria-label',S0.som?'Desligar o som':'Ligar o som');
 /* o vídeo pronto já fica na tela, por baixo do último quadro desenhado: o iPhone não toca sozinho o que não aparece */
 if(v&&f){vd.hidden=false;if(vd.dataset.u!==S0.uv){vd.dataset.u=S0.uv;vd.src=S0.uv}vd.muted=!S0.som;if(vd.paused)toca()}else{vd.pause();vd.hidden=true;pl.hidden=true}
 const env=!f||pode(f);b.disabled=!f&&!er;b.classList.toggle('st-faz',!f&&!er);b.style.setProperty('--pc',(v&&!f?S0.pc:0).toFixed(3));
 b.innerHTML=er?VI('repeat',20)+'Tentar de novo':!f?`<span>${v?'Fazendo seu vídeo':'Preparando a foto'}</span>${v?`<em>${Math.round(S0.pc*100)}%</em>`:''}`:VI(env?'share':'baixa',21)+(env?'Compartilhar':v?'Baixar o vídeo':'Baixar a foto');
 $s('.st-dica').textContent=er?(navigator.onLine===false?'Sem internet agora.':!v?'Não deu pra montar a foto agora.':er==='rede'?'O vídeo não chegou agora. A foto já vai.':'O vídeo não rolou neste aparelho. A foto vai.'):env?'Depois, toque em Instagram e escolha Story.':'Depois é só postar no seu story.'}
function toca(){const vd=$s('.st-vd'),pl=$s('.st-play');if(!vd||!S0.video)return;const vai=()=>{if(!vd.isConnected||S0.modo!=='video')return;vd.dataset.ok=S0.uv;if(S0.cv)S0.cv.hidden=true;pl.hidden=true;anda()};
 let p;try{p=vd.play()}catch{}if(p&&p.then)p.then(vai,()=>{if(vd.isConnected&&S0.modo==='video')pl.hidden=false});else vai()} // pouca energia: o iPhone só toca com um toque
function anda(){const vd=$s('.st-vd'),i=$s('.st-bar i');if(!vd||!i||vd.hidden||vd.paused||S0.modo!=='video')return;i.style.transform=`scaleX(${vd.duration?vd.currentTime/vd.duration:0})`;requestAnimationFrame(anda)}
function progresso(p){S0.pc=p;if(S0.modo!=='video')return;const i=$s('.st-bar i'),b=$s('[data-st="vai"]'),e=b&&b.querySelector('em');if(i)i.style.transform=`scaleX(${p})`;if(e)e.textContent=Math.round(p*100)+'%';if(b)b.style.setProperty('--pc',p.toFixed(3))}
function pronto(m){mostra();if(S0.modo!==m)return;const l=$s('.st .cqv-sr'),b=$s('[data-st="vai"]');if(l)l.textContent=m==='foto'?'Foto pronta.':'Vídeo pronto.';if(m==='video')hap('sel');if(b&&!calm())b.animate([{transform:'scale(.985)'},{transform:'none'}],{duration:260,easing:E_OUT})}
async function faz(){const D=S0.D;if(!D||S0.faz)return;const tok=++S0.tok,segue=()=>tok===S0.tok&&aberta();
 try{S0.faz='foto';if(!S0.foto){S0.ef=false;mostra();try{const f=await fazFoto(D);if(!segue())return;S0.foto=f;S0.uf=URL.createObjectURL(f);pronto('foto')}catch(e){if(!segue())return;console.warn('compartilhar: foto',e&&e.message||e);S0.ef=true;mostra()}}
  if(S0.modo==='video'&&!S0.video){S0.faz='video';S0.ev=false;S0.pc=0;const cv=document.createElement('canvas');cv.className='st-cv off';cv.setAttribute('aria-hidden','true');S0.cv=cv;$s('.st-tela').prepend(cv);mostra();let ant=0;
   try{const f=await fazVideo(D,cv,p=>{if(!segue())return;if(p>.16)cv.classList.remove('off');const t=performance.now();if(t-ant>70||p>=1){ant=t;progresso(p)}else S0.pc=p},segue);if(!segue())return;S0.video=f;S0.uv=URL.createObjectURL(f);S0.pc=1;pronto('video')}
   catch(e){if(e===SAIU||!segue())return;console.warn('compartilhar: vídeo',e&&e.message||e);S0.ev=e&&e.rede?'rede':'aparelho';cv.remove();S0.cv=null;mostra()}}}
 finally{if(tok===S0.tok){S0.faz='';if(aberta()&&S0.modo==='video'&&!S0.video&&!S0.ev)faz()}}}
function salva(f,u){const a=document.createElement('a');a.href=u;a.download=f.name;document.body.appendChild(a);a.click();a.remove()}
async function vai(){const v=S0.modo==='video',f=v?S0.video:S0.foto,u=v?S0.uv:S0.uf;if(v?S0.ev:S0.ef){if(v)S0.ev=false;else S0.ef=false;mostra();faz();return}if(!f)return;hap('leve');
 if(!pode(f)){salva(f,u);return}
 try{await navigator.share({files:[f]});hap('ok')}catch(x){if(x&&x.name==='AbortError')return;if(x&&x.name==='NotAllowedError'){toast('Toque em Compartilhar de novo.');return}salva(f,u)}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-st]');if(!t||!sb.contains(t))return;e.preventDefault();e.stopImmediatePropagation();const [k,a]=t.dataset.st.split(':');
 if(k==='vai')vai();
 else if(k==='modo'){if(a===S0.modo)return;S0.modo=a;hap('sel');mostra();faz()}
 else if(k==='som'){S0.som=!S0.som;const v=$s('.st-vd');v.muted=!S0.som;if(S0.som)try{v.currentTime=0}catch{}hap('sel');mostra()}
 else if(k==='play')toca()},true);
window.STORY={abrir,dados,temVideo};
if(window.GWdev)window.GWdev.story={dados,abrir,filme,S:S0,FR,letreiro,prepara,fazFoto,fazVideo};
})();
