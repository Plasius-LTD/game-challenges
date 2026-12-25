import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const script=fileURLToPath(new URL('../scripts/qualify-packed-consumer.mjs',import.meta.url));
test('consumer qualification refuses an absent npm entrypoint with a bounded diagnostic',()=>{
  const result=spawnSync(process.execPath,[script],{env:{...process.env,npm_execpath:''},encoding:'utf8',timeout:3000});
  assert.equal(result.status,1);assert.match(result.stderr,/failed at setup/u);
  assert.equal(result.stdout,'');assert.ok(!result.stderr.includes(script));
});
test('consumer qualification rejects escaping archive metadata and cleans its owned directory',t=>{
  const directory=mkdtempSync(join(tmpdir(),'challenge-consumer-runner-test-'));
  t.after(()=>rmSync(directory,{recursive:true,force:true}));
  const cli=join(directory,'npm-cli.js'),record=join(directory,'record.txt');
  writeFileSync(cli,"require('node:fs').writeFileSync(process.env.QUALIFY_TEST_RECORD,process.argv.at(-1));console.log(JSON.stringify([{filename:'../unapproved.tgz'}]));");
  const result=spawnSync(process.execPath,[script],{env:{...process.env,npm_execpath:cli,QUALIFY_TEST_RECORD:record},encoding:'utf8',timeout:3000});
  assert.equal(result.status,1);assert.match(result.stderr,/failed at pack/u);
  assert.ok(!result.stderr.includes('unapproved'));assert.equal(result.stdout,'');
  assert.equal(existsSync(readFileSync(record,'utf8')),false);
});
