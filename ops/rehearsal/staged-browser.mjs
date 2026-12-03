// Test the *staged* site, not the source tree. No external service or WebGL required.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { buildChromeDriver } from '../../tests/e2e/_shared.mjs';
const root=fs.realpathSync(process.argv[2]);
const forbidden=['ops','docs','tests','scripts','.github','demos','node_modules','package.json','package-lock.json'];
for(const name of forbidden)assert.ok(!fs.existsSync(path.join(root,name)),name+' leaked into public artifact');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp'};
const missing=[];
let mountPrefix='';
const server=http.createServer((req,res)=>{
  try{
    let pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(mountPrefix){
      if(!pathname.startsWith(mountPrefix+'/'))throw Error('wrong mount prefix');
      pathname=pathname.slice(mountPrefix.length);
    }
    let file=path.resolve(root,'.'+pathname);
    if(!file.startsWith(root+path.sep)&&file!==root)throw Error('outside root');
    if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
    if(!fs.existsSync(file)||!fs.statSync(file).isFile())throw Error('not found');
    res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  }catch{missing.push(req.url);res.writeHead(404);res.end('Not Found');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
let driver;
try {
  driver=await buildChromeDriver();
  for(const prefix of ['', '/Portfolio-website']){
    mountPrefix=prefix;
    for(const width of [390,1366]){
      await driver.manage().window().setRect({width,height:900});
      await driver.get(base+prefix+'/immersive/');
      await driver.wait(async()=>await driver.executeScript("return document.getElementById('enter')?.hidden === false"),10000,'immersive module failed to initialize');
      assert.equal(await driver.executeScript("return document.querySelectorAll('#fallback nav a').length"),6);
      await driver.get(base+prefix+'/journey/#backend');
      await driver.wait(async()=>await driver.executeScript("return !document.getElementById('chapter-nav')?.hidden && document.querySelectorAll('#chapter-list .chapter').length===6"),10000,'reading module failed to initialize');
      assert.equal(await driver.executeScript("return document.querySelector('#backend h3')?.textContent.length > 0"),true);
      assert.equal(await driver.executeScript("return document.documentElement.scrollWidth <= window.innerWidth+2"),true,'reading page horizontal overflow');
      console.log('Verified staged module initialization and reading navigation:',prefix||'/',width);
    }
    for(const route of ['/demos/','/ops/approval/private-ledger.mjs','/docs/release-review-register.md','/package.json']){
      const response=await fetch(base+prefix+route);assert.equal(response.status,404);
    }
  }
  const unexpected=missing.filter(url=>!/(?:favicon\.ico|\/demos\/|\/ops\/approval\/private-ledger\.mjs|\/docs\/release-review-register\.md|\/package\.json)(?:\?|$)/.test(url));
  assert.deepEqual(unexpected,[],'Unexpected missing staged resources');
}finally{
  if(driver)await driver.quit();
  await new Promise(resolve=>server.close(resolve));
}
console.log('Staged browser and exclusion checks passed.');
