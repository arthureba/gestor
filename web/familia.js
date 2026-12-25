/* ================= DESATOU · Família =================
   O espaço da família: quem divide casa junta só o que escolher (contas da casa, gastos da casa, sonho e monstro em
   dupla, a renda de quem quiser mostrar). O resto continua de cada um: saldo, teto de hoje, gasto em cuidado e a
   conversa com o Dito. Fica em Meu perfil › Família.
   - Entrar: um cria o código (DESATA-XXXX-XXXX-XXXX, 48 horas, uma vez só) e manda pelo WhatsApp. No link, o código vai
     depois do #, que não chega no servidor. O outro digita (ou abre o link), vê de quem é e o que vai ser dividido, e
     confirma. Cabem até 5 (no grátis, quando o Plus for cobrado, só o casal).
   - Cofre: a chave da família nasce no aparelho de quem cria. No convite, ela vai embrulhada com outra chave tirada do
     código (PBKDF2, 600 mil voltas); o servidor guarda só a busca (o hash do código) e o embrulho. Cada documento vai
     cifrado (AES-GCM, com a família, a coleção e o id juntos); o servidor guarda só {by, at, iv, ct}. A chave fica no
     aparelho e, com o cofre ligado, vai junto (cifrada) pros outros aparelhos da pessoa.
   - Ninguém vigia ninguém: não existe "ver tudo do outro". Qualquer um sai quando quiser; na hora, o que ele anotou some
     pra todo mundo, e a família que fica com uma pessoa só é desfeita.
   - Contas da casa: meio a meio, pela renda (de quem mostrou) ou uma pessoa paga tudo. "Eu paguei" e os gastos da casa
     (mercado, farmácia) entram no acerto do mês: quem pagou a menos passa a diferença pra quem pagou a mais.
   - Sonho e monstro em dupla: cada um põe ou bate com a sua cor; quando chega ou cai, todo mundo ganha o troféu. */
(function(){const V=window.VIO,GW=window.claude&&claude.web;if(!V||!GW||!GW.api||!window.crypto||!crypto.subtle)return;
const {B,VI,row,head,panel,cash,V_page,PG,hap,back,icon,firstName}=V;
const CORES=['#b9a7ff','#7ee0c1','#ffb3c7','#ffd27a','#8ec9ff'];
const FM={r:null,K:null,fid:'',eu:'',d:null,at:0,p:null,semChave:false,entra:null,entraCod:'',sig:'',erro:''};
const LSK=fid=>'desatou-familia-k:'+fid,LSC='desatou-familia-codigo',LSE='desatou-familia-entrar';
/* ---------- cifra ---------- */
const te=new TextEncoder(),td=new TextDecoder();
const b64=a=>{a=new Uint8Array(a);let s='';for(let i=0;i<a.length;i+=0x8000)s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64=s=>{s=String(s||'').replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',te.encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');
const ALF='ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sem 0, O, 1, I e L, que se confundem
function novoCodigo(){let c='';while(c.length<12)for(const b of rnd(16))if(b<248&&c.length<12)c+=ALF[b%31];return c} // 12 de 31: uns 60 bits
const limpa=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/^DESATA/,'');
const mostra=c=>'DESATA-'+c.slice(0,4)+'-'+c.slice(4,8)+'-'+c.slice(8,12);
const valido=c=>c.length===12&&[...c].every(x=>ALF.includes(x));
const buscaDe=c=>sha('desatou-familia-busca:'+c);
async function chaveDoCodigo(c,bus){const base=await crypto.subtle.importKey('raw',te.encode(c),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt:te.encode('desatou-familia:'+bus),iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function cifra(k,obj,ad){const iv=rnd(12),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode(ad)},k,te.encode(JSON.stringify(obj)));return {iv:b64(iv),ct:b64(ct)}}
async function decifra(k,x,ad){const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(x.iv),additionalData:te.encode(ad)},k,unb64(x.ct));return JSON.parse(td.decode(pt))}
const chaveK=raw=>crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt','decrypt']);
const AD=(col,id)=>'desatou-familia:'+FM.fid+':'+col+':'+id;
/* ---------- a chave da família: no aparelho, e no cofre (cifrada) quando ele está ligado ---------- */
const cofreOn=()=>{try{return !!(GW.vault&&GW.vault.status().on)}catch{return false}};
const ls={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}},del:k=>{try{localStorage.removeItem(k)}catch{}}};
async function guardaChave(fid,raw){const k=b64(raw);ls.set(LSK(fid),k);try{await saveSettings({familia:cofreOn()?{fid,k}:{fid}})}catch{}}
function chaveGuardada(fid){const f=sett().familia;return f&&f.fid===fid&&f.k?f.k:(ls.get(LSK(fid))||'')}
function esquece(fid){if(fid)ls.del(LSK(fid));ls.del(LSC);try{if(sett().familia&&S.settingsFresh)saveSettings({familia:null})}catch{}}
const codGuardado=()=>{try{const c=JSON.parse(ls.get(LSC)||'null');return c&&c.exp>Date.now()?c:null}catch{return null}};
// o código guardado no aparelho só vale enquanto o servidor ainda tem ele em aberto (usado ou cancelado, sai daqui)
const codAberto=()=>{const c=codGuardado();if(!c)return null;if(FM.r&&!(FM.r.convites||[]).some(x=>x.meu&&x.expira===c.exp)){ls.del(LSC);return null}return c};
/* ---------- carregar ---------- */
async function carrega(forca){if(FM.p&&!forca)return FM.p;
 FM.p=(async()=>{try{const f=(await GW.api('familia')).familia;
   if(!f){if(FM.fid||sett().familia)esquece(FM.fid||(sett().familia||{}).fid);Object.assign(FM,{r:null,fid:'',eu:'',K:null,d:null,semChave:false,sig:''});return}
   FM.r=f;FM.fid=f.fid;FM.eu=f.eu;
   const kb=chaveGuardada(f.fid);if(!kb){FM.K=null;FM.d=null;FM.semChave=true;return}
   if(cofreOn()&&!(sett().familia&&sett().familia.k)&&S.settingsFresh)try{await saveSettings({familia:{fid:f.fid,k:kb}})}catch{}
   FM.K=await chaveK(unb64(kb));FM.semChave=false;
   const d={membros:{},renda:{},contas:[],pagos:[],gastos:[],sonhos:[],aportes:[],monstros:[],golpes:[]};
   await Promise.all((f.docs||[]).map(async x=>{try{const o=await decifra(FM.K,x,AD(x.col,x.id));o.id=x.id;o.by=x.by;o.at=x.at;
    if(x.col==='membros'||x.col==='renda')d[x.col][x.id]=o;else if(d[x.col])d[x.col].push(o)}catch(e){/* o que não abre com a chave fica de fora */}}));
   FM.d=d;FM.at=Date.now();FM.erro='';FM.sig=JSON.stringify([f.membros,(f.docs||[]).map(x=>x.col+x.id+x.at),f.convites]);trofeus()}
  catch(e){FM.erro=(e&&e.message)||'Não deu pra abrir a família agora'}finally{FM.p=null}})();
 return FM.p}
async function grava(col,id,obj){const x=await cifra(FM.K,obj,AD(col,id));await GW.api(`familia/doc/${col}/${encodeURIComponent(id)}`,{method:'PUT',body:x})}
const apaga=(col,id)=>GW.api(`familia/doc/${col}/${encodeURIComponent(id)}`,{method:'DELETE'});
const nid=()=>Date.now().toString(36)+b64(rnd(5));
/* ---------- quem é quem ---------- */
function membros(){return ((FM.r&&FM.r.membros)||[]).map(m=>({...m,cor:CORES[m.ordem%CORES.length],eu:m.mid===FM.eu,nome:m.mid===FM.eu?'Você':(String(((FM.d&&FM.d.membros[m.mid])||{}).nome||'').trim()||'Alguém')}))}
const nomeDe=mid=>{const m=membros().find(x=>x.mid===mid);return m?m.nome:'Quem saiu'};
const nomeEm=mid=>mid===FM.eu?'você':nomeDe(mid); // no meio da frase
const corDe=mid=>{const m=membros().find(x=>x.mid===mid);return m?m.cor:'var(--v-dim)'};
const junta=a=>a.length<2?(a[0]||''):a.slice(0,-1).join(', ')+' e '+a[a.length-1];
const mesNome=ym=>MES[+ym.slice(5,7)-1];
const quando=t=>{const d=new Date(t);return `${d.getDate()} de ${MES[d.getMonth()]}, às ${d.getHours()}h${String(d.getMinutes()).padStart(2,'0')}`};
const divTxt=c=>c.divisao==='um'?`${nomeDe(c.quem)} paga tudo`:c.divisao==='renda'?'Pela renda':'Meio a meio';
const somaV=xs=>xs.reduce((a,x)=>a+(+x.v||0),0);
/* ---------- o acerto do mês ---------- */
function partes(total,div,quem){const ms=membros(),out={};
 if(div==='um'&&ms.some(m=>m.mid===quem)){for(const m of ms)out[m.mid]=m.mid===quem?total:0;return {out,falta:false}}
 if(div==='renda'){const rs=ms.map(m=>+((FM.d.renda[m.mid]||{}).renda)||0);if(rs.every(v=>v>0)){const s=rs.reduce((a,b)=>a+b,0);ms.forEach((m,i)=>out[m.mid]=total*rs[i]/s);return {out,falta:false}}}
 for(const m of ms)out[m.mid]=total/ms.length;return {out,falta:div==='renda'}}
function acerto(ym){const d=FM.d,ms=membros(),pago={},parte={},itens=[];let falta=false;for(const m of ms){pago[m.mid]=0;parte[m.mid]=0}
 const soma=(tot,div,quem)=>{if(!(tot>0))return;const p=partes(tot,div,quem);falta=falta||p.falta;for(const k in p.out)parte[k]+=p.out[k]};
 for(const c of d.contas){const ps=d.pagos.filter(p=>p.conta===c.id&&p.mes===ym);for(const p of ps)if(p.by in pago)pago[p.by]+=+p.v||0;soma(somaV(ps),c.divisao,c.quem);itens.push({c,ps})}
 for(const g of d.gastos)if(String(g.dia||'').slice(0,7)===ym){if(g.by in pago)pago[g.by]+=+g.v||0;soma(+g.v||0,g.divisao,g.by)}
 const r2=v=>Math.round(v*100)/100,saldo=ms.map(m=>({mid:m.mid,nome:m.nome,cor:m.cor,eu:m.eu,pago:r2(pago[m.mid]),parte:r2(parte[m.mid]),s:r2(pago[m.mid]-parte[m.mid])}));
 // quem pagou a menos passa pra quem pagou a mais, com o menor número de Pix
 const cr=saldo.filter(x=>x.s>.5).map(x=>({...x})).sort((a,b)=>b.s-a.s),db=saldo.filter(x=>x.s<-.5).map(x=>({...x,s:-x.s})).sort((a,b)=>b.s-a.s),pix=[];
 for(const de of db)for(const pra of cr){if(de.s<.5)break;if(pra.s<.5)continue;const v=Math.min(de.s,pra.s);pix.push({de:de.mid,pra:pra.mid,v:r2(v)});de.s-=v;pra.s-=v}
 return {saldo,pix,total:r2(saldo.reduce((a,x)=>a+x.pago,0)),falta,itens}}
function acertoHTML(A,ym){if(!(A.total>0))return `<p>Nada pago ainda em ${mesNome(ym)}. Quando alguém marcar "Eu paguei" numa conta ou anotar um gasto da casa, o acerto aparece aqui.</p>`;
 const ms=A.saldo,frase=x=>x.eu?`Você pagou ${cash(x.pago,true)}; a sua parte é ${cash(x.parte,true)}`:`${esc(x.nome)} pagou ${cash(x.pago,true)}; a parte é ${cash(x.parte,true)}`;
 let topo='';if(ms.length===2&&A.pix.length){const [a,b]=ms[0].pago>=ms[1].pago?[ms[0],ms[1]]:[ms[1],ms[0]],dif=a.pago-b.pago;
  if(dif>.5)topo=`<p class="fmac-top">${a.eu?`Você pagou ${cash(dif,true)} a mais que ${esc(b.nome)}`:`${esc(a.nome)} pagou ${cash(dif,true)} a mais que ${b.eu?'você':esc(b.nome)}`}.</p>`}
 const pix=A.pix.length?A.pix.map(p=>{const de=nomeDe(p.de),pra=nomeDe(p.pra);return `<p class="fmac-pix">${VI('send',16)}<b>${p.de===FM.eu?`Você passa ${cash(p.v,true)} pra ${esc(pra)}`:p.pra===FM.eu?`${esc(de)} passa ${cash(p.v,true)} pra você`:`${esc(de)} passa ${cash(p.v,true)} pra ${esc(pra)}`}</b></p>`}).join(''):`<p class="fmac-pix ok">${VI('check',16)}<b>Tudo certo: cada um pagou a sua parte.</b></p>`;
 return `${topo}${pix}<ul class="fmac-l">${ms.map(x=>`<li><i style="--c:${x.cor}"></i>${frase(x)}</li>`).join('')}</ul>${A.falta?'<p class="vfine">Pela renda só vale quando todo mundo mostra a renda. Até lá, essas ficam meio a meio.</p>':''}`}
/* ---------- sonho e monstro em dupla ---------- */
const doSonho=s=>FM.d.aportes.filter(a=>a.sonho===s.id),doMonstro=m=>FM.d.golpes.filter(g=>g.monstro===m.id);
const cheio=(xs,total)=>total>0&&somaV(xs)>=total-.005;
function barra(xs,total){return membros().map(m=>{const v=somaV(xs.filter(x=>x.by===m.mid));return v>0&&total>0?`<i style="width:${Math.min(100,v/total*100).toFixed(2)}%;background:${m.cor}"></i>`:''}).join('')}
function cartao(tipo,x){const xs=tipo==='sonho'?doSonho(x):doMonstro(x),total=+(tipo==='sonho'?x.custo:x.total)||0,fim=cheio(xs,total),soma=somaV(xs);
 const sub=fim?(tipo==='sonho'?'Chegaram! Dito e feito.':'Derrotado! Vocês derrubaram juntos.'):`${cash(soma,true)} de ${cash(total,true)}${tipo==='monstro'?' pagos':''}`;
 return B(`data-fm${tipo}="${esc(x.id)}"`,`<span class="fmct">${VI(tipo==='sonho'?'flag':'knot',20)}<strong>${esc(x.nome||'')}</strong>${VI('next',16)}</span><span class="fmbar" role="img" aria-label="${esc(sub)}">${barra(xs,total)}</span><small>${esc(sub)}</small>`,'vcard fmcard'+(fim?' fim':''))}
/* ---------- troféus: monstro e sonho em dupla ---------- */
const derrubados=()=>FM.d?FM.d.monstros.filter(m=>cheio(doMonstro(m),+m.total||0)).length:0,realizados=()=>FM.d?FM.d.sonhos.filter(s=>cheio(doSonho(s),+s.custo||0)).length:0;
function trofeus(){if(typeof CQD==='undefined')return;
 if(!CQD.some(x=>x.id==='famonstro'))CQD.push({id:'famonstro',f:'Família',n:'Monstro em dupla',u:'n',m:()=>FM.d?{v:derrubados()}:null,L:[{v:1,t:'o',n:'Monstro em dupla',d:'Derrubaram juntos uma dívida da família.'}]});
 if(!CQD.some(x=>x.id==='fasonho'))CQD.push({id:'fasonho',f:'Família',n:'Sonho em dupla',u:'n',m:()=>FM.d?{v:realizados()}:null,L:[{v:1,t:'o',n:'Sonho em dupla',d:'Chegaram juntos num sonho da família.'}]});
 try{renderConq()}catch{}}
/* ---------- telas ---------- */
const junto=()=>panel(row('','home','Contas da casa','Aluguel, luz, mercado: meio a meio, pela renda ou uma pessoa paga. Todo mês o app faz o acerto','','var(--v-act)',false)
 +row('','flag','Sonho em dupla','A mesma meta, com quanto cada um já pôs','','var(--v-mint)',false)
 +row('','knot','Monstro em dupla','A dívida que é de vocês. Cada um bate com a sua cor','','#ffb3c7',false)
 +row('','coins','Renda da casa','Só entra se cada um quiser mostrar a sua','','#ffd27a',false));
const separado=`<div class="vcard fmsep">${VI('lock',18)}<p>Saldo, teto de hoje, gasto em cuidado e a conversa com o Dito continuam só seus. Ninguém vê tudo do outro, e qualquer um sai quando quiser.</p></div>`;
PG.familia=function(){
 if(FM.erro&&!FM.r){V_page('familia','Família',`<h1 class="ftitle">Família</h1><div class="vcard fmvazio"><p>${esc(FM.erro)}</p>${B('data-fmrecarga','Tentar de novo','vbtn s')}</div>`,{reopen:PG.familia});return}
 if(!FM.r){V_page('familia','Família',`<div class="fmmain"><h1 class="ftitle">Família</h1>
<p class="vlead">Quem divide casa junta só o que escolher. O resto continua de cada um.</p>
${head('O que fica junto')}${junto()}
${head('O que fica só seu')}${separado}
<p class="vfine fmcof">${VI('lock',14)}A família fica trancada com uma chave que nasce no seu celular. Nem o servidor nem a gente consegue ler.</p>
<div class="fmacts">${B('data-fmcria','Criar o código','vbtn p')}${B('data-fmtenho','Tenho um código','vbtn s')}</div>
<p class="vfine fmplano">Cabem até ${5} pessoas. No beta, tudo liberado.</p></div>`,{reopen:PG.familia});return}
 if(FM.semChave){V_page('familia','Família',`<div class="fmmain"><h1 class="ftitle">Família</h1><div class="vcard fmvazio"><strong>Falta a chave da família neste aparelho</strong><p>Ela fica no aparelho em que você entrou na família. Abra a Desatou lá${cofreOn()?'':' e ligue o cofre: com ele, a chave vem junto pros seus outros aparelhos'}. Sem a chave, ninguém lê o espaço da família, nem a gente.</p></div>
${panel(row('data-fmsair','close','Sair da família','Pra entrar de novo, peça um código novo','','var(--v-coral)'),'fmmt')}</div>`,{reopen:PG.familia});return}
 if(!FM.d){V_page('familia','Família','<div class="fmmain"><h1 class="ftitle">Família</h1><p class="vlead">Abrindo…</p></div>',{reopen:PG.familia});carrega().then(()=>{if(aberta())PG.familia()});return}
 const f=FM.r,d=FM.d,ms=membros(),ym=TODAY.slice(0,7),mn=mesNome(ym),A=acerto(ym),so=ms.length<2,cod=codAberto(),pend=(f.convites||[]).length;
 const gente=`<div class="fmgente">${ms.map(m=>`<span class="fmpessoa" style="--c:${m.cor}"><i></i>${esc(m.nome)}</span>`).join('')}</div>`;
 const espera=so?`<div class="vcard fmespera"><strong>Falta a outra pessoa entrar</strong><p>${cod?`Mande o código ${esc(mostra(cod.c))} pelo WhatsApp. Ele vale até ${esc(quando(cod.exp))}.`:pend?'O código está esperando. Se você perdeu, crie outro.':'Crie um código e mande pra quem vai entrar.'}</p>${cod?`<div class="fmacts">${B('data-fmmanda',VI('send',18)+'Mandar','vbtn p')}${B('data-fmcopia',VI('doc',18)+'Copiar','vbtn s')}</div>`:B('data-fmcria','Criar um código','vbtn s')}</div>`
  :ms.length+pend<f.max?panel(row(cod?'data-fmvercod':'data-fmcria','plus',cod?'Código em aberto':'Chamar mais alguém',cod?`Vale até ${esc(quando(cod.exp))}`:`Cabem até ${f.max} pessoas`,'','var(--v-act)')):'';
 const contas=d.contas.slice().sort((a,b)=>(+a.dia||99)-(+b.dia||99)||String(a.nome).localeCompare(String(b.nome))).map(c=>{const ps=(A.itens.find(x=>x.c.id===c.id)||{}).ps||[];
  const st=ps.length?`Paga por ${junta([...new Set(ps.map(p=>nomeEm(p.by)))])}`:`Falta pagar${c.dia?' · vence dia '+c.dia:''}`;
  return row(`data-fmconta="${esc(c.id)}"`,ps.length?'check':'home',esc(c.nome||'Conta'),esc(divTxt(c)+' · '+st),cash(+c.valor||0,true),ps.length?'var(--v-mint)':'var(--v-act)')}).join('');
 const gs=d.gastos.filter(g=>String(g.dia||'').slice(0,7)===ym).sort((a,b)=>String(b.dia).localeCompare(String(a.dia))||b.at-a.at);
 const meu=d.renda[FM.eu],mostram=ms.filter(m=>d.renda[m.mid]),totR=mostram.reduce((a,m)=>a+(+d.renda[m.mid].renda||0),0),totS=mostram.reduce((a,m)=>a+(+d.renda[m.mid].sobra||0),0);
 const h=`<div class="fmmain"><h1 class="ftitle">Família</h1>${gente}${espera}
${so?'':`${head('Acerto de '+mn)}<div class="vcard fmacerto">${acertoHTML(A,ym)}</div>`}
${head('Contas da casa','data-fmnova="conta"','Nova')}${contas?panel(contas):`<div class="vcard fmvazio"><p>Aluguel, luz, internet, condomínio: ponha aqui o que é da casa e escolha como dividir.</p>${B('data-fmnova="conta"','Pôr a primeira conta','vbtn s')}</div>`}
${head('Gastos da casa em '+mn,'data-fmnova="gasto"','Anotar')}${gs.length?panel(gs.map(g=>row(`data-fmgasto="${esc(g.id)}"`,'bag',esc(g.desc||'Gasto da casa'),esc(`${nomeDe(g.by)} · ${V.diaMes(g.dia)}${g.divisao==='renda'?' · pela renda':''}`),cash(+g.v||0,true),corDe(g.by))).join('')):'<p class="vfine fmdica">Mercado, farmácia, gás: anote o que você pagou pra casa e ele entra no acerto do mês.</p>'}
${head('Sonho em dupla','data-fmnova="sonho"','Novo')}${d.sonhos.length?d.sonhos.map(s=>cartao('sonho',s)).join(''):`<div class="vcard fmvazio"><p>A mesma meta, com quanto cada um já pôs.</p>${B('data-fmnova="sonho"','Criar o sonho','vbtn s')}</div>`}
${head('Monstro em dupla','data-fmnova="monstro"','Novo')}${d.monstros.length?d.monstros.map(m=>cartao('monstro',m)).join(''):`<div class="vcard fmvazio"><p>A dívida que é de vocês: financiamento, cartão da casa. Cada um bate com a sua cor.</p>${B('data-fmnova="monstro"','Pôr a dívida','vbtn s')}</div>`}
${head('Renda da casa')}${panel(`<label class="vrow fmsw" style="cursor:pointer">${icon('coins','#ffd27a')}<span class="info"><strong>Mostrar a minha renda</strong><small>${meu?`Mostrando ${cash(+meu.renda||0,true)} por mês`:'Só aparece se você quiser'}</small></span><input type="checkbox" class="sw" id="fmRenda"${meu?' checked':''}></label>`)}
${mostram.length?`<p class="vfine fmrenda">${mostram.length===ms.length&&ms.length>1?`Entra junto: ${cash(totR,true)} por mês. Sobra junto: ${cash(totS,true)}.`:`${esc(junta(mostram.map(m=>m.nome)))} ${mostram.length===1?'mostra':'mostram'} a renda. Quando todo mundo mostrar, aparece quanto entra e quanto sobra junto.`}</p>`:''}
${head('O que fica só seu')}${separado}
${panel(row('data-fmsair','close','Sair da família','O que você anotou some pra todo mundo','','var(--v-coral)'),'fmmt')}</div>`;
 V_page('familia','Família',h,{reopen:PG.familia})};
const aberta=()=>{const sb=document.getElementById('sheetBody');return !!(sb&&sb.querySelector('.fmmain'))&&!document.hidden};
/* o código pra mandar */
const linkDe=c=>location.origin+'/#familia='+mostra(c);
const textoDe=c=>`Vem dividir as contas da casa comigo na Desatou. Abre o link e confirma: ${linkDe(c)}\nO código ${mostra(c)} vale por 48 horas e uma vez só.`;
PG.fmCodigo=function(){const cod=codAberto();if(!cod){PG.familia();return}
 V_page('fmcod','Família',`<h1 class="ftitle">O código da família</h1>
<p class="vlead">Mande pra quem vai entrar. Ele vale por 48 horas e uma vez só.</p>
<div class="vcard fmcod"><span class="fmcodtx" id="fmCod">${esc(mostra(cod.c))}</span><small>Vale até ${esc(quando(cod.exp))}</small></div>
<div class="fmacts fmcol">${B('data-fmmanda',VI('send',18)+'Mandar no WhatsApp','vbtn p')}${B('data-fmcopia',VI('doc',18)+'Copiar o convite','vbtn s')}</div>
<p class="vfine fmcof">${VI('lock',14)}O código abre a chave da família, que nasceu no seu celular. Mande só pra quem vai entrar.</p>
${head('Quando a pessoa entrar')}<div class="vcard fmsep">${VI('home',18)}<p>Ela vê o seu nome e o que vai ser dividido, e confirma. Daí vocês veem as contas da casa, os gastos da casa, o sonho e o monstro em dupla, e a renda de quem quiser mostrar.</p></div>
${panel(row('data-fmcancela','close','Cancelar o código','Ninguém mais entra com ele','','var(--v-coral)'),'fmmt')}`,{reopen:PG.fmCodigo})};
PG.fmTenho=function(){V_page('fmtenho','Família',`<h1 class="ftitle">Entrar numa família</h1>
<p class="vlead">Digite o código que te mandaram.</p>
<label class="vfield fmcampo">Código<input class="vin fmcodin" id="fmCodIn" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="DESATA-XXXX-XXXX-XXXX" value="${esc(FM.entraCod?mostra(FM.entraCod):'')}"></label>
<p class="verr" id="fmErr" role="alert"></p>${B('data-fmver id="fmVer"','Continuar','vbtn p fmbtn')}`,{reopen:PG.fmTenho})};
PG.fmConfirma=function(){const x=FM.entra;if(!x){PG.fmTenho();return}
 V_page('fmconf','Família',`<h1 class="ftitle">${x.nome?'Entrar na família de '+esc(x.nome):'Entrar na família'}</h1>
<p class="vlead">${x.n===1?'Hoje tem 1 pessoa nela.':`Hoje tem ${x.n} pessoas nela.`} Veja o que vai ser dividido antes de entrar.</p>
${head('O que fica junto')}${junto()}${head('O que fica só seu')}${separado}
<p class="verr" id="fmErr" role="alert"></p>
<div class="fmacts fmcol">${B('data-fmentrar','Entrar na família','vbtn p')}${B('data-fmagoranao','Agora não','vbtn s')}</div>`,{reopen:PG.fmConfirma})};
/* uma conta da casa: quem pagou este mês e o "Eu paguei" */
const brStr=v=>v>0?String(Math.round(v*100)/100).replace('.',','):'';
PG.fmConta=function(id){const c=FM.d&&FM.d.contas.find(x=>x.id===id);if(!c){PG.familia();return}
 const ym=TODAY.slice(0,7),ps=FM.d.pagos.filter(p=>p.conta===id&&p.mes===ym),meu=ps.some(p=>p.by===FM.eu);
 V_page('fmconta','Família',`<h1 class="ftitle">${esc(c.nome||'Conta')}</h1>
<div class="vcard ngres">${VI('home',22)}<div><strong>${cash(+c.valor||0,true)} por mês</strong><small>${esc(divTxt(c))}${c.dia?' · vence dia '+c.dia:''}</small></div></div>
${head('Em '+mesNome(ym))}${ps.length?panel(ps.map(p=>row(p.by===FM.eu?`data-fmdespaga="${esc(p.id)}"`:'','check',esc(nomeDe(p.by)+(p.by===FM.eu?' pagou':' pagou')),p.by===FM.eu?'Toque pra desfazer':'',cash(+p.v||0,true),corDe(p.by),false)).join('')):'<p class="vfine fmdica">Ninguém marcou que pagou este mês.</p>'}
${meu?'':`<div class="vcard fmpaga"><label class="vfield">Quanto você pagou<input class="vin" id="fmPagV" inputmode="decimal" placeholder="R$ 0" value="${esc(brStr(+c.valor))}"></label><p class="verr" id="fmErr" role="alert"></p>${B(`data-fmpaguei="${esc(id)}"`,'Eu paguei este mês','vbtn p')}</div>`}
${panel(row(`data-fmedita="conta:${esc(id)}"`,'edit','Mudar a conta','','','var(--v-act)')+row(`data-fmapaga="contas:${esc(id)}"`,'trash','Apagar a conta','Some pra todo mundo','','var(--v-coral)'),'fmmt')}`,{reopen:()=>PG.fmConta(id)})};
/* sonho e monstro em dupla: quanto cada um pôs ou bateu */
PG.fmItem=function(tipo,id){const col=tipo==='sonho'?'sonhos':'monstros',x=FM.d&&FM.d[col].find(y=>y.id===id);if(!x){PG.familia();return}
 const xs=(tipo==='sonho'?doSonho(x):doMonstro(x)).slice().sort((a,b)=>b.at-a.at),total=+(tipo==='sonho'?x.custo:x.total)||0,fim=cheio(xs,total),soma=somaV(xs);
 const porM=membros().map(m=>({m,v:somaV(xs.filter(y=>y.by===m.mid))}));
 V_page('fmitem','Família',`<h1 class="ftitle">${esc(x.nome||'')}</h1>
<div class="vcard fmcard${fim?' fim':''} fmgrande"><span class="fmct">${VI(tipo==='sonho'?'flag':'knot',22)}<strong>${fim?(tipo==='sonho'?'Chegaram!':'Derrotado!'):`${cash(soma,true)} de ${cash(total,true)}`}</strong></span><span class="fmbar">${barra(xs,total)}</span><small>${fim?(tipo==='sonho'?'Dito e feito: vocês chegaram juntos.':'Vocês derrubaram juntos. O troféu é de todo mundo.'):`Falta ${cash(Math.max(0,total-soma),true)}`}</small></div>
<ul class="fmac-l fmporm">${porM.map(o=>`<li><i style="--c:${o.m.cor}"></i>${esc(o.m.nome)}: ${cash(o.v,true)}</li>`).join('')}</ul>
${fim?'':`<div class="vcard fmpaga"><label class="vfield">${tipo==='sonho'?'Quanto você pôs':'Quanto você pagou'}<input class="vin" id="fmPorV" inputmode="decimal" placeholder="R$ 0"></label><p class="verr" id="fmErr" role="alert"></p>${B(`data-fmpor="${tipo}:${esc(id)}"`,tipo==='sonho'?'Pôr no sonho':'Bater no monstro','vbtn p')}</div>`}
${xs.length?head('O que cada um fez')+panel(xs.slice(0,30).map(y=>row(y.by===FM.eu?`data-fmdespor="${tipo}:${esc(y.id)}"`:'',tipo==='sonho'?'coins':'knot',esc(nomeDe(y.by)),esc(V.diaMes(y.dia||TODAY)+(y.by===FM.eu?' · toque pra desfazer':'')),cash(+y.v||0,true),corDe(y.by),false)).join('')):''}
${panel(row(`data-fmedita="${tipo}:${esc(id)}"`,'edit',tipo==='sonho'?'Mudar o sonho':'Mudar a dívida','','','var(--v-act)')+row(`data-fmapaga="${col}:${esc(id)}"`,'trash',tipo==='sonho'?'Apagar o sonho':'Apagar a dívida','Some pra todo mundo','','var(--v-coral)'),'fmmt')}`,{reopen:()=>PG.fmItem(tipo,id)})};
/* formulários: conta da casa, gasto da casa, sonho e monstro em dupla */
const FORMS={
 conta:{col:'contas',t:['Nova conta da casa','Mudar a conta'],campos:c=>[{k:'nome',l:'Nome',ph:'Aluguel, luz, internet',v:c&&c.nome},{k:'valor',l:'Quanto por mês',$:1,v:c&&c.valor},{k:'dia',l:'Vence dia',n:1,ph:'5',v:c&&c.dia},
  {k:'divisao',l:'Como dividir',op:[['meio','Meio a meio'],['renda','Pela renda'],['um','Uma pessoa paga']],v:(c&&c.divisao)||'meio'},{k:'quem',l:'Quem paga',ms:1,so:'um',v:(c&&c.quem)||FM.eu}]},
 gasto:{col:'gastos',t:['Gasto da casa','Gasto da casa'],campos:()=>[{k:'desc',l:'O que foi',ph:'Mercado, farmácia, gás'},{k:'v',l:'Quanto você pagou',$:1},{k:'dia',l:'Quando',data:1,v:TODAY},
  {k:'divisao',l:'Como dividir',op:[['meio','Meio a meio'],['renda','Pela renda']],v:'meio'}]},
 sonho:{col:'sonhos',t:['Novo sonho em dupla','Mudar o sonho'],campos:s=>[{k:'nome',l:'Qual é o sonho',ph:'Viagem, sofá novo, reserva da casa',v:s&&s.nome},{k:'custo',l:'Quanto custa',$:1,v:s&&s.custo}]},
 monstro:{col:'monstros',t:['Novo monstro em dupla','Mudar a dívida'],campos:m=>[{k:'nome',l:'Qual é a dívida',ph:'Financiamento, cartão da casa',v:m&&m.nome},{k:'total',l:'Quanto falta pagar',$:1,v:m&&m.total}]}};
function campo(c,vis){const chips=(op,v)=>`<div class="vseg fmchips">${op.map(([k,l])=>B(`data-fmop="${c.k}:${esc(k)}" aria-pressed="${v===k}"`,esc(l),'vchip'+(v===k?' on':''))).join('')}</div>`;
 if(c.op)return `<div class="vfield fmcampo" data-fmgrupo="${c.k}" data-v="${esc(c.v)}"><span>${c.l}</span>${chips(c.op,c.v)}</div>`;
 if(c.ms)return `<div class="vfield fmcampo" data-fmgrupo="${c.k}" data-v="${esc(c.v)}" data-fmso="${c.so}"${vis?'':' hidden'}><span>${c.l}</span>${chips(membros().map(m=>[m.mid,m.nome]),c.v)}</div>`;
 const tp=c.$?'inputmode="decimal" placeholder="R$ 0"':c.n?`inputmode="numeric" maxlength="2" placeholder="${c.ph||''}"`:c.data?'type="date"':`maxlength="60" placeholder="${esc(c.ph||'')}"`;
 const v=c.v==null||c.v===''?'':c.$?brStr(+c.v):String(c.v);
 return `<label class="vfield fmcampo">${c.l}<input class="vin" data-fmk="${c.k}" ${tp} value="${esc(v)}"></label>`}
PG.fmForm=function(tipo,id){const F=FORMS[tipo],x=id&&FM.d&&FM.d[F.col].find(y=>y.id===id),cs=F.campos(x),div=(cs.find(c=>c.k==='divisao')||{}).v;
 V_page('fmform','Família',`<h1 class="ftitle">${F.t[id?1:0]}</h1>${cs.map(c=>campo(c,!c.so||div===c.so)).join('')}
<p class="verr" id="fmErr" role="alert"></p>${B(`data-fmsalva="${tipo}:${esc(id||'')}"`,'Salvar','vbtn p fmbtn')}`,{reopen:()=>PG.fmForm(tipo,id)})};
PG.fmSair=function(){V_page('fmsair','Família',`<h1 class="ftitle">Sair da família?</h1>
<p class="vlead">Você não precisa do aceite de ninguém. Na hora:</p>
<div class="vcard fmsep">${VI('close',18)}<p>O que você anotou (os seus pagamentos, gastos, o que pôs no sonho e no monstro e a sua renda) some pra todo mundo, e você deixa de ver o espaço da família.${membros().length<=2?' Como vocês são dois, a família é desfeita.':''}</p></div>
<div class="fmacts fmcol">${B('data-fmsairja','Sair da família','vbtn p fmperigo')}${B('data-fmagoranao','Ficar','vbtn s')}</div>`,{reopen:PG.fmSair})};
/* ---------- ações ---------- */
const erroEm=(t,m)=>{const e=document.getElementById('fmErr');if(e)e.textContent=m;else toast(m);try{hap('erro')}catch{}if(t)t.disabled=false};
const ok=m=>{try{hap('ok')}catch{}if(m)toast(m)};
async function depois(abrir){await carrega(true);abrir()}
async function criar(){const c=novoCodigo(),bus=await buscaDe(c),wk=await chaveDoCodigo(c,bus),kb=FM.fid&&chaveGuardada(FM.fid),raw=kb?unb64(kb):rnd(32);
 const emb=await cifra(wk,{k:b64(raw),nome:firstName()||''},'desatou-familia-convite:'+bus);
 const r=await GW.api('familia/convite',{body:{busca:bus,emb}});
 FM.fid=r.fid;FM.eu=r.mid;FM.K=await chaveK(raw);
 if(!kb){await guardaChave(r.fid,raw);await grava('membros',r.mid,{nome:firstName()||''})}
 ls.set(LSC,JSON.stringify({c,exp:r.expira,busca:bus}));await carrega(true)}
async function verCodigo(c){const bus=await buscaDe(c),r=await GW.api('familia/convite/'+bus),wk=await chaveDoCodigo(c,bus);let o;
 try{o=await decifra(wk,r.emb,'desatou-familia-convite:'+bus)}catch{throw new Error('Esse código não confere. Confira as letras.')}
 if(r.meu)throw new Error('Esse código é seu. Mande pra quem vai entrar.');
 return {c,bus,raw:unb64(o.k),nome:String(o.nome||'').slice(0,40),n:r.membros}}
async function entrar(x){const r=await GW.api('familia/entrar',{body:{busca:x.bus}});FM.fid=r.fid;FM.eu=r.mid;FM.K=await chaveK(x.raw);
 await guardaChave(r.fid,x.raw);await grava('membros',r.mid,{nome:firstName()||''});FM.entra=null;FM.entraCod='';ls.del(LSE);await carrega(true)}
function lerForm(tipo){const F=FORMS[tipo],o={},cs=F.campos(null);
 for(const c of cs){if(c.op||c.ms){const g=document.querySelector(`[data-fmgrupo="${c.k}"]`);o[c.k]=g?g.dataset.v:c.v;continue}
  const el=document.querySelector(`[data-fmk="${c.k}"]`),v=el?String(el.value||'').trim():'';
  if(c.$){const n=num(v)||0;if(!(n>0))return {erro:`Diga ${c.l.toLowerCase()}.`};o[c.k]=Math.round(n*100)/100}
  else if(c.n){if(!v){o[c.k]=null;continue}const n=parseInt(v,10);if(!(n>=1&&n<=31))return {erro:'O dia vai de 1 a 31.'};o[c.k]=n}
  else if(c.data){if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return {erro:'Diga o dia.'};o[c.k]=v}
  else{if(!v)return {erro:`Diga ${c.l.toLowerCase()}.`};o[c.k]=v.slice(0,60)}}
 if(o.divisao!=='um')delete o.quem;return {o}}
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-fmcria],[data-fmtenho],[data-fmver],[data-fmentrar],[data-fmagoranao],[data-fmmanda],[data-fmcopia],[data-fmvercod],[data-fmcancela],[data-fmnova],[data-fmconta],[data-fmgasto],[data-fmsonho],[data-fmmonstro],[data-fmpaguei],[data-fmdespaga],[data-fmpor],[data-fmdespor],[data-fmedita],[data-fmapaga],[data-fmsalva],[data-fmop],[data-fmsair],[data-fmsairja],[data-fmrecarga]');if(!t)return;
 e.preventDefault();e.stopImmediatePropagation();if(t.disabled)return;const ds=t.dataset;
 try{
  if('fmrecarga' in ds){FM.erro='';await carrega(true);PG.familia();return}
  if('fmcria' in ds){t.disabled=true;const tx=t.textContent;t.textContent='Criando…';await criar();ok();PG.fmCodigo();t.textContent=tx;return}
  if('fmtenho' in ds){FM.entraCod='';PG.fmTenho();return}
  if('fmver' in ds){const c=limpa((document.getElementById('fmCodIn')||{}).value);if(!valido(c)){erroEm(null,'O código tem 12 letras e números depois de DESATA. Confira.');return}
   t.disabled=true;t.textContent='Abrindo…';try{FM.entra=await verCodigo(c);PG.fmConfirma()}catch(x){t.textContent='Continuar';erroEm(t,(x&&x.message)||'Não deu pra abrir o código.')}return}
  if('fmentrar' in ds){t.disabled=true;try{await entrar(FM.entra);ok('Você entrou na família');PG.familia()}catch(x){erroEm(t,(x&&x.message)||'Não deu pra entrar.')}return}
  if('fmagoranao' in ds){FM.entra=null;back();return}
  if('fmmanda' in ds||'fmcopia' in ds){const cod=codGuardado();if(!cod){PG.familia();return}const tx=textoDe(cod.c);
   if('fmcopia' in ds){try{await navigator.clipboard.writeText(tx);ok('Copiado')}catch{toast(mostra(cod.c))}return}
   try{if(navigator.share){await navigator.share({text:tx});return}}catch(x){if(x&&x.name==='AbortError')return}
   try{window.open('https://wa.me/?text='+encodeURIComponent(tx),'_blank','noopener')}catch{}return}
  if('fmvercod' in ds){PG.fmCodigo();return}
  if('fmcancela' in ds){const cod=codGuardado();if(cod)await GW.api('familia/convite/'+cod.busca,{method:'DELETE'});ls.del(LSC);await carrega(true);ok('Código cancelado');PG.familia();return}
  if('fmnova' in ds){PG.fmForm(ds.fmnova);return}
  if('fmconta' in ds){PG.fmConta(ds.fmconta);return}
  if('fmsonho' in ds){PG.fmItem('sonho',ds.fmsonho);return}
  if('fmmonstro' in ds){PG.fmItem('monstro',ds.fmmonstro);return}
  if('fmgasto' in ds){const g=FM.d.gastos.find(x=>x.id===ds.fmgasto);if(!g)return;if(g.by!==FM.eu){toast('Só quem anotou pode apagar');return}
   if(!t.dataset.sure){t.dataset.sure=1;const s=t.querySelector('small');if(s)s.textContent='Toque de novo pra apagar';return}
   await apaga('gastos',g.id);ok('Apagado');await depois(PG.familia);return}
  if('fmop' in ds){const [k,v]=ds.fmop.split(':'),g=t.closest('[data-fmgrupo]');if(!g)return;g.dataset.v=v;
   for(const b of g.querySelectorAll('[data-fmop]')){const on=b===t;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}
   for(const so of document.querySelectorAll(`[data-fmso]`))if(k==='divisao')so.hidden=so.dataset.fmso!==v;try{hap('sel')}catch{}return}
  if('fmpaguei' in ds){const c=FM.d.contas.find(x=>x.id===ds.fmpaguei),v=num((document.getElementById('fmPagV')||{}).value||'')||0;if(!c)return;
   if(!(v>0)){erroEm(null,'Diga quanto você pagou.');return}t.disabled=true;
   await grava('pagos',nid(),{conta:c.id,mes:TODAY.slice(0,7),v:Math.round(v*100)/100});ok('Anotado no acerto do mês');await depois(()=>PG.fmConta(c.id));return}
  if('fmdespaga' in ds){if(!t.dataset.sure){t.dataset.sure=1;const s=t.querySelector('small');if(s)s.textContent='Toque de novo pra desfazer';return}
   const p=FM.d.pagos.find(x=>x.id===ds.fmdespaga);await apaga('pagos',ds.fmdespaga);ok('Desfeito');await depois(()=>p?PG.fmConta(p.conta):PG.familia());return}
  if('fmpor' in ds){const [tipo,id]=ds.fmpor.split(':'),x=FM.d[tipo==='sonho'?'sonhos':'monstros'].find(y=>y.id===id),v=num((document.getElementById('fmPorV')||{}).value||'')||0;if(!x)return;
   if(!(v>0)){erroEm(null,tipo==='sonho'?'Diga quanto você pôs.':'Diga quanto você pagou.');return}t.disabled=true;
   const total=+(tipo==='sonho'?x.custo:x.total)||0,antes=cheio(tipo==='sonho'?doSonho(x):doMonstro(x),total);
   await grava(tipo==='sonho'?'aportes':'golpes',nid(),{[tipo]:id,v:Math.round(v*100)/100,dia:TODAY});await carrega(true);
   const agora=cheio(tipo==='sonho'?doSonho(x):doMonstro(x),total);
   ok(!antes&&agora?(tipo==='sonho'?'Dito e feito! Vocês chegaram no sonho':'Dito e feito! Vocês derrubaram o monstro'):tipo==='sonho'?'Posto no sonho':'Golpe dado');PG.fmItem(tipo,id);return}
  if('fmdespor' in ds){if(!t.dataset.sure){t.dataset.sure=1;const s=t.querySelector('small');if(s)s.textContent='Toque de novo pra desfazer';return}
   const [tipo,id]=ds.fmdespor.split(':'),col=tipo==='sonho'?'aportes':'golpes',y=FM.d[col].find(z=>z.id===id);await apaga(col,id);ok('Desfeito');await depois(()=>y?PG.fmItem(tipo,y[tipo]):PG.familia());return}
  if('fmedita' in ds){const [tipo,id]=ds.fmedita.split(':');PG.fmForm(tipo,id);return}
  if('fmapaga' in ds){if(!t.dataset.sure){t.dataset.sure=1;const s=t.querySelector('small');if(s)s.textContent='Toque de novo pra apagar pra todo mundo';return}
   const [col,id]=ds.fmapaga.split(':');await apaga(col,id);ok('Apagado');await depois(PG.familia);return}
  if('fmsalva' in ds){const [tipo,id]=ds.fmsalva.split(':'),r=lerForm(tipo);if(r.erro){erroEm(null,r.erro);return}t.disabled=true;
   const F=FORMS[tipo],x=id&&FM.d[F.col].find(y=>y.id===id),nv=id||nid();await grava(F.col,nv,{...(x?{nome:x.nome}:{}),...r.o});
   ok(tipo==='gasto'?'Anotado no acerto do mês':'Salvo');await depois(()=>tipo==='conta'&&id?PG.fmConta(id):tipo==='sonho'||tipo==='monstro'?PG.fmItem(tipo,nv):PG.familia());return}
  if('fmsair' in ds){PG.fmSair();return}
  if('fmsairja' in ds){t.disabled=true;const fid=FM.fid;await GW.api('familia/sair',{method:'POST'});esquece(fid);Object.assign(FM,{r:null,fid:'',eu:'',K:null,d:null,sig:''});ok('Você saiu da família');PG.familia();return}
 }catch(x){erroEm(t,(x&&x.message)||'Não deu certo agora. Tenta de novo.')}},true);
// mostrar a renda: o que entra (e o que sobra) do roteiro de cada um, só se a pessoa ligar
document.addEventListener('change',async e=>{const t=e.target;if(!t||t.id!=='fmRenda')return;t.disabled=true;
 try{if(t.checked){let b=null;try{b=PLANO.base()}catch{}if(!b||!(b.R>0)){t.checked=false;toast('Conte a sua renda em Dados e respostas primeiro');return}
   await grava('renda',FM.eu,{renda:Math.round(b.R),sobra:Math.round(Math.max(0,b.G))});ok('A família vê a sua renda')}
  else{await apaga('renda',FM.eu);ok('A sua renda saiu da família')}
  await depois(PG.familia)}catch(x){t.checked=!t.checked;toast((x&&x.message)||'Não deu certo agora')}finally{t.disabled=false}},true);
/* ---------- Meu perfil › Família ---------- */
const subFam=()=>{if(!FM.r)return 'Contas da casa, sonho e monstro em dupla';const ms=membros().filter(m=>!m.eu);return ms.length?'Você e '+junta(ms.map(m=>m.nome)):'Esperando a outra pessoa entrar'};
function poeLinha(){const sb=document.getElementById('sheetBody');if(!sb||sb.querySelector('[data-vpage="familia"]'))return;
 const ref=sb.querySelector('.vpanel [data-vpage="plano"]'),pn=ref&&ref.closest('.vpanel');if(!pn)return;
 pn.insertAdjacentHTML('afterend',`<div class="vpanel fmlinha">${row('data-vpage="familia"','home','Família',esc(subFam()),'','#ffd27a')}</div>`)}
{const _ms=menuSheet;menuSheet=function(){const r=_ms.apply(this,arguments);try{poeLinha()}catch(x){console.warn('família',x)}return r}}
/* ---------- o link do convite (#familia=...) e a carga de fundo ---------- */
try{const m=String(location.hash||'').match(/familia=([A-Za-z0-9-]+)/);if(m){const c=limpa(decodeURIComponent(m[1]));if(valido(c))ls.set(LSE,JSON.stringify({c,at:Date.now()}));history.replaceState(null,'',location.pathname+location.search)}}catch{}
const pedido=()=>{try{const x=JSON.parse(ls.get(LSE)||'null');if(x&&Date.now()-x.at<48*3600e3)return x.c;ls.del(LSE)}catch{}return ''};
let tentou=0;const inicio=setInterval(async()=>{tentou++;if(tentou>120){clearInterval(inicio);return}
 if(!(window.claude&&claude.authed&&claude.authed())||!S.settingsFresh)return;clearInterval(inicio);
 await carrega();const c=pedido();
 if(c&&!FM.r){FM.entraCod=c;PG.fmTenho();const b=document.getElementById('fmVer');if(b)b.click()}},1000);
// com a família aberta, o que os outros anotam aparece sozinho
setInterval(async()=>{if(!FM.r||!aberta())return;const s0=FM.sig;await carrega(true);if(aberta()&&FM.sig!==s0)PG.familia()},20000);
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.familia={estado:()=>({r:FM.r&&{fid:FM.r.fid,eu:FM.r.eu,membros:FM.r.membros,convites:FM.r.convites,docs:(FM.r.docs||[]).length},d:FM.d,semChave:FM.semChave,nomes:membros().map(m=>m.nome)}),
 carrega:()=>carrega(true),abre:()=>PG.familia(),acerto:ym=>FM.d?acerto(ym||TODAY.slice(0,7)):null,codigo:()=>codGuardado(),trofeus:()=>({monstros:derrubados(),sonhos:realizados()})}},0);
})();
