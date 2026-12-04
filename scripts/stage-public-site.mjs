// Build only the reviewed static website from tracked source files.
// Never copy the repository root, ignored files or administrative tooling.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { injectAssetVersion } from './inject-asset-version.mjs';
import { validateLinksAndAssets } from './validate-links-assets.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT_FILES = new Set(['index.html', '404.html', 'style.css', 'script.js', 'CNAME',
  '.nojekyll', 'robots.txt', 'sitemap.xml', 'favicon.ico', 'manifest.webmanifest']);
const PUBLIC_PREFIXES = ['assets/', 'home/', 'projects/', 'resume-site-only/', 'resume/shared/', 'resume/variants/'];
const PUBLIC_EXTENSIONS = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg', '.png', '.jpg', '.jpeg',
  '.webp', '.avif', '.gif', '.ico', '.pdf', '.woff', '.woff2', '.ttf', '.otf', '.webmanifest', '.mp4', '.webm']);
// Exact reviewed runtime paths; do not allow arbitrary files under these routes.
export const IMMERSIVE_RUNTIME = Object.freeze([
  "immersive/api-lab.mjs",
  "immersive/index.html",
  "immersive/interface-lab.mjs",
  "immersive/playables.mjs",
  "immersive/task-lab.mjs",
  "immersive/world.css",
  "immersive/world.mjs",
  "journey/gallery.mjs",
  "journey/index.html",
  "journey/installations.mjs",
  "journey/journey.css",
  "journey/journey.mjs",
  "journey/room.mjs",
  "resume/data/base.mjs"
]);
const PRIVATE_PARTS = new Set(['ops', 'docs', 'tests', 'scripts', 'node_modules', 'coverage', 'secrets', 'private', 'credentials']);
export function isPublicPath(relative) {
  if (typeof relative !== 'string' || relative.includes('\\') || relative.includes('\0')) return false;
  const parts = relative.split('/');
  if (parts.some(p => !p || p === '.' || p === '..' || PRIVATE_PARTS.has(p.toLowerCase()))) return false;
  if (ROOT_FILES.has(relative) || IMMERSIVE_RUNTIME.includes(relative)) return true;
  if (parts.some(p => p.startsWith('.'))) return false;
  // Demo request route is intentionally held back until publication approval.
  return PUBLIC_PREFIXES.some(prefix => relative.startsWith(prefix)) &&
    PUBLIC_EXTENSIONS.has(path.extname(relative).toLowerCase()) &&
    !/(?:^|[._-])(?:reservations|credentials|secrets|private-ledger|approval-lock|api-key)(?:[._-]|$)/i.test(parts.at(-1));
}
export function stagePublicFiles(source, destination, tracked) {
  const base = fs.realpathSync(source);
  const out = path.resolve(destination);
  if (out === base || out.startsWith(base + path.sep) || fs.existsSync(out))
    throw Error('Use a new staging directory outside the checkout.');
  fs.mkdirSync(out, { recursive: false });
  let count = 0;
  for (const relative of tracked) {
    if (!isPublicPath(relative)) continue;
    const from = path.join(base, relative);
    if (fs.realpathSync(from) !== from || !fs.lstatSync(from).isFile())
      throw Error('Nonregular or symlinked public source: ' + relative);
    const to = path.join(out, relative);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to, fs.constants.COPYFILE_EXCL);
    count++;
  }
  for (const required of ['index.html', 'home/index.html', 'resume-site-only/index.html', 'projects/opus/index.html', 'style.css', 'script.js', ...IMMERSIVE_RUNTIME])
    if (!fs.existsSync(path.join(out, required))) throw Error('Missing required public route/asset: ' + required);
  return count;
}
function main() {
  const [destination, version] = process.argv.slice(2);
  if (process.argv.length !== 4 || !destination || !/^[a-f0-9]{8}$/i.test(version))
    throw Error('Usage: node scripts/stage-public-site.mjs OUTDIR COMMIT8');
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }).split('\0').filter(Boolean);
  const count = stagePublicFiles(root, destination, tracked);
  injectAssetVersion(destination, version);
  const result = validateLinksAndAssets(destination);
  if (result.errors.length) throw Error('Staged site validation failed:\n' + result.errors.join('\n'));
  console.log('Staged ' + count + ' public files; validated ' + result.checkedFiles + ' HTML files. Administrative and draft demo routes excluded.');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
