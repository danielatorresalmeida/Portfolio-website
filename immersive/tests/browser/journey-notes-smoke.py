"""Test patch 03 against a minimal reading-route fixture, not the full repository."""
from pathlib import Path
import base64
import os
import subprocess
import tempfile
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PATCH = ROOT.parent / 'patches/03-fichas-tecnicas-leitura.patch'
# These anchors and state restoration statements match the reviewed journey source after patch 02.
fixture = '''import { profile, localize } from '../resume/data/base.mjs';
import { renderGallery } from './gallery.mjs';
import { renderDevflowGallery } from '../immersive/project-gallery.mjs';

let lang='en';
const list=document.querySelector('main');
const ids=['opus','tasks','devflow','todo','webclient','portfolio'];
const tr=(en,pt)=>lang==='pt-PT'?pt:en;
const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
function projectCard(id){
  const article=el('article'),copy=el('div'),links=el('div');
  article.dataset.id=id;
  const details=el('details');details.dataset.project=id;
  details.append(el('summary',tr('Technical details','Detalhes técnicos')),el('p','Example'));
  copy.append(details);
  copy.append(links);
  article.append(copy);
  if(id==='devflow'){
    article.classList.add('has-image');
    article.append(renderDevflowGallery(tr));
  }
  return article;
}
function render(){
  const expanded=new Set([...list.querySelectorAll('details[open]')].map(d=>d.dataset.project));
  list.replaceChildren(...ids.map(projectCard));
  for(const detail of list.querySelectorAll('details'))detail.open=expanded.has(detail.dataset.project);
}
document.querySelector('button').onclick=()=>{lang=lang==='en'?'pt-PT':'en';render();};
render();
'''
with tempfile.TemporaryDirectory() as temp:
    repo=Path(temp); (repo/'journey').mkdir(); path=repo/'journey/journey.mjs'; path.write_text(fixture)
    subprocess.run(['git','init','-q'],cwd=repo,check=True)
    subprocess.run(['git','apply','--check',str(PATCH)],cwd=repo,check=True)
    subprocess.run(['git','apply',str(PATCH)],cwd=repo,check=True)
    code=path.read_text()
    subprocess.run(['node','--check',str(path)],check=True)
    subprocess.run(['git','apply','--reverse',str(PATCH)],cwd=repo,check=True)
    assert path.read_text()==fixture

def data_url(text):
    return 'data:text/javascript;base64,'+base64.b64encode(text.encode()).decode()

notes_url=data_url((ROOT/'exhibits/project-notes.mjs').read_text())
code='\n'.join(line for line in code.splitlines() if not line.startswith('import '))
code=f"import {{renderProjectNotes}} from '{notes_url}';\nconst renderDevflowGallery=()=>document.createElement('div');\n"+code
css=':root{--accent:#34584a;--line:#718378;}body{font:16px system-ui;margin:0;}main{padding:10px;max-width:760px;margin:auto;}*{box-sizing:border-box;}'+(ROOT/'project-gallery.css').read_text()
with sync_playwright() as pw:
    chromium=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None)
    browser=pw.chromium.launch(headless=True,executable_path=chromium,args=['--no-sandbox','--disable-dev-shm-usage'])
    total=0
    for w,h in [(320,640),(390,844),(768,1024),(1440,900)]:
        page=browser.new_page(viewport={'width':w,'height':h})
        page.route('**/*',lambda route:route.abort())
        page.set_content(f'<html><head><style>{css}</style></head><body><button>Language</button><main></main></body></html>')
        page.evaluate('async url=>{await import(url)}',data_url(code))
        assert page.locator('.project-technical-notes').count()==5
        assert page.locator('[data-id="portfolio"] .project-technical-notes').count()==0
        old=page.locator('details[data-project="opus"]');notes=page.locator('details[data-project="notes:tasks"]')
        for lang,title in [('pt-PT','Aspetos técnicos e evidências'),('en','Technical focus and evidence')]:
            if not old.evaluate('(e)=>e.open'):old.locator('summary').press('Enter')
            if not notes.evaluate('(e)=>e.open'):notes.locator('summary').press('Enter')
            page.locator('button').click()
            assert old.evaluate('(e)=>e.open') and notes.evaluate('(e)=>e.open')
            assert not page.locator('details[data-project="notes:opus"]').evaluate('(e)=>e.open')
            assert notes.locator('summary').inner_text()==title
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            notes.locator('summary').press('Space');assert not notes.evaluate('(e)=>e.open')
            total+=1
        page.close()
    browser.close()
    print(f'{total}/8 isolated reading-route scenarios passed; patch applied and reversed in fixture, distinct disclosure states preserved across languages, keyboard, layout; not the real journey page.')
