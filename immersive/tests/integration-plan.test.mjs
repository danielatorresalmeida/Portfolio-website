import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { planIntegration } from '../tools/integration-plan.mjs';
const tmp=mkdtempSync(join(tmpdir(),'portfolio-plan-')),source=join(tmp,'package'),target=join(tmp,'repo');
const write=(root,p,content)=>writeFileSync(join(root,p),content);
const git=(...args)=>execFileSync('git',args,{cwd:target,stdio:'pipe'});
try{
  for(const p of [join(source,'immersive'),join(source,'patches'),join(target,'immersive')])mkdirSync(p,{recursive:true});
  git('init','-q','-b','feature/immersive-redesign-v2');
  for(const p of ['same','replace','dirty','deleted','untracked','new','mode','blocked'])write(source,'immersive/'+p,'incoming');
  for(const p of ['replace','dirty','deleted','mode'])write(target,'immersive/'+p,'old');
  write(target,'immersive/same','incoming');write(target,'sample.txt','alpha\nold\nomega\n');
  git('add','.');git('-c','user.name=Test','-c','user.email=test@example.invalid','commit','-qm','fixture');
  write(target,'immersive/dirty','local edit');write(target,'immersive/mode','local selection');rmSync(join(target,'immersive/deleted'));write(target,'immersive/untracked','untracked work');
  mkdirSync(join(target,'immersive/blocked'));
  const patch=(a,b)=>`diff --git a/sample.txt b/sample.txt\n--- a/sample.txt\n+++ b/sample.txt\n@@ -1,3 +1,3 @@\n alpha\n-${a}\n+${b}\n omega\n`;
  write(source,'patches/01-percurso-musical.patch',patch('old','middle'));write(source,'patches/02-projetos-e-galeria.patch',patch('middle','new'));write(source,'patches/03-fichas-tecnicas-leitura.patch',patch('new','final'));
  const before=git('status','--porcelain=v1','-z').toString();
  const r=planIntegration(source,target);const state=p=>r.rows.find(x=>x.path==='immersive/'+p).state;
  assert.equal(state('same'),'identical');assert.equal(state('replace'),'replace-review');assert.equal(state('new'),'new');
  for(const p of ['dirty','deleted','untracked','mode'])assert.equal(state(p),'local-review');
  assert.equal(state('blocked'),'blocked');assert.equal(r.branchMatches,true);assert.equal(r.patchSequence.state,'ready');assert.equal(r.patchSequence.pending,3);assert.equal(r.automaticCopy,false);assert.equal(r.releaseReady,false);
  assert.equal(git('status','--porcelain=v1','-z').toString(),before);assert.equal(readFileSync(join(target,'immersive/dirty'),'utf8'),'local edit');
  assert.equal(readFileSync(join(target,'sample.txt'),'utf8'),'alpha\nold\nomega\n');
  assert.throws(()=>planIntegration(source,source));assert.throws(()=>planIntegration(source,join(target,'immersive')));
  if(process.platform!=='win32'){
    rmSync(join(target,'immersive/blocked'),{recursive:true});symlinkSync(join(source,'immersive/blocked'),join(target,'immersive/blocked'));
    assert.equal(planIntegration(source,target).rows.find(x=>x.path==='immersive/blocked').state,'blocked');
  }
  // These names collide on Windows/macOS even when a Linux fixture allows both.
  for(const name of ['CaseTest','café','nested']){
    if(name==='nested'){mkdirSync(join(source,'immersive',name));write(source,'immersive/nested/item','incoming');mkdirSync(join(target,'immersive','NESTED'));}
    else{write(source,'immersive/'+name,'incoming');write(target,'immersive/'+(name==='CaseTest'?'casetest':'cafe\u0301'),'local');}
  }
  let collisions=planIntegration(source,target);
  for(const name of ['CaseTest','café','nested/item']){
    const row=collisions.rows.find(x=>x.path==='immersive/'+name);
    assert.equal(row.state,'blocked');assert.equal(row.reason,'case-or-unicode-collision');
  }
  // An applicable patch can touch a locally edited file; report this independently.
  write(target,'sample.txt','alpha\nold\nomega\n\nlocal extra line\n');
  let localPatch=planIntegration(source,target).patchSequence;
  assert.equal(localPatch.state,'ready');assert.equal(localPatch.requiresLocalReview,true);
  assert.ok(localPatch.localChanges.some(x=>x.path==='sample.txt'));
  assert.equal(readFileSync(join(target,'sample.txt'),'utf8'),'alpha\nold\nomega\n\nlocal extra line\n');
  git('add','sample.txt');assert.equal(planIntegration(source,target).patchSequence.requiresLocalReview,true);
  git('checkout','-qb','other');assert.equal(planIntegration(source,target).branchMatches,false);
  console.log('Integration plan: identical/new/replacement, modified/deleted/untracked files, blocked paths, branch, patches and unchanged working tree passed.');
}finally{rmSync(tmp,{recursive:true,force:true});}
