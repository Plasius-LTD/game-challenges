import {describe,it,expect} from 'vitest';
import * as api from '../src/index.js';

const policy={roundLimit:3,voidLimit:2};
const rules=[{choice:'rock',beats:['scissors']},{choice:'paper',beats:['rock']},{choice:'scissors',beats:['paper']}];
const engine=()=>api.createRockPaperScissorsChallenge(policy);
const invalid=(run:()=>unknown)=>{
  let error:unknown;try{run();}catch(value){error=value;}
  expect(error).toBeInstanceOf(api.ChallengeInputError);
  expect(error).toMatchObject({code:'INVALID_CHALLENGE_INPUT',message:'Invalid challenge input.'});
};

describe('bounded complete choice relations',()=>{
  it('exports immutable standard choices and all nine standard comparisons',()=>{
    expect(api.ROCK_PAPER_SCISSORS_CHOICES).toEqual(['rock','paper','scissors']);
    expect(Object.isFrozen(api.ROCK_PAPER_SCISSORS_CHOICES)).toBe(true);
    const game=engine();expect(game.choices).toEqual(api.ROCK_PAPER_SCISSORS_CHOICES);
    for(const player of api.ROCK_PAPER_SCISSORS_CHOICES)for(const opponent of api.ROCK_PAPER_SCISSORS_CHOICES){
      const expected=player===opponent?'draw':({rock:'scissors',paper:'rock',scissors:'paper'}[player]===opponent?'player':'opponent');
      expect(game.compare(player,opponent)).toBe(expected);
      expect(game.compare(null,opponent)).toBe('void');
    }
    expect(Object.isFrozen(game)).toBe(true);expect(Object.isFrozen(game.choices)).toBe(true);
  });
  it('compiles an independent relation without mutating or retaining the definition',()=>{
    const rows=[{choice:'amber',beats:['azure']},{choice:'azure',beats:['violet']},{choice:'violet',beats:['amber']}];
    const before=structuredClone(rows),game=api.createRoundChallenge(rows,{roundLimit:5,voidLimit:3});
    expect(rows).toEqual(before);rows[0]!.beats.length=0;rows[0]!.choice='changed';
    expect(game.compare('amber','azure')).toBe('player');expect(game.choices).toEqual(['amber','azure','violet']);
  });
  it('supports one and sixteen bounded choices and safe dictionary-like IDs',()=>{
    const alone=api.createRoundChallenge([{choice:'single',beats:[]}],{roundLimit:1,voidLimit:1});
    expect(alone.resolve(alone.create('opponent'),'single','single').outcome).toBe('draw');
    const rows=Array.from({length:16},(_,i)=>({choice:'c'+i,beats:Array.from({length:i},(_,j)=>'c'+j)}));
    expect(api.createRoundChallenge(rows,policy).compare('c15','c0')).toBe('player');
    const keys=api.createRoundChallenge([{choice:'constructor',beats:['toString']},{choice:'toString',beats:['prototype']},{choice:'prototype',beats:['constructor']}],policy);
    expect(keys.compare('prototype','constructor')).toBe('player');
  });
  it.each([null,{},[],Array.from({length:17},()=>({choice:'a',beats:[]})),[{choice:'a',beats:[]},{choice:'a',beats:[]}],
    [{choice:'a',beats:['a']}],[{choice:'a',beats:['missing']}],[{choice:'a',beats:['b','b']},{choice:'b',beats:[]}],
    [{choice:'a',beats:[]},{choice:'b',beats:[]}],[{choice:'a',beats:['b']},{choice:'b',beats:['a']}],
    [{choice:'',beats:[]}],[{choice:'a'.repeat(81),beats:[]}],[{choice:'bad value',beats:[]}],[{choice:1,beats:[]}],
    [{choice:'a',beats:null}],[{choice:'a',beats:Array(16).fill('b')}],[{choice:'a',beats:[],extra:'private'}],
    [{choice:'a',beats:[null]}],[{beats:[]}],Object.assign([],{extra:1}),
    [{choice:'a',beats:['a']},{choice:'b',beats:[]}],
    [{choice:'a',beats:['missing']},{choice:'b',beats:['a']}],
    [{choice:'a',beats:['b','b']},{choice:'b',beats:['c']},{choice:'c',beats:['a']}]
  ].map(value=>[value]))('rejects malformed/ambiguous rules %#',value=>invalid(()=>api.createRoundChallenge(value as never,policy)));
  it.each([null,{},[],{roundLimit:0,voidLimit:1},{roundLimit:33,voidLimit:1},{roundLimit:2.5,voidLimit:1},
    {roundLimit:3,voidLimit:0},{roundLimit:3,voidLimit:4},{roundLimit:NaN,voidLimit:1},{roundLimit:Infinity,voidLimit:1},
    {roundLimit:3,voidLimit:1,extra:'private'}].map(value=>[value]))('requires explicit bounded policy %#',value=>invalid(()=>api.createRoundChallenge(rules,value as never)));
  it('does not invoke accessors and rejects exotic/symbol/extra containers',()=>{
    let calls=0;const getter={get choice(){calls++;return 'private';},beats:[]};invalid(()=>api.createRoundChallenge([getter],policy));expect(calls).toBe(0);
    const row=Object.assign(Object.create({}),{choice:'a',beats:[]});invalid(()=>api.createRoundChallenge([row],policy));
    const array=[{choice:'a',beats:[]}];Object.defineProperty(array,'hidden',{get(){calls++;return 1;}});invalid(()=>api.createRoundChallenge(array,policy));
    const symbol={choice:'a',beats:[],[Symbol('private')]:1};invalid(()=>api.createRoundChallenge([symbol],policy));expect(calls).toBe(0);
    const edges=['a'];Object.defineProperty(edges,'0',{get(){calls++;return 'a';}});invalid(()=>api.createRoundChallenge([{choice:'a',beats:edges},{choice:'b',beats:['a']}],policy));expect(calls).toBe(0);
    const custom=Object.create(null) as {choice:string;beats:string[]};custom.choice='a';custom.beats=[];
    expect(api.createRoundChallenge([custom],policy).choices).toEqual(['a']);
  });
  it('checks array length before enumeration and key names before descriptors',()=>{
    const huge=new Proxy(Array(17),{ownKeys(){throw Error('should not enumerate');}});
    invalid(()=>api.createRoundChallenge(huge,policy));
    const row=new Proxy({choice:'a',beats:[],private:1},{getOwnPropertyDescriptor(_target,key){if(key==='private')throw Error('should not inspect');return Reflect.getOwnPropertyDescriptor(_target,key);}});
    invalid(()=>api.createRoundChallenge([row],policy));
    expect(api.createRoundChallenge([{choice:'a'.repeat(80),beats:[]}],policy).choices[0]!.length).toBe(80);
  });
});

describe('immutable validated rounds',()=>{
  it('decides win/loss/draw after exactly the supplied number of rounds',()=>{
    for(const [hand,outcome]of [['paper','player'],['scissors','opponent'],['rock','draw']] as const){
      const game=engine();let match=game.create('opponent');expect(match).toEqual({opponent:'opponent',rounds:[],outcome:null});
      for(let i=0;i<3;i++){match=game.resolve(match,hand,'rock');expect(match.outcome).toBe(i===2?outcome:null);}
      const terminal=structuredClone(match);expect(game.resolve(match,'paper','rock')).toEqual(terminal);expect(game.forfeit(match)).toEqual(terminal);
    }
  });
  it('voids count as rounds but never points; void-limit takes precedence',()=>{
    const game=engine();let match=game.create('opponent');match=game.resolve(match,null,'rock');expect(match.outcome).toBeNull();
    match=game.resolve(match,null,'paper');expect(match.outcome).toBe('forfeit');expect(match.rounds).toHaveLength(2);
    const one=api.createRockPaperScissorsChallenge({roundLimit:1,voidLimit:1});expect(one.resolve(one.create('opponent'),null,'rock').outcome).toBe('forfeit');
    const all=api.createRockPaperScissorsChallenge({roundLimit:3,voidLimit:3});let delayed=all.create('opponent');for(let i=0;i<3;i++)delayed=all.resolve(delayed,null,'rock');expect(delayed.outcome).toBe('forfeit');
    let mixed=game.create('opponent');mixed=game.resolve(mixed,'paper','rock');mixed=game.resolve(mixed,null,'rock');mixed=game.resolve(mixed,'rock','rock');expect(mixed.outcome).toBe('player');
  });
  it('explicit forfeit preserves rounds and cannot override a completed result',()=>{
    const game=engine(),initial=game.create('opponent'),end=game.forfeit(initial);expect(end.outcome).toBe('forfeit');expect(end.rounds).toEqual([]);expect(initial.outcome).toBeNull();
    expect(game.forfeit(end)).toEqual(end);expect(game.resolve(end,'paper','rock')).toEqual(end);
  });
  it('detaches every round and freezes returned state without freezing caller input',()=>{
    const game=engine(),plain={opponent:'opponent',rounds:[{player:'paper',opponent:'rock',outcome:'player'}],outcome:null} as const;
    const mutable=structuredClone(plain),before=structuredClone(mutable),next=game.resolve(mutable,'rock','rock');expect(mutable).toEqual(before);
    expect(Object.isFrozen(mutable)).toBe(false);expect(Object.isFrozen(next)).toBe(true);expect(Object.isFrozen(next.rounds)).toBe(true);expect(Object.isFrozen(next.rounds[0])).toBe(true);
    expect(next.rounds[0]).not.toBe(mutable.rounds[0]);expect(next.rounds).toHaveLength(2);
  });
  it.each(['','bad value','a'.repeat(81),null,1,Symbol('private')])('rejects malformed opponent ID %#',value=>invalid(()=>engine().create(value as never)));
  it.each([undefined,'missing',1,{},Symbol('private')])('rejects unknown choices without reflection %#',value=>{
    const game=engine();invalid(()=>game.compare(value as never,'rock'));invalid(()=>game.compare('rock',value as never));invalid(()=>game.resolve(game.create('opponent'),value as never,'rock'));
  });
  it.each([null,{},[],{opponent:'opponent',rounds:[],outcome:'player'},
    {opponent:'opponent',rounds:[],outcome:'missing'},{opponent:'opponent',rounds:[],outcome:null,extra:'private'},
    {opponent:'bad value',rounds:[],outcome:null},{opponent:'opponent',rounds:{},outcome:null},
    {opponent:'opponent',rounds:Array(33).fill({player:'rock',opponent:'rock',outcome:'draw'}),outcome:'draw'},
    {opponent:'opponent',rounds:[{player:'paper',opponent:'rock',outcome:'opponent'}],outcome:null},
    {opponent:'opponent',rounds:[{player:'missing',opponent:'rock',outcome:'player'}],outcome:null},
    {opponent:'opponent',rounds:[{player:'rock',opponent:'rock',outcome:'draw',extra:1}],outcome:null},
    {opponent:'opponent',rounds:[{player:null,opponent:'rock',outcome:'void'},{player:null,opponent:'paper',outcome:'void'}],outcome:null},
    {opponent:'opponent',rounds:Array(3).fill({player:'paper',opponent:'rock',outcome:'player'}),outcome:null},
    {opponent:'opponent',rounds:Array(3).fill({player:'paper',opponent:'rock',outcome:'player'}),outcome:'forfeit'},
    {opponent:'opponent',rounds:[{player:null,opponent:'rock',outcome:'void'},{player:null,opponent:'paper',outcome:'void'},{player:'rock',opponent:'rock',outcome:'draw'}],outcome:'forfeit'}
  ].map(value=>[value]))('rejects malformed or inconsistent saved state %#',value=>{
    const game=engine();invalid(()=>game.resolve(value as never,'rock','rock'));invalid(()=>game.forfeit(value as never));
  });
  it('supports a 32-round policy and consistent restored explicit forfeit',()=>{
    const game=api.createRockPaperScissorsChallenge({roundLimit:32,voidLimit:32});let match=game.create('a'.repeat(80));
    for(let i=0;i<32;i++)match=game.resolve(match,'rock','rock');expect(match.outcome).toBe('draw');expect(match.rounds).toHaveLength(32);
    expect(engine().forfeit({opponent:'opponent',rounds:[],outcome:'forfeit'})).toEqual({opponent:'opponent',rounds:[],outcome:'forfeit'});
  });
});
