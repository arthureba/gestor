/* ================= DESATOU · opinião =================
   "Sua opinião", em três passos curtos: 1) como tá sendo, com as caras do Dito; 2) recomendaria pra um amigo, de 0 a 10,
   com o nó 3D que desata junto com o dedo (no 10, vira o "d"); 3) o que pode melhorar.
   Só sai do aparelho quando a pessoa toca em Mandar, e só o que está na tela, que diz quem vai ler. Sem nome, o servidor
   não guarda de quem é nem a hora. Nada do banco, das dívidas ou da conversa vai junto.
   O app pede uma vez no Início, depois de alguns dias de uso ("Agora não" espera 30 dias; quem respondeu, 60).
   A conta principal lê em Meu perfil › Opiniões (/#opinioes, que é pra onde a notificação leva). */
(function(){const V=window.VIO,GW=window.claude&&claude.web;if(!V||!GW||!GW.api)return;
const {VI,B,R,panel,head,icon,row,V_page,PG,P,hap,calm,setH,E_OUT,POP,firstName}=V;
VI('home');Object.assign(VI.s,{opiniao:'<path d="M2.5 11.32c0-5.37 3.95-8.53 9.5-8.53s9.5 3.16 9.5 8.53c0 5.29-3.95 8.45-9.5 8.45q-1.47 0-2.78-.31l-4.09 1.79q-1.27.53-1.01-.89l.69-3.33Q2.5 14.86 2.5 11.32Z" fill="currentColor" fill-opacity=".24"/><path d="M8.15 12.7q3.85 3.5 7.7 0"/><circle cx="9.1" cy="8.9" r="1.12" stroke="none" fill="currentColor"/><circle cx="14.9" cy="8.9" r="1.12" stroke="none" fill="currentColor"/>'});
const CARA=[['02-escuta','Escolhe a que combina'],['13-acolhimento','Não curti'],['21-de-lado','Meio fraco'],['06-direto','Tá ok'],['01-oi','Curti'],['05-risada','Amei']];
const DIZ=['Nem pensar','Difícil','Difícil','Acho que não','Acho que não','Talvez','Talvez','Acho que sim','Acho que sim','Sim, fácil','Com certeza'];
const TEMA=[['banco','bank','Leitura do banco'],['dividas','knot','Dívidas e roteiro'],['dito','chat','Papo com o Dito'],['agenda','calendar','Agenda e avisos'],['confuso','help','Achei confuso'],['falta','plus','Falta alguma coisa'],['visual','magic','Visual'],['lento','clock','Tá lento'],['erro','info','Deu erro']];
const O={nota:0,rec:null,temas:new Set(),txt:'',com:true,indo:false};
const zera=()=>Object.assign(O,{nota:0,rec:null,temas:new Set(),txt:'',com:true,indo:false});
const an=(el,q,o)=>{if(!el||calm())return null;try{return el.animate(q,o)}catch(x){return null}}; // Safari sem linear(): só não anima
const noPasso=n=>P.key==='opi:'+n&&document.getElementById('sheet').classList.contains('on');
const sb=document.getElementById('sheetBody');
const passos=n=>`<div class="op-prog" role="img" aria-label="Passo ${n} de 3">${[1,2,3].map(i=>`<i class="${i<n?'ok':i===n?'vai':''}"></i>`).join('')}</div>`;
/* o caminho que já acabou sai da pilha: "voltar" não pode cair num passo já mandado */
const limpaPilha=()=>{P.stack=P.stack.filter(e=>!/^opi:/.test(String(e.key||'')))};

/* ---------- 1: a cara ---------- */
/* cada cara chega do seu jeito: a triste desce devagar, a que ri sacode */
const CHEGA=[null,[{transform:'translateY(-16px)',opacity:.2},{transform:'translateY(5px)',opacity:1,offset:.55},{transform:'none'}],
 [{transform:'rotate(11deg) scale(.94)',opacity:.2},{transform:'rotate(-7deg)',opacity:1,offset:.45},{transform:'none'}],
 [{transform:'scale(.93)',opacity:.2},{transform:'none',opacity:1}],
 [{transform:'translateY(18px) scale(.93)',opacity:.2},{transform:'translateY(-9px) scale(1.02)',opacity:1,offset:.5},{transform:'none'}],
 [{transform:'translateY(20px) scale(.9)',opacity:.2},{transform:'translateY(-13px) rotate(-5deg) scale(1.05)',opacity:1,offset:.3},{transform:'translateY(0) rotate(5deg)',offset:.48},{transform:'translateY(-5px) rotate(-3deg)',offset:.64},{transform:'rotate(2deg)',offset:.8},{transform:'none'}]];
function p1(){const n=O.nota,[id,w]=CARA[n];
 V_page('opi:1','Sua opinião',`${passos(1)}<h1 class="vt">O que você tá achando?</h1><p class="vlead">Do app, no geral. Pode falar a real.</p>
 <div class="op-palco"><span class="vface op-cara" aria-hidden="true"><img src="/dito/${id}.webp" alt="" draggable="false"></span><strong class="op-diz${n?'':' q'}" id="opDiz1" aria-live="polite">${w}</strong></div>
 <div class="op-caras${n?' foi':''}" id="opCaras" role="radiogroup" aria-label="O que você tá achando da Desatou" style="--i:${n?n-1:2}"><i class="op-lente" aria-hidden="true"></i>${CARA.slice(1).map(([c,t],i)=>`<button type="button" role="radio" data-opn="${i+1}" aria-checked="${n===i+1}" tabindex="${n===i+1||(!n&&!i)?0:-1}" aria-label="${t}"><img src="/dito/m/${c}.webp" alt="" draggable="false"></button>`).join('')}</div>
 <div class="vbottom">${B('data-opv="2"'+(n?'':' disabled'),'Continuar','vbtn p')}</div>`,{reopen:p1});
 CARA.forEach(([c])=>{new Image().src='/dito/'+c+'.webp'});noCarga();arrasta1()}
function escolhe(n){n=Math.max(1,Math.min(5,n));if(n===O.nota)return;O.nota=n;hap(n===5?'ok':'sel');const g=document.getElementById('opCaras'),d=document.getElementById('opDiz1');if(!g||!d)return;
 g.classList.add('foi');g.style.setProperty('--i',n-1);g.querySelectorAll('[data-opn]').forEach(b=>{const s=+b.dataset.opn===n;b.setAttribute('aria-checked',s);b.tabIndex=s?0:-1});
 const im=sb.querySelector('.op-cara img');if(im){im.src='/dito/'+CARA[n][0]+'.webp';im.getAnimations&&im.getAnimations().forEach(a=>a.cancel());an(im,CHEGA[n],{duration:n===5?760:n===1?700:480,easing:'ease-out'})}
 troca(d,CARA[n][1]);const b=sb.querySelector('[data-opv]');if(b)b.disabled=false}
function troca(el,t){if(el.textContent===t)return;el.classList.remove('q');el.textContent=t;an(el,[{transform:'translateY(9px)',opacity:0},{transform:'none',opacity:1}],{duration:260,easing:E_OUT})}
/* dá pra tocar numa cara ou passar o dedo por cima de todas */
function arrasta1(){const g=document.getElementById('opCaras');if(!g)return;let on=false;const qual=e=>{const r=g.getBoundingClientRect();return Math.floor((e.clientX-r.left)/r.width*5)+1};
 g.addEventListener('pointerdown',e=>{if(e.button)return;on=true;try{g.setPointerCapture(e.pointerId)}catch(x){}escolhe(qual(e))});
 g.addEventListener('pointermove',e=>{if(on)escolhe(qual(e))});for(const k of ['pointerup','pointercancel'])g.addEventListener(k,()=>{on=false});
 g.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true}); // o gesto de voltar pela borda não começa aqui
 g.addEventListener('keydown',e=>{const k={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(!k)return;e.preventDefault();escolhe((O.nota||(k>0?0:6))+k);const b=g.querySelector('[tabindex="0"]');if(b)b.focus()})}

/* ---------- 2: o nó. 101 poses feitas no Blender, uma a cada décimo de nota ----------
   Chegam da mais espaçada pra mais fina, então já desata com poucas. Sem internet fica a nota, sem o desenho. */
const NN=101,NL=600,NO={f:new Array(NN),ord:null,n:0,cv:null};
function noCarga(){if(NO.ord)return;const vis=new Set(),ord=NO.ord=[];for(const p of [20,10,5,2,1])for(let i=0;i<NN;i+=p)if(!vis.has(i)){vis.add(i);ord.push(i)}
 let at=0,vivos=0;const mais=()=>{while(vivos<6&&at<ord.length){const i=ord[at++],im=new Image();vivos++;
  const fim=bom=>{vivos--;if(bom){NO.f[i]=im;NO.n++;if(NO.cv)noPinta(O.v)}if(at>=ord.length&&!vivos&&!NO.n)NO.ord=null;mais()};
  im.onload=()=>(im.decode?im.decode():Promise.resolve()).then(()=>fim(true),()=>fim(true));im.onerror=()=>fim(false);im.src=`/opiniao/no/${String(i).padStart(3,'0')}.webp`}};mais()}
function noPinta(v){const cv=NO.cv;if(!cv)return;const a=Math.round(Math.max(0,Math.min(10,v||0))*10);let i=-1;for(let k=0;k<NN;k++){if(NO.f[a-k]){i=a-k;break}if(NO.f[a+k]){i=a+k;break}}
 if(i<0||cv._i===i)return;cv._i=i;const x=cv.getContext('2d');x.clearRect(0,0,NL,NL);x.drawImage(NO.f[i],0,0,NL,NL)}
/* a página que sai de cena é uma cópia do HTML, e canvas não copia: vira imagem na hora de sair */
function noFoto(){const cv=NO.cv;if(!cv||!cv.isConnected||!(cv._i>=0))return;const im=new Image();im.className=cv.className;im.alt='';im.src=NO.f[cv._i].src;cv.replaceWith(im);NO.cv=null}
const valTxt=()=>O.rec==null?'Sem nota ainda':O.rec+', '+DIZ[O.rec].toLowerCase();
function p2(){O.v=O.rec==null?0:O.rec;O.alvo=O.v;
 V_page('opi:2','Sua opinião',`${passos(2)}<h1 class="vt">Recomendaria pra um amigo?</h1>
 <div class="op-palco op-no" id="opNo"><canvas class="op-cv" width="${NL}" height="${NL}" aria-hidden="true"></canvas></div>
 <div class="op-num"><b id="opNum">${O.rec==null?'0 a 10':O.rec}</b><strong class="op-diz${O.rec==null?' q':''}" id="opDiz2">${O.rec==null?'Arrasta pra desatar':DIZ[O.rec]}</strong></div>
 <div class="op-reg${O.rec==null?'':' foi'}" id="opReg" style="--v:${O.v}"><input type="range" class="vh" min="0" max="10" step="1" value="${O.rec||0}" aria-label="De 0 a 10, você recomendaria a Desatou pra um amigo?" aria-valuetext="${valTxt()}"><span class="op-tri" aria-hidden="true"><i></i>${Array.from({length:11},(_,i)=>`<s style="--k:${i}"></s>`).join('')}</span><span class="op-bola" aria-hidden="true"></span></div>
 <div class="op-lim" aria-hidden="true"><span>Nem pensar</span><span>Com certeza</span></div>
 <div class="vbottom">${B('data-opv="3"'+(O.rec==null?' disabled':''),'Continuar','vbtn p')}</div>`,{reopen:p2});
 $num();NO.cv=sb.querySelector('.op-cv');noCarga();noPinta(O.v);arrasta2()}
const $num=()=>{const e=document.getElementById('opNum');if(e)e.classList.toggle('q',O.rec==null)};
function arrasta2(){const g=document.getElementById('opReg'),tri=g&&g.querySelector('.op-tri'),inp=g&&g.querySelector('input');if(!g)return;let on=false,raf=0,ant=0;
 const mostra=()=>{g.style.setProperty('--v',O.v.toFixed(3));noPinta(O.v)};
 /* o nó e a bolinha perseguem o dedo com um atraso curto; ao soltar, assentam na nota inteira */
 const anda=t=>{raf=0;if(!g.isConnected)return;const dt=Math.min(50,ant?t-ant:16);ant=t;const k=1-Math.exp(-dt/(on?38:85));O.v+=(O.alvo-O.v)*k;if(Math.abs(O.alvo-O.v)<.004)O.v=O.alvo;mostra();if(on||O.v!==O.alvo)raf=requestAnimationFrame(anda);else ant=0};
 const vai=a=>{O.alvo=a;if(calm()){O.v=a;mostra();return}if(!raf){ant=0;raf=requestAnimationFrame(anda)}};
 const nota=n=>{if(n===O.rec)return;const de=O.rec;O.rec=n;O.tocou=true;g.classList.add('foi');inp.value=n;inp.setAttribute('aria-valuetext',valTxt());hap(n===10?'ok':'sel');
  const e=document.getElementById('opNum'),d=document.getElementById('opDiz2');if(e){e.textContent=n;$num();an(e,[{transform:'scale(.86)'},{transform:'none'}],{duration:380,easing:POP})}if(d)troca(d,DIZ[n]);
  const b=sb.querySelector('[data-opv]');if(b)b.disabled=false;if(n===10)solta();else if(n===0&&de!=null)aperta()};
 const pos=e=>{const r=tri.getBoundingClientRect();return Math.max(0,Math.min(10,(e.clientX-r.left)/r.width*10))};
 g.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();on=true;g.classList.add('pega');try{g.setPointerCapture(e.pointerId)}catch(x){}const p=pos(e);nota(Math.round(p));vai(p)});
 g.addEventListener('pointermove',e=>{if(!on)return;const p=pos(e);nota(Math.round(p));vai(p)});
 for(const k of ['pointerup','pointercancel'])g.addEventListener(k,()=>{if(!on)return;on=false;g.classList.remove('pega');vai(O.rec)});
 g.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
 inp.addEventListener('input',()=>{nota(+inp.value);vai(O.rec)});
 inp.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&O.rec==null){e.preventDefault();nota(+inp.value)}});
 /* primeira vez: o nó afrouxa um pouco e volta, pra mostrar que mexe */
 if(O.rec==null&&!O.tocou&&!calm()){const t0=performance.now()+650,f=t=>{if(!g.isConnected||O.tocou)return;const u=(t-t0)/1500;if(u>=0)O.v=O.alvo=1.7*Math.sin(Math.PI*Math.min(1,u))**2;mostra();if(u<1)requestAnimationFrame(f)};requestAnimationFrame(f)}}
const COR=['#7f8bff','#8b4dff','#ef46f5','#ff4a83','#ff5a4a','#ffc24d'];
/* no 10 a corda fecha o "d": um pulo e uns pingos de cor, uma vez só por chegada */
function solta(){const p=document.getElementById('opNo');if(!p||calm())return;const cv=p.querySelector('.op-cv');
 an(cv,[{transform:'scale(1)'},{transform:'scale(1.085)',offset:.32},{transform:'none'}],{duration:620,delay:90,easing:'ease-out'});
 p.querySelectorAll('.op-pg').forEach(x=>x.remove());const lado=cv.offsetWidth||260;
 for(let i=0;i<26;i++){const s=document.createElement('i'),a=(i+Math.random()*.7)/26*Math.PI*2,r=lado*(.46+Math.random()*.24),z=6+Math.random()*8;s.className='op-pg';s.style.cssText=`width:${z}px;height:${z}px;background:${COR[i%6]}`;p.appendChild(s);
  const x=Math.cos(a)*r,y=Math.sin(a)*r,q=an(s,[{transform:'translate(-50%,-50%) scale(.2)',opacity:0},{transform:`translate(calc(-50% + ${(x*.62).toFixed(1)}px),calc(-50% + ${(y*.62).toFixed(1)}px)) scale(1)`,opacity:1,offset:.34},{opacity:1,offset:.7},{transform:`translate(calc(-50% + ${x.toFixed(1)}px),calc(-50% + ${(y+26).toFixed(1)}px)) scale(.35)`,opacity:0}],{duration:900+Math.random()*420,delay:90,easing:'cubic-bezier(.2,.7,.3,1)',fill:'both'});
  if(q)q.finished.then(()=>s.remove(),()=>s.remove());else s.remove()}}
function aperta(){an(sb.querySelector('.op-cv'),[{transform:'none'},{transform:'translateX(-4px) scale(.97)'},{transform:'translateX(4px) scale(.97)'},{transform:'translateX(-2px)'},{transform:'none'}],{duration:300,easing:'ease-out'})}

/* ---------- 3: o que melhorar ---------- */
const lerTxt=()=>{const t=document.getElementById('opTxt');if(t)O.txt=t.value};
const quemLe=()=>O.com?'Quem faz a Desatou vai ler e saber que foi você.':'Quem faz a Desatou vai ler, mas sem saber de quem é.';
function p3(){const nm=firstName();
 V_page('opi:3','Sua opinião',`${passos(3)}<h1 class="vt">O que pode melhorar?</h1><p class="vlead">Toca no que pega, ou escreve do seu jeito.</p>
 <div class="op-temas" role="group" aria-label="O que pode melhorar">${TEMA.map(([k,ic,t])=>B(`data-opt="${k}" aria-pressed="${O.temas.has(k)}"`,`${VI(ic,19)}<span>${t}</span>`,'op-tema')).join('')}</div>
 <label class="vfield op-esc"><span class="vh">Escreve do seu jeito</span><textarea class="vin" id="opTxt" rows="4" maxlength="1000" placeholder="Escreve aqui, do jeito que vier" enterkeyhint="enter">${esc(O.txt)}</textarea></label>
 <div class="op-seg" role="radiogroup" aria-label="Mandar com ou sem nome" style="--i:${O.com?0:1}"><i class="op-lente" aria-hidden="true"></i>${[[true,nm?'Com meu nome':'Dizer que fui eu'],[false,'Sem nome']].map(([v,t])=>B(`role="radio" data-opq="${v?1:0}" aria-checked="${O.com===v}"`,t)).join('')}</div>
 <p class="vfine op-le"><span id="opLe">${quemLe()}</span> Nada do seu banco, das suas dívidas ou da conversa vai junto.</p>
 <p class="verr" id="opErr" role="alert"></p>
 <div class="vbottom">${B('data-opmanda'+(O.indo?' disabled':''),O.indo?'Mandando…':'Mandar','vbtn p')}</div>`,{reopen:p3})}
async function manda(b){if(O.indo)return;lerTxt();O.indo=true;b.disabled=true;b.textContent='Mandando…';const er=document.getElementById('opErr');if(er)er.textContent='';
 try{await GW.api('opiniao',{method:'POST',body:{nota:O.nota,rec:O.rec,temas:[...O.temas],txt:O.txt.trim(),assina:O.com,nome:O.com?firstName():'',ver:typeof APP_VER!=='undefined'?APP_VER:''}});
  O.indo=false;hap('ok');guarda({em:TODAY,n:pede().n+1});pf()}
 catch(x){O.indo=false;hap('warn');if(b.isConnected){b.disabled=false;b.textContent='Mandar'}const e=document.getElementById('opErr');if(e)e.textContent=x&&x.code==='offline'?'Sem internet agora. Fica tudo aqui: tenta de novo quando voltar.':x&&(x.code==='limit'||x.code==='bad')?x.message:'Não foi agora. Tenta de novo.'}}
function pf(){const r=O.rec,nm=firstName(),F=r>=9?['25-festa',`Valeu demais${nm?', '+esc(nm):''}!`,'Já chegou pra quem faz a Desatou.']:r>=7?['14-orgulho',`Valeu${nm?', '+esc(nm):''}!`,'Já chegou pra quem faz a Desatou. Falta pouco pra virar 10.']:['11-parceria','Valeu por falar a real.','Já chegou pra quem faz a Desatou. É assim que o app melhora.'];
 let tem=0;try{const c=cqEval().cnt;tem=c.b+c.p+c.o+c.l}catch(x){}const chama=r>=9&&tem>0;zera();
 V_page('opi:fim','Sua opinião',`<div class="op-fim"><span class="vface op-cara" aria-hidden="true"><img src="/dito/${F[0]}.webp" alt="" draggable="false"></span><h1 class="vt" role="status">${F[1]}</h1><p class="vlead">${F[2]}</p></div>
 <div class="vbottom">${chama?B('data-conq',VI('trophy',20)+'Mostrar uma conquista','vbtn p')+B('data-opfim','Voltar','vbtn s'):B('data-opfim','Voltar','vbtn p')}</div>`);limpaPilha();desenha();
 an(sb.querySelector('.op-fim img'),CHEGA[5],{duration:820,easing:'ease-out',delay:160,fill:'backwards'})}
PG.opiniao=function(){zera();O.tocou=false;limpaPilha();p1()};

/* ---------- pedir na hora certa: um cartão no Início ----------
   A partir do 3º dia de uso (quem já usava entra contando 1), com nada mais urgente na tela. Em dia ruim (gasto zero ou conta
   vencendo hoje) espera, mas não pra sempre: do 7º dia em diante aparece. Visto por 5 dias sem toque vale como "agora não". */
const DIAS=3,DIAS_R=7,NAO=30,VOLTA=60,VISTO=5,KD='desatou-op-dias',KS='desatou-op';
const TESTE=!!window.GWdev,ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(x){return null}};
const js=k=>{try{return JSON.parse(ls(k)||'{}')||{}}catch(x){return {}}};
const pede=()=>{const a=js(KS),b=(S.settings||{}).opiniao||{},m=k=>[a[k],b[k]].filter(x=>typeof x==='string'&&x).sort().pop()||'';return {em:m('em'),nao:m('nao'),n:Math.max(+a.n||0,+b.n||0),v:a.v||''}};
const faz=iso=>iso?Math.round((pd(TODAY)-pd(iso))/864e5):1e4;
function guarda(o){const v={...pede(),...o};delete v.v;ls(KS,JSON.stringify(v));if(root&&S.settingsFresh){S.settings={...(S.settings||{}),opiniao:v};Promise.resolve(root.update({opiniao:v})).catch(()=>{})}desenha()}
function dias(){const d=js(KD);if(d.u===TODAY)return d.n;const p=sett().perfil||{};if(!d.n)d.n=!p.at||Date.now()-p.at>5*864e5?1:0;d.n++;d.u=TODAY;ls(KD,JSON.stringify(d));return d.n}
const cheio=id=>{const e=document.getElementById(id);return !!e&&!!e.innerHTML.trim()};
function cartao(){if(TESTE&&ls('desatou-opiniao-teste')!=='1')return '';if(!S.settingsFresh||!S.settings||!sett().perfil||S.bank.status==='loading')return '';
 const n=dias(),o=pede();if(n<DIAS||faz(o.em)<VOLTA||faz(o.nao)<NAO)return '';
 if(cheio('vAvs')||cheio('vCui')||(typeof zeroPend==='function'&&zeroPend().length))return '';
 if(n<DIAS_R&&S.bank.status==='ok'){let ruim=false;try{ruim=V.teto().zero||S.debts.some(d=>{const u=d.status!=='quitada'&&dueOf(d);return u&&u.on===TODAY})}catch(x){}if(ruim)return ''}
 if(!o.v||faz(o.v)>NAO){const v={...js(KS),v:TODAY};ls(KS,JSON.stringify(v))}else if(faz(o.v)>VISTO){setTimeout(()=>guarda({nao:TODAY}),0);return ''}
 // com coisa urgente no próximo passo, o pedido fica fino, embaixo do sonho. Sem urgência, ele entra no lugar (web/casa.js)
 if(document.querySelector('#vDito .vdito.urg'))return `<div class="vpanel op-fino">${row('data-opabre','opiniao','O que você tá achando?','3 passos rápidos, pra melhorar o app','','var(--v-act)',false)}<button type="button" class="x" data-opnao aria-label="Agora não">${VI('close',16)}</button></div>`;
 return `<div class="vnotice cd-c"><div class="cd-cr"><span class="vface cd-cara" aria-hidden="true" style="--head:62px"><img src="/dito/m/02-escuta.webp" alt="" decoding="async" draggable="false"></span><div><strong>O que você tá achando?</strong><p>São 3 passos rápidos. Me ajuda a melhorar o app.</p></div></div><div class="cd-b2">${B('data-opabre','Bora','vbtn p')}${B('data-opnao','Agora não','vbtn s')}</div></div>`}
function desenha(){const e=document.getElementById('vOpi');if(!e)return;let h='';try{h=cartao()}catch(x){console.warn('opinião',x)}setH(e,h)}
{const f=document.getElementById('vCuiL')||document.getElementById('vDito');if(f){const d=document.createElement('div');d.id='vOpi';f.after(d);for(const k of ['vAvs','vCui','vDito']){const e=document.getElementById(k);if(e)new MutationObserver(desenha).observe(e,{childList:true})}}}
{const rb=renderBank;renderBank=function(){const r=rb.apply(this,arguments);try{desenha()}catch(x){}return r}}

/* ---------- Meu perfil: a linha de quem usa e a de quem lê ---------- */
const dona=()=>!!GW.role&&GW.role()==='owner',D={r:null,erro:'',novas:0,f:'todas',tema:'',mais:false};
const chipNovas=()=>D.novas?`<span class="nvnova">${D.novas===1?'1 nova':D.novas+' novas'}</span>`:'';
function poeLinhas(){if(sb.querySelector('[data-opabre]'))return;const sig=sb.querySelector('.vsig');if(!sig)return;
 const l=row('data-opabre','opiniao','Dar minha opinião','3 passos rápidos','','var(--v-act)'),nv=sb.querySelector('.nvlinha');
 if(nv)nv.insertAdjacentHTML('beforeend',l);else sig.insertAdjacentHTML('beforebegin',`<div class="vpanel nvlinha">${l}</div>`);
 const c=sb.querySelector('[data-vpage="convites"]');if(c&&dona())c.insertAdjacentHTML('afterend',row('data-vpage="opinioes" id="mOpi"','opiniao','Opiniões','O que estão achando',chipNovas(),'var(--v-mint)'))}
async function contaNovas(){if(!dona())return;try{const j=await GW.api('opinioes/novas');if(j&&Number.isInteger(j.n)&&j.n!==D.novas){D.novas=j.n;const b=document.getElementById('mOpi');if(b){let v=b.querySelector('.val');if(!v){b.querySelector('.info').insertAdjacentHTML('afterend','<span class="val"></span>');v=b.querySelector('.val')}v.innerHTML=chipNovas()}}}catch(x){}}
/* na página de privacidade: a opinião é a única coisa escrita pela pessoa que alguém da Desatou lê */
if(typeof trustSheet==='function'){const _ts=trustSheet;trustSheet=function(){const r=_ts.apply(this,arguments);try{const ps=sb.querySelectorAll('.dsub'),u=ps[ps.length-1];if(u&&!sb.querySelector('[data-optr]'))u.insertAdjacentHTML('afterend','<p class="dsub" data-optr>Só uma coisa é feita pra ser lida: a opinião que você manda em Meu perfil › Dar minha opinião. Nada do resto vai junto com ela.</p>')}catch(x){}return r}}
{const _ms=menuSheet;menuSheet=function(){const r=_ms.apply(this,arguments);try{poeLinhas();contaNovas()}catch(x){console.warn('opinião',x)}return r}}

/* ---------- Opiniões: a leitura, só da conta principal ----------
   A conta vale a resposta mais nova de cada pessoa. O que a própria conta principal mandou é teste e fica fora da média. */
const n1=n=>n.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1}),grupo=r=>r>=9?'sim':r>=7?'meio':'nao',plural=(n,a,b)=>n+' '+(n===1?a:b);
const temaTxt=k=>(TEMA.find(t=>t[0]===k)||[,,k])[2],caraDe=n=>CARA[Math.max(1,Math.min(5,Math.round(n)))];
const quemE=x=>x.quem==null?'Sem nome':x.quem||'Não pôs o nome';
const quandoE=x=>{if(x.em)return V.quando(x.em);const n=Math.round((pd(D.r.hoje)-pd(x.dia))/864e5);return n<=0?'hoje':n===1?'ontem':V.diaMes(x.dia)};
const FILTRO=[['todas','Todas',()=>true],['txt','Com texto',x=>!!x.txt],['nao','0 a 6',x=>grupo(x.rec)==='nao'],['meio','7 e 8',x=>grupo(x.rec)==='meio'],['sim','9 e 10',x=>grupo(x.rec)==='sim']];
function soma(){const l=D.r.lista.filter(x=>!x.teste),v=l.filter(x=>!x.velha),n=v.length;if(!n)return null;const g={nao:0,meio:0,sim:0},h=Array(11).fill(0),t={};let a=0,b=0;
 for(const x of v){a+=x.nota;b+=x.rec;h[x.rec]++;g[grupo(x.rec)]++}for(const x of l)for(const k of x.temas)t[k]=(t[k]||0)+1;
 return {n,l,nota:a/n,rec:b/n,g,h,t:Object.entries(t).sort((x,y)=>y[1]-x[1]),nps:Math.round((g.sim-g.nao)/n*100)}}
const npsTxt=n=>'NPS '+(n>0?'+':n<0?'−':'')+Math.abs(n);
const cartaoDe=x=>B(`data-opver="${esc(x.id)}"`,`<span class="op-q"><img src="/dito/p/${caraDe(x.nota)[0]}.webp" alt="" width="46" height="46" loading="lazy"><span class="info"><strong>${esc(quemE(x))}${x.nova?'<i class="op-n" role="img" aria-label="Nova"></i>':''}</strong><small>${esc(caraDe(x.nota)[1])} · ${esc(quandoE(x))}</small></span><span class="op-rec ${grupo(x.rec)}">${x.rec}<small>/10</small></span></span>${x.txt?`<span class="op-tx">${esc(x.txt)}</span>`:''}${x.temas.length?`<span class="op-ts">${x.temas.map(k=>`<i>${esc(temaTxt(k))}</i>`).join('')}</span>`:''}`,'op-card');
function resumo(){const s=soma();if(!s)return '';const mx=Math.max(...s.h),mt=s.t.length?s.t[0][1]:1;
 return `<div class="vpanel op-r1"><span class="vface" aria-hidden="true" style="--head:92px"><img src="/dito/m/${caraDe(s.nota)[0]}.webp" alt=""></span><div><b>${n1(s.nota)}<small>de 5</small></b><span>${esc(caraDe(s.nota)[1])}, na média de ${plural(s.n,'pessoa','pessoas')}</span></div></div>
 <div class="vpanel op-r2"><div class="op-r2t"><div><b>${n1(s.rec)}<small>de 10</small></b><span>Recomendariam pra um amigo</span></div><span class="vchip k" title="Quem deu 9 e 10 menos quem deu de 0 a 6">${npsTxt(s.nps)}</span></div>
 <div class="op-hi" role="img" aria-label="${esc('Notas: '+s.h.map((q,i)=>q?i+', '+plural(q,'pessoa','pessoas'):'').filter(Boolean).join('; '))}">${s.h.map((q,i)=>`<span class="${grupo(i)}"><i style="height:${q?Math.max(9,q/mx*100).toFixed(1):0}%"></i><small>${i}</small></span>`).join('')}</div>
 <div class="op-lg"><span class="nao"><b>${s.g.nao}</b> de 0 a 6</span><span class="meio"><b>${s.g.meio}</b> em 7 e 8</span><span class="sim"><b>${s.g.sim}</b> em 9 e 10</span></div></div>
 ${s.t.length?head('O que mais citam',s.t.length>5?'data-opmais':'',D.mais?'Ver menos':'Ver todos')+panel(s.t.slice(0,D.mais?99:5).map(([k,q])=>{const t=TEMA.find(y=>y[0]===k),on=D.tema===k;return B(`data-optm="${k}" aria-pressed="${on}"`,`${icon(t?t[1]:'help',on?'var(--v-mint)':'var(--v-act)')}<span class="info"><strong>${esc(temaTxt(k))}</strong><span class="vtrack"><i style="--w:${(q/mt*100).toFixed(0)}%"></i></span></span><span class="val">${q}</span>`,'vrow op-tl'+(on?' on':''))}).join('')):''}`}
function leitura(){if(!D.r)return `<p class="vempty" role="status">${D.erro||'Buscando as opiniões…'}</p>${D.erro?B('data-opre','Tentar de novo','vbtn s'):''}`;
 const l=D.r.lista.filter(x=>!x.teste),ts=D.r.lista.filter(x=>x.teste),f=(FILTRO.find(y=>y[0]===D.f)||FILTRO[0])[2],vis=l.filter(x=>f(x)&&(!D.tema||x.temas.includes(D.tema)));
 const vazio=`<div class="op-vz"><span class="vface" aria-hidden="true" style="--head:128px"><img src="/dito/m/02-escuta.webp" alt=""></span><h1 class="vt">Ninguém respondeu ainda</h1><p class="vlead">Eu pergunto pra cada pessoa no Início, a partir do terceiro dia de uso. E dá pra responder a qualquer hora em Meu perfil › Dar minha opinião.</p></div>`;
 return `${D.erro?`<p class="vsmall" role="status">${D.erro} Mostrando a última leitura.</p>`:''}${l.length?resumo():vazio}
 ${l.length?head(D.tema?esc(temaTxt(D.tema)):'O que falaram',D.tema?'data-optm=""':'','Ver todas'):''}${l.length>3?`<div class="vseg op-f">${FILTRO.map(([k,t])=>B(`data-opf="${k}" aria-pressed="${D.f===k}"`,t,'vchip'+(D.f===k?' on':''))).join('')}</div>`:''}
 ${l.length?(vis.map(cartaoDe).join('')||'<p class="vempty">Nenhuma assim.</p>'):''}
 ${ts.length?head('Seus testes')+ts.map(cartaoDe).join('')+'<p class="vfine" style="margin:12px 2px 0">O que você mesmo mandou não entra na conta.</p>':''}
 ${l.length?'<p class="vfine" style="margin:18px 2px 0">NPS é quem deu 9 e 10 menos quem deu de 0 a 6, em porcentagem: vai de −100 a +100. Quem mandou sem nome aparece só com o dia. Vale a última resposta de cada pessoa que assinou.</p>':''}`}
const naLeitura=()=>!!sb.querySelector('#opLer')&&document.getElementById('sheet').classList.contains('on');
const pes=()=>D.r&&D.r.lista.some(x=>!x.teste)?B('data-opcopia','Copiar tudo','vbtn p'):'';
const abreLeitura=()=>V_page('opinioes','Opiniões',`<div id="opLer">${leitura()}</div><div class="vbottom" id="opPe">${pes()}</div>`,{reopen:PG.opinioes,right:R('data-opre','repeat','Atualizar')});
const redesenha=()=>{if(!naLeitura())return;setH(document.getElementById('opLer'),leitura());setH(document.getElementById('opPe'),pes())};
async function busca(){try{D.r=await GW.api('opinioes');D.erro='';D.novas=0;if(D.r.lista.some(x=>x.nova))GW.api('opinioes/lidas',{method:'POST',body:{}}).catch(()=>{})}catch(x){D.erro=x&&x.code==='offline'?'Sem internet agora.':'Não deu pra carregar agora.'}}
PG.opinioes=async function(){if(!dona())return;abreLeitura();await busca();redesenha()};
const acha=id=>D.r&&D.r.lista.find(x=>x.id===id);
PG.opiUma=function(id){const x=acha(id);if(!x||!dona())return;const i=caraDe(x.nota);
 V_page('opiuma:'+id,quemE(x),`<div class="op-um"><span class="vface" aria-hidden="true" style="--head:118px"><img src="/dito/m/${i[0]}.webp" alt=""></span><div><strong>${esc(i[1])}</strong><span>${x.nota} de 5 · ${esc(quandoE(x))}</span><span class="op-rec ${grupo(x.rec)}">${x.rec}<small>/10 pra um amigo</small></span></div></div>
 ${x.txt?`<blockquote class="op-cit">${esc(x.txt)}</blockquote>`:'<p class="vlead">Não escreveu nada.</p>'}${x.temas.length?`<div class="op-ts g">${x.temas.map(k=>`<i>${esc(temaTxt(k))}</i>`).join('')}</div>`:''}
 <p class="vfine" style="margin:18px 2px 0">${x.ver?'Versão do app de '+esc(x.ver)+'. ':''}${x.quem==null?'Mandou sem nome: não dá pra saber quem foi.':x.velha?'Essa pessoa já mandou uma mais nova, e é a mais nova que entra na conta.':''}</p>
 <div class="vbottom">${B(`data-opcopia="${esc(id)}"`,'Copiar','vbtn p')}${B(`data-opapaga="${esc(id)}"`,'Apagar','vbtn s')}</div>`,{reopen:()=>PG.opiUma(id)})};
/* texto puro, pra colar numa conversa ou num documento */
const linhaTxt=x=>`${quemE(x)} · ${x.dia.split('-').reverse().join('/')} · ${caraDe(x.nota)[1]} (${x.nota} de 5) · recomendaria ${x.rec} de 10${x.temas.length?' · '+x.temas.map(temaTxt).join(', '):''}${x.ver?' · versão de '+x.ver:''}${x.txt?'\n"'+x.txt+'"':''}`;
function tudoTxt(){const s=soma();if(!s)return '';return `Opiniões sobre a Desatou · ${plural(s.n,'pessoa','pessoas')}\nComo tá sendo: ${n1(s.nota)} de 5\nRecomendariam pra um amigo: ${n1(s.rec)} de 10 (${npsTxt(s.nps)}; ${s.g.sim} em 9 e 10, ${s.g.meio} em 7 e 8, ${s.g.nao} de 0 a 6)${s.t.length?'\nO que mais citam: '+s.t.map(([k,q])=>temaTxt(k)+' '+q).join(', '):''}\n\n${s.l.map(linhaTxt).join('\n\n')}`}
async function copia(t){try{await navigator.clipboard.writeText(t);return true}catch(x){const a=document.createElement('textarea');a.value=t;a.readOnly=true;a.style.cssText='position:fixed;opacity:0;top:0';document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(y){}a.remove();return ok}}

/* ---------- toques ---------- */
const SEL='[data-opabre],[data-opnao],[data-opv],[data-opn],[data-opt],[data-opq],[data-opmanda],[data-opfim],[data-opver],[data-optm],[data-opf],[data-opmais],[data-opre],[data-opcopia],[data-opapaga]';
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest(SEL);if(!t)return;e.preventDefault();e.stopImmediatePropagation();if(t.disabled)return;const s=t.dataset;
 if('opabre' in s){hap('leve');PG.opiniao();return}
 if('opnao' in s){hap('sel');guarda({nao:TODAY});return}
 if('opn' in s){escolhe(+s.opn);return} // teclado e leitor de tela; o dedo já escolheu no pointerdown
 if('opv' in s){hap('leve');if(s.opv==='2'&&O.nota)p2();else if(s.opv==='3'&&O.rec!=null){noFoto();p3()}return}
 if('opt' in s){const on=!O.temas.has(s.opt);on?O.temas.add(s.opt):O.temas.delete(s.opt);t.setAttribute('aria-pressed',on);hap('sel');an(t,[{transform:'scale(.95)'},{transform:'none'}],{duration:320,easing:POP});return}
 if('opq' in s){O.com=s.opq==='1';hap('sel');const g=t.parentElement;g.style.setProperty('--i',O.com?0:1);g.querySelectorAll('[data-opq]').forEach(b=>b.setAttribute('aria-checked',(b.dataset.opq==='1')===O.com));const l=document.getElementById('opLe');if(l)l.textContent=quemLe();return}
 if('opmanda' in s){manda(t);return}
 if('opfim' in s){V.back();return}
 if('opver' in s){hap('leve');PG.opiUma(s.opver);return}
 if('optm' in s){hap('sel');D.tema=D.tema===s.optm?'':s.optm;redesenha();return}
 if('opf' in s){hap('sel');D.f=s.opf;redesenha();return}
 if('opmais' in s){hap('sel');D.mais=!D.mais;redesenha();return}
 if('opre' in s){hap('leve');busca().then(()=>{redesenha();if(!D.erro)toast('Atualizado')});return}
 if('opcopia' in s){const x=s.opcopia&&acha(s.opcopia);if(await copia(x?linhaTxt(x):tudoTxt())){hap('ok');toast('Copiado')}else toast('Não deu pra copiar agora');return}
 if('opapaga' in s){if(!s.certeza){s.certeza='1';t.textContent='Toque de novo pra apagar';hap('leve');return}t.disabled=true;try{await GW.api('opinioes/'+encodeURIComponent(s.opapaga),{method:'DELETE'});D.r.lista=D.r.lista.filter(x=>x.id!==s.opapaga);hap('ok');V.back();toast('Apagada')}catch(x){t.disabled=false;toast('Não deu agora, tenta de novo')}}},true);
document.addEventListener('input',e=>{if(e.target.id==='opTxt')O.txt=e.target.value});

/* ---------- o toque na notificação da conta principal abre a leitura (/#opinioes) ---------- */
const RUA={'#opinioes':()=>PG.opinioes()};let alvo=null;
const livre=()=>S.settingsFresh&&!!sett().perfil&&typeof launched!=='undefined'&&launched&&!document.hidden&&!document.body.classList.contains('onb')&&!(GW.role&&!GW.role())&&!!(document.getElementById('launch')||{classList:{contains:()=>true}}).classList.contains('off')&&![...document.querySelectorAll('.gw-ov,.nvv,.cqv')].some(e=>!e.hidden&&e.style.opacity!=='0'&&getComputedStyle(e).display!=='none');
function espera(n){if(!alvo)return;if(document.body.classList.contains('onb')){alvo=null;return}if(!livre()){if(n<600)setTimeout(()=>espera(n+1),300);return}const f=RUA[alvo];alvo=null;f()}
function rua(){if(!RUA[location.hash])return;const tinha=alvo;alvo=location.hash;try{history.replaceState(null,'',location.pathname+location.search+'#inicio')}catch(x){}if(!tinha)espera(0)}
addEventListener('hashchange',rua);rua();

if(window.GWdev)window.GWdev.opiniao={O,NO,D,p1,p2,p3,pf,escolhe,cartao,desenha,dias,pede,guarda,soma,tudoTxt,livre,leitura};
})();
