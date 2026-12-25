import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import * as esm from '../dist/index.js';

const root=fileURLToPath(new URL('..',import.meta.url));
const cjs=createRequire(import.meta.url)('../dist/index.cjs');
test('both public builds expose real bounded round behavior',()=>{
  for(const api of [esm,cjs]){
    const game=api.createRockPaperScissorsChallenge({roundLimit:1,voidLimit:1});
    assert.equal(game.resolve(game.create('opponent'),'paper','rock').outcome,'player');
    assert.equal(game.resolve(game.create('opponent'),null,'rock').outcome,'forfeit');
    assert.throws(()=>game.compare('unknown','rock'),api.ChallengeInputError);
  }
});
test('production inventory is acyclic and contains no development consumer graph',()=>{
  const npmCli=process.env.npm_execpath;
  assert.ok(npmCli);
  const report=JSON.parse(execFileSync(process.execPath,[npmCli,'sbom','--omit=dev','--sbom-format=cyclonedx'],{cwd:root,encoding:'utf8',timeout:30000,maxBuffer:1024*1024,stdio:['ignore','pipe','pipe']}));
  const metadata=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
  assert.equal(metadata.name,'@plasius/game-challenges');
  assert.equal(report.metadata.component.name,'game-challenges');
  assert.equal(report.metadata.component.version,metadata.version);
  assert.equal(report.metadata.component.purl,`pkg:npm/%40plasius/game-challenges@${metadata.version}`);
  assert.equal(report.metadata.component['bom-ref'],`${metadata.name}@${metadata.version}`);
  assert.deepEqual(report.components??[],[]);
  assert.deepEqual(report.dependencies,[{ref:`${metadata.name}@${metadata.version}`,dependsOn:[]}]);
  assert.deepEqual(metadata.dependencies,{});
});
