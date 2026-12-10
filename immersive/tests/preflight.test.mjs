import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { patchPaths, inspectPatches } from '../tools/preflight.mjs';
const root=mkdtempSync(join(tmpdir(),'preflight-test-'));
const file=join(root,'sample.txt'), p1=join(root,'first.patch'), p2=join(root,'second.patch'), p3=join(root,'third.patch');
const patch=(a,b)=>`diff --git a/sample.txt b/sample.txt\n--- a/sample.txt\n+++ b/sample.txt\n@@ -1,3 +1,3 @@\n alpha\n-${a}\n+${b}\n omega\n`;
try{
  writeFileSync(p1,patch('old','middle'));writeFileSync(p2,patch('middle','new'));writeFileSync(p3,patch('new','final'));
  assert.deepEqual(patchPaths(patch('old','middle')),['sample.txt']);
  for(const unsafe of ['../foo','a/../../foo','/foo','a//foo','a/./foo'])assert.throws(()=>patchPaths(`diff --git a/${unsafe} b/${unsafe}`));
  assert.throws(()=>patchPaths('diff --git a/a b/b'));assert.throws(()=>patchPaths('not a patch'));
  for(const [text,expected,state] of [['old',0,'ready'],['middle',1,'ready'],['new',2,'ready'],['final',3,'applied']]){
    const content=`alpha\n${text}\nomega\n`;writeFileSync(file,content);
    const result=inspectPatches(root,[p1,p2,p3]);assert.equal(result.state,state);assert.equal(result.applied,expected);assert.equal(result.pending,3-expected);assert.equal(readFileSync(file,'utf8'),content);
  }
  writeFileSync(file,'alpha\nlocal changes\nomega\n');assert.equal(inspectPatches(root,[p1,p2,p3]).state,'conflict');assert.equal(readFileSync(file,'utf8'),'alpha\nlocal changes\nomega\n');
  rmSync(file);assert.deepEqual(inspectPatches(root,[p1,p2,p3]),{state:'missing',missing:['sample.txt']});
  console.log('Preflight: safe paths, three overlapping patches, all four integration states, conflict, missing files and unchanged originals passed.');
}finally{rmSync(root,{recursive:true,force:true});}
