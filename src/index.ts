/** Bounds apply to ordinary local JSON-like inputs, not executable object traps. */
export const CHALLENGE_LIMITS=Object.freeze({maxChoices:16,maxIdLength:80,maxRounds:32});
/** A void records no player choice and awards no point. */
export type ThrowWinner='player'|'opponent'|'draw'|'void';
/** Final score or explicit/void-limit forfeit. */
export type MatchOutcome='player'|'opponent'|'draw'|'forfeit';
/** Required caller balance; neither value has an implicit default. */
export interface ChallengePolicy{readonly roundLimit:number;readonly voidLimit:number}
/** One choice and the distinct other choices it defeats. */
export interface ChoiceRule<Choice extends string>{readonly choice:Choice;readonly beats:readonly Choice[]}
/** Canonical immutable evidence of one completed throw. */
export interface ChallengeRound<Choice extends string>{readonly player:Choice|null;readonly opponent:Choice;readonly outcome:ThrowWinner}
/** Data alone grants no actor, persistence or reward authority. */
export interface RoundMatch<Choice extends string>{readonly opponent:string;readonly rounds:readonly ChallengeRound<Choice>[];readonly outcome:MatchOutcome|null}
/** Pure transitions validate supplied history before creating detached results. */
export interface RoundChallenge<Choice extends string>{
  readonly choices:readonly Choice[];
  create(opponent:string):RoundMatch<Choice>;
  compare(player:Choice|null,opponent:Choice):ThrowWinner;
  resolve(match:RoundMatch<Choice>,player:Choice|null,opponent:Choice):RoundMatch<Choice>;
  forfeit(match:RoundMatch<Choice>):RoundMatch<Choice>;
}
/** A canonical error never includes the rejected value. */
export class ChallengeInputError extends TypeError{
  readonly code='INVALID_CHALLENGE_INPUT';
  constructor(){super('Invalid challenge input.');this.name='ChallengeInputError';}
}
function invalid():never{throw new ChallengeInputError();}
function dataRecord(value:unknown,fields:readonly string[]):Record<string,unknown>{
  if(value===null||typeof value!=='object')return invalid();
  const prototype=Object.getPrototypeOf(value);
  if(prototype!==Object.prototype&&prototype!==null)return invalid();
  const keys=Reflect.ownKeys(value);
  if(keys.length!==fields.length||keys.some(key=>typeof key!=='string'||!fields.includes(key)))return invalid();
  const result:Record<string,unknown>=Object.create(null) as Record<string,unknown>;
  for(const key of fields){const descriptor=Object.getOwnPropertyDescriptor(value,key);if(!descriptor||!Object.hasOwn(descriptor,'value'))return invalid();result[key]=descriptor.value;}
  return result;
}
function denseArray(value:unknown,maximum:number,minimum=0):unknown[]{
  if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype)return invalid();
  const length=Object.getOwnPropertyDescriptor(value,'length')?.value as unknown;
  if(typeof length!=='number'||!Number.isSafeInteger(length)||length<minimum||length>maximum)return invalid();
  if(Reflect.ownKeys(value).length!==length+1)return invalid();
  const result:unknown[]=[];
  for(let index=0;index<length;index++){
    const descriptor=Object.getOwnPropertyDescriptor(value,String(index));
    if(!descriptor||!Object.hasOwn(descriptor,'value'))return invalid();result.push(descriptor.value);
  }
  return result;
}
function identifier(value:unknown):string{
  if(typeof value!=='string'||value.length>CHALLENGE_LIMITS.maxIdLength||!/^[A-Za-z0-9][A-Za-z0-9:._-]*$/u.test(value))return invalid();
  return value;
}
function positive(value:unknown,maximum:number):number{
  if(typeof value!=='number'||!Number.isSafeInteger(value)||value<1||value>maximum)return invalid();return value;
}
function snapshot<C extends string>(opponent:string,rounds:readonly ChallengeRound<C>[],outcome:MatchOutcome|null):RoundMatch<C>{
  return Object.freeze({opponent,rounds:Object.freeze(rounds.map(round=>Object.freeze({...round}))),outcome});
}

/** Compile one complete bounded pairwise relation and explicit host balance. */
export function createRoundChallenge<Choice extends string>(definition:readonly ChoiceRule<Choice>[],policy:ChallengePolicy):RoundChallenge<Choice>{
  const settings=dataRecord(policy,['roundLimit','voidLimit']);
  const roundLimit=positive(settings.roundLimit,CHALLENGE_LIMITS.maxRounds),voidLimit=positive(settings.voidLimit,roundLimit);
  const rows=denseArray(definition,CHALLENGE_LIMITS.maxChoices,1).map(value=>dataRecord(value,['choice','beats']));
  const relations=new Map<string,Set<string>>();
  for(const row of rows){
    const choice=identifier(row.choice),beats=denseArray(row.beats,rows.length-1).map(identifier);
    if(relations.has(choice)||new Set(beats).size!==beats.length)return invalid();relations.set(choice,new Set(beats));
  }
  const choices=[...relations.keys()] as Choice[];
  for(const [choice,beats]of relations)for(const target of beats)if(choice===target||!relations.has(target))return invalid();
  for(let left=0;left<choices.length;left++)for(let right=left+1;right<choices.length;right++){
    if(relations.get(choices[left]!)!.has(choices[right]!)===relations.get(choices[right]!)!.has(choices[left]!))return invalid();
  }
  const choice=(value:unknown):Choice=>{const key=identifier(value);if(!relations.has(key))return invalid();return key as Choice;};
  const compare=(player:Choice|null,opponent:Choice):ThrowWinner=>{
    const rival=choice(opponent),hand=player===null?null:choice(player);
    return hand===null?'void':hand===rival?'draw':relations.get(hand)!.has(rival)?'player':'opponent';
  };
  const completion=(rounds:readonly ChallengeRound<Choice>[]):MatchOutcome|null=>{
    let voids=0,score=0;
    for(const round of rounds){if(round.outcome==='void')voids++;else if(round.outcome==='player')score++;else if(round.outcome==='opponent')score--;}
    if(voids>=voidLimit)return 'forfeit';
    return rounds.length===roundLimit?score>0?'player':score<0?'opponent':'draw':null;
  };
  const readMatch=(value:unknown):RoundMatch<Choice>=>{
    const record=dataRecord(value,['opponent','rounds','outcome']),opponent=identifier(record.opponent);
    const rounds:ChallengeRound<Choice>[]=[];
    for(const value of denseArray(record.rounds,roundLimit)){
      if(completion(rounds)!==null)return invalid();
      const round=dataRecord(value,['player','opponent','outcome']);
      const player=round.player===null?null:choice(round.player),rival=choice(round.opponent),outcome=compare(player,rival);
      if(round.outcome!==outcome)return invalid();rounds.push({player,opponent:rival,outcome});
    }
    const expected=completion(rounds);
    if(record.outcome!==expected&&!(expected===null&&record.outcome==='forfeit'))return invalid();
    return snapshot(opponent,rounds,record.outcome as MatchOutcome|null);
  };
  return Object.freeze({
    choices:Object.freeze(choices),compare,
    create:(opponent:string)=>snapshot<Choice>(identifier(opponent),[],null),
    resolve:(value:RoundMatch<Choice>,player:Choice|null,opponent:Choice)=>{
      const outcome=compare(player,opponent),match=readMatch(value);if(match.outcome!==null)return match;
      const rounds=[...match.rounds,{player,opponent,outcome}];return snapshot(match.opponent,rounds,completion(rounds));
    },
    forfeit:(value:RoundMatch<Choice>)=>{const match=readMatch(value);return match.outcome===null?snapshot(match.opponent,match.rounds,'forfeit'):match;},
  });
}

/** Stable standard choice order, without an RNG or host policy default. */
export const ROCK_PAPER_SCISSORS_CHOICES=Object.freeze(['rock','paper','scissors'] as const);
/** One standard public RPS choice. */
export type RockPaperScissorsChoice=typeof ROCK_PAPER_SCISSORS_CHOICES[number];
/** Standard public RPS mechanics with caller-supplied round/void policy. */
export function createRockPaperScissorsChallenge(policy:ChallengePolicy):RoundChallenge<RockPaperScissorsChoice>{
  return createRoundChallenge<RockPaperScissorsChoice>([
    {choice:'rock',beats:['scissors']},{choice:'paper',beats:['rock']},{choice:'scissors',beats:['paper']},
  ],policy);
}
