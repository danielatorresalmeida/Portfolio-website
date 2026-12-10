import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { startPublicPreview } from '../../scripts/deployment/preview-public.mjs';
const files=JSON.parse(fs.readFileSync(new URL('../../scripts/deployment/public-files.json',import.meta.url),'utf8')).files;
const legacy=JSON.parse(fs.readFileSync(new URL('../../scripts/deployment/legacy-images.json',import.meta.url),'utf8')).groups;
const encode=p=>p.split('/').map(encodeURIComponent).join('/');
test('public artifact HTTP delivery, privacy and legacy compatibility', async()=>{
  const preview=await startPublicPreview();
  try {
    for (const url of Object.keys(files)) {
      const response=await fetch(preview.baseUrl+'/'+encode(url),{method:'HEAD'});
      assert.equal(response.status,200,url);
      assert.ok(Number(response.headers.get('content-length'))>=0,url);
    }
    for (const group of legacy) for (const url of group.originals) {
      const response=await fetch(preview.baseUrl+'/'+encode(url));
      assert.equal(response.status,200,url);
      assert.equal(createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex'),group.sha256,url);
    }
    for(const url of ['/.git/config','/.github/workflows/deploy.yml','/package.json','/README.md','/docs/deployment/public-release.md','/scripts/deployment/build-public.mjs','/assets/Daniela-Resume_23_01_26.docx','/assets/'+encode('Colorido automático2736.pdf'),'/tests/e2e/_shared.mjs','/assets/','/index.html/not-a-directory']) {
      const response=await fetch(preview.baseUrl+url);assert.equal(response.status,404,url);await response.arrayBuffer();
    }
    for(const route of ['/','/home/','/resume-site-only/','/journey/','/immersive/']){
      const response=await fetch(preview.baseUrl+route);assert.equal(response.status,200,route);assert.match(response.headers.get('content-type'),/text\/html/);await response.arrayBuffer();
    }
    const redirect=await fetch(preview.baseUrl+'/home?lang=pt',{redirect:'manual'});assert.equal(redirect.status,308);assert.equal(redirect.headers.get('location'),'/home/?lang=pt');
    const bad=await fetch(preview.baseUrl+'/%ZZ');assert.equal(bad.status,400);
    const post=await fetch(preview.baseUrl+'/',{method:'POST'});assert.equal(post.status,405);
    const module=await fetch(preview.baseUrl+'/immersive/world.mjs',{method:'HEAD'});assert.match(module.headers.get('content-type'),/text\/javascript/);
    console.log(`${Object.keys(files).length} allowlisted URLs, ${legacy.flatMap(g=>g.originals).length} historical image hashes, private paths, MIME types and route redirects checked.`);
  }finally{await preview.close();}
});
