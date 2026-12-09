"""Isolated real-DOM check of project notes, without WebGL or external requests."""
from pathlib import Path
import base64
import os
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
module_url = 'data:text/javascript;base64,' + base64.b64encode((ROOT/'exhibits/project-notes.mjs').read_bytes()).decode()
css = (ROOT/'world.css').read_text()
with sync_playwright() as pw:
    chromium = os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None)
    browser = pw.chromium.launch(headless=True, executable_path=chromium, args=['--no-sandbox','--disable-dev-shm-usage'])
    count=0
    for w,h in [(320,640),(390,844),(768,1024),(1440,900)]:
        page=browser.new_page(viewport={'width':w,'height':h})
        page.route('**/*',lambda route:route.abort())
        for lang in ['en','pt-PT']:
            page.set_content(f'<html lang="{lang}"><head><style>{css}</style></head><body><main style="padding:12px;max-width:760px;margin:auto"></main></body></html>')
            page.evaluate('''async ([url,lang])=>{const {PROJECT_NOTES,renderProjectNotes}=await import(url);const tr=(en,pt)=>lang==='pt-PT'?pt:en;for(const id of Object.keys(PROJECT_NOTES)){const card=document.createElement('article');card.className='project-evidence';card.append(renderProjectNotes(id,tr));document.querySelector('main').append(card);}}''',[module_url,lang])
            assert page.locator('details').count()==5
            for i in range(5):
                detail=page.locator('details').nth(i)
                summary=detail.locator('summary')
                assert not detail.get_attribute('open')
                summary.focus();summary.press('Enter')
                assert detail.evaluate('(e)=>e.open')
                assert detail.locator('h4').count()==2
                assert detail.locator('a').get_attribute('rel')=='noopener noreferrer'
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                summary.press('Space')
                assert not detail.evaluate('(e)=>e.open')
            count+=1
        page.close()
    browser.close()
    print(f'{count}/8 browser scenarios passed: 5 native disclosures, keyboard, translations and no horizontal overflow; isolated DOM, no WebGL.')
