import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect, afterEach } from 'vitest';
import { normalizeAuditBaseUrl, verifyProduction } from '../../scripts/deployment/verify-production.mjs';

const version='1234abcd';
const baseUrl='https://example.test/portfolio/';
const paths=[
  'index.html','home/index.html','journey/index.html','immersive/index.html',
  'resume-site-only/index.html','projects/opus/index.html','assets/dark.png',
  'assets/css/ytech-unified.css','assets/css/torres-almeida-tokens.css',
  'resume/data/public-projects.mjs'
];
let root;
afterEach(()=>{if(root)fs.rmSync(root,{recursive:true,force:true});root=undefined;});
function fixture({exposeCV=false, stale=false, wrongMime=false}={}) {
  root=fs.mkdtempSync(path.join(os.tmpdir(),'production-audit-'));
  for(const file of paths){
    const target=path.join(root,file);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.writeFileSync(target,file==='index.html'?'<link href="style.css?v='+version+'">':'Fixture '+file);
  }
  const requests=[];
  const fetchImpl=async(url, options)=>{
    requests.push({url:url.href,method:options.method,redirect:options.redirect});
    const rel=decodeURIComponent(url.pathname.slice('/portfolio/'.length));
    const file=rel===''?'index.html':rel.endsWith('/')?rel+'index.html':rel;
    if(!paths.includes(file)){
      expect(options.method).toBe('HEAD');
      return new Response(null,{status:exposeCV&&rel==='resume/data/base.mjs'?200:404});
    }
    const mime=file.endsWith('.html')?'text/html':file.endsWith('.css')?'text/css':file.endsWith('.png')?'image/png':'text/javascript';
    const bytes=options.method==='HEAD'?null:stale&&file==='index.html'?'Old release':fs.readFileSync(path.join(root,file));
    return new Response(bytes,{status:200,headers:{'Content-Type':wrongMime&&file==='assets/dark.png'?'text/html':mime}});
  };
  return {requests,run:()=>verifyProduction({artifactRoot:root,version,baseUrl,fetchImpl})};
}
describe('published release verification',()=>{
  it('accepts HTTPS root and subdirectory destinations, and loopback HTTP only',()=>{
    expect(normalizeAuditBaseUrl('https://example.test')).toBe('https://example.test/');
    expect(normalizeAuditBaseUrl('https://example.test/portfolio')).toBe('https://example.test/portfolio/');
    expect(normalizeAuditBaseUrl('http://127.0.0.1:5500')).toBe('http://127.0.0.1:5500/');
    for (const invalid of ['http://example.test','file:///tmp/site','https://user:pass@example.test','https://example.test/?x=1','https://example.test/#section']) {
      expect(()=>normalizeAuditBaseUrl(invalid)).toThrow();
    }
  });
  it('checks status, MIME and exact bytes with versioned public GETs, and HEAD-only blocked paths',async()=>{
    const f=fixture();
    const result=await f.run();
    expect(result.ok).toBe(true);
    expect(result.results).toHaveLength(19);
    expect(f.requests.filter(r=>r.method==='GET')).toHaveLength(10);
    expect(f.requests.filter(r=>r.method==='GET').every(r=>new URL(r.url).searchParams.get('v')===version)).toBe(true);
    expect(f.requests.every(r=>r.redirect==='manual')).toBe(true);
  });
  it('rejects exposed CV source without downloading it',async()=>{
    const f=fixture({exposeCV:true});
    const result=await f.run();
    expect(result.ok).toBe(false);
    expect(result.results.find(r=>r.label==='CV source').ok).toBe(false);
    expect(f.requests.filter(r=>r.url.endsWith('/resume/data/base.mjs')).map(r=>r.method)).toEqual(['HEAD']);
  });
  it('rejects an older published release and incorrect content types',async()=>{
    const f=fixture({stale:true,wrongMime:true});
    const result=await f.run();
    expect(result.ok).toBe(false);
    expect(result.results.filter(r=>!r.ok).map(r=>r.label)).toEqual(['Homepage','Legacy image']);
  });
});
