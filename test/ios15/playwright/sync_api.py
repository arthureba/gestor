"""O Playwright que os testes do app usam, só que por baixo é o WebKit 2.36, da geração do Safari do iOS 15.
Cada contexto abre um navegador próprio e um espelho do servidor de teste. O espelho põe na página a máscara do iOS 15 (tira o
que o Safari dele não tem), os init scripts do teste e um ouvinte de erros, e é por ele que passam route() e os pedidos."""
import atexit, base64, fnmatch, http.client, http.server, json, os, queue, re, signal, socketserver, subprocess, sys, threading, time, urllib.error, urllib.parse, urllib.request
MB = '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.0/MiniBrowser'
AQUI = os.path.dirname(os.path.abspath(__file__))
SERV = int(os.environ.get('SERV', 8787)); TELA = os.environ.get('TELA', ':77'); PORTA0 = int(os.environ.get('PORTA0', 9100))
FALHA = float(os.environ.get('ESPERA', 12)) * 1000
UA15 = 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_8_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6.8 Mobile/15E148 Safari/604.1'
class Error(Exception): pass
class TimeoutError(Error): pass
class SemSuporte(Error): pass
SEMPROXY = urllib.request.build_opener(urllib.request.ProxyHandler({}))
_porta = [PORTA0]
def porta(): _porta[0] += 1; return _porta[0]

MASCARA = r"""<script>(()=>{const F=window.fetch.bind(window),B=[];let t=0;
/* pergunta dos testes, não do app (Safari 17.4) */if(!Element.prototype.checkVisibility)Element.prototype.checkVisibility=function(){return !!this.getClientRects().length&&getComputedStyle(this).visibility==='visible'};
const manda=()=>{t=0;const c=B.splice(0);try{F('/__log',{method:'POST',body:JSON.stringify(c),keepalive:true}).catch(()=>{})}catch(e){}};
const poe=(q,m)=>{B.push([q,String(m).slice(0,1500)]);if(!t)t=setTimeout(manda,0)};
addEventListener('error',e=>{if(e.message&&!/ResizeObserver loop/.test(e.message)&&!(e.message==='Script error.'&&!e.filename))poe('pageerror',e.message+(e.error&&e.error.stack?' | '+String(e.error.stack).split('\n').slice(0,6).join(' < '):' @ '+(e.filename||'')+':'+e.lineno));else if(e.target&&e.target.tagName&&!/fonts\.g/.test(e.target.href||''))poe('error','Failed to load resource: '+(e.target.src||e.target.href||''))},true);
addEventListener('unhandledrejection',e=>poe('pageerror',(e.reason&&(e.reason.message||e.reason.name)||e.reason||'?')+(e.reason&&e.reason.stack?' | '+String(e.reason.stack).split('\n').slice(0,6).join(' < '):'')));
for(const k of ['error','warn','log','info'])(o=>console[k]=function(...a){try{poe(k==='warn'?'warning':k,a.map(x=>x&&x.message?x.message:typeof x==='object'?JSON.stringify(x):String(x)).join(' '))}catch(e){}return o.apply(console,a)})(console[k]);
for(const k of ['Notification','PushManager','PushSubscription','VideoDecoder','VideoEncoder','EncodedVideoChunk','VideoFrame','AudioDecoder','AudioEncoder','CloseWatcher','OffscreenCanvas','CompressionStream','DecompressionStream','ViewTransition'])try{delete window[k]}catch(e){}
for(const k of ['setAppBadge','clearAppBadge','wakeLock','userActivation'])try{delete Navigator.prototype[k];delete navigator[k]}catch(e){}
try{delete ServiceWorkerRegistration.prototype.showNotification;delete ServiceWorkerRegistration.prototype.pushManager;delete ServiceWorkerRegistration.prototype.getNotifications}catch(e){}
/* o Safari tem, o WebKit de Linux não: menu de compartilhar e área de transferência respondem que sim */
if(!navigator.storage)try{Object.defineProperty(navigator,'storage',{value:{persist:async()=>true,estimate:async()=>({})},configurable:true})}catch(e){}
if(!navigator.clipboard)try{let c='';Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{c=String(t)},readText:async()=>c},configurable:true})}catch(e){}
try{for(const [k,f] of [['width',()=>innerWidth],['height',()=>innerHeight]])Object.defineProperty(screen,k,{get:f,configurable:true})}catch(e){} // a tela do aparelho é a da janela
{const C=window.AudioContext;if(C){const r=C.prototype.resume;C.prototype.resume=function(){return r.call(this).catch(()=>{})}}} // sem placa de som no laboratório
// movimento reduzido: só a parte que o app pergunta pelo matchMedia (a do CSS não muda)
{const M=window.matchMedia.bind(window),L=new Set(),on=()=>{try{return localStorage.getItem('__rm')==='1'}catch(e){return false}};window.matchMedia=q=>/prefers-reduced-motion/.test(q)?{get matches(){return /no-preference/.test(q)?!on():on()},media:q,onchange:null,addEventListener:(t,f)=>L.add(f),removeEventListener:(t,f)=>L.delete(f),addListener:f=>L.add(f),removeListener:f=>L.delete(f)}:M(q);
window.__rm=v=>{localStorage.setItem('__rm',v?'1':'');L.forEach(f=>{try{f({matches:v})}catch(e){}})}}
/*PUSH*/
})()</script><style>:where(button,input,select,textarea){margin:0}</style>"""
# TESTE_PUSH=1: o motor é o antigo, mas a página acha que recebe notificação (pra seguir os testes que falam dela até o fim)
PUSH = os.environ.get('TESTE_PUSH') == '1'
if PUSH: MASCARA = MASCARA.replace('/*PUSH*/', "window.PushManager=function PushManager(){};window.Notification=Object.assign(function Notification(){},{permission:'default',requestPermission:async()=>'default'});")
CSSX = ((b'overflow-x:clip', b'overflow-x:x-clip'), (b'overflow-y:clip', b'overflow-y:x-clip'), (b'overflow:clip', b'overflow:x-clip'), (b'container-type', b'x-container-type'), (b'@container', b'@media not all and (min-width:1px) or'))

# ---------- espelho ----------
class Pedido:
    def __init__(s, m, url, corpo, h): s.method, s.url, s._b, s.headers = m, url, corpo, h; s.resource_type = 'document' if 'text/html' in h.get('accept', '') else 'fetch'
    @property
    def post_data(s): return s._b.decode('utf8', 'replace') if s._b else None
    @property
    def post_data_buffer(s): return s._b
    @property
    def post_data_json(s): return json.loads(s._b) if s._b else None
    def is_navigation_request(s): return s.resource_type == 'document'
class Rota:
    def __init__(s, p): s.request = p; s.r = None; s.ev = threading.Event()
    def _fim(s, r):
        if s.r is None: s.r = r; s.ev.set()
    def fulfill(s, status=None, body=None, headers=None, content_type=None, json=None, path=None, response=None):
        h = dict(headers if headers is not None else response.headers if response else {}); status = status or (response.status if response else 200); body = body if body is not None else (response._b if response else b'')
        if json is not None: body = __import__('json').dumps(json); h.setdefault('content-type', 'application/json')
        if path: body = open(path, 'rb').read()
        if content_type: h['content-type'] = content_type
        s._fim(('ok', status, body.encode() if isinstance(body, str) else body, h))
    def continue_(s, **k): s._fim(('segue', k))
    fallback = continue_
    def abort(s, *a): s._fim(('corta',))
    def fetch(s, **k): # vai no servidor e traz a resposta, sem entregar pra página ainda
        p = s.request; c = http.client.HTTPConnection('127.0.0.1', SERV, timeout=90); h = {k: v for k, v in p.headers.items() if k not in ('host', 'accept-encoding', 'connection', 'origin', 'referer')}; h['host'] = '127.0.0.1:8787'
        c.request(p.method, p.url.split(':8787', 1)[1], p._b, h); r = c.getresponse(); d = r.read()
        return Resp(r.status, d, {a: b for a, b in r.getheaders() if a.lower() not in ('content-length', 'transfer-encoding', 'connection', 'content-encoding', 'etag')}, p.url)
def casa(pat, url):
    if callable(pat): return pat(url)
    if hasattr(pat, 'search'): return bool(pat.search(url))
    rx = re.escape(pat).replace(r'\*\*/', '(?:.*/)?').replace(r'\*\*', '.*').replace(r'\*', '[^/]*').replace(r'\?', '\\?')
    return bool(re.fullmatch(rx, url))
class Espelho:
    def __init__(s, ctx):
        s.ctx, s.porta, s.fora, s.atraso = ctx, porta(), False, 0; e = s
        class H(http.server.BaseHTTPRequestHandler):
            protocol_version = 'HTTP/1.1'
            def log_message(self, *a): pass
            def do(self):
                n = int(self.headers.get('content-length') or 0); b = self.rfile.read(n) if n else None
                if self.path == '/__log':
                    try:
                        for q, m in json.loads(b): e.ctx._ev.put((q, m))
                    except Exception: pass
                    self.send_response(204); self.send_header('content-length', '0'); self.end_headers(); return
                url = 'http://127.0.0.1:8787' + self.path; h = {k.lower(): v for k, v in self.headers.items()}
                p = Pedido(self.command, url, b, h); e.ctx._ev.put(('request', p))
                if e.fora: self.close_connection = True; self.connection.close(); return
                if e.atraso: time.sleep(e.atraso)
                for pat, fn in list(reversed(e.ctx._rotas)):
                    if not casa(pat, url): continue
                    r = Rota(p)
                    try: fn(r)
                    except TypeError: fn(r, p)
                    r.ev.wait(60)
                    if r.r and r.r[0] == 'corta': self.close_connection = True; self.connection.close(); return
                    if r.r and r.r[0] == 'ok':
                        _, st, corpo, hh = r.r; self.responde(st, corpo, hh); return
                    break
                c = http.client.HTTPConnection('127.0.0.1', SERV, timeout=90); hs = {k: v for k, v in h.items() if k not in ('host', 'accept-encoding', 'connection')}; hs['host'] = '127.0.0.1:8787'
                for k in ('origin', 'referer'):
                    if k in hs: hs[k] = re.sub(r'(127\.0\.0\.1|localhost):%d' % e.porta, '127.0.0.1:8787', hs[k])
                try: c.request(self.command, self.path, b, hs); r = c.getresponse(); d = r.read()
                except Exception: self.close_connection = True; self.connection.close(); return
                hh = [(k, v) for k, v in r.getheaders() if k.lower() not in ('content-length', 'transfer-encoding', 'connection', 'content-encoding', 'etag')]
                self.responde(r.status, d, hh)
            def responde(self, st, d, hh):
                hh = list(hh.items()) if isinstance(hh, dict) else hh; ct = next((v for k, v in hh if k.lower() == 'content-type'), '')
                if ('text/html' in ct or (not ct and d[:15].lower().startswith(b'<!doctype'))) and b'<head' in d:
                    for a, x in CSSX: d = d.replace(a, x)
                    ini = MASCARA + ''.join('<script>' + t.replace('</script', '<\\/script') + '\n</script>' for t in e.ctx._ini + (e.ctx._vez._ini if e.ctx._vez else []))
                    i = d.find(b'>', d.find(b'<head')) + 1; d = d[:i] + ini.encode() + d[i:]
                hh = [(k, v if k.lower() != 'content-security-policy' else v.replace("script-src ", "script-src 'unsafe-eval' ")) for k, v in hh] # o evaluate() dos testes usa eval
                hh = [(k, re.sub(r';\s*Secure', '', v, flags=re.I) if k.lower() == 'set-cookie' else v) for k, v in hh] # em http, o WebKit recusa cookie Secure até no 127.0.0.1
                try:
                    self.send_response(st)
                    for k, v in hh: self.send_header(k, v)
                    self.send_header('content-length', str(len(d))); self.end_headers()
                    if self.command != 'HEAD': self.wfile.write(d)
                except Exception: pass
            do_GET = do_POST = do_PUT = do_DELETE = do_PATCH = do_HEAD = do_OPTIONS = do
        class S(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True; allow_reuse_address = True; request_queue_size = 64
        s.s = S(('127.0.0.1', s.porta), H); s.s.handle_error = lambda *a: None; threading.Thread(target=s.s.serve_forever, daemon=True).start()
    def ida(s, u): return re.sub(r'^(https?://(?:127\.0\.0\.1|localhost)):8787', r'\1:%d' % s.porta, u)
    def volta(s, u): return re.sub(r':%d\b' % s.porta, ':8787', u or '')
    def fim(s): threading.Thread(target=s.s.shutdown, daemon=True).start()

# ---------- WebDriver ----------
class Motor:
    def __init__(s, ua, args=()):
        env = dict(os.environ, DISPLAY=TELA, WEBKIT_DISABLE_COMPOSITING_MODE='1', LIBGL_ALWAYS_SOFTWARE='1', NO_AT_BRIDGE='1', GDK_BACKEND='x11', TZ='America/Sao_Paulo', LANG='pt_BR.UTF-8', XDG_CONFIG_HOME=os.path.join(AQUI, '..', 'gtk'))
        for k in ('HTTPS_PROXY', 'https_proxy', 'HTTP_PROXY', 'http_proxy', 'ALL_PROXY', 'all_proxy'): env.pop(k, None)
        if not os.path.exists('/tmp/.X11-unix/X' + TELA[1:]):
            subprocess.Popen(['Xvfb', TELA, '-screen', '0', '1600x1400x24'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True); time.sleep(1.4)
        s.p = porta(); s.base = 'http://127.0.0.1:%d' % s.p; s.sid = None
        s.proc = subprocess.Popen(['dbus-run-session', '--', 'WebKitWebDriver', '--port=%d' % s.p], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True); atexit.register(s.fim)
        for i in range(40):
            try: s.req('GET', '/status'); break
            except Exception: time.sleep(.15)
        r = s.req('POST', '/session', {'capabilities': {'alwaysMatch': {'webkitgtk:browserOptions': {'binary': MB, 'args': ['--automation', '--user-agent=' + ua, *args]}}}}); s.sid = r['sessionId']
        s.req('POST', '/timeouts', {'script': 90000, 'pageLoad': 60000, 'implicit': 0}); s.atual = None
    def req(s, m, p, b=None):
        d = json.dumps(b if b is not None else {}).encode() if m != 'GET' else None
        q = urllib.request.Request(s.base + (('/session/' + s.sid) if s.sid else '') + p, data=d, method=m, headers={'content-type': 'application/json'})
        try: r = json.load(SEMPROXY.open(q, timeout=120))
        except urllib.error.HTTPError as e: x = json.load(e)['value']; raise Error(x.get('error', '') + ': ' + str(x.get('message', ''))[:400])
        return r['value']
    def fim(s):
        if s.sid:
            try: s.req('DELETE', '')
            except Exception: pass
            s.sid = None
        try: os.killpg(s.proc.pid, signal.SIGTERM)
        except Exception: pass

# acha elementos com a escrita do Playwright: css, :has-text(), :visible, text=, >> nth=, >> visible=true
ACHA = r"""(sel,raiz)=>{const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'},nm=s=>(s||'').replace(/\s+/g,' ').trim();
let set=[raiz||document];for(let p of String(sel).split(' >> ')){p=p.trim();let m;
if(m=/^nth=(-?\d+)$/.exec(p)){const n=+m[1];set=[set[n<0?set.length+n:n]].filter(Boolean);continue}
if(p==='visible=true'){set=set.filter(vis);continue}
if(/^text=/.test(p)||/^".*"$/.test(p)){let t=p.replace(/^text=/,'');const ex=/^["'].*["']$/.test(t);if(ex)t=t.slice(1,-1);const ok=e=>{const x=nm(e.innerText!=null?e.innerText:e.textContent);return ex?x===t:x.toLowerCase().includes(t.toLowerCase())},o=[];
for(const r of set)for(const e of (r===document?document.body:r).querySelectorAll('*'))if(!/^(SCRIPT|STYLE)$/.test(e.tagName)&&ok(e)&&![...e.children].some(ok))o.push(e);set=o;continue}
const o=new Set(),partes=p.split(/,(?![^()\[\]]*[)\]])/);for(const q of partes){let c=q.trim(),f=[];
c=c.replace(/:has-text\((["'])(.*?)\1\)/g,(_,a,t)=>{f.push(e=>nm(e.textContent).toLowerCase().includes(t.toLowerCase()));return ''}).replace(/:visible/g,()=>{f.push(vis);return ''});
for(const r of set)for(const e of r.querySelectorAll(c||'*'))if(f.every(g=>g(e)))o.add(e)}
set=[...o];if(set.length>1)set.sort((a,b)=>a.compareDocumentPosition(b)&4?-1:1)}return set}"""
VIS = "e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'}"
# ANOTA=arquivo: a cada foto, procura o que costuma quebrar no Safari antigo (grade esticada, coisa sem tamanho, página mais larga que a tela)
AUDITA = r"""()=>{const o=[],nome=e=>(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\s+/).slice(0,3).join('.'):e.tagName.toLowerCase()),vis=e=>{const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>.05};
const sh=document.getElementById('sheet'),raiz=document.querySelector('.gw-ov')||(sh&&sh.classList.contains('on')?sh:document.body);
raiz.querySelectorAll('*').forEach(e=>{const s=getComputedStyle(e);if(s.display.includes('grid')&&e.offsetHeight){const t=s.gridTemplateRows.split(' ').map(parseFloat).filter(n=>!isNaN(n)).reduce((a,b)=>a+b,0);if(t>e.clientHeight+6&&s.overflowY==='visible')o.push('GRADE '+nome(e)+' '+s.gridTemplateRows+' em '+e.clientHeight)}
if(e.children.length&&vis(e)&&e.getClientRects().length&&(e.offsetWidth<4||e.offsetHeight<4)&&s.position!=='absolute'&&s.position!=='fixed'&&[...e.children].some(c=>{const g=getComputedStyle(c);return g.position==='absolute'&&vis(c)&&/^(IMG|CANVAS|VIDEO)$/.test(c.tagName)}))o.push('SUMIU '+nome(e)+' '+e.offsetWidth+'x'+e.offsetHeight);
if(/^(IMG|CANVAS|VIDEO|SVG)$/i.test(e.tagName)&&vis(e)&&!e.hidden){const r=e.getBoundingClientRect(),n=e.naturalWidth;if((r.width<2||r.height<2)&&(n===undefined||n>4)&&e.closest('[hidden]')===null&&e.offsetParent)o.push('SEM TAMANHO '+nome(e)+' em '+nome(e.parentElement)+' '+Math.round(r.width)+'x'+Math.round(r.height))}});
const w=document.documentElement.scrollWidth-innerWidth;if(w>0)o.push('SOBRA PRO LADO '+w);const ti=raiz!==document.body&&raiz.querySelector('h1,h2,h3,.vt,[id$=T]');const pg=raiz===document.body?(document.querySelector('.vdock [aria-current],.vdock .on')||{innerText:'?'}).innerText:(ti?ti.innerText:raiz.innerText);return [...new Set(o)].map(x=>x+'  em «'+String(pg).replace(/\s+/g,' ').trim().slice(0,40)+'»')}"""
EL = 'element-6066-11e4-a52e-4f735466cecf'
TECLA = {'Enter': '\ue007', 'Escape': '\ue00c', 'Tab': '\ue004', 'Backspace': '\ue003', 'Delete': '\ue017', 'ArrowLeft': '\ue012', 'ArrowUp': '\ue013', 'ArrowRight': '\ue014', 'ArrowDown': '\ue015', 'Home': '\ue011', 'End': '\ue010', 'PageUp': '\ue00e', 'PageDown': '\ue00f', 'Space': ' ', 'Shift': '\ue008', 'Control': '\ue009', 'Alt': '\ue00a', 'Meta': '\ue03d', 'ControlOrMeta': '\ue009'}

class Msg:
    def __init__(s, t, x): s.type, s.text = t, x; s.location = {}
class Resp:
    def __init__(s, st, b, h, url=''): s.status, s._b, s.headers, s.url = st, b, h, url; s.ok = 200 <= st < 300
    def json(s): return json.loads(s._b)
    def text(s): return s._b.decode('utf8', 'replace')
    def body(s): return s._b
class Api:
    def __init__(s, ctx): s.c = ctx
    def fetch(s, url, method='GET', data=None, headers=None, **k):
        h = dict(headers or {})
        if isinstance(data, (dict, list)): data = json.dumps(data); h.setdefault('content-type', 'application/json')
        if isinstance(data, str): data = data.encode()
        q = urllib.request.Request(re.sub(r':8787\b', ':%d' % SERV, url), data=data, method=method, headers=h)
        try: r = SEMPROXY.open(q, timeout=90); return Resp(r.status, r.read(), dict(r.headers), url)
        except urllib.error.HTTPError as e: return Resp(e.code, e.read(), dict(e.headers), url)
    def get(s, u, **k): return s.fetch(u, 'GET', **k)
    def post(s, u, **k): return s.fetch(u, 'POST', **k)
    def put(s, u, **k): return s.fetch(u, 'PUT', **k)
    def patch(s, u, **k): return s.fetch(u, 'PATCH', **k)
    def delete(s, u, **k): return s.fetch(u, 'DELETE', **k)

class Elemento:
    def __init__(s, pg, id): s.p, s.id = pg, id
    def _e(s, js, arg=None): return s.p._js(js, arg, s.id)
    evaluate = _e
    def inner_text(s): return s._e('e=>e.innerText')
    def text_content(s): return s._e('e=>e.textContent')
    def inner_html(s): return s._e('e=>e.innerHTML')
    def get_attribute(s, a): return s._e('(e,a)=>e.getAttribute(a)', a)
    def input_value(s): return s._e('e=>e.value')
    def is_visible(s): return s._e(VIS)
    def is_enabled(s): return not s.is_disabled()
    def is_disabled(s): return s._e("e=>!!(e.disabled||e.closest('fieldset[disabled]')||e.getAttribute('aria-disabled')==='true')")
    def is_checked(s): return s._e("e=>e.type?!!e.checked:e.getAttribute('aria-checked')==='true'")
    def bounding_box(s): return s._e("e=>{const r=e.getBoundingClientRect();return r.width||r.height?{x:r.x,y:r.y,width:r.width,height:r.height}:null}")
    def scroll_into_view_if_needed(s, **k): s._e("e=>{e.scrollIntoViewIfNeeded?e.scrollIntoViewIfNeeded():e.scrollIntoView()}")
    def focus(s): s._e('e=>e.focus()')
    def click(s, **k): s.p._clica(lambda: s.id, 'elemento', **k)
    tap = click
    def hover(s, **k): b = s.bounding_box(); s.p.mouse.move(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)
    def fill(s, v, **k): s.p._enche(s.id, v)
    def press(s, t, **k): s.focus(); s.p.keyboard.press(t)
    def type(s, t, **k): s.focus(); s.p.keyboard.type(t)
    def set_input_files(s, f, **k): s.p._arquivos(s.id, f)
    def query_selector(s, sel): r = s.p._acha(sel, s.id); return r[0] if r else None
    def query_selector_all(s, sel): return s.p._acha(sel, s.id)
    def screenshot(s, path=None, **k): return s.p.screenshot(path=path, clip=s.bounding_box())
class Localiza:
    def __init__(s, pg, sel): s.p, s.sel = pg, sel
    def _um(s, timeout=None): return s.p._espera(s.sel, timeout)
    def count(s): return s.p._js('(s)=>(%s)(s).length' % ACHA, s.sel)
    def nth(s, n): return Localiza(s.p, s.sel + ' >> nth=%d' % n)
    @property
    def first(s): return s.nth(0)
    @property
    def last(s): return s.nth(-1)
    def all(s): return [s.nth(i) for i in range(s.count())]
    def locator(s, sel): return Localiza(s.p, s.sel + ' >> ' + sel)
    def click(s, **k): s.p.click(s.sel, **k)
    tap = click
    def fill(s, v, **k): s.p.fill(s.sel, v)
    def press(s, t, **k): s._um().press(t)
    def type(s, t, **k): s._um().type(t)
    def is_visible(s, **k): return s.p.is_visible(s.sel)
    def evaluate_all(s, js, arg=None): return s.p.eval_on_selector_all(s.sel, js, arg)
    def evaluate(s, js, arg=None, **k): return s._um().evaluate(js, arg)
    def wait_for(s, state='visible', timeout=None): s.p.wait_for_selector(s.sel, state=state, timeout=timeout)
    def screenshot(s, path=None, **k): return s._um().screenshot(path=path)
    def set_input_files(s, f, **k): s.p.set_input_files(s.sel, f)
    def all_inner_texts(s): return s.p.eval_on_selector_all(s.sel, 'l=>l.map(e=>e.innerText)')
    def all_text_contents(s): return s.p.eval_on_selector_all(s.sel, 'l=>l.map(e=>e.textContent)')
    def scroll_into_view_if_needed(s, **k): s._um().scroll_into_view_if_needed()
    def __getattr__(s, n):
        if n in ('inner_text', 'text_content', 'inner_html', 'input_value', 'is_enabled', 'is_disabled', 'is_checked', 'bounding_box', 'get_attribute', 'focus', 'hover'): return lambda *a, **k: getattr(s._um(k.pop('timeout', None)), n)(*a)
        raise AttributeError(n)

class Teclado:
    def __init__(s, p): s.p = p
    def _ac(s, l): s.p._vai(); s.p.m.req('POST', '/actions', {'actions': [{'type': 'key', 'id': 'k', 'actions': l}]}); s.p._bomba()
    def press(s, t, **k):
        ps = t.split('+') if len(t) > 1 else [t]; c = [TECLA.get(x, x) for x in ps]
        s._ac([{'type': 'keyDown', 'value': x} for x in c] + [{'type': 'keyUp', 'value': x} for x in reversed(c)])
    def down(s, t): s._ac([{'type': 'keyDown', 'value': TECLA.get(t, t)}])
    def up(s, t): s._ac([{'type': 'keyUp', 'value': TECLA.get(t, t)}])
    def type(s, t, delay=0, **k):
        for ch in t: s.press(ch) if ch != '\n' else s.press('Enter')
    def insert_text(s, t): s.p._js("t=>document.execCommand('insertText',false,t)", t)
class Mouse:
    def __init__(s, p): s.p, s.x, s.y = p, 0, 0
    def _ac(s, l): s.p._vai(); s.p.m.req('POST', '/actions', {'actions': [{'type': 'pointer', 'id': 'm', 'parameters': {'pointerType': 'mouse'}, 'actions': l}]}); s.p._bomba()
    def _mv(s, x, y, d=0): return {'type': 'pointerMove', 'duration': d, 'x': int(round(x)), 'y': int(round(y)), 'origin': 'viewport'}
    def move(s, x, y, steps=1): s._ac([s._mv(s.x + (x - s.x) * i / steps, s.y + (y - s.y) * i / steps, 12 if steps > 1 else 0) for i in range(1, steps + 1)]); s.x, s.y = x, y
    def down(s, **k): s._ac([{'type': 'pointerDown', 'button': 0}])
    def up(s, **k): s._ac([{'type': 'pointerUp', 'button': 0}])
    def click(s, x, y, delay=0, **k): s._ac([s._mv(x, y), {'type': 'pointerDown', 'button': 0}, {'type': 'pause', 'duration': int(delay or 30)}, {'type': 'pointerUp', 'button': 0}]); s.x, s.y = x, y
    def wheel(s, dx, dy): s.p._js("([x,y,a,b])=>{let e=document.elementFromPoint(x,y);while(e&&e!==document.documentElement){const g=getComputedStyle(e);if((b&&/auto|scroll/.test(g.overflowY)&&e.scrollHeight>e.clientHeight)||(a&&/auto|scroll/.test(g.overflowX)&&e.scrollWidth>e.clientWidth)){e.scrollBy(a,b);return}e=e.parentElement}scrollBy(a,b)}", [s.x, s.y, dx, dy])
class Toque:
    def __init__(s, p): s.p = p
    def tap(s, x, y): s.p.mouse.click(x, y)
CHAVEIRO = r"""{const L=()=>JSON.parse(localStorage.getItem('__wa')||'[]'),b=u=>btoa(String.fromCharCode(...new Uint8Array(u.buffer||u))),nega=()=>{if(localStorage.getItem('__wa_nao'))throw new DOMException('negado','NotAllowedError')};
const sai=async(id,o)=>{const m=/OS (\d+)_/.exec(navigator.userAgent),x=o.extensions&&o.extensions.prf&&o.extensions.prf.eval;let r={};if(x&&(!m||+m[1]>=18)){const s=new Uint8Array(x.first.buffer||x.first),j=new Uint8Array(id.length+s.length);j.set(id);j.set(s,id.length);r={prf:{enabled:true,results:{first:await crypto.subtle.digest('SHA-256',j)}}}}
return {rawId:id.buffer,id:b(id),type:'public-key',response:{},getClientExtensionResults:()=>r}};
window.PublicKeyCredential=function PublicKeyCredential(){};PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable=async()=>true;
Object.defineProperty(navigator,'credentials',{configurable:true,value:{create:async({publicKey:o})=>{nega();const id=crypto.getRandomValues(new Uint8Array(32));localStorage.setItem('__wa',JSON.stringify([...L(),{credentialId:b(id)}]));return sai(id,o)},
get:async({publicKey:o})=>{nega();const l=L().map(x=>x.credentialId),p=(o.allowCredentials||[]).map(c=>new Uint8Array(c.id.buffer||c.id)).find(u=>l.includes(b(u)));if(!p)throw new DOMException('sem chave','NotAllowedError');return sai(p,o)}}})}"""
class Cdp:
    """só o que dá: o dedo vira eventos de toque de mentira e a rede lenta vira demora no espelho"""
    def __init__(s, p): s.p = p
    def on(s, *a): pass
    def detach(s): pass
    def send(s, m, a=None):
        a = a or {}
        if m == 'Network.emulateNetworkConditions': s.p.context._esp.atraso = (a.get('latency') or 0) / 1000; s.p.context._esp.fora = bool(a.get('offline')); return {}
        if m in ('Network.enable', 'Page.enable', 'Runtime.enable', 'Emulation.setCPUThrottlingRate', 'Emulation.setSafeAreaInsetsOverride', 'WebAuthn.enable'): return {}
        if m == 'WebAuthn.addVirtualAuthenticator': # chave de acesso de mentira: nasce e confere, com o PRF só se o "iPhone" for do iOS 18 pra cima
            s.p.context.add_init_script(CHAVEIRO); 
            try: s.p._js('()=>{' + CHAVEIRO + '}')
            except Error: pass
            return {'authenticatorId': 'a1'}
        if m == 'WebAuthn.setUserVerified': s.p._js("v=>localStorage.setItem('__wa_nao',v?'':'1')", a.get('isUserVerified')); return {}
        if m == 'WebAuthn.getCredentials': return {'credentials': s.p._js("JSON.parse(localStorage.getItem('__wa')||'[]')")}
        if m == 'Input.dispatchTouchEvent':
            s.p._js("""([t,ps])=>{const p=ps[0]||window.__tp||{x:0,y:0};window.__tp=p;const al=t==='touchStart'?(window.__ta=document.elementFromPoint(p.x,p.y)||document.body):(window.__ta||document.body);
const o={bubbles:true,cancelable:true,composed:true,clientX:p.x,clientY:p.y,screenX:p.x,screenY:p.y,pageX:p.x+scrollX,pageY:p.y+scrollY};
const n={touchStart:'touchstart',touchMove:'touchmove',touchEnd:'touchend',touchCancel:'touchcancel'}[t],pn={touchStart:'pointerdown',touchMove:'pointermove',touchEnd:'pointerup',touchCancel:'pointercancel'}[t];
al.dispatchEvent(new PointerEvent(pn,{...o,pointerId:7,pointerType:'touch',isPrimary:true,button:t==='touchMove'?-1:0,buttons:/End|Cancel/.test(t)?0:1}));
const e=new Event(n,{bubbles:true,cancelable:true,composed:true}),d=[{identifier:1,target:al,...o}];Object.defineProperty(e,'touches',{value:/End|Cancel/.test(t)?[]:d});Object.defineProperty(e,'targetTouches',{value:/End|Cancel/.test(t)?[]:d});Object.defineProperty(e,'changedTouches',{value:d});al.dispatchEvent(e);
if(t==='touchEnd'){}}""", [a.get('type'), a.get('touchPoints') or []]); return {}
        raise SemSuporte('adaptador: o motor antigo não tem ' + m)

class Baixa:
    def __init__(s, p): s.p = p; s.value = s
    def __enter__(s):
        s.p._js("()=>{window.__dl=null;const o=URL.createObjectURL,M={};URL.createObjectURL=b=>{const u=o.call(URL,b);M[u]=b;return u};const h=async e=>{const a=e.target&&e.target.closest&&e.target.closest('a[download]');if(!a)return;e.preventDefault();removeEventListener('click',h,true);window.__dl=[a.download,M[a.href]?await M[a.href].text():await (await fetch(a.href)).text()]};addEventListener('click',h,true)}"); return s
    def __exit__(s, t, *a):
        if t: return False
        s.p.wait_for_function('!!window.__dl'); s.suggested_filename, s.c = s.p._js('window.__dl')
    def path(s): f = '/tmp/baixado-' + s.suggested_filename; open(f, 'w').write(s.c); return f
    def save_as(s, f): open(f, 'w').write(s.c)
class Escolhe:
    def __init__(s, p): s.p = p; s.value = s
    def __enter__(s): s.p._js("()=>{window.__fc=null;const h=e=>{const i=e.target;if(i&&i.matches&&i.matches('input[type=file]')){e.preventDefault();removeEventListener('click',h,true);window.__fc=i;i.setAttribute('data-fc','1')}};addEventListener('click',h,true)}"); return s
    def __exit__(s, t, *a):
        if not t: s.p.wait_for_function('!!window.__fc')
        return False
    def set_files(s, f, **k):
        s.p._js("()=>{const i=window.__fc;if(!i.isConnected){i.style.display='none';document.body.appendChild(i)}}"); s.p._arquivos(s.p._acha('[data-fc]')[0].id, f); s.p._js("()=>{window.__fc.removeAttribute('data-fc')}")
class Pagina:
    def __init__(s, ctx, h): s.context, s.m, s.h, s._ini = ctx, ctx._m, h, []; s._ou = {}; s.keyboard, s.mouse, s.touchscreen, s.request = Teclado(s), Mouse(s), Toque(s), Api(ctx); s._fechada = False; s._t = FALHA
    # base
    def _vai(s):
        if s.m.atual != s.h: s.m.req('POST', '/window', {'handle': s.h}); s.m.atual = s.h
    def _bomba(s):
        while True:
            try: q, x = s.context._ev.get_nowait()
            except queue.Empty: return
            for p in s.context.pages:
                for f in list(p._ou.get({'pageerror': 'pageerror', 'request': 'request'}.get(q, 'console'), [])):
                    f(Error(x) if q == 'pageerror' else x if q == 'request' else Msg(q, x))
    def on(s, ev, f): s._ou.setdefault(ev, []).append(f)
    once = on
    def remove_listener(s, ev, f): s._ou.get(ev, []).remove(f)
    def _js(s, js, arg=None, el=None):
        s._vai()
        corpo = "const A=arguments,cb=A[A.length-1];(async()=>{try{let s=A[0].trim();if(/^(async\\s+)?function\\b/.test(s))s='('+s+')';let v=(0,eval)(s);if(typeof v==='function')v=A[2]?v(A[2],A[1]):v(A[1]);v=await v;if(v instanceof Node||v===window)v='nó';cb(JSON.stringify({ok:1,v:v===undefined?null:v}))}catch(e){cb(JSON.stringify({ok:0,e:String(e&&e.message||e),n:e&&e.name,p:String(e&&e.stack||'').slice(0,400)}))}})();"
        for tent in range(3):
            try: r = s.m.req('POST', '/execute/async', {'script': corpo, 'args': [js, arg, {EL: el} if el else None]}); break
            except Error as e:
                if tent < 2 and re.search('navigat|no such (window|frame)|Unknown error|context', str(e), re.I): time.sleep(.4); continue
                raise
        s._bomba(); r = json.loads(r)
        if not r['ok']: raise Error('%s: %s @ %s' % (r.get('n') or 'Error', r['e'], r.get('p', '').replace('\n', ' < ')[:300]))
        return r['v']
    def evaluate(s, js, arg=None): return s._js(js, arg)
    def _acha(s, sel, raiz=None):
        s._vai(); r = s.m.req('POST', '/execute/sync', {'script': 'return (%s)(arguments[0],arguments[1])' % ACHA, 'args': [sel, {EL: raiz} if raiz else None]})
        return [Elemento(s, x[EL]) for x in r or []]
    def _espera(s, sel, timeout=None, vis=False):
        t0 = time.time(); lim = (s._t if timeout is None else timeout) / 1000
        while True:
            l = s._acha(sel)
            try:
                if l and (not vis or l[0].is_visible()): s._bomba(); return l[0]
            except Error: pass
            if time.time() - t0 > lim: raise TimeoutError('Timeout %dms: %s' % (lim * 1000, sel))
            time.sleep(.1); s._bomba()
    def query_selector(s, sel): l = s._acha(sel); return l[0] if l else None
    def query_selector_all(s, sel): return s._acha(sel)
    def locator(s, sel, **k): return Localiza(s, sel)
    def get_by_text(s, t, exact=False): return Localiza(s, 'text="%s"' % t if exact else 'text=' + t)
    def eval_on_selector(s, sel, js, arg=None): return s._espera(sel).evaluate(js, arg)
    def eval_on_selector_all(s, sel, js, arg=None): return s._js('([q,a])=>{let f=(0,eval)(%s);return f((%s)(q),a)}' % (json.dumps(js), ACHA), [sel, arg])
    # espera
    def _audita(s, onde):
        if not os.environ.get('ANOTA'): return
        try:
            for x in s._js(AUDITA):
                if x not in s.context._vistos: s.context._vistos.add(x); open(os.environ['ANOTA'], 'a').write('%s\t%s\t%s\n' % (os.path.basename(sys.argv[0]), onde, x))
        except Error: pass
    def wait_for_timeout(s, ms):
        fim = time.time() + ms / 1000
        while True:
            s._bomba(); r = fim - time.time()
            if r <= 0: return s._audita('pausa') if ms >= 300 else None
            time.sleep(min(.1, r))
    def wait_for_selector(s, sel, state='visible', timeout=None, **k):
        t0 = time.time(); lim = (s._t if timeout is None else timeout) / 1000
        while True:
            l = s._acha(sel)
            try: v = bool(l) and l[0].is_visible()
            except Error: v = False; l = []
            if (state == 'attached' and l) or (state == 'visible' and v): return l[0]
            if (state == 'detached' and not l) or (state == 'hidden' and not v): return None
            if time.time() - t0 > lim: raise TimeoutError('Timeout %dms: %s %s' % (lim * 1000, sel, state))
            s.wait_for_timeout(100)
    def wait_for_function(s, js, arg=None, timeout=None, **k):
        t0 = time.time(); lim = (s._t if timeout is None else timeout) / 1000
        while True:
            try:
                if s._js(js, arg): return True
            except TimeoutError: raise
            if time.time() - t0 > lim: raise TimeoutError('Timeout: ' + js[:120])
            s.wait_for_timeout(100)
    def wait_for_load_state(s, *a, **k): s.wait_for_function("document.readyState==='complete'")
    def set_default_timeout(s, ms): s._t = ms
    # navegação
    def goto(s, u, **k): s._vai(); s.context._vez = s; s.m.req('POST', '/url', {'url': s.context._esp.ida(u)}); s._bomba(); return Resp(200, b'', {}, u)
    def reload(s, **k): s._vai(); s.context._vez = s; s.m.req('POST', '/refresh'); s._bomba()
    def go_back(s, **k): s._vai(); s.context._vez = s; s.m.req('POST', '/back'); s._bomba()
    @property
    def url(s): s._vai(); return s.context._esp.volta(s.m.req('GET', '/url'))
    def title(s): return s._js('document.title')
    def content(s): return s._js('document.documentElement.outerHTML')
    def bring_to_front(s): s._vai()
    def is_closed(s): return s._fechada
    def close(s, **k):
        s._bomba()
        if s in s.context.pages: s.context.pages.remove(s)
        s._fechada = True; s._vai(); s.m.req('DELETE', '/window'); s.m.atual = None
    # toque
    def _clica(s, pega, nome, timeout=None, force=False, position=None, delay=0, click_count=1, trial=False, **k):
        t0 = time.time(); lim = (s._t if timeout is None else timeout) / 1000; ult = 'não apareceu'; vez = 0
        while True:
            try:
                id = pega()
                if id:
                    r = s._js("""async(e,[f,ps,al])=>{const q=()=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};if(!e.isConnected)return 'saiu da página';const g=getComputedStyle(e);
if(!f&&(g.visibility==='hidden'||g.display==='none'))return 'invisível';if(!f&&(e.disabled||e.closest('fieldset[disabled]')))return 'desligado';
let a=q();const fora=a[1]<0||a[1]+a[3]>innerHeight||a[0]<0||a[0]+a[2]>innerWidth;if(al)e.scrollIntoView({block:al,inline:al,behavior:'instant'});else if(fora)e.scrollIntoViewIfNeeded?e.scrollIntoViewIfNeeded(true):e.scrollIntoView({block:'center'});
await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));let b=q();if(!b[2]||!b[3])return 'sem tamanho';if(!f){await new Promise(r=>requestAnimationFrame(r));const c=q();if(c.some((v,i)=>Math.abs(v-b[i])>.6))return 'se mexendo';b=c}
const x=ps?b[0]+ps.x:Math.min(innerWidth-1,Math.max(0,b[0]))+(Math.min(innerWidth,b[0]+b[2])-Math.max(0,b[0]))/2,y=ps?b[1]+ps.y:Math.max(0,b[1])+(Math.min(innerHeight,b[1]+b[3])-Math.max(0,b[1]))/2;
if(!f){const t=document.elementFromPoint(x,y);if(!t)return 'fora da tela';if(!(e===t||e.contains(t)||(t.closest('label')&&t.closest('label').control===e)||(e.tagName==='LABEL'&&e.control===t)))return 'coberto por '+t.tagName+'.'+(t.className&&t.className.baseVal===undefined?t.className:'')+'#'+t.id}
return [x,y]}""", [bool(force), position, [None, 'end', 'center', 'start'][vez % 4]], id)
                    if isinstance(r, list):
                        if trial: return
                        for _ in range(click_count): s.mouse.click(r[0], r[1], delay)
                        return
                    ult = r
                    if str(r).startswith(('coberto', 'fora')): vez += 1
            except TimeoutError: raise
            except Error as e: ult = str(e)
            if time.time() - t0 > lim: raise TimeoutError('Timeout %dms no toque em %s: %s' % (lim * 1000, nome, ult))
            s.wait_for_timeout(100)
    def click(s, sel, **k): s._clica(lambda: (lambda l: l[0].id if l else None)(s._acha(sel)), sel, **k)
    def tap(s, sel, **k): s.click(sel, **k)
    def dblclick(s, sel, **k): s.click(sel, click_count=2, **k)
    def hover(s, sel, **k): s._espera(sel).hover()
    def focus(s, sel, **k): s._espera(sel).focus()
    def check(s, sel, **k):
        if not s._espera(sel).is_checked(): s.click(sel, **k)
    def dispatch_event(s, sel, ev, init=None): s._espera(sel).evaluate('(e,[n,i])=>e.dispatchEvent(new Event(n,{bubbles:true,cancelable:true,...(i||{})}))', [ev, init])
    def _enche(s, id, v):
        s._js("""(e,v)=>{e.focus();if(e.isContentEditable){e.textContent=v}else{const d=Object.getOwnPropertyDescriptor(e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value');d.set.call(e,v)}
e.dispatchEvent(new InputEvent('input',{bubbles:true,composed:true,inputType:'insertText',data:v}));if(/^(date|time|month|week|datetime-local|color|range)$/.test(e.type))e.dispatchEvent(new Event('change',{bubbles:true}))}""", v, id)
    def fill(s, sel, v, timeout=None, **k): s._enche(s._espera(sel, timeout, vis=True).id, v)
    def type(s, sel, t, **k): s._espera(sel).type(t)
    def press(s, sel, t, **k): s._espera(sel).press(t)
    def select_option(s, sel, value=None, label=None, index=None, **k):
        s._espera(sel).evaluate("(e,[v,l,i])=>{const o=[...e.options],p=v!=null?o.find(x=>x.value===(Array.isArray(v)?v[0]:v)||x.label===v):l!=null?o.find(x=>x.label===l):o[i];if(!p)throw new Error('sem a opção');e.value=p.value;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}", [value, label, index])
    def _arquivos(s, id, f):
        l = f if isinstance(f, (list, tuple)) else [f]; d = []
        for x in l:
            if isinstance(x, dict): d.append([x['name'], x.get('mimeType', ''), base64.b64encode(x['buffer']).decode()])
            else: d.append([os.path.basename(str(x)), {'png': 'image/png', 'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'webp': 'image/webp', 'pdf': 'application/pdf', 'csv': 'text/csv', 'json': 'application/json'}.get(str(x).rsplit('.', 1)[-1].lower(), ''), base64.b64encode(open(x, 'rb').read()).decode()])
        s._js("(e,l)=>{const d=new DataTransfer();for(const [n,t,b] of l)d.items.add(new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],n,{type:t}));e.files=d.files;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}", d, id)
    def set_input_files(s, sel, f, **k): s._arquivos(s._espera(sel).id, f)
    # leitura
    def _le(s, sel, js, arg=None, timeout=None):
        t0 = time.time(); lim = (s._t if timeout is None else timeout) / 1000
        while True:
            r = s._js('([q,a])=>{const e=(%s)(q)[0];return e?[(%s)(e,a)]:null}' % (ACHA, js), [sel, arg])
            if r is not None: return r[0]
            if time.time() - t0 > lim: raise TimeoutError('Timeout %dms: %s' % (lim * 1000, sel))
            s.wait_for_timeout(100)
    def inner_text(s, sel, timeout=None): return s._le(sel, 'e=>e.innerText', None, timeout)
    def text_content(s, sel, timeout=None): return s._le(sel, 'e=>e.textContent', None, timeout)
    def inner_html(s, sel, **k): return s._le(sel, 'e=>e.innerHTML')
    def get_attribute(s, sel, a, **k): return s._le(sel, '(e,a)=>e.getAttribute(a)', a)
    def input_value(s, sel, **k): return s._le(sel, 'e=>e.value')
    def is_visible(s, sel, **k): return bool(s._js('q=>{const e=(%s)(q)[0];return !!e&&(%s)(e)}' % (ACHA, VIS), sel))
    def is_hidden(s, sel, **k): return not s.is_visible(sel)
    def is_enabled(s, sel, **k): return s._espera(sel).is_enabled()
    def is_disabled(s, sel, **k): return s._espera(sel).is_disabled()
    def is_checked(s, sel, **k): return s._espera(sel).is_checked()
    # tela
    @property
    def viewport_size(s): return dict(s._vp)
    def set_viewport_size(s, v):
        w, h = int(v['width']), int(v['height']); s._vai(); s._vp = {'width': w, 'height': h}; s.m.req('POST', '/window/rect', {'x': 0, 'y': 0, 'width': w, 'height': h + 80}); time.sleep(.3)
        for _ in range(5):
            iw, ih = s._js('[innerWidth,innerHeight]')
            if (iw, ih) == (w, h): return
            r = s.m.req('GET', '/window/rect'); s.m.req('POST', '/window/rect', {'x': 0, 'y': 0, 'width': r['width'] + (w - iw), 'height': r['height'] + (h - ih)}); time.sleep(.3)
    def screenshot(s, path=None, clip=None, full_page=False, type=None, **k):
        s._audita(os.path.basename(str(path))); s._vai(); d = base64.b64decode(s.m.req('GET', '/screenshot'))
        if clip:
            import io; from PIL import Image
            i = Image.open(io.BytesIO(d)); f = i.width / max(1, s._vp['width']); i = i.crop([int(clip['x'] * f), int(clip['y'] * f), int((clip['x'] + clip['width']) * f), int((clip['y'] + clip['height']) * f)]); b = io.BytesIO(); i.save(b, 'PNG'); d = b.getvalue()
        if path: os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True); open(path, 'wb').write(d)
        return d
    def emulate_media(s, reduced_motion=None, **k):
        if reduced_motion: s._js('v=>window.__rm&&__rm(v)', reduced_motion == 'reduce')
    def add_style_tag(s, content=None, **k): s._js("t=>{const e=document.createElement('style');e.textContent=t;document.head.appendChild(e)}", content)
    def route(s, pat, f, **k): s.context._rotas.append((pat, f))
    def unroute(s, pat, f=None): s.context._rotas[:] = [x for x in s.context._rotas if x[0] != pat or (f and x[1] != f)]
    def add_init_script(s, script=None, path=None): s._ini.append(script if script is not None else open(path).read())  # só desta página
    def expect_download(s, **k): return Baixa(s)
    def expect_file_chooser(s, **k): return Escolhe(s)

class Contexto:
    def __init__(s, br, viewport=None, user_agent=None, storage_state=None, **k):
        s.browser = br; s.pages, s._ini, s._rotas, s._ev = [], [], [], queue.Queue(); s._vez = None; s._vistos = set(); s._esp = Espelho(s); s._vp = viewport or {'width': 390, 'height': 844}
        ua = user_agent or UA15
        if 'iPhone' in ua and not PUSH: ua = re.sub(r'iPhone OS \d+_\d+(_\d+)?', 'iPhone OS 15_8_8', re.sub(r'Version/[\d.]+', 'Version/15.6.8', ua))
        s._ua = ua; s._m = Motor(ua); s.request = Api(s); s._m.req('POST', '/url', {'url': 'http://127.0.0.1:%d/favicon.ico' % s._esp.porta}); s._base = s._m.req('GET', '/window')
        if k.get('reduced_motion') == 'reduce': s._ini.append("try{localStorage.setItem('__rm','1')}catch(e){}")
        if storage_state:
            st = json.load(open(storage_state)) if isinstance(storage_state, str) else storage_state
            for o in st.get('origins', []): s._ini.append("if(!sessionStorage.getItem('__ss')){sessionStorage.setItem('__ss','1');for(const {name,value} of %s)localStorage.setItem(name,value)}" % json.dumps(o['localStorage']))
            for c in st.get('cookies', []): s._cookie(c)
    def _cookie(s, c): s._m.req('POST', '/cookie', {'cookie': {'name': c['name'], 'value': c['value'], 'path': c.get('path', '/')}})
    def add_init_script(s, script=None, path=None): s._ini.append(script if script is not None else open(path).read())
    def new_page(s):
        s._m.req('POST', '/window', {'handle': s._base}); s._m.atual = s._base; antes = s._m.req('GET', '/window/handles')
        s._m.req('POST', '/execute/sync', {'script': "window.open('about:blank','_blank','width=%d,height=%d,toolbar=no,location=no,menubar=no,scrollbars=no')" % (s._vp['width'], s._vp['height']), 'args': []})
        for _ in range(30):
            n = [x for x in s._m.req('GET', '/window/handles') if x not in antes]
            if n: break
            time.sleep(.1)
        p = Pagina(s, n[0]); p._vp = dict(s._vp); s.pages.append(p); p.set_viewport_size(s._vp); return p
    def new_cdp_session(s, p): return Cdp(p)
    def route(s, pat, f, **k): s._rotas.append((pat, f))
    def unroute(s, pat, f=None): s._rotas[:] = [x for x in s._rotas if x[0] != pat or (f and x[1] != f)]
    def on(s, *a): pass
    def grant_permissions(s, *a, **k): pass
    def set_offline(s, v): s._esp.fora = bool(v)
    def set_default_timeout(s, ms): pass
    def cookies(s, *a): return [{'name': c['name'], 'value': c['value'], 'path': c.get('path', '/'), 'domain': c.get('domain', ''), 'httpOnly': c.get('httpOnly', False), 'secure': c.get('secure', False), 'sameSite': c.get('sameSite', '')} for c in s._m.req('GET', '/cookie')]
    def add_cookies(s, l): [s._cookie(c) for c in l]
    def clear_cookies(s, **k): s._m.req('DELETE', '/cookie')
    def storage_state(s, path=None):
        r = {'cookies': s.cookies(), 'origins': [{'origin': 'http://127.0.0.1:8787', 'localStorage': s.pages[0]._js("Object.entries(localStorage).map(([name,value])=>({name,value}))")}]}
        if path: json.dump(r, open(path, 'w'))
        return r
    def close(s, **k):
        for p in s.pages: p._bomba(); p._fechada = True
        s.pages = []; s._m.fim(); s._esp.fim()
        if s in s.browser.contexts: s.browser.contexts.remove(s)
class Navegador:
    def __init__(s): s.contexts = []; s.version = 'WebKit 2.36'
    def new_context(s, **k): c = Contexto(s, **k); s.contexts.append(c); return c
    def new_page(s, **k): return s.new_context(**k).new_page()
    def close(s): [c.close() for c in list(s.contexts)]
class Tipo:
    def __init__(s, pw): s.pw = pw
    def launch(s, **k): b = Navegador(); s.pw._n.append(b); return b
class PW:
    def __init__(s): s._n = []; s.chromium = s.webkit = s.firefox = Tipo(s); s.devices = {}
    def stop(s): [b.close() for b in s._n]
class sync_playwright:
    def __enter__(s): s.p = PW(); return s.p
    def __exit__(s, *a): s.p.stop()
    def start(s): return s.__enter__()
