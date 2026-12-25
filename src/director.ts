import type {RoundChallenge,RoundMatch} from './index.js';
/** Explicit bounded milliseconds; no game timing is built in. */
export interface DirectorPolicy {readonly answerMs:number;readonly captureMs:number;readonly revealMs:number;readonly pollMs:number;readonly stallMs:number;readonly operationMs:number}
/** Capture alone owns onset/VAD/utterance admission. */
export interface ChallengeCapture<Audio> {push(block:Float32Array,rate:number,endedAt:number):boolean;ready():boolean;finish():Audio|null}
/** An analysed answer is not authority to commit a world effect. */
export interface DirectorAnswer<Choice extends string> {readonly choice:Choice|null;readonly forfeit:boolean;readonly help?:boolean}
/** All user-facing prose remains caller-authored. */
export interface DirectorText<Choice extends string> {
  readonly explanation:readonly string[];readonly ready:string;readonly helpInput:string;
  countdown(round:number):string;choice(choice:Choice):string;
  result(match:RoundMatch<Choice>,answer:DirectorAnswer<Choice>):string;
  notice(kind:'cancelled'|'completed'|'interrupted'):string;
}
/** Trusted host dependencies; commit is synchronous and owns durable authority. */
export interface DirectorPorts<Choice extends string,Audio,Prepared> {
  now():number;wait(ms:number,signal:AbortSignal):Promise<void>;timeout?(ms:number,signal:AbortSignal):Promise<void>;valid(opponent:string):boolean;choose():Choice;
  needsExplanation?():boolean;explained?():void;capture(goAt:number):ChallengeCapture<Audio>;
  prepare(text:string,opponent:string,signal:AbortSignal):Promise<Prepared>;
  play(text:string,opponent:string,prepared:Prepared|undefined,signal:AbortSignal):Promise<boolean>;
  analyse(audio:Audio|null,opponent:Choice,signal:AbortSignal,typed:string|null):Promise<DirectorAnswer<Choice>>;
  commit(match:RoundMatch<Choice>):void;notice(text:string):void;
}
/** State names allow hosts to project animation/accessibility without driving timers. */
export type DirectorStatus='idle'|'preparing'|'explaining'|'waiting-ready'|'countdown'|'answer'|'analysing'|'result'|'finished'|'cancelled';
/** Detached immutable view; no raw audio or abort handle is exposed. */
export interface DirectorSnapshot<Choice extends string> {readonly status:DirectorStatus;readonly match:RoundMatch<Choice>|null;readonly goAt:number|null;readonly revealed:Choice|null}
/** One active run per director. */
export interface ChallengeDirector<Choice extends string> {
  active():boolean;cancel(message?:string):void;snapshot():DirectorSnapshot<Choice>;
  requestHelp():boolean;ready():boolean;answer(text:string):boolean;
  audio(block:Float32Array,rate:number,endedAt:number):boolean;
  start(opponent:string,intro:string):Promise<void>;
}
/** Configuration errors never include supplied content. */
export class DirectorInputError extends TypeError {
  readonly code='INVALID_CHALLENGE_DIRECTOR_INPUT';
  constructor(){super('Invalid challenge director input.');this.name='DirectorInputError';}
}
const fail=():never=>{throw new DirectorInputError();};
const milliseconds=(value:number,zero=false)=>Number.isSafeInteger(value)&&value>=(zero?0:1)&&value<=300000?value:fail();
const content=(value:string)=>typeof value==='string'&&value.length>0&&value.length<=4096?value:fail();
/** Optional real timer; injectable waits make the runtime deterministic in tests. */
export async function waitForChallenge(ms:number,signal:AbortSignal):Promise<void>{
  milliseconds(ms,true);if(signal.aborted)throw signal.reason;
  await new Promise<void>((resolve,reject)=>{
    const abort=()=>{clearTimeout(timer);reject(signal.reason);};
    const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve();},ms);
    signal.addEventListener('abort',abort,{once:true});
  });
}
/** Pure orchestration over trusted ports, without capture/provider implementation. */
export function createChallengeDirector<Choice extends string,Audio,Prepared>(rules:RoundChallenge<Choice>,policy:DirectorPolicy,text:DirectorText<Choice>,ports:DirectorPorts<Choice,Audio,Prepared>):ChallengeDirector<Choice>{
  const timing=Object.freeze({answerMs:milliseconds(policy.answerMs),captureMs:milliseconds(policy.captureMs),revealMs:milliseconds(policy.revealMs,true),pollMs:milliseconds(policy.pollMs),stallMs:milliseconds(policy.stallMs),operationMs:milliseconds(policy.operationMs)});
  if(timing.captureMs<timing.answerMs||timing.pollMs>timing.stallMs||!Array.isArray(text.explanation)||text.explanation.length>32)fail();
  const lines=Object.freeze(text.explanation.map(content)),readyText=content(text.ready),helpInput=content(text.helpInput);
  // Capture callbacks, not the caller's mutable configuration container.
  const countdownText=text.countdown,choiceText=text.choice,resultText=text.result,noticeText=text.notice;
  type Run={controller:AbortController;opponent:string;status:DirectorStatus;match:RoundMatch<Choice>;goAt:number|null;revealed:Choice|null;typed:string|null;capture:ChallengeCapture<Audio>|null;lastAudioAt:number;help:boolean;readyControl:((action:'ready'|'help')=>void)|null;committed:boolean;lastClock:number};
  let current:Run|null=null,last:Run|null=null;
  const now=(run:Run)=>{const value=ports.now();if(!Number.isFinite(value)||value<0||value<run.lastClock||value>Number.MAX_SAFE_INTEGER-300000)fail();run.lastClock=value;return value;};
  const valid=(run:Run)=>{if(current!==run||run.controller.signal.aborted||!ports.valid(run.opponent))throw new Error('Challenge interrupted.');};
  const cancel=(message?:string)=>{
    const run=current;if(!run)return;current=null;run.capture=null;run.goAt=null;run.revealed=null;run.readyControl=null;run.status=run.committed?'finished':'cancelled';run.controller.abort();
    ports.notice(content(run.committed?noticeText('completed'):message??noticeText('cancelled')));
  };
  const perform=async<T>(run:Run,call:()=>Promise<T>):Promise<T>=>{
    valid(run);const signal=run.controller.signal;
    // A separate timer controller avoids retaining timeout listeners after completion.
    const deadline=new AbortController();
    try{return await new Promise<T>((resolve,reject)=>{
      const abort=()=>reject(signal.reason);signal.addEventListener('abort',abort,{once:true});
      const done=(callback:()=>void)=>{signal.removeEventListener('abort',abort);deadline.abort();callback();};
      Promise.resolve().then(()=>{valid(run);return call();}).then(value=>done(()=>resolve(value)),error=>done(()=>reject(error)));
      Promise.resolve().then(()=>(ports.timeout??waitForChallenge)(timing.operationMs,deadline.signal)).then(()=>{signal.removeEventListener('abort',abort);reject(new Error('Challenge dependency timed out.'));},error=>{if(!deadline.signal.aborted)done(()=>reject(error));});
    });}finally{deadline.abort();}
  };
  const play=async(run:Run,value:string,prepared?:Prepared)=>{valid(run);const ok=await perform(run,()=>ports.play(content(value),run.opponent,prepared,run.controller.signal));valid(run);if(!ok)throw new Error('Challenge voice unavailable.');};
  const delay=async(run:Run,ms:number)=>{await perform(run,()=>ports.wait(ms,run.controller.signal));valid(run);};
  const explain=async(run:Run)=>{
    let action:'ready'|'help'='help';
    while(action==='help'){
      valid(run);run.help=false;run.capture=null;run.goAt=null;run.revealed=null;run.status='explaining';
      for(const line of lines)await play(run,line);
      valid(run);ports.explained?.();valid(run);await play(run,readyText);
      if(run.help)continue;
      run.status='waiting-ready';
      // Readiness is intentionally user-paced, rather than a dependency deadline.
      action=await new Promise<'ready'|'help'>((resolve,reject)=>{
        const signal=run.controller.signal,abort=()=>{run.readyControl=null;reject(signal.reason);};
        signal.addEventListener('abort',abort,{once:true});run.readyControl=value=>{run.readyControl=null;signal.removeEventListener('abort',abort);resolve(value);};
      });valid(run);
    }
  };
  return Object.freeze({
    active:()=>current!==null,cancel,
    snapshot:()=>Object.freeze({status:last?.status??'idle',match:last?.match??null,goAt:last?.goAt??null,revealed:last?.revealed??null}),
    requestHelp:()=>{const run=current;if(!run||run.committed)return false;run.help=true;if(run.status==='waiting-ready')run.readyControl?.('help');else if(run.status==='answer')run.typed=helpInput;return true;},
    ready:()=>{const run=current;if(run?.status!=='waiting-ready'||!run.readyControl)return false;run.readyControl('ready');return true;},
    audio:(block:Float32Array,rate:number,endedAt:number)=>{const run=current;if(!run||run.status==='explaining'||run.status==='waiting-ready')return false;try{if(run.capture?.push(block,rate,endedAt))run.lastAudioAt=now(run);}catch{cancel(noticeText('interrupted'));}return true;},
    answer:(value:string)=>{const run=current;if(!run||run.status!=='answer'||run.goAt===null||typeof value!=='string'||value.length>4096||run.typed!==null)return false;try{if(now(run)>=run.goAt+timing.answerMs)return false;run.typed=value;return true;}catch{cancel(noticeText('interrupted'));return false;}},
    start:async(opponent:string,intro:string)=>{
      if(current||!ports.valid(opponent))return;
      const run:Run={controller:new AbortController(),opponent,status:'preparing',match:rules.create(opponent),goAt:null,revealed:null,typed:null,capture:null,lastAudioAt:0,help:false,readyControl:null,committed:false,lastClock:0};
      current=last=run;
      try{
        await play(run,intro);if(ports.needsExplanation?.())await explain(run);
        while(run.match.outcome===null){
          if(run.help)await explain(run);valid(run);run.status='preparing';run.revealed=null;run.typed=null;run.goAt=null;
          const choice=ports.choose();if(!rules.choices.includes(choice))fail();
          const count=content(countdownText(run.match.rounds.length+1)),spokenChoice=content(choiceText(choice));
          const [countVoice,choiceVoice]=await Promise.all([perform(run,()=>ports.prepare(count,opponent,run.controller.signal)),perform(run,()=>ports.prepare(spokenChoice,opponent,run.controller.signal))]);
          valid(run);run.status='countdown';await play(run,count,countVoice);
          run.goAt=now(run);run.lastAudioAt=run.goAt;run.capture=ports.capture(run.goAt);run.status='answer';
          const reveal=delay(run,timing.revealMs).then(async()=>{await play(run,spokenChoice,choiceVoice);valid(run);run.revealed=choice;});
          void reveal.catch(()=>{if(current===run)cancel(noticeText('interrupted'));});
          await delay(run,timing.answerMs);
          let polls=0;
          while(run.typed===null&&!run.capture.ready()){
            if(++polls>Math.ceil(timing.captureMs/timing.pollMs)||now(run)-run.goAt>timing.captureMs||now(run)-run.lastAudioAt>timing.stallMs)throw new Error('Challenge capture stopped.');
            await delay(run,timing.pollMs);
          }
          const audio=run.capture.finish();run.capture=null;run.status='analysing';
          const [answer]=await Promise.all([perform(run,()=>ports.analyse(audio,choice,run.controller.signal,run.typed)),reveal]);valid(run);
          if(answer.help||run.help){await explain(run);continue;}
          run.match=answer.forfeit?rules.forfeit(run.match):rules.resolve(run.match,answer.choice,choice);
          if(run.match.outcome&&!run.committed){ports.commit(run.match);run.committed=true;valid(run);}
          run.status='result';await play(run,content(resultText(run.match,answer)));
        }
        valid(run);run.status='finished';run.capture=null;run.goAt=null;run.revealed=null;current=null;run.controller.abort();
      }catch{
        if(current===run)cancel(noticeText('interrupted'));
      }
    },
  });
}
