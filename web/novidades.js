/* ================= DESATOU · Novidades: o aviso das atualizações grandes =================
   Quando sai uma leva grande, o app JÁ ABRE no vídeo de apresentação (vertical, tela cheia, até 30 segundos) e,
   depois dele, vem a lista do que mudou, com um atalho pra cada coisa.
    - A decisão sai na abertura: a camada roxa de lançamento só sai quando já se sabe se tem leva pra ver. Tem: o
      vídeo entra no lugar do "d" (o próprio vídeo começa por ele) e o Início fica escondido até a pessoa fechar.
      Não tem: abertura normal. O vídeo nunca aparece por cima do Início já aberto: se a internet não respondeu a
      tempo, fica pra próxima vez que o app abrir.
    - O vídeo começa sozinho e sem som (o iPhone só deixa tocar sozinho assim). Por cima dele, pequenos: o som e o
      "Pular". Tocar no vídeo pausa. Com a trava do Face ID por cima, espera destrancar pra começar. Saiu do app e
      voltou, continua de onde parou. No modo de pouca energia o iPhone recusa qualquer vídeo que toca sozinho: aí o app
      mesmo abre o arquivo e desenha os quadros (cinema, aqui embaixo), então o vídeo roda igual, sem botão de tocar.
    - Acabou ou pulou, vem a lista. Leva sem vídeo vai direto pra lista. Com "reduzir movimento" ligado, também vai
      direto pra lista, e o vídeo fica num botão.
    - Um vídeo por abertura, sempre o da leva mais nova. Se tem leva anterior que a pessoa não viu, ela entra no fim da
      lista, em "Você ainda não viu", com o vídeo dela num botão.
    - Aparece uma vez por leva, e só pra quem fez o primeiro acesso antes dela (perfil.at < leva.desde): quem
      chega depois já encontra tudo pronto.
    - O que já foi visto fica nas configurações (settings.novidades.visto, que o cofre tranca). Uma leva vista
      sem vídeo aparece de novo, uma vez, quando o vídeo chega. "confere" numa leva faz a conta principal (só ela)
      ver de novo uma vez, pra conferir uma troca no celular.
    - Meu perfil › Novidades mostra as levas de novo, com os atalhos e o vídeo.
    - pra:'dona' deixa a leva só pra conta principal (pra conferir no celular antes de mandar pro mundo);
      pra:'todos' manda pra todo mundo. Item com "se" só aparece pra quem tem aquilo (o Raio-X, se a
      trava dele estiver fechada, some da lista).
   O vídeo fica em public/novidades/ (H.264, 1080x2340, até 30 s, até uns 10 MB; o que importa fica nos
   1080x1920 do meio, porque telas mais curtas cortam em cima e embaixo; trocou o vídeo, troca o nome do arquivo) e passa pelo servidor com
   "Range" (o Safari pede vídeo em pedaços), como o dos monstros. A capa (primeiro quadro, .webp) evita o preto.
   Nos testes (127.0.0.1), o aviso só abre sozinho com localStorage 'desatou-novidades-teste' = '1'. */
(function(){
const V=window.VIO;if(!V||typeof S==='undefined')return;
const {VI,B,head,row,panel,PG,V_page,hap,calm,E_OUT}=V;

if(!PG.conquistas)PG.conquistas=()=>conqSheet();
/* atalhos que não são página do Violeta: as abas e o tour (web/tour.js) */
for(const [k,t] of [['irInicio','inicio'],['irSonhos','sonhos'],['irDividas','dividas']])if(!PG[k])PG[k]=()=>V.irAba(t);
if(!PG.irTour)PG.irTour=()=>{if(window.TOUR)TOUR.abre()};
const LEVAS=[ // da mais nova pra mais antiga
 {id:'2026-12-recap',mes:'Dezembro de 2026',titulo:'Assinaturas, o recap do mês e o filme do seu ano',pra:'todos',desde:Date.UTC(2026,11,30,4,30),
  video:'/novidades/2026-12-recap.mp4',
  capa:'/novidades/2026-12-recap.webp',
  itens:[
   {k:'gerar',ic:'sparkle',cor:'var(--v-act)',n:'Gere o seu recap',t:'Manda os 12 extratos do ano e o app monta o seu filme, com som.'},
   {k:'recaps',ic:'chart',cor:'#ffd27a',n:'Recaps',t:'Todo mês, pra onde foi o dinheiro e o que dá pra melhorar.'},
   {k:'assinaturas',ic:'repeat',cor:'#ffc6ea',n:'Assinaturas',t:'Quanto cada uma custa em um ano. Toca numa e vê se vale a pena.'},
   {k:'extrato',ic:'doc',cor:'var(--v-mint)',n:'Extrato antigo',t:'Até 2 anos em arquivo, vários de uma vez.'}]},
 {id:'2026-12-casa',mes:'Dezembro de 2026',titulo:'O Início novo, a aba Sonhos e o tour pelo app',pra:'todos',desde:Date.UTC(2026,11,29,13,45),
  video:'/novidades/2026-12-casa.mp4',
  capa:'/novidades/2026-12-casa.webp',
  itens:[
   {k:'irTour',ic:'help',cor:'var(--v-act)',n:'Tour pelo app',t:'Cinco toques, um minuto. Depois ele fica em Meu perfil.',se:()=>!!(window.TOUR&&TOUR.ligado())},
   {k:'irInicio',ic:'home',cor:'#ffd27a',n:'Início',t:'Cabe numa tela só: quanto você tem, quanto dá pra gastar hoje e um próximo passo.'},
   {k:'irSonhos',ic:'sonhos',cor:'#ffc6ea',n:'Sonhos',t:'Seu sonho com a foto, quanto falta e o caminho até ele.'},
   {k:'irDividas',ic:'gauge',cor:'var(--v-mint)',n:'Score',t:'Saiu do menu e agora fica na aba Dívidas.'}]},
 {id:'2026-12-compartilhar',mes:'Dezembro de 2026',titulo:'Compartilhar conquistas e o Seu perfil novo',pra:'todos',desde:Date.UTC(2026,11,29,3),
  video:'/novidades/2026-12-compartilhar.mp4',
  capa:'/novidades/2026-12-compartilhar.webp',
  itens:[
   {k:'conquistas',ic:'share',cor:'#ffce86',n:'Compartilhar conquista',t:'Sua conquista vira vídeo ou foto pro story. Abre um troféu que você já ganhou e toca em Compartilhar.'},
   {k:'conquistas',ic:'trophy',cor:'#ffc6ea',n:'Pontos de novo',t:'Cada conquista compartilhada vale os pontos dela mais uma vez. Com 3, abre a Edição Desatou.'},
   {k:'plano',ic:'chart',cor:'var(--v-mint)',n:'Seu perfil',t:'Agora em três abas: Hoje, Raio-X e Roteiro.'}]},
 {id:'2026-12-cuidado',mes:'Dezembro de 2026',titulo:'Meu cuidado, pra quem quer mudar um hábito',pra:'todos',desde:Date.UTC(2026,11,27,6),
  video:'/novidades/2026-12-cuidado.mp4',
  capa:'/novidades/2026-12-cuidado.webp',
  itens:[
   {k:'cuidado',ic:'heart',cor:'#ffb3c7',n:'Meu cuidado',t:'Tem um hábito que leva o seu dinheiro? Me conta, no seu tempo e sem bronca. Fica só no seu celular.'},
   {k:'cdAjuda',ic:'fone',cor:'var(--v-mint)',n:'Ajuda de graça',t:'Gente que entende disso, por telefone ou perto de você.'},
   {k:'cdFreio',ic:'shield',cor:'#9eafff',n:'Freio no Pix',t:'Baixar o limite no app do seu banco vale na hora.'}]},
 {id:'2026-12',mes:'Dezembro de 2026',titulo:'Família, negociação com noção, Raio-X e parcelas',pra:'todos',desde:Date.UTC(2026,11,26,3),
  video:'/novidades/2026-12-tela.mp4',
  capa:'/novidades/2026-12-tela.webp',confere:'tela',
  itens:[
   {k:'familia',ic:'home',cor:'#ffd27a',n:'Família',t:'Dividam as contas da casa e vejam quem passa quanto pra quem no fim do mês. O resto continua de cada um.'},
   {k:'negociar',ic:'chat',cor:'#8ec9ff',n:'Negociar',t:'Quanto oferecer pra cada dívida, em degraus que cabem no seu mês, e a mensagem pronta pra mandar.'},
   {k:'raiox',ic:'gauge',cor:'var(--v-mint)',n:'Raio-X',t:'A nota do seu dinheiro em quatro frentes e o próximo passo. Fica em Seu perfil e roteiro.',se:()=>raioX()},
   {k:'parcelas',ic:'card',cor:'#ffb3c7',n:'Parcelas no cartão',t:'O app acha sozinho as compras parceladas e põe no roteiro e na agenda.'}]}
];

const TESTE=location.hostname==='127.0.0.1'||location.hostname==='localhost';
const dona=()=>{try{return typeof GW!=='undefined'&&!!GW&&!!GW.role&&GW.role()==='owner'}catch(e){return false}};
const raioX=()=>{try{return !!(window.RXT&&RXT.ligado())}catch(e){return false}};
const pode=L=>L.pra==='todos'||(L.pra==='dona'&&dona());
const itensDe=L=>L.itens.filter(i=>!i.se||i.se());
const levas=()=>LEVAS.filter(L=>pode(L)&&itensDe(L).length);
const chave=L=>L.id+(L.video?':v':'');
const vistos=()=>{try{const n=sett().novidades;return n&&Array.isArray(n.visto)?n.visto.map(String):[]}catch(e){return []}};
const chaves=L=>L.confere&&dona()?[chave(L),chave(L)+':'+L.confere]:[chave(L)];
const visto=L=>{const v=vistos();return chaves(L).every(k=>v.includes(k))};
const antes=L=>{const p=sett().perfil;return !!p&&!(+p.at>=L.desde)}; // perfil sem data é de antes das datas
let salvando=false,devendo=null; // abriu pelo que o aparelho lembrava, antes do servidor responder: marca quando der
async function marca(ls){if(!S.settingsFresh){if(!devendo)devendo=setInterval(()=>{if(S.settingsFresh){clearInterval(devendo);devendo=null;marca(ls)}},500);return}
 if(salvando)return;const v=vistos(),novo=ls.flatMap(chaves).filter(k=>!v.includes(k));if(!novo.length)return;
 salvando=true;try{await saveSettings({novidades:{visto:[...v,...novo].slice(-40)}})}catch(e){console.warn('novidades',e)}finally{salvando=false}}

/* ---------- desenhos que faltam no jogo de ícones ---------- */
const SVG=(d,f)=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="${f?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const FALA='<path d="M4.2 9.4h2.9l4.4-3.8v12.8l-4.4-3.8H4.2a.9.9 0 0 1-.9-.9V10.3a.9.9 0 0 1 .9-.9Z" fill="currentColor" fill-opacity=".22"/>';
const SOM_ON=SVG(FALA+'<path d="M15.2 9.2a3.9 3.9 0 0 1 0 5.6M17.9 6.6a7.6 7.6 0 0 1 0 10.8"/>');
const SOM_OFF=SVG(FALA+'<path d="m15.6 9.6 4.8 4.8m0-4.8-4.8 4.8"/>');
const PLAY=SVG('<path d="M8.2 5.6v12.8a.8.8 0 0 0 1.2.7l10.3-6.4a.8.8 0 0 0 0-1.4L9.4 4.9a.8.8 0 0 0-1.2.7Z"/>',true);

/* ---------- o aviso ---------- */
const NV={on:false,el:null,L:null,outras:[],fase:'',raf:0,som:false,prev:null,quer:false,vez:0};
const $n=s=>NV.el.querySelector(s);
function el(){if(NV.el)return NV.el;const r=document.createElement('div');r.id='nvv';r.className='nvv';r.hidden=true;
 r.setAttribute('role','dialog');r.setAttribute('aria-modal','true');r.setAttribute('aria-labelledby','nvvT');r.tabIndex=-1;
 r.innerHTML=`<div class="nvv-top"><button type="button" class="vr" data-nvv="x" aria-label="Fechar">${VI('close',22)}</button><span class="nvv-lb">Novidades</span><span class="nvv-vao" aria-hidden="true"></span></div>
<div class="nvv-filme" hidden><div class="nvv-quadro"><video class="nvv-v" playsinline webkit-playsinline muted preload="auto" disablepictureinpicture disableremoteplayback aria-label="Vídeo das novidades"></video><canvas class="nvv-v nvv-c" aria-hidden="true" hidden></canvas><span class="nvv-prog" aria-hidden="true"><i></i></span><button type="button" class="nvv-play" data-nvv="play" aria-label="Tocar o vídeo" hidden>${PLAY}</button><div class="nvv-cima"><button type="button" class="nvv-mini nvv-som" data-nvv="som" aria-label="Ligar o som" aria-pressed="false">${SOM_OFF}</button><button type="button" class="nvv-mini nvv-pula" data-nvv="pula">Pular</button></div></div></div>
<div class="nvv-lista" hidden><div class="nvv-rola"><span class="nvv-mes"></span><h1 id="nvvT">Tem coisa nova</h1><div class="nvv-itens"></div><p class="nvv-dona" hidden></p></div><div class="nvv-acts">${B('data-nvv="video"',PLAY+'<span>Ver o vídeo</span>','vbtn s nvv-vervideo')}${B('data-nvv="ok"','Bora','vbtn p')}</div></div>`;
 document.body.appendChild(r);
 r.addEventListener('click',e=>{const a=e.target.closest('[data-nvv-abre]');if(a){e.preventDefault();e.stopPropagation();const k=a.dataset.nvvAbre;hap('sel');fecha(()=>{const f=PG[k];if(typeof f==='function')f()});return}
  const o=e.target.closest('[data-nvv-outra]');if(o){e.preventDefault();e.stopPropagation();const L=NV.outras.find(x=>x.id===o.dataset.nvvOutra);if(L){hap('sel');NV.outras=NV.outras.filter(x=>x!==L);NV.L=L;monta(L);filme()}return}
  const b=e.target.closest('[data-nvv]');if(b){e.preventDefault();e.stopPropagation();acao(b.dataset.nvv);return}
  if(e.target.closest('.nvv-quadro')){e.preventDefault();pausa()}});
 r.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const f=[...r.querySelectorAll('button')].filter(b=>b.offsetParent!==null&&getComputedStyle(b).visibility!=='hidden');if(!f.length)return;const i=f.indexOf(document.activeElement);
  if(i<0){e.preventDefault();(e.shiftKey?f[f.length-1]:f[0]).focus()}else if(e.shiftKey&&i===0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}});
 const v=r.querySelector('.nvv-v');
 v.addEventListener('ended',()=>{if(NV.on&&NV.fase==='filme')lista(true)});
 v.addEventListener('error',()=>{if(NV.on&&NV.fase==='filme')lista(true)}); // sem o arquivo, vai pra lista
 v.addEventListener('playing',()=>{$n('.nvv-play').hidden=true;cineFim();giro()});
 v.addEventListener('pause',()=>{if(NV.on&&NV.fase==='filme'&&!CINE&&!v.ended&&!document.hidden)$n('.nvv-play').hidden=false});
 return NV.el=r}

function monta(L){$n('.nvv-mes').textContent=L.mes;
 $n('.nvv-itens').innerHTML=panel(itensDe(L).map(i=>row(`data-nvv-abre="${i.k}"`,i.ic,esc(i.n),esc(i.t),'',i.cor)).join(''))+(NV.outras.length?head('Você ainda não viu')+NV.outras.map(x=>`<div class="vcard nvcard"><p>${esc(x.titulo)}.</p>${B(`data-nvv-outra="${esc(x.id)}"`,PLAY+'Ver o vídeo','vbtn s')}</div>`).join(''):'');
 const d=$n('.nvv-dona'),so=L.pra==='dona';d.hidden=!so;d.textContent=so?'Só você vê este aviso por enquanto.'+(L.video?'':' O vídeo entra aqui quando ficar pronto.'):'';
 $n('.nvv-vervideo').hidden=!L.video;$n('.nvv-vervideo span').textContent='Ver o vídeo'}
function fase(f){NV.fase=f;NV.el.dataset.fase=f;$n('.nvv-filme').hidden=f!=='filme';$n('.nvv-lista').hidden=f!=='lista';
 $n('.nvv-top').hidden=f!=='lista'}
function somUi(){const s=$n('.nvv-som');s.innerHTML=NV.som?SOM_ON:SOM_OFF;s.setAttribute('aria-pressed',NV.som?'true':'false');s.setAttribute('aria-label',NV.som?'Desligar o som':'Ligar o som')}
function prog(x){$n('.nvv-prog i').style.transform='scaleX('+Math.max(0,Math.min(1,x)).toFixed(4)+')'}
function giro(){cancelAnimationFrame(NV.raf);const v=$n('.nvv-v');
 const f=()=>{if(!NV.on||NV.fase!=='filme')return;prog(v.duration>0?v.currentTime/v.duration:0);if(!v.paused&&!v.ended)NV.raf=requestAnimationFrame(f)};NV.raf=requestAnimationFrame(f)}
/* ---------- cinema: o vídeo sem o tocador do sistema ----------
   Lê o MP4 (o nosso: H.264, "+faststart", sem fragmentos), decodifica com WebCodecs (iPhone desde o iOS 16.4) e desenha num
   canvas, sem som. Só entra quando o sistema recusa o "tocar sozinho". O relógio espera se faltar quadro (internet lenta).
   Se não der, quem chamou recebe "nao" e mostra o botão de tocar. */
function mp4(u,n){const d=new DataView(u.buffer,u.byteOffset,n),I=a=>d.getUint32(a),nome=a=>String.fromCharCode(u[a],u[a+1],u[a+2],u[a+3]);
 const cx=(a,b)=>{const o=[];while(a+8<=b){let s=I(a),h=8;if(s===1){s=I(a+8)*4294967296+I(a+12);h=16}if(s<h)s=b-a;o.push({t:nome(a+4),a:a+h,b:a+s});a+=s}return o},acha=(c,...ns)=>{for(const x of ns){c=c&&cx(c.a,c.b).find(y=>y.t===x)}return c};
 const mv=cx(0,n).find(x=>x.t==='moov');if(!mv||mv.b>n)return null; // ainda não chegou inteiro
 for(const tk of cx(mv.a,mv.b).filter(x=>x.t==='trak')){const md=acha(tk,'mdia'),hd=acha(md,'hdlr');if(!hd||nome(hd.a+8)!=='vide')continue;
  const mh=acha(md,'mdhd'),st=acha(md,'minf','stbl'),v1=u[mh.a]===1,ts=I(mh.a+(v1?20:12)),dm=v1?I(mh.a+24)*4294967296+I(mh.a+28):I(mh.a+16),b=k=>acha(st,k);
  const av=cx(b('stsd').a+8,b('stsd').b)[0];if(!av||(av.t!=='avc1'&&av.t!=='avc3'))return 'nao';const cc=cx(av.a+78,av.b).find(x=>x.t==='avcC');if(!cc)return 'nao';
  let ini=0;const el=acha(tk,'edts','elst');if(el){const e1=u[el.a]===1,q=I(el.a+4);for(let i=0;i<q;i++){const p=el.a+8+i*(e1?20:12),m=e1?d.getInt32(p+8)*4294967296+I(p+12):d.getInt32(p+4);if(m>=0){ini=m;break}}}
  const z=b('stsz'),fixo=I(z.a+4),tot=I(z.a+8),am=[];for(let i=0;i<tot;i++)am.push({s:fixo||I(z.a+12+4*i),k:false});
  const co=b('stco')||b('co64'),c8=co.t==='co64',sc=b('stsc'),ns=I(sc.a+4),nc=I(co.a+4);for(let c=0,e=0,i=0;c<nc;c++){while(e+1<ns&&I(sc.a+8+12*(e+1))<=c+1)e++;let o=c8?I(co.a+8+8*c)*4294967296+I(co.a+12+8*c):I(co.a+8+4*c);for(let k=I(sc.a+12+12*e);k>0&&i<tot;k--,i++){am[i].o=o;o+=am[i].s}}
  const tt=b('stts');let t=0,i=0;for(let e=0,q=I(tt.a+4);e<q;e++){const c=I(tt.a+8+8*e),x=I(tt.a+12+8*e);for(let k=0;k<c&&i<tot;k++,i++){am[i].p=t;t+=x}}
  const ct=b('ctts');if(ct){i=0;for(let e=0,q=I(ct.a+4);e<q;e++){const c=I(ct.a+8+8*e),x=d.getInt32(ct.a+12+8*e);for(let k=0;k<c&&i<tot;k++,i++)am[i].p+=x}}
  const ss=b('stss');if(ss)for(let e=0,q=I(ss.a+4);e<q;e++){const x=am[I(ss.a+8+4*e)-1];if(x)x.k=true}else am.forEach(x=>{x.k=true});
  for(const x of am)x.p=Math.round((x.p-ini)/ts*1e6);
  const hx=x=>u[x].toString(16).padStart(2,'0');return {codec:av.t+'.'+hx(cc.a+1)+hx(cc.a+2)+hx(cc.a+3),desc:u.slice(cc.a,cc.b),w:d.getUint16(av.a+24),h:d.getUint16(av.a+26),am,dur:dm/ts}}
 return 'nao'}
let CINE=null;
function cineFim(){if(CINE){const c=CINE;CINE=null;c.para()}}
function cinema(url,ini,nao){cineFim();if(typeof VideoDecoder!=='function'||typeof EncodedVideoChunk!=='function'||!window.ReadableStream){nao();return}
 const c=$n('.nvv-c'),x=c.getContext('2d',{alpha:false}),ac=new AbortController(),fila=[];let u=new Uint8Array(0),n=0,M=null,dec=null,prox=0,fechou=false,ativo=true,foi=false,ant=0,raf=0,ult=-1e12;
 const eu=CINE={t:ini||0,para(){ativo=false;cancelAnimationFrame(raf);clearTimeout(cao);ac.abort();for(const f of fila.splice(0))f.close();try{if(dec&&dec.state!=='closed')dec.close()}catch(e){}c.hidden=true}};
 const desiste=e=>{if(!ativo)return;if(e)console.warn('novidades: cinema',e&&e.name||e);if(CINE===eu)CINE=null;eu.para();nao(eu.t)},cao=setTimeout(()=>{if(!foi)desiste('demorou')},9000);
 (async()=>{const r=await fetch(url,{signal:ac.signal});if(!r.ok||!r.body)throw new Error('sem arquivo');u=new Uint8Array(+r.headers.get('content-length')||4e6);const le=r.body.getReader();
  for(;;){const {done,value}=await le.read();if(!ativo)return;if(done)break;if(n+value.length>u.length){const m=new Uint8Array(Math.max(u.length*2,n+value.length));m.set(u.subarray(0,n));u=m}u.set(value,n);n+=value.length;
   if(!M){const m=mp4(u,n);if(m==='nao')throw new Error('formato');if(m)await abre2(m)}}
  if(!M)throw new Error('formato')})().catch(e=>{if(e&&e.name==='AbortError')return;desiste(e)});
 async function abre2(m){const cfg={codec:m.codec,description:m.desc,codedWidth:m.w,codedHeight:m.h,optimizeForLatency:false};const ok=await VideoDecoder.isConfigSupported(cfg);if(!ativo)return;if(!ok.supported)throw new Error('sem decodificador');
  dec=new VideoDecoder({output:f=>{if(!ativo||f.timestamp<=ult){f.close();return}fila.push(f);fila.sort((a,b)=>a.timestamp-b.timestamp)},error:desiste});dec.configure(cfg);M=m;c.width=m.w;c.height=m.h;
  if(eu.t>.05){let k=0;m.am.forEach((a,i)=>{if(a.k&&a.p<=eu.t*1e6)k=i});prox=k}}
 const quadro=ag=>{if(!ativo)return;raf=requestAnimationFrame(quadro);const dt=ant?Math.min(.1,(ag-ant)/1000):0;ant=ag;if(!M)return;
  while(prox<M.am.length&&dec.decodeQueueSize<6&&fila.length<6){const a=M.am[prox];if(a.o+a.s>n)break;dec.decode(new EncodedVideoChunk({type:a.k?'key':'delta',timestamp:a.p,data:u.subarray(a.o,a.o+a.s)}));prox++}
  if(prox===M.am.length&&!fechou){fechou=1;dec.flush().then(()=>{fechou=2},()=>{})}
  if(fila.length<3&&fechou!==2)return; // faltou quadro: o relógio espera (e a folga de 3 deixa os quadros chegarem em ordem)
  if(foi)eu.t+=dt;let f=null;while(fila.length&&(fila[0].timestamp<=eu.t*1e6+4e3||!foi&&!f)){if(f)f.close();f=fila.shift()}
  if(f){ult=f.timestamp;x.drawImage(f,0,0,c.width,c.height);f.close();if(!foi){foi=true;clearTimeout(cao);c.hidden=false;$n('.nvv-play').hidden=true}}
  prog(eu.t/M.dur);if(fechou===2&&!fila.length&&eu.t>=M.dur-.02&&NV.on&&NV.fase==='filme')lista(true)};
 raf=requestAnimationFrame(quadro)}
/* algo por cima (entrar, trava do Face ID, cofre) ou o app fora da tela */
const coberto=()=>document.hidden||[...document.querySelectorAll('.gw-ov')].some(e=>e.style.opacity!=='0');
function toca(){NV.quer=true;clearTimeout(NV.vez);if(!NV.on||NV.fase!=='filme')return;if(coberto()){NV.vez=setTimeout(toca,120);return}
 if(CINE)return;const v=$n('.nvv-v'),pl=$n('.nvv-play');let p;try{p=v.play()}catch(e){pl.hidden=false;return}
 if(p&&p.catch)p.catch(e=>{if(!(NV.on&&NV.fase==='filme'&&v.paused&&!document.hidden))return;const mostra=()=>{if(NV.on&&NV.fase==='filme'&&v.paused)pl.hidden=false};
  if(e&&e.name==='NotAllowedError'&&v.muted&&NV.L&&NV.L.video)cinema(NV.L.video,v.currentTime,t=>{if(t>.1)try{v.currentTime=t}catch(x){}mostra()});else mostra()})}
function pausa(){if(NV.fase!=='filme')return;const v=$n('.nvv-v');if(CINE){const t=CINE.t;cineFim();NV.quer=false;try{v.currentTime=t}catch(e){}$n('.nvv-play').hidden=false;return}if(v.paused)toca();else{NV.quer=false;v.pause()}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&NV.on&&NV.fase==='filme'&&NV.quer&&$n('.nvv-v').paused)toca()});
function poe(L){const v=$n('.nvv-v');if(v.dataset.src===L.video)return v;v.dataset.src=L.video;if(L.capa)v.poster=L.capa;else v.removeAttribute('poster');v.muted=true;v.src=L.video;return v}
function filme(){cineFim();const L=NV.L;if(!L||!L.video){lista(false);return}
 const v=poe(L);if(v.error){lista(false);return}
 fase('filme');$n('.nvv-play').hidden=true;$n('.nvv-vervideo span').textContent='Ver de novo';
 try{v.currentTime=0}catch(e){}v.muted=!NV.som;somUi();prog(0);
 toca()}
function lista(anim){cineFim();cancelAnimationFrame(NV.raf);clearTimeout(NV.vez);NV.quer=false;try{$n('.nvv-v').pause()}catch(e){}fase('lista');$n('.nvv-rola').scrollTop=0;
 if(anim&&!calm()){const els=[$n('.nvv-mes'),$n('#nvvT'),...NV.el.querySelectorAll('.nvv-itens .vrow'),$n('.nvv-dona'),$n('.nvv-lista .nvv-acts')].filter(x=>x&&!x.hidden).slice(0,9);
  els.forEach((x,j)=>x.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:440,delay:40+j*45,easing:E_OUT,fill:'backwards'}))}}
function abre(L,o={}){if(NV.on||!L)return;const r=el();NV.L=L;NV.on=true;NV.outras=o.auto?levas().filter(x=>x!==L&&x.video&&!visto(x)&&antes(x)):[];monta(L);
 NV.prev=document.activeElement&&document.activeElement!==document.body?document.activeElement:null;
 r.hidden=false;document.documentElement.classList.add('nvvon');if(!coberto())r.focus({preventScroll:true});
 NV.entrou=calm()?Promise.resolve():r.animate([{opacity:0},{opacity:1}],{duration:260,easing:E_OUT}).finished.catch(()=>{});
 if(L.video&&(o.video||!calm()))filme();else lista(true);
 marca(o.auto?levas().filter(x=>x===L||(!visto(x)&&antes(x))):[L])} // abriu, está visto (e as antigas que ninguém viu ficam vistas junto)
function fecha(then){if(!NV.on)return;NV.on=false;if(presa&&!then&&window.CASA)try{CASA.abre(0)}catch(e){} // o app abriu pelo vídeo: agora é a vez do Início entrar
 cineFim();cancelAnimationFrame(NV.raf);clearTimeout(NV.vez);NV.quer=false;const r=NV.el,v=$n('.nvv-v');try{v.pause()}catch(e){}
 let a=null;const fim=()=>{if(a)try{a.cancel()}catch(e){}r.hidden=true;document.documentElement.classList.remove('nvvon');solta();
  try{v.removeAttribute('src');delete v.dataset.src;v.load()}catch(e){}
  const prev=NV.prev;NV.prev=null;NV.L=null;
  if(then){try{then()}catch(x){console.warn('novidades',x)}}else if(prev&&prev.isConnected&&prev.focus)prev.focus({preventScroll:true})};
 if(calm())fim();else{a=r.animate([{opacity:1},{opacity:0}],{duration:200,easing:E_OUT,fill:'forwards'});a.finished.then(fim,fim)}}
function acao(k){const v=$n('.nvv-v');
 if(k==='x'||k==='ok'){if(k==='ok')hap('ok');fecha();return}
 if(k==='pula'){hap('sel');lista(true);return}
 if(k==='video'){hap('sel');filme();return}
 if(k==='play'){toca();return}
 if(k==='som'){NV.som=!NV.som;v.muted=!NV.som;somUi();hap('sel');if(CINE){ // tocou na tela: agora o sistema deixa, e o vídeo de verdade assume de onde o cinema está
   try{v.currentTime=CINE.t}catch(e){}const p=v.play();if(p&&p.catch)p.catch(()=>{});return}
  if(NV.som&&v.paused&&!v.ended&&NV.fase==='filme')toca()}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&NV.on){e.preventDefault();e.stopImmediatePropagation();fecha()}},true);

/* ---------- abrir sozinho: o app já abre no vídeo, sem passar pelo Início ---------- */
const liga=()=>{if(!TESTE)return true;try{return localStorage.getItem('desatou-novidades-teste')==='1'}catch(e){return false}};
const pendente=()=>S.settings?levas().find(L=>!visto(L)&&antes(L))||null:null;
const proxima=()=>S.settingsFresh?pendente():null;
const capa=()=>document.getElementById('launch');
/* a camada roxa fica (ou volta) até a decisão; sem isto ela se apaga sozinha em 6 segundos */
function segura(){const l=capa();if(!l)return;l.style.animation='none';l.style.transition='none';l.style.visibility='';l.classList.remove('off')}
/* com o vídeo por cima, a camada some mas só "desliga" quando ele fecha: troféus e avisos esperam, como na abertura pelo "d" */
let presa=false;
function solta(){if(!presa)return;presa=false;const l=capa();if(l)l.classList.add('off')}
if(typeof launchDone==='function'&&typeof launched!=='undefined'){
 const normal=launchDone;let t0=0;
 launchDone=function(){if(launched)return;
  if(!liga()||!root)return normal();
  if(!S.settings&&!S.settingsFresh){ // ainda não sabe nada desta pessoa: espera um pouco (ou destrancar), no roxo
   if(!t0){t0=Date.now();segura()}
   if(coberto())t0=Date.now();
   if(Date.now()-t0<5000){setTimeout(launchDone,150);return}
   return normal()}
  let L=null;try{L=pendente()}catch(e){console.warn('novidades',e)}
  if(!L)return normal();
  launched=true;presa=true;segura();try{sessionStorage.setItem('ds-aberto','1')}catch(e){}
  abre(L,{auto:true});
  NV.entrou.then(()=>{const l=capa();if(l)l.style.visibility='hidden'})} // só depois do vídeo cobrir tudo;
 /* entrou agora na conta: o roxo volta por baixo da tela de entrar, pra não piscar o Início antes do vídeo */
 try{claude.whenAuthed(()=>{const l=capa();if(!launched&&liga()&&l&&l.classList.contains('off'))segura()})}catch(e){}
 /* enquanto o app carrega, o vídeo já vem vindo */
 const pre=setInterval(()=>{if(launched||NV.on){clearInterval(pre);return}if(!liga())return;let L=null;try{L=pendente()}catch(e){}
  if(L&&L.video&&!calm()){clearInterval(pre);el();poe(L);if(L.capa)new Image().src=L.capa}},100);
}

/* ---------- Meu perfil › Novidades ---------- */
function poeLinha(){const sb=document.getElementById('sheetBody');if(!sb||sb.querySelector('[data-vpage="novidades"]'))return;
 const ls=levas(),sig=sb.querySelector('.vsig');if(!ls.length||!sig)return;
 const nova=ls.some(L=>!visto(L)&&antes(L));
 sig.insertAdjacentHTML('beforebegin',`<div class="vpanel nvlinha">${row('data-vpage="novidades"','sparkle','Novidades','O que mudou na Desatou',nova?'<span class="nvnova">Nova</span>':'','var(--v-act)')}</div>`)}
{const _ms=menuSheet;menuSheet=function(){const r=_ms.apply(this,arguments);try{poeLinha()}catch(x){console.warn('novidades',x)}return r}}
PG.novidades=function(){const ls=levas();
 const h=`<h1 class="ftitle">Novidades</h1><p class="vlead">O que mudou na Desatou, da leva mais nova pra mais antiga.</p>`+(ls.length?ls.map(L=>`${head(esc(L.mes))}<div class="vcard nvcard"><p>${esc(L.titulo)}.</p>${B(`data-nvver="${esc(L.id)}"`,L.video?PLAY+'Ver o vídeo':VI('sparkle',18)+'Ver o aviso','vbtn s')}</div>${panel(itensDe(L).map(i=>row(`data-vpage="${i.k}"`,i.ic,esc(i.n),esc(i.t),'',i.cor)).join(''))}`).join(''):`<div class="vcard nvcard"><p>Ainda não tem novidade por aqui.</p></div>`);
 V_page('novidades','Novidades',h,{reopen:PG.novidades});
 marca(ls)};
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-nvver]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
 const L=LEVAS.find(x=>x.id===b.dataset.nvver);if(L&&pode(L)){hap('sel');abre(L,{video:true})}},true);

if(window.GWdev)window.GWdev.novidades={LEVAS,abre:(id,o)=>abre(LEVAS.find(x=>x.id===id),o||{}),fecha:()=>fecha(),proxima:()=>{const L=proxima();return L?L.id:null},vistos,get on(){return NV.on},get fase(){return NV.fase}};
})();
