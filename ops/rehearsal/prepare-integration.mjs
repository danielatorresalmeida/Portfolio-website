// Runs only in the disposable integration workflow, never against main.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const left = 'fcbfb86d690908ed6ac51d5e7a4a7451969bb722';
const right = '58adafbaf659c71b2785753d644ec9a67c79f8fb';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const allowedConflicts = new Set(['.github/workflows/test.yml','scripts/run-accessibility-checks.mjs']);
assert.equal(process.env.CI, 'true');
assert.equal(process.env.GITHUB_REF, 'refs/heads/feature/portfolio-final-integration-check');
git('merge-base','--is-ancestor',left,'HEAD');
const originalChanges=git('diff','--name-only',left,'HEAD').split('\n').filter(Boolean);
assert.ok(originalChanges.every(p=>p.startsWith('ops/rehearsal/')||p==='.github/workflows/portfolio-integration-rehearsal.yml'));
git('config','user.name','Disposable CI');
git('config','user.email','ci@example.invalid');
try { git('merge','--no-ff','--no-commit',right); }
catch (error) {
  const conflicts=git('diff','--name-only','--diff-filter=U').split('\n').filter(Boolean);
  if (!conflicts.length || conflicts.some(p=>!allowedConflicts.has(p))) throw error;
  console.log('Expected overlapping files:',conflicts.join(', '));
}
assert.equal(git('rev-parse','MERGE_HEAD'),right);
function replaceOnce(source,old,replacement){
  assert.ok(source.includes(old),'Expected anchor absent: '+old);
  assert.equal(source.indexOf(old),source.lastIndexOf(old),'Ambiguous anchor');
  return source.replace(old,replacement);
}
function write(file,content){fs.writeFileSync(file,content);git('add','--',file);}
const workflow='.github/workflows/test.yml';
let combined=git('show',right+':'+workflow)+'\n';
combined=replaceOnce(combined,'      - name: Audit production dependencies',`      - name: Validate staged GitHub Pages website
        if: \${{ matrix.node-version == '24' }}
        run: node scripts/stage-public-site.mjs "$RUNNER_TEMP/portfolio-public-test" "\${GITHUB_SHA::8}"

      - name: Audit production dependencies`);
write(workflow,combined);
const a11y='scripts/run-accessibility-checks.mjs';
let audit=git('show',right+':'+a11y)+'\n';
audit=replaceOnce(audit,'  { name: "immersive-entry", path: "/immersive/" },','  { name: "immersive-entry", path: "/immersive/" },\n  { name: "demo-requests-draft", path: "/demos/" },');
write(a11y,audit);
assert.equal(git('diff','--name-only','--diff-filter=U'),'');
const runtime=[
  'immersive/index.html','immersive/world.css','immersive/world.mjs','immersive/api-lab.mjs',
  'immersive/interface-lab.mjs','immersive/playables.mjs','immersive/task-lab.mjs',
  'journey/index.html','journey/journey.css','journey/journey.mjs','journey/gallery.mjs',
  'journey/installations.mjs','journey/room.mjs','resume/data/base.mjs'
];
for(const file of runtime){assert.ok(fs.statSync(file).isFile());git('ls-files','--error-unmatch',file)}
const stage='scripts/stage-public-site.mjs';
let staging=fs.readFileSync(stage,'utf8');
staging=replaceOnce(staging,"  '.nojekyll', 'robots.txt', 'sitemap.xml', 'favicon.ico', 'manifest.webmanifest']);",
  "  '.nojekyll', 'robots.txt', 'sitemap.xml', 'favicon.ico', 'manifest.webmanifest',\n  "+runtime.map(file=>JSON.stringify(file)).join(', ')+"]);");
staging=replaceOnce(staging,"'projects/opus/index.html', 'style.css', 'script.js'])","'projects/opus/index.html', 'style.css', 'script.js', "+runtime.map(file=>JSON.stringify(file)).join(', ')+"])");
write(stage,staging);
const fixtures='tests/public-site-staging.test.mjs';
let tests=fs.readFileSync(fixtures,'utf8');
tests=replaceOnce(tests,"'projects/opus/index.html', 'style.css', 'script.js'];","'projects/opus/index.html', 'style.css', 'script.js', "+runtime.map(file=>JSON.stringify(file)).join(', ')+"];");
tests=replaceOnce(tests,"'assets/private/key.json', 'assets/../index.html', '/index.html', 'assets/credentials.json']","'assets/private/key.json', 'assets/../index.html', '/index.html', 'assets/credentials.json', 'immersive/unreviewed.mjs', 'journey/private.json', 'resume/data/private.json']");
write(fixtures,tests);
console.log('Prepared temporary combined tree with exact runtime allowlist. No commit/push performed.');
