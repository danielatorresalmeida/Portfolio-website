import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { variants } from '../../resume/variants/config.mjs';
import { cvPage } from '../../resume/render.mjs';
import { archivedRoutes, activeVariantIds, redirectPage } from '../../resume/archived-routes.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const check = process.argv.includes('--check');
function writeOrCheck(relative, content) {
  const destination = path.join(root, relative);
  if (check) {
    if (!fs.existsSync(destination) || fs.readFileSync(destination, 'utf8') !== content) throw new Error(`Stale page: ${relative}. Run npm run build:resumes.`);
  } else {
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, content);
  }
}
const active = activeVariantIds(variants);
for (const id of active) {
  const relative = id === 'master' ? 'resume-site-only/index.html' : `resume/variants/${id}/index.html`;
  if (Object.hasOwn(archivedRoutes, relative)) throw new Error(`Active CV conflicts with archived route: ${relative}`);
  writeOrCheck(relative, cvPage(id, variants[id]));
}
for (const [source, target] of Object.entries(archivedRoutes)) writeOrCheck(source, redirectPage(source, target));
console.log(`${check ? 'Verified' : 'Generated'} ${active.length} active CV(s) and ${Object.keys(archivedRoutes).length} redirects.`);
