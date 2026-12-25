import {execFileSync} from 'node:child_process';
import {copyFileSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename,isAbsolute,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('..',import.meta.url));
let directory,stage='setup';
try{
  const npmCli=process.env.npm_execpath;
  if(!npmCli||!isAbsolute(npmCli)||basename(npmCli)!=='npm-cli.js')throw Error('Run through npm.');
  directory=mkdtempSync(join(tmpdir(),'challenge-consumer-'));
  const options={encoding:'utf8',timeout:45000,maxBuffer:1024*1024,stdio:['ignore','pipe','pipe']};
  stage='pack';
  const report=JSON.parse(execFileSync(process.execPath,[npmCli,'pack','--ignore-scripts','--json','--pack-destination',directory],{...options,cwd:root}));
  const filename=report?.[0]?.filename;
  if(typeof filename!=='string'||!/^[a-z0-9][a-z0-9._-]{0,199}\.tgz$/u.test(filename))throw Error('Invalid archive metadata.');
  copyFileSync(join(directory,filename),join(directory,'adapter.tgz'));
  const fixture=join(root,'fixtures/consumer');
  for(const file of ['consumer.test.mjs','consumer.mts'])copyFileSync(join(fixture,file),join(directory,file));
  writeFileSync(join(directory,'package.json'),readFileSync(join(fixture,'package.template.json')));
  stage='install';
  execFileSync(process.execPath,[npmCli,'install','--ignore-scripts','--no-audit','--no-fund'],{...options,cwd:directory});
  stage='audit';
  execFileSync(process.execPath,[npmCli,'audit','--audit-level=low'],{...options,cwd:directory});
  stage='runtime';
  execFileSync(process.execPath,['--test','consumer.test.mjs'],{...options,cwd:directory});
  stage='types';
  execFileSync(process.execPath,[join(root,'node_modules/typescript/bin/tsc'),'--noEmit','--strict','--module','nodenext','--target','es2022','consumer.mts'],{...options,cwd:directory});
  console.log('Independent packed consumer: round runtime, strict types and dependency audit passed.');
}catch{
  console.error(`Independent packed consumer failed at ${stage}.`);
  process.exitCode=1;
}finally{
  if(directory)rmSync(directory,{recursive:true,force:true});
}
