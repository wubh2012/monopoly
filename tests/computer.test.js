'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('../game');
const duel=()=>G.create(['阿星','小蓝'],10,[1]);

test('电脑席位只用于本地对局，第一席和越界席位不可设置',()=>{
  for(const id of [-1,0,2,1.5])assert.throws(()=>G.create(['甲','乙'],10,[id]));
  assert.throws(()=>G.computerAction(duel()));
  const room=G.makeTable('123456','a','甲',10);
  G.command(room,'b',{type:'join',name:'乙'});
  G.command(room,'a',{type:'start',version:room.rev,computers:[1]});
  assert.ok(room.game.players.every(p=>!p.computer));
});

test('逐格核对双骰的 36 种组合、换乘、奖金、同色加成及自有地产',()=>{
  const g=duel();
  for(const i of G.district(0))g.lots[i]={id:1,level:2};
  g.lots[5]={id:0,level:1};
  for(let pos=0;pos<G.tiles.length;pos++){
    g.players[0].pos=pos;
    const list=G.landings(g,0);
    assert.equal(list.length,11);
    assert.equal(list.reduce((n,s)=>n+s.ways,0),36);
    const counts=Array(13).fill(0);
    for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)counts[a+b]++;
    for(const s of list){
      assert.equal(s.ways,counts[s.steps]);
      assert.equal(s.index,(pos+s.steps)%28);
      assert.equal(s.destination,s.index===8?25:s.index===25?8:s.index);
      assert.equal(s.bonus,pos+s.steps>=28||s.index===25?2000:0);
      assert.equal(s.fee,[1,2,4].includes(s.index)?G.tiles[s.index].cost*.75*1.5:0);
      assert.equal(s.required,Math.max(0,s.fee-s.bonus));
    }
  }
});

test('电脑升级优先考虑对手落点，保留现金，掷骰前只升级一次',()=>{
  const g=duel();
  g.turn=1;
  g.lots[7]={id:1,level:1};
  g.lots[27]={id:1,level:1};
  const before=structuredClone(g);
  const cmd=G.computerAction(g);
  assert.deepEqual(g,before);
  assert.deepEqual(cmd,{type:'upgrade',index:7,rev:0});
  G.act(g,1,cmd);
  assert.equal(g.lots[7].level,2);
  assert.deepEqual(G.computerAction(g),{type:'roll',rev:1});
  assert.throws(()=>G.act(g,1,cmd));
  before.players[1].cash=1800;
  assert.equal(G.computerAction(before).type,'roll');
  before.players[1].cash=G.cash;
  before.round=before.max;
  assert.equal(G.computerAction(before).type,'roll');
});

test('电脑按购买力与同色组决定是否出手，末位最后一轮不做无收益交易',()=>{
  const g=duel(),p=g.players[1];
  g.turn=1;
  g.phase='offer';
  p.pos=4;
  assert.equal(G.computerAction(g).type,'buy');
  p.cash=1300;
  assert.equal(G.computerAction(g).type,'end');
  g.lots[1]={id:1,level:1};
  g.lots[2]={id:1,level:1};
  assert.equal(G.computerAction(g).type,'buy');
  p.cash=1199;
  assert.equal(G.computerAction(g).type,'end');
  p.cash=G.cash;
  g.round=g.max;
  assert.equal(G.computerAction(g).type,'end');
});

test('人机混合完整对局，落点与实际掷骰、租金、车站位置一致',()=>{
  let rolls=0,buys=0,upgrades=0;
  for(const max of G.limits)for(let n=2;n<=6;n++)for(let r=0;r<4;r++){
    const g=G.create(G.names.slice(0,n),max,Array.from({length:n-1},(_,i)=>i+1));
    while(g.phase!=='over'){
      assert.ok(g.rev<max*n*3);
      const p=g.players[g.turn];
      const cmd=p.computer?G.computerAction(g):{type:g.phase==='roll'?'roll':'end',rev:g.rev};
      const list=cmd.type==='roll'?G.landings(g,p.id):null;
      G.act(g,p.id,cmd);
      if(cmd.type==='buy')buys++;
      if(cmd.type==='upgrade')upgrades++;
      if(!list)continue;
      rolls++;
      const s=list.find(s=>s.steps===g.dice[0]+g.dice[1]);
      assert.equal(p.pos,s.destination);
      assert.equal(g.move.to,s.index);
      if(!p.out)assert.equal(g.move.transfer?.amount??0,s.fee);
      if(s.fee)assert.deepEqual(g.history.find(row=>row.type==='rent').transfer,g.move.transfer);
    }
    assert.throws(()=>G.computerAction(g));
  }
  assert.ok(rolls&&buys&&upgrades);
  console.log('60 局人机对战，掷骰 '+rolls+' 次，买地 '+buys+' 次，升级 '+upgrades+' 次');
});
