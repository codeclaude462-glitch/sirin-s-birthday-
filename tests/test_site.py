from playwright.sync_api import sync_playwright
import re,os,subprocess,time,sys,pathlib,hashlib
os.chdir(pathlib.Path(__file__).resolve().parents[1]);LOG=[]
srv=subprocess.Popen([sys.executable,'-m','http.server','8765','-b','127.0.0.1'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
U='http://127.0.0.1:8765/index.html';fails=[];n=0
def ok(c,msg):
    global n;n+=1;LOG.append(('PASS  ' if c else 'FAIL  ')+msg)
    if not c:fails.append(msg)
LAYOUT='''()=>{const W=document.documentElement.clientWidth,r=[];if(document.documentElement.scrollWidth>W)r.push('hscroll');
const vis=e=>e.offsetParent&&!e.closest('#intro,dialog,#player');
for(const e of document.querySelectorAll('main *,nav *,footer')){if(!vis(e))continue;const b=e.getBoundingClientRect();if(b.width&&(b.left<-1||b.right>W+1))r.push('outside '+e.tagName+e.id)}
const c=[...document.querySelectorAll('button,a,select')].filter(vis).filter(e=>!e.querySelector('button'));
c.forEach((a,i)=>{const x=a.getBoundingClientRect();if(x.height<40||x.width<32)r.push('small '+a.tagName+a.id+a.className+(x.height|0));c.slice(i+1).forEach(b=>{const y=b.getBoundingClientRect();if(!a.contains(b)&&Math.min(x.right,y.right)-Math.max(x.left,y.left)>2&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>2)r.push('overlap '+a.id+a.className+'/'+b.id+b.className)})});
for(const i of document.images)if(i.naturalWidth&&i.offsetParent&&getComputedStyle(i).objectFit=='fill'&&Math.abs(i.clientWidth/i.clientHeight/(i.naturalWidth/i.naturalHeight)-1)>.03)r.push('stretched '+i.src.split('/').pop());
for(const i of document.querySelectorAll('.arch'))if(Math.abs(i.offsetHeight/i.offsetWidth-4/3)>.05)r.push('arch shape '+i.offsetWidth+'x'+i.offsetHeight);
return [...new Set(r)].slice(0,8)}'''
def new(b,w=390,h=844,**k):
    g=b.new_page(viewport={'width':w,'height':h},**k);g.err=[]
    g.on('pageerror',lambda e:g.err.append(str(e)));g.on('console',lambda m:m.type=='error' and 'fonts.g' not in m.location.get('url','') and g.err.append(m.text))
    g.route(re.compile('fonts\\.(googleapis|gstatic)'),lambda r:r.fulfill(body='',content_type='text/css'))
    return g
def openit(g,url=U):g.goto(url);g.click('#openBtn');g.wait_for_selector('#intro.s6',state='attached');g.click('#enter');g.wait_for_timeout(2500)
with sync_playwright() as p:
    b=p.chromium.launch();ver=b.version
    for w,h in ((320,568),(360,640),(390,844),(430,932),(844,390),(768,1024),(1440,900)):
        g=new(b,w,h,reduced_motion='reduce');g.goto(U);x=g.locator('#openBtn').bounding_box();ok(x['y']+x['height']<=h,f'{w}x{h} open button on screen');m=g.locator('#player').bounding_box();ok(x['x']+x['width']<=m['x'] or m['x']+m['width']<=x['x'] or x['y']+x['height']<=m['y'],f'{w}x{h} music player clear of open button')
        g.click('#openBtn');g.wait_for_selector('#intro.s6',state='attached');c=g.locator('#card').bounding_box();ok(c['x']>=0 and c['y']>=0 and c['x']+c['width']<=w and c['y']+c['height']<=h,f'{w}x{h} gift card fits screen');g.click('#enter');g.wait_for_timeout(500);g.click('#letter .env');g.click('#secretS .env')
        for c in g.locator('.card').all():c.click()
        for L in '012':
            g.select_option('#lang',L);g.evaluate("scrollTo({top:0,behavior:'instant'})");r=g.evaluate(LAYOUT);ok(not r,f'layout, letters and cards open, {w}x{h} lang{L} {r}')
        ok(not g.err,f'{w} {g.err}');g.close()
    g=new(b);g.goto(U);cls=lambda:g.get_attribute('#intro','class') or ''
    ok(g.locator('#rig i').count()==36,'3D hat box built')
    ok(g.evaluate("[...document.querySelectorAll('[data-t],[data-a],[data-alt]')].every(e=>CONFIG.T[e.dataset.t||e.dataset.a||e.dataset.alt])"),'every label has a translation')
    k=re.findall(r'(?:^|\],)\s*(\w+):\[',open('config.js',encoding='utf-8').read().split('T: {')[1],re.M);ok(len(k)>40 and len(k)==len(set(k)),'no duplicate translation keys')
    ok(g.inner_text('#tap')=='Tap the gift to open it','gift caption')
    g.click('[data-w="1"]');ok(g.get_attribute('#intro','data-wrap')=='1' and g.get_attribute('[data-w="1"]','aria-pressed')=='true','wrapping colour changes')
    g.click('[data-l="1"]');ok(g.evaluate('document.documentElement.dir')=='rtl','language buttons on gift screen');g.click('[data-l="0"]')
    g.click('#scene');g.wait_for_selector('#intro.s2',state='attached');ok('s3' not in cls(),'ribbon loosens before lid opens')
    g.wait_for_selector('#intro.s3',state='attached');ok(not g.is_visible('#card'),'lid opens before card rises')
    g.wait_for_selector('#intro.s6',state='attached');ok(g.evaluate('!audio.paused'),'music starts with the gift tap');g.wait_for_timeout(4500)
    ok(g.evaluate("[...document.querySelectorAll('.line')].every(e=>getComputedStyle(e).opacity=='1')"),'every card line revealed')
    ok(g.evaluate("getComputedStyle(document.querySelector('.top')).opacity=='0' && getComputedStyle(document.querySelector('.door')).opacity=='0'"),'lid gone, card gates open')
    ok('lucky' in g.inner_text('#cardLines') and 'Your Brother' in g.inner_text('#cardLines'),'card shows lines from the existing letter')
    ok(g.evaluate('document.activeElement.id')=='enter','keyboard focus moves to Enter')
    g.click('#rewrap');g.wait_for_timeout(1800);ok(cls()=='' and g.is_visible('#openBtn') and not g.is_visible('#card'),'wrap it again (card) resets')
    g.focus('#openBtn');g.keyboard.press('Enter');g.wait_for_selector('#intro.s6',state='attached');ok(g.locator('#intro.s6').count()==1,'keyboard opens the gift')
    g.click('#enter');g.wait_for_timeout(1200);ok(not g.is_visible('#intro') and not g.evaluate("document.querySelector('main').inert"),'Enter reveals the website');ok(g.evaluate("![...document.querySelectorAll('#intro *')].some(e=>getComputedStyle(e).visibility=='visible')"),'nothing from the gift screen is left blocking taps')
    g.click('#replay');g.wait_for_timeout(300);ok(g.is_visible('#openBtn') and g.evaluate("document.querySelector('main').inert"),'wrap it again (footer) replays')
    ok(not g.err,f'gift screen errors {g.err}');g.close()
    g=new(b);openit(g)
    ok(g.evaluate('!audio.paused&&audio.currentTime>0&&!synthOnly'),'music.mp3 playing')
    g.click('#play');ok(g.evaluate('audio.paused'),'pause');g.click('#play');g.wait_for_timeout(300);ok(g.evaluate('!audio.paused'),'resume')
    g.fill('#vol','0.2');ok(g.evaluate('audio.volume')==.2,'volume')
    for i in range(8):
        a=g.locator('#links a').nth(i);s=a.get_attribute('href');a.click();g.wait_for_timeout(1300);y=g.evaluate(f"document.querySelector('{s}').getBoundingClientRect().top");ok(-5<y<500,f'nav {s} {y}')
    g.click('a[data-t=discover]');g.wait_for_timeout(1300);ok(-5<g.evaluate('count.getBoundingClientRect().top')<500,'discover button')
    g.click('nav>a');g.wait_for_timeout(1300);ok(g.evaluate('scrollY')<5,'home link')
    ok(45<g.evaluate('audio.duration')<48,'music.mp3 lasts 46 s')
    ok(g.evaluate("[...document.querySelectorAll('#catCards img')].filter(i=>i.src.endsWith('.svg')&&i.naturalWidth).length")==3,'3 new kittens shown in cat corner')
    for s in ('#letter','#secretS'):
        g.click(s+' .env');ok(g.locator(s+' .paper').count()==1,s+' open');g.click(s+' .env');ok(g.locator(s+' .paper').count()==0,s+' close')
    thumbs=g.locator('#grid button');ok(thumbs.count()==18,'18 gallery pictures')
    for i in range(thumbs.count()):
        thumbs.nth(i).click();g.wait_for_function("document.querySelector('#lb img').complete");ok(g.evaluate("lb.open&&document.querySelector('#lb img').naturalWidth>0"),f'picture {i}');g.keyboard.press('Escape')
    thumbs.nth(0).click();src=lambda:g.get_attribute('#lb img','src')
    a=src();g.click('[data-go="1"]');ok(src()!=a,'next');g.click('[data-go="-1"]');ok(src()==a,'prev');g.keyboard.press('ArrowRight');ok(src()!=a,'arrow')
    g.click('#lb img');ok('zoom' in g.get_attribute('#lb img','class'),'zoom');g.click('[data-go="0"]');ok(not g.is_visible('#lb'),'close')
    flames=lambda:g.evaluate("[...document.querySelectorAll('#candles i')].filter(e=>getComputedStyle(e,'::after').opacity==1).length")
    g.click('#light');ok(flames()==14,'light 14');g.click('#blow');ok(flames()==0,'blow');g.click('#cakeBox');ok(flames()==14,'tap cake')
    g.wait_for_timeout(3000);g.click('#party');g.wait_for_timeout(500);ok(g.evaluate('P.length')>40,'fireworks')
    for box,count in (('#catCards',4),('#giftCards',5)):
        ok(g.locator(box+' .card').count()==count,box)
        for i in range(count):
            c=g.locator(box+' .card').nth(i);c.click();ok(len(c.inner_text().strip())>8,f'{box} {i}');c.click();ok(len(c.inner_text().strip())<8,f'{box} {i} close')
    g.click('#letter .env')
    for L,d in (('1','rtl'),('2','ltr'),('0','ltr')):
        g.select_option('#lang',L);ok(g.evaluate('document.documentElement.dir')==d,'dir '+L)
    g.select_option('#lang','1');latin=g.evaluate("[...document.querySelectorAll('main,nav a[aria-current],footer,#player,#intro')].map(e=>e.innerText).join(' ').replace(/Sirene/g,'').match(/[A-Za-z]{3,}/g)");ok(not latin,f'untranslated {latin}')
    g.reload();ok(g.evaluate('document.documentElement.lang')=='ar','language saved')
    print('keys',g.evaluate("Object.entries(CONFIG.T).filter(([k,v])=>v.length!=3||v.some(x=>!x)).map(e=>e[0])"),'errors',g.err);g.close()
    g=new(b);g.clock.install(time='2027-01-12T23:59:50');g.goto(U);g.click('#openBtn');ok(g.is_visible('#clock'),'before');g.clock.run_for(15000);g.click('#enter',force=True);g.clock.run_for(2000)
    ok(g.is_hidden('#clock') and g.evaluate('partied'),'midnight rollover');ok('birthday' in g.inner_text('#countT'),'day heading')
    g.clock.set_system_time('2027-01-14T10:00:00');g.clock.run_for(1100);ok(g.inner_text('#countT')=='Happy 14th Birthday, Sirene!','after');g.close()
    g=new(b,reduced_motion='reduce');openit(g);card=g.locator('#toast strong')
    g.click('#party');card.wait_for();ok(card.is_visible() and g.evaluate('P.length')==0,'reduced motion: still card, no particles')
    g.click('#toast button');ok(not card.count(),'reduced motion: close button')
    g.click('#light');g.click('#blow');card.wait_for();ok('WISHES' in card.inner_text(),'reduced motion: cake wish card');g.keyboard.press('Escape');ok(not card.count(),'reduced motion: Escape closes')
    g.close()
    g=new(b,reduced_motion='reduce');g.clock.install(time='2027-01-13T10:00:00');g.goto(U);g.click('#openBtn');g.clock.run_for(2000);g.click('#enter',force=True);g.clock.run_for(2000);ok(g.is_visible('#toast strong'),'reduced motion: birthday-day card');g.close()
    g=new(b);g.route('**/music.mp3',lambda r:r.abort());openit(g);ok(g.evaluate('synthOnly&&playing&&note>0'),'synth fallback');g.close()
    g=new(b);openit(g,pathlib.Path('index.html').resolve().as_uri());ok(g.evaluate('!audio.paused'),'file:// music');ok(not g.err,f'file {g.err}');g.close()
    b.close()
    for name in ('firefox','webkit'):
        try:
            c=getattr(p,name).launch();g=new(c);openit(g);g.click('#light');g.click('#letter .env');ok(not g.err and g.locator('.paper').count()==1,f'{name} {g.err}');print(name,'ran');c.close()
        except Exception as e:print(name,'unavailable',str(e).split('\n')[0][:80])
srv.kill()
src=open('index.html').read()+open('config.js').read()+open('app.js').read()
refs=set(re.findall(r'(?:assets/)([\w-]+\.\w+)',src))|set(re.findall(r'"([\w-]+\.svg)"',src))
for x in re.findall(r'"([\w-]+)"',re.search(r'(?m)^gallery:.*$',open('config.js').read()).group()):refs|={x+'.webp',x+'-s.webp'} if '.' not in x else set()
for f in refs:ok(os.path.isfile('assets/'+f),'missing '+f)
files=sorted(f for f in pathlib.Path('.').rglob('*') if f.is_file() and f.name!='results.txt')
man='\n'.join(f'{hashlib.sha256(f.read_bytes()).hexdigest()[:16]}  {f.stat().st_size:>7}  {f.as_posix()}' for f in files)
head=f'{n} checks, {len(fails)} failed. Chromium {ver}. Language numbers: 0 English, 1 Arabic, 2 French.'
pathlib.Path('tests/results.txt').write_text(head+'\n\n'+'\n'.join(LOG)+'\n\nFiles tested (sha256 start, bytes, path)\n'+man+'\n',encoding='utf-8')
print(head);print('\n'.join(fails))
