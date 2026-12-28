/* ================= DESATOU · conectar o banco, passo a passo =================
   O guia dos três códigos da Pluggy, igual nos três lugares: primeiro acesso ('ob'), Conectar o banco ('wb') e
   Outro banco ('vb', que só pede o Item ID). Cada passo abre a página certa, e o do Item ID tem um desenho que mostra
   onde ele fica: no Pluggy Passport (o antigo Meu Pluggy), em Acesso via API › Conexões na API, embaixo do nome do
   banco, depois que aparece "Disponível na API". Fonte: https://passport.pluggy.ai/api-guide
   O Client Secret só aparece uma vez no site deles. Por isso ele é o primeiro campo, e um erro nunca apaga o que já
   foi colado: marca só o código errado. O que foi colado fica na memória da página, nunca guardado no aparelho. */
window.GBK=(()=>{
const SITE='https://passport.pluggy.ai',API=SITE+'/acesso-api';
const ID={ob:{sec:'obBkSec',id:'obBkId',item:'obBkItem'},wb:{sec:'wbSec',id:'wbId',item:'wbItem'},vb:{item:'vbItem'}};
const NOME={sec:'Client Secret',id:'Client ID',item:'Item ID'};
const V=()=>window.VIO||{},vi=(k,n)=>V().VI?V().VI(k,n):'',toque=k=>{const h=V().hap||window.GWhap;h&&h(k)};
const el=(k,c)=>document.getElementById((ID[k]||{})[c]),raiz=k=>document.querySelector(`.gb[data-gb="${k}"]`);
let mem={};
const EX='a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d';

/* ---------- o que aparece ---------- */
const idErro=(k,c)=>k==='vb'?'vbErr':k+'-'+c+'-e';
const campo=(k,c)=>`<div class="gb-f" data-gbf="${c}"><label for="${ID[k][c]}">${NOME[c]}</label>
 <span class="gb-in"><input id="${ID[k][c]}"${c==='sec'?' type="password"':''} autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="cole aqui" enterkeyhint="${c==='item'?'done':'next'}" aria-describedby="${idErro(k,c)}"><button type="button" class="gb-colar" data-gbcola="${k}:${c}"><span>Colar</span>${vi('check',18)}</button></span>
 <p class="gb-e" id="${idErro(k,c)}" role="alert"></p></div>`;
const abre=(url,t)=>`<a class="gb-l" href="${url}" target="_blank" rel="noopener">${t}${vi('upRight',16)}</a>`;
const passo=(n,t,x)=>`<section class="gb-p" data-gbp="${n}"><h2><i aria-hidden="true"><b>${n}</b>${vi('check',17)}</i>${t}</h2>${x}</section>`;
const mapa=()=>`<div class="gb-mapa" role="img" aria-label="Desenho da página da Pluggy: em Conexões na API, o Item ID é o código embaixo do nome do banco."><div aria-hidden="true">
 <p class="gb-url">passport.pluggy.ai</p><p class="gb-onde">Conexões na API</p>
 <div class="gb-bco"><span class="gb-ico">${vi('bank',19)}</span><b>Seu banco</b><em>Disponível na API</em>
 <span class="gb-cod"><code>${EX}</code><svg class="gb-fio" viewBox="0 0 92 84" fill="none"><defs><linearGradient id="gbFio" x1="0" y1="0" x2="0" y2="84" gradientUnits="userSpaceOnUse"><stop stop-color="#ceb7ff"/><stop offset=".45" stop-color="#bc82f3"/><stop offset=".75" stop-color="#ff87a0"/><stop offset="1" stop-color="#ffb175"/></linearGradient></defs><path pathLength="1" d="M20 0C20 21 27 35 43 37c14 1.700 21-7 17-15.500-4-8-16.500-6-17 5C42.500 40 56 48 56 79"/></svg></span></div>
 </div></div>`;
function passos(k){const outro=k==='vb',ajuda=(t,x)=>`<details class="gb-aj"><summary>${t}${vi('down',17)}</summary>${x}</details>`;
 setTimeout(()=>liga(k));
 return `<div class="gb" data-gb="${k}">
 ${passo(1,outro?'Conecte o outro banco':'Entre e conecte seu banco',`<p>${outro?'No Pluggy Passport, adicione o outro banco na <b>Carteira</b>.':'Crie sua conta no Pluggy Passport, o antigo Meu Pluggy, e adicione seu banco na <b>Carteira</b>.'}</p>${abre(SITE,'Abrir o Pluggy Passport')}`)}
 ${outro?passo(2,'Libere esse banco',`<p>Em <b>Acesso via API</b>, marque o banco novo em <b>Conexões na API</b>. Ele não entra sozinho.</p>${abre(API,'Abrir Acesso via API')}`)
  :passo(2,'Crie o acesso',`<p>Em <b>Acesso via API</b>, crie um time pessoal se ele pedir, marque seu banco e toque em <b>Criar acesso</b>.</p>${abre(API,'Abrir Acesso via API')}<p class="gb-av">${vi('lock',18)}<span>Copie o Client Secret primeiro: ele só aparece uma vez.</span></p>${campo(k,'sec')}${campo(k,'id')}`)}
 ${passo(3,'Copie o Item ID',`<p>Em <b>Conexões na API</b>, espere aparecer <b>Disponível na API</b>. O Item ID é o código comprido embaixo do nome do banco.</p>${mapa()}${campo(k,'item')}`)}
 <div class="gb-ajs">${ajuda('Não acho Acesso via API',`<p>A Pluggy ainda não liberou pra todas as contas. Dá pra pedir no suporte deles. Enquanto isso, mande o extrato: funciona sem conectar o banco.</p><button type="button" class="gb-l" ${k==='ob'?'data-bkm="arquivo"':'data-vcx="extrato"'}>Mandar o extrato</button>`)}
 ${outro?'':ajuda('Perdi o Client Secret','<p>Ele não aparece de novo. Em Acesso via API, toque em <b>Gerar novo secret</b> e cole o novo aqui.</p>')}</div></div>`}

/* ---------- os códigos ---------- */
/* copiou com o rótulo ou com texto em volta: fica só o código. Devolve o que achou pra cada campo */
const cod=s=>String(s||'').split(/[\s"'`,;:=]+/).filter(x=>/^[\w-]{8,200}$/.test(x)&&/\d/.test(x));
const depois=(s,re)=>{const m=re.exec(s);return m?cod(s.slice(m.index+m[0].length))[0]||'':''};
function separa(txt,c){const s=String(txt||'').trim(),r={};if(!s)return r;
 const id=depois(s,/client[\s_-]*id/i),sec=depois(s,/client[\s_-]*secret/i),item=depois(s,/item[\s_-]*id/i);
 if(id)r.id=id;if(sec)r.sec=sec;if(item)r.item=item;
 if(id&&id===sec)delete r[c==='id'?'sec':'id']; // só um código depois dos dois nomes: é do campo que pediu
 if(!r[c])r[c]=/\s/.test(s)?cod(s)[0]||'':s.replace(/^["'`]+|["'`]+$/g,'');
 return r}
function poe(k,r){for(const c in r){const i=el(k,c);if(i&&r[c]){i.value=r[c];guarda(k,c)}}}
function guarda(k,c){const i=el(k,c);if(!i)return;(mem[k]=mem[k]||{})[c]=i.value;falha(k,c,'')}
function pinta(k){const g=raiz(k);if(!g)return;const t=c=>{const i=el(k,c);return !!(i&&i.value.trim())&&!i.closest('.gb-f').classList.contains('ruim')};
 for(const c in ID[k]){const f=g.querySelector(`[data-gbf="${c}"]`);if(f){f.classList.toggle('ok',t(c));f.querySelector('.gb-colar').setAttribute('aria-label',(t(c)?'Colar de novo o ':'Colar o ')+NOME[c])}}
 const d2=k==='vb'?t('item'):t('sec')&&t('id');[[1,d2],[2,d2],[3,t('item')]].forEach(([n,ok])=>{const p=g.querySelector(`[data-gbp="${n}"]`);p&&p.classList.toggle('ok',ok)})}
function falha(k,c,msg){const g=raiz(k),f=g&&g.querySelector(`[data-gbf="${c}"]`);if(!f)return;f.classList.toggle('ruim',!!msg);f.querySelector('.gb-e').textContent=msg||'';const i=el(k,c);msg?i.setAttribute('aria-invalid','true'):i.removeAttribute('aria-invalid');pinta(k)}
/* leva a pessoa até o código que precisa de atenção */
function vai(k,c){const f=raiz(k)&&raiz(k).querySelector(`[data-gbf="${c}"]`);if(!f)return;const p=c==='item'?f.closest('.gb-p'):f;p.scrollIntoView({block:'center',behavior:V().calm&&V().calm()?'auto':'smooth'})}
const PEDACO=/^[0-9a-f]{8}(-[0-9a-f]{0,12}){0,4}$/i; // começa como um código da Pluggy e para no meio
/* confere aqui mesmo antes de ir pro servidor. Devolve {sec,id,item}, ou null quando já mostrou o que falta */
function le(k){const v={},er=[];for(const c in ID[k]){v[c]=(el(k,c)||{value:''}).value.trim();falha(k,c,'')}
 for(const c in v)if(!v[c])er.push([c,`Cole o ${NOME[c]}.`]);else if(c!=='sec'&&v[c].length<36&&PEDACO.test(v[c]))er.push([c,'Parece que faltou um pedaço. Copie o código inteiro, com os traços.']);
 const tem=c=>er.some(x=>x[0]===c);
 if(v.item&&!tem('item')&&(v.item===v.id||v.item===v.sec))er.push(['item',`Esse é o ${v.item===v.id?'Client ID':'Client Secret'}. O Item ID é outro código, embaixo do nome do banco.`]);
 else if(v.id&&v.id===v.sec)er.push(['id','É o mesmo código do Client Secret. O Client ID é outro.']);
 if(!er.length)return v;er.forEach(([c,m])=>falha(k,c,m));toque('leve');vai(k,Object.keys(v).find(tem));return null}
/* a resposta do servidor vira o recado no campo certo; o que não é de um código só fica no último campo */
function erro(k,x){const c=x&&x.code;toque('leve');
 if(c==='needs_reauth'&&k!=='vb'){falha(k,'sec','A Pluggy não aceitou. Confere se um não foi no lugar do outro. Se perdeu o Client Secret, gere um novo em Acesso via API.');falha(k,'id','Confere este também.');vai(k,'sec');return}
 falha(k,'item',c==='not_found'?'Não achei esse Item ID na sua conta. Vê se já aparece Disponível na API e copia o código embaixo do nome do banco.'
  :c==='item'?'A Pluggy não liberou esse Item ID. Em Conexões na API, marque esse banco e espere aparecer Disponível na API.'
  :c==='limit'?'Você já tem o máximo de bancos.':c==='dup'||c==='format'||c==='needs_reauth'?x.message
  :c==='offline'?'Sem internet agora. Seus códigos continuam aqui.':'A Pluggy não respondeu agora. Seus códigos continuam aqui: tenta de novo em 1 minuto.');vai(k,'item')}

/* ---------- toques ---------- */
function liga(k){const g=raiz(k);if(!g||g._gb)return;g._gb=1;const m=mem[k]||{};for(const c in m){const i=el(k,c);if(i&&!i.value)i.value=m[c]}pinta(k);
 const d=g.querySelector('.gb-mapa');if(!('IntersectionObserver' in window)){d.classList.add('foi');return}
 const o=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){d.classList.add('foi');o.disconnect()}},{threshold:.75});o.observe(d)}
const dono=i=>{for(const k in ID)for(const c in ID[k])if(ID[k][c]===i.id)return [k,c];return null};
document.addEventListener('input',e=>{const d=e.target&&e.target.id&&dono(e.target);if(d)guarda(...d)});
/* "Próximo" no teclado leva pro próximo código que falta; sem nenhum faltando, é o mesmo que tocar em Conectar */
document.addEventListener('keydown',e=>{const d=e.key==='Enter'&&e.target&&e.target.id&&dono(e.target);if(!d)return;const n=Object.keys(ID[d[0]]).map(c=>el(d[0],c)).find(i=>i&&!i.value.trim());
 if(n){e.preventDefault();n!==e.target&&n.focus()}else if(d[0]==='vb'){e.preventDefault();const b=document.getElementById('vbAdd');b&&b.click()}});
document.addEventListener('paste',e=>{const d=e.target&&e.target.id&&dono(e.target);if(!d)return;const t=e.clipboardData&&e.clipboardData.getData('text');if(!t||!/\s/.test(t.trim()))return;
 const r=separa(t,d[1]);if(!r[d[1]])return;e.preventDefault();poe(d[0],r)});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-gbcola]');if(!b)return;e.preventDefault();e.stopPropagation();
 const [k,c]=b.dataset.gbcola.split(':'),i=el(k,c);let t='';
 try{t=await navigator.clipboard.readText()}catch{i&&i.focus();falha(k,c,'Segure o dedo no campo e toque em Colar.');return}
 const r=separa(t,c);if(!r[c]){falha(k,c,`Não tem nenhum código copiado. Copie o ${NOME[c]} na Pluggy e toque em Colar.`);return}
 poe(k,r);toque('sel')},true);
return {passos,le,erro,separa,zera:k=>{delete mem[k]},SITE,API}})();
