"""Optional isolated Chromium smoke test. No network or real WebGL.
Requires Python Playwright and Chromium (CHROMIUM_PATH or Playwright's browser).
Actual HTML/CSS and included JS modules; minimal stand-ins for missing companion modules.
"""
from pathlib import Path
import os
import base64
import json
import re
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
STUBS = {
    '/resume/data/base.mjs': 'export const profile={projects:{},training:{}}; export const localize=(v,l)=>v?.[l]??v;',
    '/immersive/exhibits/playables.mjs': 'export const whiteNotes=[],blackSlots=[],gridSize=5,noteName=()=>"C",castAt=()=>false,newFishingGame=()=>({score:0,turns:5,cells:Array(25).fill("water")}),createInstrument=()=>({stop(){},dispose(){},play:async()=>{}});',
    '/immersive/exhibits/interface-lab.mjs': 'export const devices={},initialLab=()=>({}),changeLab=x=>x,layoutFor=()=>({}),screenAction=()=>null,drawLab=()=>{};',
    '/immersive/exhibits/task-lab.mjs': 'export const initialTasks=()=>({}),loadTasks=initialTasks,saveTasks=()=>{},visibleTasks=()=>[],taskCounts=()=>({}),changeTasks=x=>x,drawTasks=()=>{},taskScreenAction=()=>null;',
    '/immersive/exhibits/api-lab.mjs': 'export const roles=["member"],locations={},requestPlan=()=>({steps:[],status:200,body:{}}),frameAt=()=>({});',
}

def data_url(source):
    return 'data:text/javascript;base64,'+base64.b64encode(source.encode()).decode()

def fixture_html(*, fail_clock=False, delayed_three=False, runtime_fault=False):
    # Use an inline import map to avoid any HTTP navigation. Each included
    # module runs unchanged except for its static module specifiers.
    imports={}
    for path in ROOT.rglob('*.mjs'):
        if ('tools' in path.relative_to(ROOT).parts or 'vendor' in path.relative_to(ROOT).parts) or path.name.endswith('.test.mjs') or path.name in {'preflight.mjs','verify-release.mjs','prepare-vendor.mjs','integration-plan.mjs'}: continue
        source=path.read_text()
        if fail_clock and path.name=='civil-time.mjs':
            source=source.replace('export function clockStrings(instant,zone){','export function clockStrings(instant,zone){throw new Error("Injected startup failure");')
        if runtime_fault and path.name=='world.mjs':
            # Keep the actual entry, recovery and lifetime logic; substitute only
            # scene construction because the real graphics library is unavailable.
            source=source.replace('function buildWorld(T, lifetime) {', """function buildWorld(T, lifetime) {
                if (T.fixture) {
                    const canvas=document.createElement('canvas'); $('viewport').append(canvas);
                    lifetime.defer(()=>{canvas.remove();globalThis.fixtureDisposals=(globalThis.fixtureDisposals||0)+1;});
                    globalThis.failWorldFixture=lifetime.guard(()=>{throw Error('Injected render fault')},handleWorldFailure);
                    return {dispose:lifetime.dispose,focus(){},refresh(){},setAtmosphere(){},refreshWeather(){},refreshAPI(){},refreshLab(){},refreshTasks(){},refreshGame(){},updateNavigationLabel(){}};
                }
            """)
        source=re.sub(r"(from\s+['\"])(\.{1,2}/)([^'\"]+)",lambda m:m[1]+'portfolio:'+Path(m[3]).name,source)
        imports['portfolio:'+path.name]=data_url(source)
    for path,source in STUBS.items(): imports['portfolio:'+Path(path).name]=data_url(source)
    # Reject remote module loads immediately and deterministically, without network.
    failure=data_url('throw new Error("Deliberately unavailable external dependency");')
    for url in ['https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js','https://cdn.jsdelivr.net/npm/astronomy-engine@2.1.19/esm/astronomy.js']: imports[url]=failure
    if runtime_fault:
        imports['https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js']=data_url('export const fixture=true;')
    if delayed_three:
        imports['https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js']=data_url('await new Promise(resolve => {globalThis.releaseThree = resolve}); throw new Error("Injected delayed failure");')
    html=(ROOT/'index.html').read_text()
    html=html.replace('<link rel="stylesheet" href="./world.css">','<style>'+(ROOT/'world.css').read_text()+'</style>')
    html=html.replace('<script type="module" src="./world.mjs"></script>', '<script type="importmap">'+json.dumps({'imports':imports})+'</script><script type="module">import "portfolio:world.mjs";</script>')
    return html

def main():
    with sync_playwright() as pw:
        path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None)
        browser=pw.chromium.launch(headless=True,executable_path=path,args=['--no-sandbox','--disable-dev-shm-usage'])
        count=0
        for width,height in [(320,640),(390,844),(768,1024),(1440,900)]:
            page=browser.new_page(viewport={'width':width,'height':height})
            page.route('**/*',lambda route:route.abort())
            errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
            page.evaluate("""()=>{const store=new Map([['portfolio-ambient-enabled','off']]);Object.defineProperty(window,'localStorage',{value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}});} """)
            page.set_content(fixture_html(),wait_until='load')
            page.locator('#enter').wait_for(state='visible',timeout=10000)
            assert not errors,errors
            for lang in ['en','pt-PT']:
                if page.locator('html').get_attribute('lang')!=lang: page.locator('#language').click()
                assert page.locator('html').get_attribute('lang')==lang
                assert page.locator('#fallback a').count()==7
                assert page.locator('#fallback').is_visible()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.locator('#enter').click()
                page.wait_for_function("document.querySelector('#entry-status').textContent.includes('3D is unavailable') || document.querySelector('#entry-status').textContent.includes('O 3D não está disponível')",timeout=10000)
                assert page.locator('#entry').is_visible() and page.locator('#fallback').is_visible()
                assert page.locator('#experience').is_hidden() and page.locator('#enter').is_enabled()
                assert page.evaluate("document.activeElement.id === 'enter'")
                assert not errors,errors
                count+=1
            page.close()
        page=browser.new_page()
        page.route('**/*',lambda route:route.abort())
        errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
        page.set_content(fixture_html(fail_clock=True),wait_until='load')
        assert any('Injected startup failure' in e for e in errors),errors
        assert page.locator('#enter').is_hidden() and page.locator('#language').is_hidden()
        assert page.locator('#fallback').is_visible() and page.locator('#fallback a').count()==7
        page.wait_for_timeout(1200)
        assert len(errors)==1,errors
        page.close()
        for mode,lang in [('button','en'),('escape','pt-PT'),('timeout','en')]:
            page=browser.new_page(viewport={'width':320,'height':640})
            page.route('**/*',lambda route:route.abort())
            errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
            page.evaluate("""()=>{const store=new Map([['portfolio-ambient-enabled','off']]);Object.defineProperty(window,'localStorage',{value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}});} """)
            if mode=='timeout':
                # Accelerate only the 20-second entry timer, not the clock or other timers.
                page.evaluate("""()=>{const original=window.setTimeout;window.setTimeout=(fn,ms,...args)=>original(fn,ms===20000?250:ms,...args)}""")
            page.set_content(fixture_html(delayed_three=True),wait_until='load')
            page.locator('#enter').wait_for(state='visible')
            if lang=='pt-PT': page.locator('#language').click()
            page.locator('#enter').click()
            page.wait_for_function("typeof globalThis.releaseThree === 'function'")
            if mode!='timeout':
                assert page.locator('#enter').is_disabled()
                assert page.locator('#cancel-entry').is_visible()
                assert page.evaluate("document.activeElement.id === 'cancel-entry'")
                assert page.locator('#fallback').is_visible()
                if mode=='button': page.locator('#cancel-entry').click()
                else: page.keyboard.press('Escape')
            message='taking too long' if mode=='timeout' else 'Carregamento cancelado' if lang=='pt-PT' else 'Loading cancelled'
            page.wait_for_function("message=>document.querySelector('#entry-status').textContent.includes(message)",arg=message)
            assert page.locator('#enter').is_enabled() and page.locator('#cancel-entry').is_hidden()
            assert page.evaluate("document.activeElement.id === 'enter'")
            assert page.locator('#experience').is_hidden() and page.locator('#fallback').is_visible()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            previous=page.locator('#entry-status').inner_text()
            page.evaluate('globalThis.releaseThree()')
            page.wait_for_timeout(300)
            assert page.locator('#entry-status').inner_text()==previous
            assert page.locator('#experience').is_hidden() and page.locator('#enter').is_enabled()
            page.locator('#enter').click()
            page.wait_for_function("document.querySelector('#entry-status').textContent.includes('3D is unavailable') || document.querySelector('#entry-status').textContent.includes('O 3D não está disponível')")
            assert page.locator('#cancel-entry').is_hidden() and page.locator('#enter').is_enabled()
            assert not errors,errors
            page.close()
        for lang in ['en','pt-PT']:
            page=browser.new_page(viewport={'width':390,'height':844})
            page.route('**/*',lambda route:route.abort())
            errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
            page.evaluate("""()=>{const store=new Map([['portfolio-ambient-enabled','off']]);Object.defineProperty(window,'localStorage',{value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}});} """)
            page.set_content(fixture_html(runtime_fault=True),wait_until='load')
            page.locator('#enter').wait_for(state='visible')
            if lang=='pt-PT':page.locator('#language').click()
            page.locator('#enter').click()
            page.locator('#experience').wait_for(state='visible')
            page.wait_for_function("typeof globalThis.failWorldFixture === 'function'")
            page.evaluate('globalThis.oldFault=globalThis.failWorldFixture;globalThis.oldFault();globalThis.oldFault()')
            message='3D rendering stopped' if lang=='en' else 'A renderização 3D foi interrompida'
            page.wait_for_function("msg=>document.querySelector('#entry-status').textContent.includes(msg)",arg=message)
            assert page.locator('#fallback').is_visible() and page.locator('#experience').is_hidden()
            assert page.locator('#enter').is_enabled() and page.evaluate("document.activeElement.id === 'enter'")
            assert page.locator('#viewport canvas').count()==0 and page.evaluate('globalThis.fixtureDisposals')==1
            page.locator('#enter').click()
            page.locator('#experience').wait_for(state='visible')
            page.evaluate('globalThis.oldFault()')
            assert page.locator('#experience').is_visible() and page.evaluate('globalThis.fixtureDisposals')==1
            page.locator('#exit').click()
            assert page.evaluate('globalThis.fixtureDisposals')==2 and page.locator('#fallback').is_visible()
            assert not errors,errors
            page.close()
        print('2/2 runtime recovery scenarios passed (real entry/recovery UI; simulated renderer fault and resources).')
        browser.close();print(f'{count}/8 browser smoke scenarios passed (real interface; companion stubs; external libraries blocked). Startup failure fallback and 3/3 delayed-load cancellation, timeout and retry scenarios passed.')

if __name__=='__main__':main()
