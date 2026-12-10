import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { pipeline } from 'node:stream';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
function statFile(p) { try { return fs.statSync(p,{throwIfNoEntry:false}); } catch (error) { if (['ENOTDIR','EINVAL','ENAMETOOLONG'].includes(error.code)) return undefined; throw error; } }
const TYPES = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.ico':'image/x-icon', '.pdf':'application/pdf', '.txt':'text/plain; charset=utf-8', '.woff2':'font/woff2' };

export async function startPublicPreview({ port = 0, version = 'local-preview' } = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-preview-'));
  const release = path.join(tmp, 'site');
  const remove = () => fs.rmSync(tmp, { recursive:true, force:true });
  try {
    execFileSync(process.execPath, [path.join(ROOT,'scripts/deployment/build-public.mjs'), '--output', release, '--version', version], { cwd:ROOT, stdio:'pipe' });
  } catch (error) { remove(); throw error; }
  const server = http.createServer((req,res) => {
    const reply = (code, body='') => { res.writeHead(code, {'Content-Type':'text/plain; charset=utf-8'}); res.end(req.method==='HEAD'?'':body); };
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cache-Control','no-store');
    if (!['GET','HEAD'].includes(req.method)) { res.setHeader('Allow','GET, HEAD'); return reply(405,'Method not allowed'); }
    let url, pathname;
    try {
      if (!req.url?.startsWith('/') || req.url.startsWith('//')) return reply(400,'Bad request');
      url = new URL(req.url,'http://127.0.0.1');
      pathname = decodeURIComponent(url.pathname);
      if (/[\\\x00-\x1f\x7f:]/.test(pathname) || pathname.split('/').some(s=>s==='..'||s==='.')) return reply(400,'Bad request');
    } catch { return reply(400,'Bad request'); }
    let file = path.resolve(release, '.'+pathname);
    const relative = path.relative(release,file);
    if (path.isAbsolute(relative)||relative==='..'||relative.startsWith('..'+path.sep)) return reply(404,'Not found');
    let stat = statFile(file);
    if (stat?.isDirectory()) {
      if (!pathname.endsWith('/')) { res.writeHead(308,{Location:url.pathname+'/'+url.search}); return res.end(); }
      file=path.join(file,'index.html'); stat=statFile(file);
    }
    if (!stat?.isFile()) return reply(404,'Not found');
    res.writeHead(200,{'Content-Type':TYPES[path.extname(file).toLowerCase()]||'application/octet-stream','Content-Length':stat.size});
    if (req.method==='HEAD') return res.end();
    pipeline(fs.createReadStream(file),res,()=>{});
  });
  try {
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>{server.off('error',reject);resolve();});});
  } catch(error) { remove(); throw error; }
  let closing;
  return { artifactRoot:release, baseUrl:`http://127.0.0.1:${server.address().port}`, close:()=>closing??=(new Promise((resolve,reject)=>{server.close(error=>{try{remove();}catch(e){reject(e);return;}error?reject(error):resolve();});server.closeIdleConnections();})) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args=process.argv.slice(2);
  if (args.length && (args.length!==2||args[0]!=='--port'||!/^\d+$/.test(args[1])||Number(args[1])>65535)) { console.error('Usage: npm run preview -- [--port PORT]'); process.exitCode=1; }
  else {
    try {
      const preview=await startPublicPreview({port:args.length?Number(args[1]):5500});
      console.log('Verified public preview: '+preview.baseUrl+' (Ctrl+C to stop)');
      const stop=async()=>{try{await preview.close();}catch(e){console.error(e.message);process.exitCode=1;}};
      process.once('SIGINT',stop);process.once('SIGTERM',stop);
    }catch(error){console.error(error.stderr?.toString()||error.message);process.exitCode=1;}
  }
}
