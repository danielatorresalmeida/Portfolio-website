import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const SITE = 'https://danielatorresalmeida.github.io/Portfolio-website/';
const html = /^text\/html\b/i;
const css = /^text\/css\b/i;
const js = /^(?:text|application)\/javascript\b/i;
const publicFiles = [
  ['Homepage', '', 'index.html', html],
  ['Home', 'home/', 'home/index.html', html],
  ['Journey', 'journey/', 'journey/index.html', html],
  ['Immersive world', 'immersive/', 'immersive/index.html', html],
  ['Web CV', 'resume-site-only/', 'resume-site-only/index.html', html],
  ['OPUS', 'projects/opus/', 'projects/opus/index.html', html],
  ['Legacy image', 'assets/dark.png', 'assets/dark.png', /^image\/png\b/i],
  ['Portfolio CSS', 'assets/css/ytech-unified.css', 'assets/css/ytech-unified.css', css],
  ['Design tokens', 'assets/css/torres-almeida-tokens.css', 'assets/css/torres-almeida-tokens.css', css],
  ['Public project module', 'resume/data/public-projects.mjs', 'resume/data/public-projects.mjs', js]
];
// Probe historical document URLs with HEAD only. Never fetch their bodies.
const blocked = [
  ['Certificate', 'assets/Colorido automático2736.pdf'],
  ['Old editable CV', 'assets/Daniela-Resume_23_01_26.docx'],
  ['Temporary Word file', 'assets/~$niela-Resume_23_01_26.docx'],
  ['CV source', 'resume/data/base.mjs'],
  ['CV renderer', 'resume/render.mjs'],
  ['CV variant config', 'resume/variants/config.mjs'],
  ['Deployment manifest', 'scripts/deployment/public-files.json'],
  ['Internal documentation', 'docs/deployment/public-release.md'],
  ['Package manifest', 'package.json']
];
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const encode = relative => relative.split('/').map(encodeURIComponent).join('/');

export function normalizeAuditBaseUrl(value) {
  const url = new URL(value);
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) ||
      url.username || url.password || url.search || url.hash) {
    throw Error('Use an HTTPS site URL (or HTTP loopback), without credentials, query or fragment');
  }
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url.href;
}

export async function verifyProduction({artifactRoot, version, baseUrl = SITE, fetchImpl = fetch}) {
  if (!/^[0-9a-f]{8}$/i.test(version)) throw Error('Expected an eight-character release SHA');
  const base = normalizeAuditBaseUrl(baseUrl);
  const homepage = fs.readFileSync(path.join(artifactRoot, 'index.html'), 'utf8');
  if (!homepage.includes('?v='+version) || homepage.includes('__ASSET_VERSION__')) {
    throw Error('Local release artifact has an unexpected version');
  }
  const options = method => ({
    method, redirect: 'manual', cache: 'no-store',
    headers: {'Cache-Control':'no-cache'},
    signal: AbortSignal.timeout(15000)
  });
  const url = relative => new URL(encode(relative), base);
  const publicChecks = publicFiles.map(async ([label, relative, file, mime]) => {
    try {
      const canonical = url(relative);
      const head = await fetchImpl(canonical, options('HEAD'));
      if (head.status !== 200 || !mime.test(head.headers.get('content-type') || '')) {
        return {label, ok:false, detail:'HEAD status or content type: '+head.status};
      }
      const versioned = new URL(canonical);
      versioned.searchParams.set('v', version);
      const response = await fetchImpl(versioned, options('GET'));
      if (response.status !== 200 || !mime.test(response.headers.get('content-type') || '')) {
        await response.body?.cancel();
        return {label, ok:false, detail:'GET status or content type: '+response.status};
      }
      const actual = sha(Buffer.from(await response.arrayBuffer()));
      const expected = sha(fs.readFileSync(path.join(artifactRoot,file)));
      return {label,ok:actual===expected,detail:actual===expected?'200, MIME and SHA-256 verified':'Published bytes differ from release artifact'};
    } catch { return {label,ok:false,detail:'Request or artifact verification failed'}; }
  });
  const privateChecks = blocked.map(async ([label, relative]) => {
    try {
      const canonical = url(relative);
      const head = await fetchImpl(canonical, options('HEAD'));
      return {label,ok:[404,410].includes(head.status),detail:'HEAD '+head.status};
    } catch { return {label,ok:false,detail:'HEAD request failed'}; }
  });
  const results = await Promise.all([...publicChecks,...privateChecks]);
  return {ok:results.every(result=>result.ok), results};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [artifactRoot, version, ...args] = process.argv.slice(2);
  if (!artifactRoot || !version || (args.length && (args.length !== 2 || args[0] !== '--base-url' || !args[1]))) {
    throw Error('Usage: verify-production.mjs RELEASE_DIR SHORT_SHA [--base-url HTTPS_SITE_URL]');
  }
  const baseUrl = normalizeAuditBaseUrl(args[1] || SITE);
  console.log('Read-only audit target: '+baseUrl);
  let report;
  // Pages may briefly serve an earlier artifact after deployment completes.
  for (let attempt=1; attempt<=6; attempt++) {
    report = await verifyProduction({artifactRoot, version, baseUrl});
    console.log('Production verification attempt '+attempt+' for '+version);
    for (const result of report.results) console.log((result.ok?'PASS ':'FAIL ')+result.label+': '+result.detail);
    if (report.ok) break;
    if (attempt<6) await delay(10000);
  }
  if (!report.ok) throw Error('Production release verification failed; review failed checks. No automatic rollback was performed.');
  console.log('PRODUCTION RELEASE AND PRIVACY AUDIT: PASS');
}
