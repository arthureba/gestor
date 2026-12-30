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
const {VI,B,hap,calm,E_OUT,POP,P,V_page,sh,sb}=window.VIO;
VI('plus');VI.s.share='<path d="M8.5 9.15H7.1c-2.13 0-3.2 1-3.2 3.1v5.85c0 2.1 1.07 3.1 3.2 3.1h9.8c2.13 0 3.2-1 3.2-3.1v-5.85c0-2.1-1.07-3.1-3.2-3.1h-1.4" fill="currentColor" fill-opacity=".22"/><path d="M12 14.4V3.1M8.25 6.55 12 2.8l3.75 3.75"/>';
VI.s.baixa='<path d="M4 15.2v2.3c0 2.3 1.15 3.5 3.45 3.5h9.1c2.3 0 3.45-1.2 3.45-3.5v-2.3"/><path d="M12 3.2v11.4M8.1 10.9l3.9 3.9 3.9-3.9"/>';

/* ---------- o que vai escrito ----------
   A assinatura da marca: a palavra muda, o nome fica. "Segurou. Desatou." O título é pra quem está de fora
   entender, então não usa o apelido interno do troféu quando ele não se explica sozinho. */
const MET={b:'bronze',p:'prata',o:'ouro',l:'platina'};
const LUZ={platina:'#cebbff',ouro:'#ffce86',prata:'#c7dafa',bronze:'#ffad91',desatou:'#ffc6ea'};
const corte=(o,q)=>[['Cortou'],['R$\u00a0100 a menos '+o,'R$\u00a0300 a menos '+o,'R$\u00a0500 a menos '+o],q];
const FR={ // id: [verbo por nível, título por nível, título com os valores escondidos]
 semdeliv:[['Segurou']],
 menosdeliv:corte('de delivery','Menos delivery que no mês passado'),
 menoscorr:corte('de Uber e 99','Menos Uber e 99 que no mês passado'),
 mesleve:[['Baixou'],['Um mês R$\u00a0100 mais leve','Um mês R$\u00a0300 mais leve','Três meses seguidos descendo'],'Um mês mais leve que o outro'],
 sobrou:[['Sobrou'],['Um mês inteiro no azul','Três meses no azul','Meio ano no azul']],
 frentes:[['Baixou'],['Menos gasto em duas frentes','Menos gasto em três frentes','Menos gasto em cinco frentes']],
 tesoura:[['Cortou'],['Uma assinatura a menos','Três assinaturas a menos','R$\u00a01.000 por ano de volta'],'Assinaturas a menos'],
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
 sonho:[['Sonhou'],['Primeiro sonho no papel']],
 rumo:[['Começou','Avançou','Realizou'],['Primeiro depósito pro sonho','Metade do sonho já guardada','Sonho realizado']],
 platina:[['Zerou'],['Vida em ordem']],
 diagratis:[['Segurou'],['Um dia inteiro sem gastar']],
 pagueprimeiro:[['Guardou'],['Pague-se primeiro']],
 discreto:[['Disfarçou'],['Discreto']],
 niver:[['Soprou'],['Mais um ano']],
 famonstro:[['Derrubou'],['Uma dívida a menos, em dupla']],
 fasonho:[['Realizou'],['Um sonho em dupla']],
 fundador:[['Fundou'],['Time fundador']],
 espalhou:[['Espalhou']]};
const escolhe=(l,i)=>l&&l.length?l[Math.min(i,l.length-1)]:'';
const semValor=s=>String(s).replace(/R\$[\s\u00a0]?\d[\d.,]*(?:[\s\u00a0]?mil)?/g,'').replace(/\s{2,}/g,' ').trim();
/* r: a conquista, l: o nível ganho. Devolve o que vai na arte, ou null se não pode sair daqui */
function dados(r,l){if(!r||!l||r.d.pv)return null;
 const f=FR[r.d.id]||[],i=l.i||0,nm=String(l.L.n||r.d.n),m=MET[l.L.t]||'ouro',q=String(l.got||TODAY);
 let t=escolhe(f[1],i)||nm;if(HIDE&&/R\$/.test(t))t=f[2]||semValor(t);
 const [a,me,d]=q.split('-').map(Number),mes=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'][me-1];
 return {k:[r.d.id,i,HIDE?1:0].join(':'),ch:l.key||r.d.id+':'+i,t:l.L.t,m,verbo:(escolhe(f[0],i)||'Conquistou')+'.',tit:t,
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
 if(f>73){const e=sai((f-74)/14);x.globalAlpha=ss(74,82,f);escreve(x,G.sub,X0,G.ysub+16*(1-e),LUZ[D.a||D.m]);x.globalAlpha=1}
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
/* ---------- a imagem chegou mesmo? ----------
   Tem aparelho (iPhone, principalmente) em que o quadro do filme cai preto no canvas, ou sai preto do gravador, sem erro nenhum.
   Então o app mede a luz da imagem, no primeiro quadro e no meio, e se veio escuro troca de caminho:
   pra desenhar, o quadro direto, uma cópia (ImageBitmap), os números da imagem convertidos aqui ou o próprio filme parado
   quadro a quadro num <video>; pra gravar, o canvas ou os pontos dele. O caminho que funcionou fica valendo pros próximos. */
const luz=o=>{const c=luz.c||(luz.c=document.createElement('canvas'));c.width=54;c.height=96;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(o,0,0,54,96);const d=x.getImageData(0,0,54,96).data;let s=0;for(let i=0;i<d.length;i+=4)s+=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];return s/5184};
const ESCURO=14,PINTA=['direto','copia','numeros','filme'],GRAVA=['canvas','pontos'],JEITO={p:0,g:0}; // o filme nunca fica abaixo de 28; preto é 0
const preto=k=>Object.assign(new Error('preto: '+k),{preto:k});
/* YUV (I420 ou NV12, bt709) pra RGBA, na mão. Outro formato, o aparelho converte na cópia */
let NUM=null;
async function numeros(f,x,w,h){const r=f.visibleRect,W0=r?r.width:f.codedWidth,H0=r?r.height:f.codedHeight,fm=f.format,yuv=fm==='I420'||fm==='NV12',op=yuv?{}:{format:'RGBA'};
 const n=f.allocationSize(op);if(!NUM||NUM.n!==n||NUM.w!==W0){const c=document.createElement('canvas');c.width=W0;c.height=H0;NUM={n,w:W0,b:new Uint8Array(n),c,x:c.getContext('2d',{alpha:false,willReadFrequently:true}),im:new ImageData(W0,H0)}}
 const {b,im}=NUM,l=await f.copyTo(b,op),o=im.data;if(!yuv){for(let j=0;j<H0;j++)o.set(b.subarray(l[0].offset+j*l[0].stride,l[0].offset+j*l[0].stride+W0*4),j*W0*4);NUM.x.putImageData(im,0,0);x.drawImage(NUM.c,0,0,w,h);return}
 const Y=l[0],U=l[1],V=fm==='I420'?l[2]:l[1],p=fm==='I420'?1:2,vo=fm==='I420'?0:1;let k=0;
 for(let j=0;j<H0;j++){let y=Y.offset+j*Y.stride,u=U.offset+(j>>1)*U.stride,v=V.offset+(j>>1)*V.stride+vo;for(let i=0;i<W0;i+=2){const a=b[u]-128,c=b[v]-128,R=1.793*c,G=-.213*a-.533*c,B=2.112*a;u+=p;v+=p;
   let q=1.164*(b[y++]-16);o[k]=q+R;o[k+1]=q+G;o[k+2]=q+B;o[k+3]=255;k+=4;q=1.164*(b[y++]-16);o[k]=q+R;o[k+1]=q+G;o[k+2]=q+B;o[k+3]=255;k+=4}}
 NUM.x.putImageData(im,0,0);x.drawImage(NUM.c,0,0,w,h)}
async function pinta(m,f,x,w,h){if(m==='copia'){const b=await createImageBitmap(f);x.drawImage(b,0,0,w,h);b.close&&b.close()}else if(m==='numeros')await numeros(f,x,w,h);else x.drawImage(f,0,0,w,h)}
/* abre de volta um quadro inteiro que acabou de ser gravado e mede a luz dele */
async function gravou(d,desc,w,h,mp){if(mp==='filme')return null;const hx=b=>b.toString(16).padStart(2,'0');let f=null,erro=null;const dec=new VideoDecoder({output:q=>{if(f)f.close();f=q},error:e=>{erro=e}});
 try{dec.configure({codec:'avc1.'+hx(desc[1])+hx(desc[2])+hx(desc[3]),description:desc,codedWidth:w,codedHeight:h,optimizeForLatency:true});dec.decode(new EncodedVideoChunk({type:'key',timestamp:0,data:d}));await Promise.race([dec.flush(),new Promise(r=>setTimeout(r,2500))]);if(erro||!f)return null;
  const c=document.createElement('canvas');c.width=270;c.height=480;await pinta(mp,f,c.getContext('2d',{alpha:false}),270,480);return luz(c)}
 catch(e){return null}finally{if(f)f.close();try{if(dec.state!=='closed')dec.close()}catch{}}}
/* o último recurso pra desenhar: o filme num <video> escondido, parado em cada quadro. É mais lento, mas não passa pelo decodificador do app */
async function projetor(u){const v=document.createElement('video'),url=URL.createObjectURL(new Blob([u],{type:'video/mp4'})),ate=(ev,ms)=>new Promise((s,n)=>{const t=setTimeout(()=>n(new Error('filme: '+ev)),ms);v.addEventListener(ev,()=>{clearTimeout(t);s()},{once:true})}),fim=()=>{v.pause();v.removeAttribute('src');v.load();v.remove();URL.revokeObjectURL(url)};
 v.muted=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.setAttribute('aria-hidden','true');v.style.cssText='position:fixed;left:0;bottom:0;width:4px;height:4px;opacity:.01;pointer-events:none';document.body.appendChild(v);
 try{const ok=ate('loadeddata',9000);v.src=url;const p=v.play();if(p&&p.catch)p.catch(()=>{});await ok;v.pause()}catch(e){fim();throw e}
 return {fim,async em(i){const s=ate('seeked',5000),q=v.requestVideoFrameCallback?new Promise(r=>v.requestVideoFrameCallback(r)):null;v.currentTime=(i+.5)/FPS;await s;if(q)await Promise.race([q,new Promise(r=>setTimeout(r,80))]);return v}}}
async function codifica(F,D,G,ic,c,mp,mg,pr,segue){const PJ=mp==='filme'?await projetor(F.u):null;const [,w,h]=c,cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d',mg==='pontos'?{alpha:false,willReadFrequently:true}:{alpha:false}),n=F.am.length;let erro=null,acorda=()=>{},desc=null,cor=null,ult=-1,ordem=true,visto=false;const fila=[],q=[];
 const espera=()=>new Promise(r=>{const t=setTimeout(r,60);acorda=()=>{clearTimeout(t);r()}}),olha=()=>{if(erro)throw erro;if(!segue())throw SAIU};
 const dec=PJ?null:new VideoDecoder({output:f=>{fila.push(f);acorda()},error:e=>{erro=e;acorda()}});
 const enc=new VideoEncoder({output:(k,m)=>{const d=new Uint8Array(k.byteLength);k.copyTo(d);const dc=m&&m.decoderConfig;if(dc&&dc.description){const s=dc.description;desc=ArrayBuffer.isView(s)?new Uint8Array(s.buffer,s.byteOffset,s.byteLength).slice():new Uint8Array(s).slice();cor=dc.colorSpace||null}
   if(k.timestamp<=ult)ordem=false;ult=k.timestamp;q.push({d,k:k.type==='key'});acorda()},error:e=>{erro=e;acorda()}});
 /* o que saiu do gravador tem imagem? (null: não deu pra conferir, segue) */
 const confere=async i=>{const l=await gravou(q[i].d,desc,w,h,mp);olha();if(l!==null&&l<ESCURO)throw preto('gravar')};
 try{if(dec)dec.configure({...F.cfg,optimizeForLatency:true});enc.configure(cfgDe(c));let ent=0,fl=false,seco=0;
  const manda=()=>{if(ent<n){dec.decode(new EncodedVideoChunk({type:F.V.ch.has(ent)||!ent?'key':'delta',timestamp:Math.round(ent*1e6/FPS),data:F.am[ent]}));ent++}else if(!fl){fl=true;dec.flush().catch(()=>{})}};
  for(let i=0;i<n;i++){x.setTransform(1,0,0,1,0,0);
   if(PJ){const v=await PJ.em(i);olha();x.drawImage(v,0,0,w,h)}
   else{while(ent-i<4&&ent<n)manda();
    seco=0;while(!fila.length){olha();if(!dec.decodeQueueSize)manda();await espera();if(++seco>160)throw new Error('sem quadro')}
    olha();const f=fila.shift();try{await pinta(mp,f,x,w,h)}finally{f.close()}}
   if((i===0||i===120)&&luz(cv)<ESCURO)throw preto('desenhar');
   x.setTransform(w/W,0,0,h/H,0,0);letreiro(x,D,G,ic,i);
   const op={timestamp:Math.round(i*1e6/FPS),duration:Math.round(1e6/FPS)},s=mg==='pontos'?new VideoFrame(x.getImageData(0,0,w,h).data,{...op,format:'RGBX',codedWidth:w,codedHeight:h}):new VideoFrame(cv,op);enc.encode(s,{keyFrame:i%FPS===0});s.close();pr((i+1)/n);
   if(!visto&&desc&&q.length){visto=true;await confere(0)}
   seco=0;while(enc.encodeQueueSize>3){olha();await espera();if(++seco>400)throw new Error('gravador parou')}
   if(i%3===2)await new Promise(r=>setTimeout(r,0))}
  await Promise.race([enc.flush(),new Promise((_,n)=>setTimeout(()=>n(new Error('não fechou')),9000))]);olha();if(!ordem||q.length!==n||!desc)throw new Error('ordem');
  const k=q.findLastIndex?q.findLastIndex(z=>z.k):0;if(k>0)await confere(k);return monta(F,q,desc,cor,w,h)}
 finally{if(PJ)PJ.fim();for(const f of fila.splice(0))f.close();for(const e of [dec,enc])try{if(e&&e.state!=='closed')e.close()}catch{}cv.width=cv.height=1}}
const dona=()=>{try{return GW.role()==='owner'}catch{return false}},DIZ=[]; // o que deu errado em cada tentativa. Só aparece pra conta principal, quando nada resolve: é o que dá pra consertar de longe
async function fazVideo(D,pr,segue){const cs=await cfgs();if(!cs.length){DIZ.push('sem gravador');throw new Error('sem gravador')}
 const G=prepara(D),[u,ic]=await Promise.all([baixa(`/compartilhar/${D.a||D.m}.mp4`,p=>pr(p*.16),segue),icone()]);let ult=null;
 for(const c of cs)for(;;){if(!segue())throw SAIU;const mp=PINTA[JEITO.p],mg=GRAVA[JEITO.g];
  try{const ps=await codifica(filme(u),D,G,ic,c,mp,mg,p=>pr(.16+p*.84),segue);return new File(ps,NOMEV,{type:'video/mp4'})}
  catch(e){if(e===SAIU)throw e;ult=e;console.warn('compartilhar:',c[0],mp,mg,e&&e.message||e);DIZ.push(`${c[0].slice(5)} ${mp}/${mg} ${e&&e.message||e}`);
   if(e.preto==='desenhar'||mp!=='direto'&&!e.preto&&JEITO.p<PINTA.length-1){if(JEITO.p<PINTA.length-1){JEITO.p++;continue}throw e}
   if(e.preto==='gravar'&&JEITO.g<GRAVA.length-1){JEITO.g++;continue}
   JEITO.g=0;break}}
 throw ult||new Error('vídeo')}
async function fazFoto(D){const cv=document.createElement('canvas');cv.width=W;cv.height=H;const [b,ic]=await Promise.all([img(`/compartilhar/${D.a||D.m}.webp`),icone()]),x=cv.getContext('2d',{alpha:false});x.imageSmoothingQuality='high';x.drawImage(b,0,0,W,H);letreiro(x,D,prepara(D),ic,999);
 const bl=await new Promise(r=>cv.toBlob(r,'image/jpeg',.95));cv.width=cv.height=1;if(!bl)throw new Error('foto');return new File([bl],NOMEF,{type:'image/jpeg'})}

/* ---------- quem compartilha ganha ----------
   O app não enxerga se a pessoa postou: só sabe que ela mandou a arte pelo menu do celular (ou baixou). Por isso o prêmio
   é de jogo: os pontos da conquista valem de novo, uma vez por conquista; três troféus; e a Edição Desatou da arte.
   Nada de dinheiro, vale ou Plus em troca de postagem, e quem não compartilha não perde nada. */
const EDN=3,PE={pend:{},on:false,de:false}; // quantas conquistas liberam a Edição Desatou; o que ainda não foi salvo
const esp=()=>({...((S.settings||{}).espalhou||{}),...PE.pend}),quantas=()=>Object.keys(esp()).length,temEd=()=>quantas()>=EDN;
const vale=D=>D&&D.ch&&!esp()[D.ch]?(CQT[D.t]||{}).pt||0:0,conqs=n=>n===1?'1 conquista':n+' conquistas';
if(typeof CQD!=='undefined'&&!CQD.some(d=>d.id==='espalhou'))CQD.splice(Math.max(0,CQD.findIndex(d=>d.id==='platina')),0,{id:'espalhou',f:'espalhar',n:'Compartilhar conquistas',u:'n',rg:L=>L.v===1?'Compartilhe a primeira conquista':`Compartilhe ${L.v} conquistas diferentes`,m:c=>c.set?{v:quantas()}:null,L:[
 {v:1,t:'b',n:'Contou pra galera',d:'Compartilhou a primeira conquista.'},
 {v:5,t:'p',n:'Boca no trombone',d:'Compartilhou 5 conquistas diferentes.'},
 {v:15,t:'o',n:'Porta-voz do Dito',d:'Compartilhou 15 conquistas diferentes.'}]});
{const e0=cqEval;cqEval=function(){const E=e0();try{const j=esp();let x=0;for(const r of E.rows)if(!r.d.pv)for(const l of r.lv)if((l.got||l.ok)&&j[l.key])x+=CQT[l.L.t].pt;
 if(x){E.dobro=x;E.pts+=x;E.lvl=cqLevel(E.pts)}}catch(e){console.warn('espalhou',e)}return E}}
/* no Início e na conversa, a próxima meta nunca é compartilhar: isso fica só na página de Conquistas */
{const n0=cqNext;cqNext=function(E){return n0({...E,rows:E.rows.filter(r=>r.d.id!=='espalhou')})}}
async function guarda(){if(!root||!S.settings||!Object.keys(PE.pend).length)return;if(PE.on){PE.de=true;return}PE.on=true;const vai={...PE.pend},tudo=JSON.parse(JSON.stringify(esp()));
 try{await root.update({espalhou:tudo});S.settings={...S.settings,espalhou:{...tudo,...(S.settings.espalhou||{})}};for(const k in vai)delete PE.pend[k]}catch(x){console.warn('espalhou: não salvou, tenta de novo depois')}finally{PE.on=false;if(PE.de){PE.de=false;guarda()}}}
addEventListener('online',()=>guarda());document.addEventListener('visibilitychange',()=>{if(!document.hidden)guarda()});
/* conta a conquista compartilhada e devolve o que ela rendeu (null se já tinha contado) */
function conta(D){const pt=vale(D);if(!pt)return null;const a=cqEval(),n0=quantas();PE.pend[D.ch]=TODAY;const n=quantas(),p=a.pts+pt;CQ.st=cqEval();guarda();
 /* o cartão mostra só o que este compartilhamento rendeu: um troféu novo de quem espalha chega depois, com os pontos dele */
 return {a,b:{pts:p,lvl:cqLevel(p)},pt,n,abriu:n0<EDN&&n>=EDN}}
/* o que vem depois: primeiro a edição, depois os troféus de quem espalha */
function adiante(n){if(n<EDN)return {ed:true,nome:'Edição Desatou',falta:EDN-n,de:EDN,n};const L=CQD.find(d=>d.id==='espalhou').L.find(l=>n<l.v);return L?{m:MET[L.t],nome:L.n,falta:L.v-n,de:L.v,n}:null}
const FALA={lata:'Agora aguenta a galera perguntando como faz.',firme:'Quem vê, acredita que também dá.',calmo:'Contar isso pode ser o empurrão que alguém precisava.',pistola:'Boa, porra! Agora aguenta a galera perguntando como faz.'};
const EDP='/compartilhar/desatou-p.webp';
const MINI=(m,tr)=>`<span class="st-mini${m==='desatou'?' ed':''}${tr?' lk':''}" aria-hidden="true"><img src="${m==='desatou'?EDP:`/marca/trofeus/d-${m}-p.webp`}" alt="" decoding="async" draggable="false">${tr?`<i>${VI('lock',12)}</i>`:''}</span>`;
const GRAOS=(n,de)=>`<span class="st-graos" aria-hidden="true">${Array.from({length:de},(_,i)=>`<i${i<n?' class="on"':''}></i>`).join('')}</span>`;
function festa(G){const cm=calm(),prev=document.activeElement,r=document.createElement('div'),A=G.a.lvl,Z=G.b.lvl,up=Z.n>A.n,m=G.abriu?null:adiante(G.n),pc=E=>Math.max(0,Math.min(100,(E.pts-E.lvl.at)/Math.max(1,E.lvl.next-E.lvl.at)*100)).toFixed(1)+'%';
 const vd=$s('.st-vd');if(vd)vd.pause(); // não toca escondido atrás do cartão
 const solto=!CQ.busy;if(solto)CQ.busy=true; // o troféu novo de quem espalha espera este cartão fechar
 r.className='stg';r.tabIndex=-1;r.setAttribute('role','dialog');r.setAttribute('aria-modal','true');r.setAttribute('aria-labelledby','stgT');r.setAttribute('aria-describedby','stgP');
 r.innerHTML=`<div class="stg-bg"></div><div class="stg-c${G.abriu?' abriu':''}">${G.abriu?`<span class="stg-art" aria-hidden="true"><img class="stg-dt" src="${EDP}" alt="" draggable="false"></span>`:`<span class="stg-dito">${ditoImg('feito',{cls:'stg-dt',big:true})}</span>`}
  <h2 id="stgT">${G.abriu?'Edição Desatou liberada!':'Espalhou!'}</h2><p id="stgP">${esc(G.abriu?'Seus troféus agora também saem cromados nas cores da Desatou.':FALA[ditoTom()]||FALA.lata)}</p>
  <div class="cqv-lv stg-lv"><b>Nível ${A.n}</b><span class="vtrack"><i style="--w:${pc(G.a)}"></i></span><em>+${G.pt} pontos</em></div>
  ${m?`<div class="stg-m"${m.m?` data-m="${m.m}"`:''}>${MINI(m.ed?'desatou':m.m,true)}<span class="stg-mt"><small>Próximo prêmio</small><strong>${esc(m.nome)}</strong></span><span class="stg-pp"><small>${m.n} de ${m.de}</small>${m.de<=5?GRAOS(m.n,m.de):''}</span></div>`:''}
  <div class="stg-b">${G.abriu?B('data-stg="ok"','Depois','vbtn s')+B('data-stg="usa"','Usar agora','vbtn p'):B('data-stg="ok"','Valeu, Dito','vbtn p')}</div></div>`;
 document.body.appendChild(r);r.focus({preventScroll:true});hap('ok');const c=r.querySelector('.stg-c'),b=r.querySelector('.stg-lv b'),i=r.querySelector('.stg-lv i'),w=v=>i.style.setProperty('--w',v);
 const sobe=()=>{if(!up){w(pc(G.b));return}w('100%');setTimeout(()=>{b.textContent='Nível '+Z.n;i.style.transition='none';w('0%');void i.offsetWidth;i.style.transition='';w(pc(G.b));if(!cm)r.querySelector('.stg-lv').animate([{transform:'none'},{transform:'scale(1.05)'},{transform:'none'}],{duration:460,easing:E_OUT});try{t3Som('level')}catch(x){}hap('sel')},cm?0:900)};
 if(cm){sobe();c.animate([{opacity:0},{opacity:1}],{duration:200,easing:'ease-out'})}
 else{r.querySelector('.stg-bg').animate([{opacity:0},{opacity:1}],{duration:240,easing:E_OUT});c.animate([{opacity:0,transform:'translateY(60px) scale(.94)'},{opacity:1,transform:'none'}],{duration:760,easing:POP,fill:'backwards'});
  const d=r.querySelector('.stg-dt');if(d)d.animate([{opacity:0,transform:'translateY(46px) scale(.5) rotate(-10deg)'},{opacity:1,offset:.35},{opacity:1,transform:'none'}],{duration:900,delay:120,easing:POP,fill:'backwards'});
  [...c.children].slice(1).forEach((x,j)=>x.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:440,delay:240+j*60,easing:E_OUT,fill:'backwards'}));setTimeout(sobe,680);chuva(r)}
 let foi=false;const fecha=usa=>{if(foi)return;foi=true;document.removeEventListener('keydown',kd,true);
  const fim=()=>{r.remove();if(solto)CQ.busy=false;try{renderConq();cqPump()}catch(x){console.warn(x)}if(usa)edicao(true);else mostra();const v=$s('[data-st="vai"]');if(v)v.focus({preventScroll:true});else if(prev&&prev.isConnected)prev.focus({preventScroll:true})};
  if(cm)fim();else{c.animate([{transform:'none',opacity:1},{transform:'translateY(30px)',opacity:0}],{duration:200,easing:'ease-out',fill:'forwards'});r.animate([{opacity:1},{opacity:0}],{duration:220,easing:'ease-out',fill:'forwards'}).finished.then(fim,fim)}};
 const kd=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();fecha()}else if(e.key==='Tab'){e.preventDefault();const bs=[...r.querySelectorAll('button')],k=bs.indexOf(document.activeElement);bs[(k+(e.shiftKey?bs.length-1:1)+(k<0&&e.shiftKey?1:0))%bs.length].focus()}};
 document.addEventListener('keydown',kd,true);r.addEventListener('click',e=>{const t=e.target.closest('[data-stg]');if(t)fecha(t.dataset.stg==='usa');else if(e.target.classList.contains('stg-bg'))fecha()})}
/* papel picado nas cores da marca: poucos pedaços, uma vez só. Sobe freando, para um instante e cai */
function chuva(r){const cs=['#8092ff','#ac54fa','#ff4ea6','#ff8c4c','#ffc862','#fff'],f=document.createDocumentFragment(),ps=[];for(let k=0;k<44;k++){const e=document.createElement('i');e.className='stg-pc';e.style.background=cs[k%6];e.style.width=6+(k%3)*2+'px';e.style.height=(k%4===3?6:10+(k%4)*2)+'px';if(k%4===3)e.style.borderRadius='50%';f.appendChild(e);ps.push(e)}
 r.insertBefore(f,r.querySelector('.stg-c'));const L=Math.min(innerWidth,460)/2;
 ps.forEach((e,k)=>{const a=-Math.PI*(.1+.8*((k*17)%44)/43),v=.35+((k*29)%44)/44*.65,x=Math.cos(a)*v*L*1.15,y=Math.sin(a)*v*330,g=330+(k*37)%200,rt=((k*97)%900)-450,rx=((k*61)%720)-360;
  e.animate([{opacity:0,transform:'translate(0,0) scale(.3)',easing:'cubic-bezier(.12,.75,.3,1)'},{opacity:1,transform:`translate(${x*.45}px,${y*.6}px) rotate(${rt*.25}deg) rotateX(${rx*.2}deg)`,offset:.09,easing:'cubic-bezier(.2,.7,.4,1)'},{opacity:1,transform:`translate(${x}px,${y}px) rotate(${rt*.5}deg) rotateX(${rx*.6}deg)`,offset:.34,easing:'cubic-bezier(.45,0,.8,.6)'},{opacity:1,transform:`translate(${x*1.08}px,${y+g*.6}px) rotate(${rt*.85}deg) rotateX(${rx}deg)`,offset:.8,easing:'linear'},{opacity:0,transform:`translate(${x*1.1}px,${y+g}px) rotate(${rt}deg) rotateX(${rx*1.3}deg)`}],{duration:2100+(k*31)%700,delay:170+(k%6)*14,fill:'both'}).finished.then(()=>e.remove(),()=>e.remove())})}

/* ---------- a página ----------
   Ao abrir, a foto sai primeiro (é rápida e já mostra a arte inteira) e em seguida o vídeo, com o troféu girando na
   tela enquanto ele é feito. O arquivo tem que estar pronto antes do toque: o iPhone só abre o menu de compartilhar dentro do toque. */
const S0={D:null,modo:'video',foto:null,video:null,uf:'',uv:'',ef:false,ev:false,pc:0,tok:0,faz:'',som:false,fim:null,vig:0,ed:false,esp:0},$s=q=>sb.querySelector(q);
const SVGS=d=>`<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 9.6h2.9l4.2-3.7c.5-.4 1-.2 1 .5v11.2c0 .7-.5.9-1 .5l-4.2-3.7H4.2c-.7 0-1-.3-1-1v-2.8c0-.7.3-1 1-1Z" fill="currentColor" fill-opacity=".24"/>${d}</svg>`;
const LIG=SVGS('<path d="M15.2 9.2a3.9 3.9 0 0 1 0 5.6M17.9 6.6a7.6 7.6 0 0 1 0 10.8"/>'),DESL=SVGS('<path d="m16 9.8 4.6 4.6m0-4.6L16 14.4"/>');
const TOCAR='<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M8.6 5.5v13c0 .8.8 1.2 1.5.8l9.6-6.4c.6-.4.6-1.3 0-1.7l-9.6-6.5c-.7-.4-1.5 0-1.5.8Z" fill="currentColor"/></svg>';
const pode=f=>{try{return !!(f&&navigator.share&&navigator.canShare&&navigator.canShare({files:[f]}))}catch{return false}};
const aberta=()=>P.key==='comp'&&sh.classList.contains('on')&&!!$s('.st-tela');
const arte=()=>S0.ed?'desatou':S0.D.m,comArte=()=>S0.ed?{...S0.D,a:'desatou',sub:'Troféu de '+S0.D.m+' · Edição Desatou'}:S0.D;
function solta(){S0.tok++;DIZ.length=0;for(const u of [S0.uf,S0.uv])if(u)URL.revokeObjectURL(u);Object.assign(S0,{foto:null,video:null,uf:'',uv:'',ef:false,ev:false,pc:0,faz:''})}
function abrir(D,fim){if(!D)return;if(!S0.D||S0.D.k!==D.k)solta();
 Object.assign(S0,{D,fim:fim||S0.fim||null,modo:temVideo()&&!calm()?'video':'foto',som:false,ed:querEd()});guarda();pagina();
 /* saiu da página, por qualquer caminho: para o que estiver fazendo, solta os arquivos e segue a fila de troféus */
 clearInterval(S0.vig);S0.vig=setInterval(()=>{if(P.key==='comp'&&sh.classList.contains('on'))return;clearInterval(S0.vig);const f=S0.fim;S0.fim=null;solta();S0.D=null;if(f)try{f()}catch(x){console.warn(x)}},350)}
/* a Edição Desatou: quem liberou escolhe, e o app lembra da escolha */
const querEd=()=>{try{return temEd()&&localStorage.getItem('desatou-edicao')==='1'}catch{return false}};
function edicao(v){if(v&&!temEd()){espia();return}try{localStorage.setItem('desatou-edicao',v?'1':'0')}catch{}if(S0.ed===v||!S0.D||!aberta()){mostra();return}hap('sel');
 /* a arte que estava na tela fica por cima e só sai quando a nova estiver escrita */
 const im=$s('.st-im'),fica=S0.uf&&im&&im.complete?im:null;S0.ed=v;solta();pagina();if(fica){fica.hidden=false;fica.className='st-troca';fica.alt='';$s('.st-tela').appendChild(fica);setTimeout(()=>some(fica),2600)}}
const some=(e,ms=320)=>{if(!e||!e.isConnected||e._sai)return;e._sai=true;e.animate([{opacity:1},{opacity:0}],{duration:ms,easing:'ease-out',fill:'forwards'}).finished.then(()=>e.remove(),()=>e.remove())};
/* trancada, mas à mostra: um toque deixa ver como fica */
function espia(){const t=$s('.st-tela'),j=$s('.st-espia');clearTimeout(S0.esp);if(j){some(j,220);return}if(!t)return;hap('leve');
 const n=quantas(),f=EDN-n,e=document.createElement('div');e.className='st-espia';e.setAttribute('role','status');e.innerHTML=`<span class="st-ea" aria-hidden="true"><img src="${EDP}" alt="" draggable="false"></span><strong>Edição Desatou</strong><small>${f===1?'Falta 1 conquista compartilhada':`Faltam ${f} conquistas compartilhadas`} pra ela ser sua.</small>${GRAOS(n,EDN)}`;t.appendChild(e);
 if(!calm()){e.animate([{opacity:0},{opacity:1}],{duration:240,easing:E_OUT});e.querySelector('img').animate([{transform:'translateY(26px) scale(.82) rotate(-6deg)'},{transform:'none'}],{duration:760,easing:POP})}S0.esp=setTimeout(()=>some(e,220),4200)}
function acab(){const ok=temEd(),n=quantas();return `<button type="button" class="st-ac" data-st="ed:0" aria-pressed="${!S0.ed}" aria-label="Troféu de ${S0.D.m}">${MINI(S0.D.m)}</button><button type="button" class="st-ac" data-st="ed:1" aria-pressed="${S0.ed}" aria-label="Edição Desatou${ok?'':', trancada. Compartilhe mais '+conqs(EDN-n)}">${MINI('desatou',!ok)}</button>`}
function pagina(){const D=S0.D;if(!D)return;
 V_page('comp','Compartilhar',`<section class="st" data-m="${arte()}"><div class="st-cena"><div class="st-tela" style="background-image:url(${S0.uf||`/compartilhar/${arte()}.webp`})">
  <img class="st-im" alt="${esc(D.verbo+' Desatou. '+D.tit+'. '+comArte().sub)}" hidden><video class="st-vd" playsinline muted loop hidden aria-label="${esc('Vídeo: '+D.verbo+' Desatou. '+D.tit)}"></video>
  <div class="st-gira" aria-hidden="true" hidden><video class="st-gv" playsinline muted loop autoplay preload="auto" disablepictureinpicture disableremoteplayback></video><canvas class="st-lt" width="${W*2/3}" height="${H*2/3}"></canvas></div>
  <span class="st-bar" aria-hidden="true"><i></i></span><button type="button" class="st-play" data-st="play" aria-label="Tocar o vídeo" hidden>${TOCAR}</button>
  <button type="button" class="st-som" data-st="som" hidden></button></div><div class="st-acs" role="group" aria-label="Acabamento do troféu"></div></div>
  ${temVideo()?`<div class="vq-seg st-seg" role="group" aria-label="Formato"><button type="button" data-st="modo:video">Vídeo</button><button type="button" data-st="modo:foto">Foto</button></div>`:''}
  <p class="cqv-sr" aria-live="polite"></p></section>
  <div class="vbottom st-pe"><p class="st-dica"></p>${B('data-st="vai"','','vbtn p')}</div>`,{reopen:pagina});
 mostra();faz()}
/* enquanto o vídeo é feito, o troféu gira no lugar em que está na foto, com o que vai escrito por cima. É um filme curto já
   pronto (/compartilhar/giro-<metal>.mp4), em repetição: quem toca é o aparelho, então não engasga com a gravação.
   Vem inteiro e toca da memória: o Safari não toca vídeo direto de um endereço que não responde em pedaços */
const GV={},giro=m=>GV[m]||(GV[m]=fetch(`/compartilhar/giro-${m}.mp4`).then(r=>{if(!r.ok)throw new Error('sem giro');return r.blob()}).then(b=>URL.createObjectURL(b)).catch(e=>{delete GV[m];throw e}));
const roda=g=>{g.muted=true;const p=g.play();if(p&&p.catch)p.catch(()=>{})}; // pouca energia: fica a foto parada
function gira(on){const c=$s('.st-gira');if(!c)return;const g=c.querySelector('video'),l=c.querySelector('canvas');if(!on){if(!c.hidden&&!c._sai){c.hidden=true;g.pause()}return}
 const m=arte();if(g.dataset.m!==m){g.dataset.m=m;g.poster=`/compartilhar/${m}.webp`;g.removeAttribute('src');if(!calm())giro(m).then(u=>{if(g.dataset.m===m&&g.isConnected){g.src=u;if(!c.hidden)roda(g)}}).catch(()=>{})}
 if(l._k!==S0.D.k+m){l._k=S0.D.k+m;const A=comArte(),G=prepara(A),x=l.getContext('2d'),k=l._k,pinta=ic=>{if(l._k!==k)return;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,l.width,l.height);x.setTransform(l.width/W,0,0,l.height/H,0,0);letreiro(x,A,G,ic,999)};pinta(null);icone().then(pinta)}
 c.hidden=false;if(g.paused&&g.src)roda(g)}
/* o vídeo pronto já está tocando por baixo: o troféu que girava sai num esfumado */
/* a luz do vídeo que está na tela. Só vale se o troféu girando, que com certeza tem imagem, também sai claro: tem iPhone que
   mostra o vídeo certinho e devolve preto pro canvas. Na dúvida (-1), o vídeo fica */
function mede(vd){try{const g=$s('.st-gv');return g&&g.readyState>1&&luz(g)>=ESCURO?luz(vd):-1}catch{return -1}}
function giraSai(){const c=$s('.st-gira');if(!c||c.hidden||c._sai)return;const fim=()=>{c._sai=false;c.hidden=true;c.querySelector('video').pause()};if(calm()){fim();return}c._sai=true;c.animate([{opacity:1},{opacity:0}],{duration:320,easing:'ease-out'}).finished.then(fim,fim)}
/* põe na tela o que já existe: a foto, o troféu girando ou o vídeo pronto */
function mostra(){if(!aberta())return;const v=S0.modo==='video',f=v?S0.video:S0.foto,er=v?S0.ev:S0.ef,im=$s('.st-im'),vd=$s('.st-vd'),bar=$s('.st-bar'),b=$s('[data-st="vai"]'),sm=$s('.st-som'),pl=$s('.st-play');
 sb.querySelectorAll('.st-seg button').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.st==='modo:'+S0.modo)));
 if(S0.uf){const t=$s('.st-tela'),u=`url("${S0.uf}")`;if(t.style.backgroundImage!==u)t.style.backgroundImage=u;if(im.getAttribute('src')!==S0.uf)im.src=S0.uf}
 const ac=$s('.st-acs'),ah=acab();if(ac._h!==ah){ac._h=ah;ac.innerHTML=ah}
 im.hidden=v&&!er||!S0.foto;gira(v&&!er&&!(f&&vd.dataset.ok===S0.uv));
 bar.hidden=!v||!!er;if(!f)bar.firstElementChild.style.transform=`scaleX(${S0.pc})`;
 sm.hidden=!(v&&f);sm.innerHTML=S0.som?LIG:DESL;sm.setAttribute('aria-pressed',String(S0.som));sm.setAttribute('aria-label',S0.som?'Desligar o som':'Ligar o som');
 /* o vídeo pronto já fica na tela, por baixo do último quadro desenhado: o iPhone não toca sozinho o que não aparece */
 if(v&&f){vd.hidden=false;if(vd.dataset.u!==S0.uv){vd.dataset.u=S0.uv;if(S0.uf)vd.poster=S0.uf;vd.src=S0.uv}vd.muted=!S0.som;if(vd.paused)toca()}else{vd.pause();vd.hidden=true;pl.hidden=true}
 const env=!f||pode(f);b.disabled=!f&&!er;b.classList.toggle('st-faz',!f&&!er);b.style.setProperty('--pc',(v&&!f?S0.pc:0).toFixed(3));
 b.innerHTML=er?VI('repeat',20)+'Tentar de novo':!f?`<span>${v?'Fazendo seu vídeo':'Preparando a foto'}</span>${v?`<em>${Math.round(S0.pc*100)}%</em>`:''}`:VI(env?'share':'baixa',21)+(env?'Compartilhar':v?'Baixar o vídeo':'Baixar a foto')+(vale(S0.D)?`<em class="st-mais">+${vale(S0.D)} pontos</em>`:'');
 const di=$s('.st-dica');di.textContent=er?(navigator.onLine===false?'Sem internet agora.':!v?'Não deu pra montar a foto agora.':er==='rede'?'O vídeo não chegou agora. A foto já vai.':'O vídeo não rolou neste aparelho. A foto vai.'):env?'Depois, toque em Instagram e escolha Story.':'Depois é só postar no seu story.';
 if(v&&er==='aparelho'&&DIZ.length&&dona()){const c=document.createElement('small');c.className='st-cod';c.textContent='Só você vê: '+DIZ.slice(-5).join(' · ');di.append(c)}}
function toca(){const vd=$s('.st-vd'),pl=$s('.st-play');if(!vd||!S0.video)return;const vai=()=>{if(!vd.isConnected||S0.modo!=='video')return;let k=0,es=0;const u=S0.uv,prox=()=>{let foi=false;const uma=()=>{if(!foi){foi=true;pinta()}};if(vd.requestVideoFrameCallback){vd.requestVideoFrameCallback(uma);setTimeout(uma,600)}else setTimeout(uma,90)},pinta=()=>{if(!vd.isConnected||S0.modo!=='video'||S0.uv!==u||vd.dataset.ok===u)return;
   /* só troca quando o vídeo está mesmo na tela, com imagem. Preto não aparece pra ninguém */
   const l=mede(vd);if(l<ESCURO){if(l>=0)es++;if(++k<(es?24:8)){prox();return}}
   if(es>k/2){console.warn('compartilhar: o vídeo pronto veio preto');DIZ.push(`${PINTA[JEITO.p]}/${GRAVA[JEITO.g]} pronto preto`);vd.pause();URL.revokeObjectURL(u);S0.uv='';S0.video=null;S0.pc=0;if(JEITO.g<GRAVA.length-1)JEITO.g++;else S0.ev='aparelho';mostra();if(!S0.ev)faz();return}
   vd.dataset.ok=u;giraSai()};pl.hidden=true;anda();if(vd.dataset.ok===u)giraSai();else prox()};
 let p;try{p=vd.play()}catch{}if(p&&p.then)p.then(vai,()=>{if(vd.isConnected&&S0.modo==='video'){pl.hidden=false;vd.dataset.ok=S0.uv;giraSai()}});else vai()} // pouca energia: o iPhone só toca com um toque
function anda(){const vd=$s('.st-vd'),i=$s('.st-bar i');if(!vd||!i||vd.hidden||vd.paused||S0.modo!=='video')return;i.style.transform=`scaleX(${vd.duration?vd.currentTime/vd.duration:0})`;requestAnimationFrame(anda)}
function progresso(p){S0.pc=p;if(S0.modo!=='video')return;const i=$s('.st-bar i'),b=$s('[data-st="vai"]'),e=b&&b.querySelector('em');if(i)i.style.transform=`scaleX(${p})`;if(e)e.textContent=Math.round(p*100)+'%';if(b)b.style.setProperty('--pc',p.toFixed(3))}
function pronto(m){mostra();if(m==='foto')some($s('.st-troca'));if(S0.modo!==m)return;const l=$s('.st .cqv-sr'),b=$s('[data-st="vai"]');if(l)l.textContent=m==='foto'?'Foto pronta.':'Vídeo pronto.';if(m==='video')hap('sel');if(b&&!calm())b.animate([{transform:'scale(.985)'},{transform:'none'}],{duration:260,easing:E_OUT})}
async function faz(){const D=S0.D;if(!D||S0.faz)return;const tok=++S0.tok,segue=()=>tok===S0.tok&&aberta();
 try{S0.faz='foto';if(!S0.foto){S0.ef=false;mostra();try{const f=await fazFoto(comArte());if(!segue())return;S0.foto=f;S0.uf=URL.createObjectURL(f);pronto('foto')}catch(e){if(!segue())return;console.warn('compartilhar: foto',e&&e.message||e);S0.ef=true;mostra()}}
  if(S0.modo==='video'&&!S0.video){S0.faz='video';S0.ev=false;S0.pc=0;mostra();let ant=0;
   try{const f=await fazVideo(comArte(),p=>{if(!segue())return;const t=performance.now();if(t-ant>70||p>=1){ant=t;progresso(p)}else S0.pc=p},segue);if(!segue())return;S0.video=f;S0.uv=URL.createObjectURL(f);S0.pc=1;pronto('video')}
   catch(e){if(e===SAIU||!segue())return;console.warn('compartilhar: vídeo',e&&e.message||e);S0.ev=e&&e.rede?'rede':'aparelho';mostra()}}}
 finally{if(tok===S0.tok){S0.faz='';if(aberta()&&S0.modo==='video'&&!S0.video&&!S0.ev)faz()}}}
function salva(f,u){const a=document.createElement('a');a.href=u;a.download=f.name;document.body.appendChild(a);a.click();a.remove()}
/* Mandou ou desistiu? O menu do celular responde quando a pessoa termina, mas quando ela vai parar no Instagram a
   resposta às vezes não vem, ou vem como desistência. Então sair do app com o menu aberto também conta como mandar.
   Fechou o menu sem sair daqui: não conta nada. */
function rastro(){let saiu=document.hidden,volta,sai;const t0=Date.now(),pv=new Promise(r=>volta=r),ps=new Promise(r=>sai=r),ouve=()=>{if(Date.now()-t0>9e5)return;if(document.hidden){saiu=true;sai(true)}else if(saiu)setTimeout(volta,700)};document.addEventListener('visibilitychange',ouve);
 return {volta:pv,saiu:ms=>saiu?Promise.resolve(true):Promise.race([ps,new Promise(r=>setTimeout(()=>r(false),ms))]),fim:()=>document.removeEventListener('visibilitychange',ouve)}}
function mandou(D){const G=conta(D);if(G)festa(G);else{hap('ok');mostra()}}
async function vai(){const v=S0.modo==='video',D=S0.D,f=v?S0.video:S0.foto,u=v?S0.uv:S0.uf;if(v?S0.ev:S0.ef){if(v){S0.ev=false;DIZ.length=0;JEITO.g=0}else S0.ef=false;mostra();faz();return}if(!f)return;hap('leve');
 if(!pode(f)){salva(f,u);mandou(D);return}
 const R=rastro();let erro=null;try{await Promise.race([navigator.share({files:[f]}),R.volta])}catch(x){erro=x||{}}
 const nm=erro&&erro.name;if(nm==='AbortError'&&await R.saiu(900)){if(document.hidden)await R.volta;erro=null}R.fim();
 if(!erro){mandou(D);return}if(nm==='AbortError')return;
 if(nm==='NotAllowedError'){toast('Toque em Compartilhar de novo.');return}if(nm==='InvalidStateError'){toast('Feche o menu de compartilhar e tente de novo.');return}
 salva(f,u);mandou(D)}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-st]');if(!t||!sb.contains(t))return;e.preventDefault();e.stopImmediatePropagation();const [k,a]=t.dataset.st.split(':');
 if(k==='vai')vai();
 else if(k==='modo'){if(a===S0.modo)return;S0.modo=a;hap('sel');mostra();faz()}
 else if(k==='som'){S0.som=!S0.som;const v=$s('.st-vd');v.muted=!S0.som;if(S0.som)try{v.currentTime=0}catch{}hap('sel');mostra()}
 else if(k==='ed')edicao(a==='1');
 else if(k==='play')toca()},true);
/* a linha da Edição Desatou em Conquistas › Extras › Desbloqueios */
const linha=()=>{const n=quantas(),ok=n>=EDN;return `<div class="vrow vq-lib${ok?'':' lk'}">${MINI('desatou')}<span class="info"><strong>Edição Desatou</strong><small>${ok?'Escolha na hora de compartilhar':`Compartilhe ${conqs(EDN)}${n?` · ${n} de ${EDN}`:''}`}</small></span>${ok?`<span class="vq-okic" role="img" aria-label="Liberada">${VI('check',18)}</span>`:`<span class="vq-lkic">${VI('lock',20)}</span>`}</div>`};
window.STORY={abrir,dados,temVideo,vale,linha,video:{cfgs,cfgDe,gravou,luz,img,SAIU}};
if(window.GWdev)window.GWdev.story={dados,abrir,mostra,filme,S:S0,FR,letreiro,prepara,fazFoto,fazVideo,JEITO,luz,nivel:()=>cqEval(),perto:()=>cqNext(cqEval()),esp,quantas,conta,festa,edicao};
})();
