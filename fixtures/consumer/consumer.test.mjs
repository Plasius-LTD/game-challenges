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
