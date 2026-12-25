import {describe,it,expect} from 'vitest';
import {createRoundChallenge} from '../src/index.js';
import * as directorApi from '../src/director.js';
import type {DirectorPorts,DirectorText,DirectorPolicy,ChallengeDirector} from '../src/director.js';
type Choice='amber'|'azure'|'violet';
type Audio={value:string};
const rules=createRoundChallenge<Choice>([{choice:'amber',beats:['azure']},{choice:'azure',beats:['violet']},{choice:'violet',beats:['amber']}],{roundLimit:3,voidLimit:2});
const policy:DirectorPolicy={answerMs:1000,captureMs:6000,revealMs:500,pollMs:25,stallMs:2000,operationMs:10000};
const text:DirectorText<Choice>={explanation:['Pairs decide each turn.','Say your choice after the cue.'],ready:'Confirm readiness.',helpInput:'explain',countdown:round=>`Turn ${round}: begin`,choice:choice=>choice,result:match=>match.outcome===null?'Next turn.':`Complete: ${match.outcome}`,notice:kind=>`Notice: ${kind}`};
function deferred<T>(){let resolve!:(value:T)=>void,reject!:(reason?:unknown)=>void;const promise=new Promise<T>((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};}
function fixture(overrides:Partial<DirectorPorts<Choice,Audio,string>>={},settings:DirectorPolicy=policy){
 let now=0,samples=true,captureReady=true,audioResult:Audio|null=null;
 const tasks:{at:number;resolve:()=>void;signal:AbortSignal}[]=[];
 const events:{kind:string;value:unknown;at:number}[]=[],commits:unknown[]=[],notices:string[]=[];
 const wait=(ms:number,signal:AbortSignal)=>new Promise<void>((resolve,reject)=>{if(signal.aborted){reject(signal.reason);return;}tasks.push({at:now+ms,resolve,signal});signal.addEventListener('abort',()=>reject(signal.reason),{once:true});});
 const ports:DirectorPorts<Choice,Audio,string>={now:()=>now,wait,timeout:wait,valid:()=>true,choose:()=>{events.push({kind:'choose',value:null,at:now});return 'azure';},capture:at=>{events.push({kind:'capture',value:at,at:now});return {push:()=>true,ready:()=>captureReady,finish:()=>audioResult};},prepare:async value=>{events.push({kind:'prepare',value,at:now});return value;},play:async value=>{events.push({kind:'play',value,at:now});return true;},analyse:async(audio,choice,signal,typed)=>{events.push({kind:'analyse',value:{audio,choice,typed},at:now});return {choice:'amber',forfeit:false};},commit:match=>commits.push(match),notice:value=>notices.push(value),...overrides};
 const director=directorApi.createChallengeDirector(rules,settings,text,ports);
 const flush=async()=>{await new Promise<void>(resolve=>setImmediate(resolve));};
 let nextSample=20;
 const advance=async(ms:number)=>{const until=now+ms;await flush();while(true){tasks.sort((a,b)=>a.at-b.at);while(tasks[0]?.signal.aborted)tasks.shift();const at=Math.min(tasks[0]?.at??Infinity,nextSample);if(at>until)break;now=at;if(at===nextSample){if(samples)director.audio(new Float32Array(20),1000,now);nextSample+=20;}while(tasks[0]?.at===now){const task=tasks.shift()!;if(!task.signal.aborted)task.resolve();}await flush();}now=until;await flush();};
 return {director,events,commits,notices,advance,flush,now:()=>now,stopSamples:()=>{samples=false;},setCapture:(ready:boolean,value:Audio|null=null)=>{captureReady=ready;audioResult=value;},ports};
}
describe('optional generic round director',()=>{
 it('precommits before voice preparation, opens after countdown and reveals at configured delay',async()=>{
  const f=fixture(),run=f.director.start('exercise','Welcome');await f.flush();expect(f.director.snapshot().status).toBe('answer');expect(f.events.map(e=>e.kind).slice(0,5)).toEqual(['play','choose','prepare','prepare','play']);
  expect(f.director.answer('amber')).toBe(true);expect(f.director.answer('violet')).toBe(false);
  await f.advance(499);expect(f.events.some(e=>e.kind==='play'&&e.value==='azure')).toBe(false);await f.advance(1);expect(f.events.find(e=>e.kind==='play'&&e.value==='azure')?.at).toBe(500);expect(f.director.snapshot().revealed).toBe('azure');
  await f.advance(2600);await run;expect(f.commits).toHaveLength(1);expect(f.director.snapshot().match?.outcome).toBe('player');expect(f.director.active()).toBe(false);expect(f.director.snapshot().revealed).toBe(null);
 });
 it('reveals only after completed choice playback and clears it on cancel',async()=>{
  const speech=deferred<boolean>();const f=fixture({play:async value=>value==='azure'?speech.promise:true});const run=f.director.start('exercise','Welcome');await f.advance(500);expect(f.director.snapshot().revealed).toBe(null);speech.resolve(true);await f.flush();expect(f.director.snapshot().revealed).toBe('azure');f.director.cancel();await run;expect(f.director.snapshot().revealed).toBe(null);expect(f.commits).toHaveLength(0);
 });
 it('accepts typed input strictly before deadline and rejects inactive/duplicate/oversized input',async()=>{
  const f=fixture();expect(f.director.answer('amber')).toBe(false);const run=f.director.start('exercise','Welcome');await f.flush();expect(f.director.answer('x'.repeat(4097))).toBe(false);await f.advance(999);expect(f.director.answer('amber')).toBe(true);f.director.cancel();await run;
  const g=fixture();g.setCapture(false);const other=g.director.start('exercise','Welcome');await g.advance(1000);expect(g.director.answer('amber')).toBe(false);g.director.cancel();await other;
 });
 it('waits for capture completion across the boundary and does not time-limit analysis by answer interval',async()=>{
  const analysis=deferred<{choice:Choice;forfeit:boolean}>(),f=fixture({analyse:()=>analysis.promise});f.setCapture(false);const run=f.director.start('exercise','Welcome');await f.advance(1500);expect(f.director.snapshot().status).toBe('answer');f.setCapture(true,{value:'late-finish'});await f.advance(25);expect(f.director.snapshot().status).toBe('analysing');await f.advance(3000);expect(f.director.snapshot().match?.rounds).toHaveLength(0);analysis.resolve({choice:'amber',forfeit:false});await f.flush();expect(f.director.snapshot().match?.rounds[0]?.outcome).toBe('player');f.director.cancel();await run;
 });
 it('forfeits from silent choices, not missing microphone progress',async()=>{
  const silent=fixture({analyse:async()=>({choice:null,forfeit:false})});const run=silent.director.start('exercise','Welcome');await silent.advance(2200);await run;expect(silent.director.snapshot().match?.outcome).toBe('forfeit');expect(silent.director.snapshot().match?.rounds).toHaveLength(2);
  const missing=fixture();missing.setCapture(false);missing.stopSamples();const stopped=missing.director.start('exercise','Welcome');await missing.advance(2025);await stopped;expect(missing.commits).toHaveLength(0);expect(missing.director.snapshot().status).toBe('cancelled');expect(missing.notices).toEqual(['Notice: interrupted']);
 });
 it('records explicit forfeit without inventing a round',async()=>{const f=fixture({analyse:async()=>({choice:null,forfeit:true})});const run=f.director.start('exercise','Welcome');await f.advance(1100);await run;expect(f.director.snapshot().match?.outcome).toBe('forfeit');expect(f.director.snapshot().match?.rounds).toHaveLength(0);expect(f.commits).toHaveLength(1);});
 it('waits for explicit readiness after completed first-use explanation',async()=>{
  let learned=0;const f=fixture({needsExplanation:()=>true,explained:()=>{learned++;}}),run=f.director.start('exercise','Welcome');await f.flush();expect(f.director.snapshot().status).toBe('waiting-ready');expect(f.events.filter(e=>e.kind==='choose')).toHaveLength(0);expect(learned).toBe(1);expect(f.director.audio(new Float32Array(1),1000,0)).toBe(false);expect(f.director.ready()).toBe(true);await f.advance(3100);await run;expect(f.commits).toHaveLength(1);expect(f.director.ready()).toBe(false);
 });
 it('repeats requested help without consuming the unscored round or prior scores',async()=>{
  let analysed=0;const f=fixture({analyse:async()=>({choice:'amber',forfeit:false,help:++analysed===2})});expect(f.director.requestHelp()).toBe(false);const run=f.director.start('exercise','Welcome');await f.advance(2100);expect(f.director.snapshot().status).toBe('waiting-ready');expect(f.director.snapshot().match?.rounds).toHaveLength(1);expect(f.director.requestHelp()).toBe(true);await f.flush();expect(f.director.snapshot().status).toBe('waiting-ready');f.director.ready();await f.advance(2100);await run;expect(f.director.snapshot().match?.rounds).toHaveLength(3);expect(f.commits).toHaveLength(1);
 });
 it('help during answer routes through configured typed help and waits for readiness',async()=>{
  const f=fixture();const run=f.director.start('exercise','Welcome');await f.flush();f.director.requestHelp();await f.advance(1000);expect(f.events.find(e=>e.kind==='analyse')?.value).toEqual({audio:null,choice:'azure',typed:'explain'});expect(f.director.snapshot().status).toBe('waiting-ready');f.director.cancel();await run;
 });
 it.each(['prepare','play','analyse'] as const)('cancels on %s failure without scoring',async stage=>{
  const f=fixture({[stage]:async()=>{throw Error('private provider detail');}});const run=f.director.start('exercise','Welcome');await f.advance(1100);await run;expect(f.commits).toHaveLength(0);expect(f.notices).toEqual(['Notice: interrupted']);expect(f.director.snapshot().status).toBe('cancelled');
 });
 it('a false voice result does not reveal a choice or commit',async()=>{const f=fixture({play:async value=>value!=='azure'});const run=f.director.start('exercise','Welcome');await f.advance(500);await run;expect(f.director.snapshot().revealed).toBe(null);expect(f.commits).toHaveLength(0);});
 it('invalidated actors and invalid selected choices cancel without a score',async()=>{
  let valid=true;const f=fixture({valid:()=>valid});const run=f.director.start('exercise','Welcome');await f.flush();valid=false;await f.advance(500);await run;expect(f.commits).toHaveLength(0);
  const g=fixture({choose:()=> 'unknown' as Choice});await g.director.start('exercise','Welcome');expect(g.commits).toHaveLength(0);expect(g.notices).toEqual(['Notice: interrupted']);
 });
 it('rejects unavailable actors without starting or playing',async()=>{const f=fixture({valid:()=>false});await f.director.start('exercise','Welcome');expect(f.director.active()).toBe(false);expect(f.events).toHaveLength(0);expect(f.director.ready()).toBe(false);});
 it('does not mark an interrupted explanation learned',async()=>{let learned=0;const f=fixture({needsExplanation:()=>true,explained:()=>{learned++;},play:async value=>value!==text.explanation[1]});await f.director.start('exercise','Welcome');expect(learned).toBe(0);expect(f.commits).toHaveLength(0);});
 it('final voice failure retains exactly one committed result',async()=>{const f=fixture({play:async value=>!value.startsWith('Complete:')});const run=f.director.start('exercise','Welcome');await f.advance(3100);await run;expect(f.commits).toHaveLength(1);expect(f.director.snapshot().status).toBe('finished');expect(f.notices).toEqual(['Notice: completed']);expect(f.director.requestHelp()).toBe(false);});
 it.each(['prepare','play','analyse'] as const)('cancel releases noncooperative %s and isolates a restarted run',async stage=>{
  const pending=deferred<never>();let blocked=true;const f=fixture({[stage]:async(...args:unknown[])=>blocked?pending.promise:stage==='prepare'?String(args[0]):stage==='play'?true:{choice:'amber',forfeit:false}} as Partial<DirectorPorts<Choice,Audio,string>>);const run=f.director.start('exercise','Welcome');await f.advance(stage==='analyse'?1000:0);f.director.cancel();await run;expect(f.director.active()).toBe(false);blocked=false;const restarted=f.director.start('next-exercise','Welcome');await f.flush();pending.reject(Error('old failure'));await f.flush();expect(f.director.snapshot().match?.opponent).toBe('next-exercise');expect(f.director.active()).toBe(true);f.director.cancel();await restarted;expect(f.commits).toHaveLength(0);
 });
 it('cancel releases readiness, can be repeated and cannot commit stale results',async()=>{const f=fixture({needsExplanation:()=>true}),run=f.director.start('exercise','Welcome');await f.flush();f.director.cancel('Custom cancellation');f.director.cancel();await run;expect(f.notices).toEqual(['Custom cancellation']);expect(f.director.audio(new Float32Array(1),1000,0)).toBe(false);});
 it('operation deadline cancels a hung dependency and observes its later failure',async()=>{const pending=deferred<boolean>(),f=fixture({play:()=>pending.promise},{...policy,operationMs:1500});const run=f.director.start('exercise','Welcome');await f.advance(1500);await run;expect(f.director.active()).toBe(false);expect(f.commits).toHaveLength(0);pending.reject(Error('late failure'));await f.flush();});
 it('ignores a duplicate start and returns immutable snapshots',async()=>{const f=fixture(),run=f.director.start('exercise','Welcome');await f.flush();await f.director.start('other','Welcome');expect(f.director.snapshot().match?.opponent).toBe('exercise');expect(Object.isFrozen(f.director.snapshot())).toBe(true);f.director.cancel();await run;});
 it('bounds and detaches policy/text configuration with fixed errors',()=>{
  for(const bad of [0,-1,NaN,Infinity,300001])expect(()=>fixture({}, {...policy,answerMs:bad})).toThrow('Invalid challenge director input.');
  const f=fixture();expect(f.director.snapshot().status).toBe('idle');expect(()=>directorApi.createChallengeDirector(rules,policy,{...text,explanation:['x'.repeat(4097)]},f.ports)).toThrow('Invalid challenge director input.');
 });
 it('bounds a capture that keeps sending samples but never completes',async()=>{const f=fixture();f.setCapture(false);const run=f.director.start('exercise','Welcome');await f.advance(6025);await run;expect(f.commits).toHaveLength(0);expect(f.director.snapshot().status).toBe('cancelled');});
 it('rejects impossible capture/poll policy and detached configuration mutations',async()=>{
  expect(()=>fixture({}, {...policy,captureMs:999})).toThrow('Invalid challenge director input.');expect(()=>fixture({}, {...policy,pollMs:2001})).toThrow('Invalid challenge director input.');
  const f=fixture();expect(()=>directorApi.createChallengeDirector(rules,policy,{...text,explanation:Array(33).fill('Line')},f.ports)).toThrow('Invalid challenge director input.');
  const mutable={...policy},copy={...text,explanation:['Original']};const independent=directorApi.createChallengeDirector(rules,mutable,copy,f.ports);mutable.answerMs=0;copy.ready='';copy.explanation[0]='';const run=independent.start('exercise','Welcome');await f.flush();expect(independent.active()).toBe(true);independent.cancel();await run;
 });
 it.each(['countdown','choice','readiness'] as const)('cancels a noncooperative %s wait',async phase=>{
  const pending=deferred<boolean>();const f=fixture({needsExplanation:()=>phase==='readiness',play:async value=>(phase==='choice'&&value==='azure')||(phase==='countdown'&&value.startsWith('Turn'))?pending.promise:true});const run=f.director.start('exercise','Welcome');await f.advance(phase==='choice'?500:0);expect(f.director.snapshot().status).toBe(phase==='readiness'?'waiting-ready':phase==='choice'?'answer':'countdown');f.director.cancel();await run;pending.resolve(true);await f.flush();expect(f.director.snapshot().revealed).toBe(null);expect(f.commits).toHaveLength(0);
 });
 it('cancels rejected capture samples and invalid or backward clocks without scoring',async()=>{
  const f=fixture({capture:()=>({push:()=>{throw Error('capture failure');},ready:()=>false,finish:()=>null})});const run=f.director.start('exercise','Welcome');await f.advance(20);await run;expect(f.commits).toHaveLength(0);
  let clock=0;const g=fixture({now:()=>clock});const other=g.director.start('exercise','Welcome');await g.flush();clock=NaN;expect(g.director.answer('amber')).toBe(false);await other;expect(g.director.active()).toBe(false);
  let backwards=50;const h=fixture({now:()=>backwards});const third=h.director.start('exercise','Welcome');await h.flush();backwards=49;expect(h.director.answer('amber')).toBe(false);await third;expect(h.commits).toHaveLength(0);
 });
 it('does not retry a failed synchronous commit or overwrite its interrupted state',async()=>{let calls=0;const f=fixture({commit:()=>{calls++;throw Error('commit failed');}});const run=f.director.start('exercise','Welcome');await f.advance(3100);await run;expect(calls).toBe(1);expect(f.director.snapshot().status).toBe('cancelled');expect(f.notices).toEqual(['Notice: interrupted']);});
 it('abortable delay resolves, rejects early/already-aborted and validates bounds',async()=>{await directorApi.waitForChallenge(1,new AbortController().signal);const controller=new AbortController();const waiting=directorApi.waitForChallenge(1000,controller.signal);controller.abort();await expect(waiting).rejects.toBeDefined();await expect(directorApi.waitForChallenge(1,controller.signal)).rejects.toBeDefined();await expect(directorApi.waitForChallenge(-1,new AbortController().signal)).rejects.toThrow('Invalid challenge director input.');});
});
// Compile the public controller shape independently of implementation inference.
const shape=(value:ChallengeDirector<Choice>)=>value.snapshot().status;void shape;
