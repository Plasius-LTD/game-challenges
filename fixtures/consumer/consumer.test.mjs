import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as esm from '@plasius/game-challenges';
const cjs=createRequire(import.meta.url)('@plasius/game-challenges');
const rules=[{choice:'amber',beats:['azure']},{choice:'azure',beats:['violet']},{choice:'violet',beats:['amber']}];
for(const [name,api]of [['ESM',esm],['CJS',cjs]]){
  test(`${name}: independent color exercise completes under caller policy`,()=>{
    const game=api.createRoundChallenge(rules,{roundLimit:2,voidLimit:2});
    const original=game.create('exercise'),first=game.resolve(original,'amber','azure');
    assert.equal(original.rounds.length,0);assert.equal(first.outcome,null);
    const result=game.resolve(first,'azure','violet');assert.equal(result.outcome,'player');
    assert.deepEqual(game.resolve(result,'violet','amber'),result);assert.ok(Object.isFrozen(result.rounds[0]));
  });
  test(`${name}: explicit forfeit preserves history and cannot change an old result`,()=>{
    const game=api.createRoundChallenge(rules,{roundLimit:4,voidLimit:2});
    const first=game.resolve(game.create('exercise'),'azure','violet'),result=game.forfeit(first);
    assert.equal(result.outcome,'forfeit');assert.equal(result.rounds.length,1);assert.equal(first.outcome,null);
    assert.deepEqual(game.forfeit(result),result);
  });
  test(`${name}: forged outcome and ambiguous rules fail without reflecting values`,()=>{
    const game=api.createRoundChallenge(rules,{roundLimit:2,voidLimit:2});
    const forged={opponent:'exercise',rounds:[{player:'amber',opponent:'azure',outcome:'opponent'}],outcome:null};
    assert.throws(()=>game.resolve(forged,'amber','azure'),error=>error.code==='INVALID_CHALLENGE_INPUT'&&error.message==='Invalid challenge input.');
    assert.throws(()=>api.createRoundChallenge([{choice:'first',beats:[]},{choice:'second',beats:[]}],{roundLimit:1,voidLimit:1}),api.ChallengeInputError);
  });
}

const directorEsm=await import('@plasius/game-challenges/director');
const directorCjs=createRequire(import.meta.url)('@plasius/game-challenges/director');
for(const [name,scoring,directors]of [['ESM',esm,directorEsm],['CJS',cjs,directorCjs]]){
  test(`${name}: actual optional director coordinates independent custom exercise`,async()=>{
    let now=0,selected=0,finishVoice;const tasks=[],commits=[],spoken=[];
    const flush=async()=>{await new Promise(resolve=>setImmediate(resolve));};
    const wait=(ms,signal)=>new Promise((resolve,reject)=>{if(signal.aborted){reject(signal.reason);return;}tasks.push({at:now+ms,resolve,signal});signal.addEventListener('abort',()=>reject(signal.reason),{once:true});});
    const advance=async until=>{await flush();while(true){tasks.sort((a,b)=>a.at-b.at);while(tasks[0]?.signal.aborted)tasks.shift();if(!tasks.length||tasks[0].at>until)break;now=tasks[0].at;const task=tasks.shift();task.resolve();await flush();}now=until;await flush();};
    const game=scoring.createRoundChallenge(rules,{roundLimit:1,voidLimit:1});
    const director=directors.createChallengeDirector(game,{answerMs:40,captureMs:200,revealMs:10,pollMs:2,stallMs:80,operationMs:1000},{explanation:['Choose a color.'],ready:'Ready?',helpInput:'explain',countdown:n=>`Exercise ${n}`,choice:c=>c,result:m=>`Score ${m.outcome}`,notice:k=>k},{now:()=>now,wait,timeout:wait,valid:()=>true,choose:()=>{selected++;return 'azure';},capture:()=>({push:()=>true,ready:()=>true,finish:()=>null}),prepare:async value=>value,play:async value=>{spoken.push(value);if(value==='azure')return new Promise(resolve=>finishVoice=resolve);return true;},analyse:async()=>({choice:'amber',forfeit:false}),commit:m=>commits.push(m),notice:()=>{}});
    const running=director.start('color-exercise','Welcome');await flush();assert.equal(selected,1);assert.equal(director.answer('amber'),true);await advance(10);assert.equal(director.snapshot().revealed,null);finishVoice(true);await flush();assert.equal(director.snapshot().revealed,'azure');await advance(40);await running;assert.equal(commits.length,1);assert.equal(commits[0].outcome,'player');assert.equal(director.snapshot().status,'finished');assert.ok(Object.isFrozen(director.snapshot()));assert.ok(spoken.includes('Exercise 1'));
  });
  test(`${name}: optional director releases noncooperative voice on cancel`,async()=>{
    const game=scoring.createRoundChallenge(rules,{roundLimit:1,voidLimit:1});
    const never=()=>new Promise(()=>{});
    const director=directors.createChallengeDirector(game,{answerMs:40,captureMs:200,revealMs:10,pollMs:2,stallMs:80,operationMs:1000},{explanation:[],ready:'Ready?',helpInput:'explain',countdown:()=> 'Begin',choice:c=>c,result:()=> 'Done',notice:k=>k},{now:()=>0,wait:never,valid:()=>true,choose:()=> 'azure',capture:()=>({push:()=>true,ready:()=>true,finish:()=>null}),prepare:never,play:never,analyse:never,commit:()=>assert.fail('cancelled exercise cannot commit'),notice:()=>{}});
    const running=director.start('color-exercise','Welcome');await Promise.resolve();director.cancel();await running;assert.equal(director.active(),false);assert.equal(director.snapshot().status,'cancelled');
  });
}
