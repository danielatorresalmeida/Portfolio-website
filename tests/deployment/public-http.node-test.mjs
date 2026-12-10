import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { profile as expectedProfile, localize as expectedLocalize } from '../../resume/data/public-projects.mjs';
import { verifyProduction } from '../../scripts/deployment/verify-production.mjs';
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
    for(const url of ['/.git/config','/.github/workflows/deploy.yml','/package.json','/resume/data/base.mjs','/resume/render.mjs','/resume/variants/config.mjs','/assets/~%24niela-Resume_23_01_26.docx','/README.md','/docs/deployment/public-release.md','/scripts/deployment/build-public.mjs','/assets/Daniela-Resume_23_01_26.docx','/assets/'+encode('Colorido automático2736.pdf'),'/tests/e2e/_shared.mjs','/assets/','/index.html/not-a-directory']) {
      const response=await fetch(preview.baseUrl+url);assert.equal(response.status,404,url);await response.arrayBuffer();
    }
    const publicResponse=await fetch(preview.baseUrl+'/resume/data/public-projects.mjs');
    assert.equal(publicResponse.status,200);
    const publicSource=await publicResponse.text();
    assert.doesNotMatch(publicSource,/base\.mjs|\bimport\s/);
    const publicModule=await import('data:text/javascript;base64,'+Buffer.from(publicSource).toString('base64'));
    assert.deepEqual(Object.keys(publicModule.profile).sort(),['projects','training']);
    assert.deepEqual(Object.keys(publicModule.profile.training),['expected']);
    assert.deepEqual(publicModule.profile,expectedProfile);
    assert.deepEqual(publicModule.localize(publicModule.profile,'pt-PT'),expectedLocalize(expectedProfile,'pt-PT'));
    for(const url of ['/journey/journey.mjs','/immersive/world.mjs']){
      const response=await fetch(preview.baseUrl+url);
      assert.equal(response.status,200);
      const source=await response.text();
      assert.match(source,/public-projects\.mjs/);
      assert.doesNotMatch(source,/resume\/data\/base\.mjs/);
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


test('the same production audit works against a real static artifact hosted at the root', async()=>{
  const version='1234abcd';
  const preview=await startPublicPreview({version});
  try {
    const report=await verifyProduction({artifactRoot:preview.artifactRoot,version,baseUrl:preview.baseUrl});
    assert.equal(report.ok,true,JSON.stringify(report.results.filter(r=>!r.ok)));
    assert.equal(report.results.length,19);
    console.log('Portable root-hosting audit: 10 public byte/MIME checks and 9 blocked HEAD checks passed.');
  }finally{await preview.close();}
});
