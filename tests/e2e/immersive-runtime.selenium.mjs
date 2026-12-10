import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Builder, By } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';
import { startStaticServer } from './_shared.mjs';

const software = process.env.IMMERSIVE_RENDERER !== 'hardware';
const artifactDir = path.resolve('tests/visual/artifacts/immersive-runtime');
const chapters = ['music','logic','interfaces','interaction','backend','opus','next'];
const wait = (driver, condition, message, timeout=60000) => driver.wait(condition,timeout,message);
const click = async(driver, selector) => {
  const button = await driver.findElement(By.css(selector));
  await wait(driver,async()=>await button.isDisplayed() && await button.isEnabled(), 'Control unavailable: '+selector,15000);
  await button.click();
};

async function run(){
  const server=await startStaticServer();
  let driver;
  try {
    const options=new chrome.Options();
    options.addArguments('--disable-dev-shm-usage','--no-sandbox','--window-size=1024,768','--mute-audio');
    if(software) options.addArguments('--headless=new','--use-angle=swiftshader','--enable-unsafe-swiftshader');
    if(process.env.CHROME_BIN) options.setChromeBinaryPath(process.env.CHROME_BIN);
    const builder=new Builder().forBrowser('chrome').setChromeOptions(options);
    if(process.env.CHROMEDRIVER_BIN)builder.setChromeService(new chrome.ServiceBuilder(process.env.CHROMEDRIVER_BIN));
    driver=await builder.build();
    await driver.manage().setTimeouts({pageLoad:60000,script:60000,implicit:0});
    await driver.get(server.baseUrl+'/immersive/');
    await wait(driver,()=>driver.findElement(By.id('enter')).isDisplayed(),'Interactive entry module did not start',20000);
    await driver.executeScript(`
      localStorage.setItem('portfolio-graphics-quality','low');
      localStorage.setItem('portfolio-ambient-enabled','off');
    `);
    await driver.navigate().refresh();
    await wait(driver,()=>driver.findElement(By.id('enter')).isDisplayed(),'Interactive entry module did not start after reload',20000);
    assert.equal(await driver.executeScript("return document.querySelectorAll('#fallback nav a').length"),7);
    // Count real WebGL draw calls on the renderer's actual context; this
    // instrumentation exists only in the isolated test browser.
    await driver.executeScript(`
      window.__runtimeDrawCalls=new WeakMap();
      for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
        const original=WebGL2RenderingContext.prototype[name];
        WebGL2RenderingContext.prototype[name]=function(...args){
          const result=original.apply(this,args);
          const counts=window.__runtimeDrawCalls;
          counts.set(this,(counts.get(this)||0)+1);
          return result;
        };
      }
    `);
    async function enter(){
      await click(driver,'#enter');
      await wait(driver,async()=>await driver.executeScript(`
        const canvas=document.querySelector('#viewport canvas');
        const gl=canvas?.getContext('webgl2');
        return !document.querySelector('#experience').hidden && !!gl && !gl.isContextLost() &&
          (window.__runtimeDrawCalls.get(gl)||0)>0;
      `),'World did not produce actual WebGL2 draws (CDN, context or rendering failure)',90000);
      return driver.executeScript(`
        const canvas=document.querySelector('#viewport canvas');
        const gl=canvas.getContext('webgl2');
        const ext=gl.getExtension('WEBGL_debug_renderer_info');
        return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
          version:gl.getParameter(gl.VERSION),drawCalls:window.__runtimeDrawCalls.get(gl),
          width:canvas.width,height:canvas.height};
      `);
    }
    const info=await enter();
    assert.ok(info.width>0&&info.height>0&&info.drawCalls>0);
    assert.match(info.version,/WebGL 2/i);
    if(!software)assert.doesNotMatch(info.renderer,/swiftshader|llvmpipe|software renderer|basic render driver/i);
    console.log('Actual WebGL2 context and draws:',JSON.stringify(info));
    await wait(driver,async()=>await driver.executeScript(`
      return /Next seasonal event:|Próximo evento sazonal:/i.test(document.querySelector('#season-event-status').textContent);
    `),'Live Astronomy Engine did not produce a seasonal event',60000);
    console.log('Live astronomy dependency and seasonal event calculation passed.');

    fs.mkdirSync(artifactDir,{recursive:true});
    fs.writeFileSync(path.join(artifactDir,'world-overview.png'),Buffer.from(await driver.takeScreenshot(),'base64'));
    assert.equal(await driver.findElements(By.css('#landmarks button')).then(x=>x.length),7);
    for(let i=0;i<chapters.length;i++){
      await click(driver,'#landmarks button:nth-child('+(i+1)+')');
      await wait(driver,async()=>await driver.executeScript(`
        const buttons=[...document.querySelectorAll('#landmarks button')];
        return buttons[arguments[0]]?.getAttribute('aria-pressed')==='true' &&
          document.querySelector('#scene-title').textContent.trim().length>0;
      `,i),'Chapter selection failed: '+chapters[i],30000);
    }
    console.log('All seven landmark selections passed.');
    await click(driver,'#environment-toggle');
    await wait(driver,()=>driver.findElement(By.id('environment-panel')).isDisplayed(),'Environment drawer did not open',15000);
    // Eclipse controls are inside a collapsed native details element.
    await click(driver,'.eclipse-settings > summary');
    await click(driver,'#eclipse-mode option[value="manual"]');
    await wait(driver,()=>driver.findElement(By.id('eclipse-manual-fields')).isDisplayed(),'Manual eclipse controls did not become visible',15000);
    assert.ok((await driver.findElement(By.id('eclipse-status')).getText()).trim().length>0);
    console.log('Environment drawer and manual eclipse controls passed.');
    await click(driver,'#environment-close');
    await click(driver,'#reading-toggle');
    await wait(driver,()=>driver.findElement(By.id('reading')).isDisplayed(),'Reading view did not open',20000);
    for(const id of chapters)assert.equal(await driver.findElements(By.id('reading-'+id)).then(x=>x.length),1);
    await click(driver,'#return-world');
    await wait(driver,()=>driver.findElement(By.css('#viewport canvas')).isDisplayed(),'Return to 3D failed',30000);
    await driver.manage().window().setRect({width:540,height:900});
    await wait(driver,async()=>await driver.executeScript(`
      const canvas=document.querySelector('#viewport canvas');
      return canvas?.width>0 && canvas?.height>0 && !document.querySelector('#experience').hidden;
    `),'Narrow viewport failed',30000);
    fs.writeFileSync(path.join(artifactDir,'world-narrow.png'),Buffer.from(await driver.takeScreenshot(),'base64'));
    await driver.executeScript(`
      const gl=document.querySelector('#viewport canvas').getContext('webgl2');
      const ext=gl.getExtension('WEBGL_lose_context');
      if(!ext)throw Error('Context loss extension unavailable');
      ext.loseContext();
    `);
    await wait(driver,async()=>await driver.executeScript(`
      return !document.querySelector('#entry').hidden && !document.querySelector('#fallback').hidden &&
        !document.querySelector('#viewport canvas') && document.querySelector('#entry-status').textContent.trim().length>0;
    `),'Context loss did not restore the reading fallback',30000);
    await driver.manage().window().setRect({width:1024,height:768});
    await enter();
    await click(driver,'#exit');
    await wait(driver,async()=>await driver.executeScript("return !document.querySelector('#entry').hidden && !document.querySelector('#viewport canvas')"),'Exit did not release the canvas',30000);
    console.log('IMMERSIVE BROWSER RUNTIME: PASS — 7 landmarks, live astronomy, environment, reading view, narrow viewport, context-loss fallback, re-entry and exit.');
    console.log(software?'Software-rendered WebGL only; physical GPU performance and audible sound are not certified.':'Hardware-mode runtime checked; no frame-rate or audible-sound certification.');
  }catch(error){
    if(driver){try{fs.mkdirSync(artifactDir,{recursive:true});fs.writeFileSync(path.join(artifactDir,'runtime-failure.png'),Buffer.from(await driver.takeScreenshot(),'base64'));}catch{}}
    throw error;
  }finally{
    try{if(driver)await driver.quit();}finally{await server.close();}
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
