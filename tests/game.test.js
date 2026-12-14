'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../game');
const start = () => G.create(G.names.slice(0,2),10);
const action = (g,type,index) => G.act(g,g.turn,{type,index,rev:g.rev});

test('头像只接受内置资源，联机按本人席位保存，成员离开和重开后保留',()=>{
  assert.deepEqual(G.create(G.names,10).players.map(p=>p.avatar),G.faces);
  assert.deepEqual(G.create(['甲','乙'],10,[1],[29,29]).players.map(p=>p.avatar),[29,29]);
  const table=G.makeTable('123456','a','甲',10);
  const send=(key,cmd)=>G.command(table,key,{version:table.rev,...cmd});
  delete table.portraits;
  send('b',{type:'join',name:'乙'});
  send('c',{type:'join',name:'丙'});
  for(const avatar of [null,'29',-1,25,28,99]){
    assert.throws(()=>G.create(['甲','乙'],10,[],[20,avatar]),/头像/);
    assert.throws(()=>send('c',{type:'avatar',avatar}),/头像/);
  }
  assert.throws(()=>send('x',{type:'avatar',avatar:44}));
  send('c',{type:'avatar',index:0,avatar:44});
  assert.deepEqual(G.publicTable(table).portraits,[20,21,44]);
  send('a',{type:'remove',index:1});
  send('a',{type:'start'});
  assert.throws(()=>send('c',{type:'avatar',avatar:20}),/开局前/);
  assert.deepEqual(table.game.players.map(p=>p.avatar),[20,44]);
  table.game.phase='over';
  send('a',{type:'start'});
  assert.deepEqual(table.game.players.map(p=>p.avatar),[20,44]);
});

test('排行榜按总资产、现金和并列名次计算',()=>{
  const g=G.create(G.names.slice(0,4),20);
  g.players[0].cash-=800;
  g.lots[1]={id:0,level:1};
  g.players[3].cash=0;
  g.players[3].out=true;
  assert.deepEqual(G.standings(g).map(row=>[row.p.id,row.place]),[[1,1],[2,1],[0,3],[3,4]]);
  g.players[0].cash++;
  assert.equal(G.standings(g)[0].p.id,0);
});

test('买地和升级前后的租金及剩余现金一致，包含同色加成',()=>{
  const g=start(),p=g.players[0];
  g.lots[1]={id:0,level:1};g.lots[2]={id:0,level:1};
  p.pos=4;g.phase='offer';
  const buy=G.investment(g,4,0);
  assert.equal(buy.completes,true);
  assert.equal(buy.after,720);
  assert.equal(G.investment(g,4,1).canAct,false);
  action(g,'buy');
  assert.equal(G.rent(g,4,1),buy.after);
  assert.equal(p.cash,buy.balance);
  g.turn=0;
  const options=G.upgrades(g,0);
  assert.deepEqual(options.map(o=>o.index),[4,2,1]);
  assert.equal(options[0].gain,630);
  action(g,'upgrade',4);
  assert.equal(G.rent(g,4,2),options[0].after);
  assert.equal(p.cash,options[0].balance);
  assert.equal(G.upgrades(g,0).some(u=>u.canAct),false);
  assert.throws(()=>action(g,'upgrade',1));
});

test('可负担的升级优先，满级地块不再提示，非本人不能操作',()=>{
  const g=start();
  g.players[0].cash=400;
  g.lots[1]={id:0,level:1};g.lots[4]={id:0,level:3};g.lots[18]={id:0,level:1};
  assert.deepEqual(G.upgrades(g,0).map(q=>[q.index,q.balance]),[[1,0],[18,-800]]);
  assert.equal(G.investment(g,18,1),null);
  assert.throws(()=>action(g,'upgrade',18));
  action(g,'upgrade',1);
  assert.equal(g.players[0].cash,0);
});

test('联机房间规则按座位和版本核对购地、升级与重连',()=>{
  const table=G.makeTable('123456','a','甲',10);
  const send=(key,type,index)=>G.command(table,key,{type,index,rev:table.game?.rev,version:table.rev});
  G.command(table,'b',{type:'join',name:'乙'});
  send('a','start');
  const g=table.game;
  g.players[0].pos=1;
  g.phase='offer';
  assert.throws(()=>send('b','buy'));
  send('a','buy');
  g.players[1].pos=4;
  g.phase='offer';
  assert.throws(()=>send('a','buy'));
  send('b','buy');
  const snapshot=structuredClone(G.publicTable(table));
  assert.deepEqual(snapshot.game.lots[4],{id:1,level:1});
  assert.throws(()=>send('a','upgrade',4));
  assert.throws(()=>send('b','upgrade',4));
  send('a','upgrade',1);
  assert.equal(G.command(table,'b',{type:'join',name:'乙'}),1);
  assert.equal(G.publicTable(table).game.lots[1].level,2);
  assert.equal(snapshot.game.lots[1].level,1);
  assert.deepEqual(G.standings(g).map(row=>row.total),[G.cash,G.cash]);
  assert.equal(g.players[0].cash,G.cash-1200);
  assert.equal(g.players[1].cash,G.cash-1200);
  assert.throws(()=>G.command(table,'a',{type:'roll',version:snapshot.rev,rev:snapshot.game.rev}));
});

test('人数、轮数、昵称和地块分组',()=>{
  for(const invalid of [[], ['a'], ['b',' b '],['a',' '],G.names.concat('q')]) {
    assert.throws(()=>G.create(invalid,10));
  }
  assert.throws(()=>G.create(G.names,9));
  assert.equal(G.tiles.length,28);
  G.groups.forEach((_,i)=>assert.equal(G.tiles.filter(t=>t.group===i).length,3));
});

test('买入、同色加成和升级限制',()=>{
  const g=start(), p=g.players[0];
  p.pos=1;g.phase='offer';
  action(g,'buy');
  assert.equal(p.cash,11200);
  assert.equal(G.wealth(g,p),12000);
  assert.equal(G.rent(g,1,1),320);
  assert.throws(()=>action(g,'upgrade',1));
  g.turn=0;
  g.lots[2]={id:0,level:1}; g.lots[4]={id:0,level:1};
  assert.equal(G.rent(g,1,1),480);
  action(g,'upgrade',1);
  assert.equal(p.cash,10800);
  assert.equal(G.rent(g,1,2),900);
  assert.throws(()=>action(g,'upgrade',2));
  assert.throws(()=>action(g,'upgrade',1));
  g.upgraded=false;
  action(g,'upgrade',1);
  assert.equal(G.rent(g,1,3),1440);
  g.upgraded=false;
  assert.throws(()=>action(g,'upgrade',1));
});

test('现金不足、过期指令和非法轮次都不改动状态',()=>{
  const g=start();
  assert.throws(()=>action(g,'end'));
  assert.throws(()=>G.act(g,1,{type:'roll',rev:g.rev}));
  assert.throws(()=>G.act(g,0,{type:'roll',rev:9}));
  g.players[0].pos=1;g.players[0].cash=799;g.phase='offer';
  const prev=structuredClone(g);
  assert.throws(()=>action(g,'buy'));
  assert.deepEqual(g,prev);
  action(g,'end');
  assert.equal(g.turn,1);
});

test('联机机会和礼物各抽两轮，跨存档不重抽，动态金额与记录一致',()=>{
  const table=G.makeTable('123456','a','甲',30);
  const send=(key,type)=>G.command(table,key,{type,version:table.rev,rev:table.game?.rev});
  G.command(table,'b',{type:'join',name:'乙'});
  send('a','start');
  const sizes={chance:24,gift:18};
  const seen={chance:[],gift:[]};
  for(let n=0;n<3000 && Object.keys(sizes).some(k=>seen[k].length<2*sizes[k]);n++){
    const g=table.game;
    g.round=1;
    const p=g.players[g.turn],key=table.keys[g.turn];
    p.pos=0;
    p.cash=G.cash;
    const lots=p.id===0?0:8;
    g.lots=G.tiles.map(()=>null);
    G.tiles.flatMap((t,i)=>t.cost?[i]:[]).slice(0,lots).forEach(i=>g.lots[i]={id:p.id,level:1});
    send(key,'roll');
    const kind=G.tiles[p.pos].type;
    if(seen[kind]){
      const {title,text,rule}=g.notice,steps=g.move.steps;
      const list=seen[kind],size=sizes[kind];
      assert.notEqual(list.at(-1),title);
      list.push(title);
      if(list.length%size===0)assert.equal(new Set(list.slice(-size)).size,size);
      const delta=p.cash-G.cash;
      if(kind==='gift')assert.ok(delta>=500&&delta<=1500);
      if(rule){
        const amounts={'海湾寻宝赛':steps*150,'快车补票':-steps*100,'街区维护费':lots?-1000:-400,
          '幸运双骰':300+steps*100,'双数惊喜':steps%2?500:1500,'街坊谢礼':lots?1500:500,'旅途补给箱':1700-steps*100};
        assert.equal(delta,amounts[title]);
      }
      assert.equal(text,(delta<0?'支付 ':'获得 ')+G.money(Math.abs(delta))+' 金币');
      assert.equal(g.history[0].text,title+'，'+text);
      table.game=JSON.parse(JSON.stringify(G.publicTable(table).game));
    }
    send(key,'end');
  }
  for(const [kind,size] of Object.entries(sizes)){
    assert.ok(seen[kind].length>=2*size);
    assert.equal(new Set(seen[kind]).size,size);
  }
});

test('车站、过起点、奖罚和租金在整局中正确结算',()=>{
  const events=new Set();
  let rolls=0;
  for(const max of G.limits)for(let n=2;n<=6;n++)for(let k=0;k<15;k++){
    const g=G.create(G.names.slice(0,n),max);
    let actions=0;
    while(g.phase!=='over'){
      assert.ok(++actions<=max*n*3);
      const p=g.players[g.turn];
      assert.ok(!p.out);
      if(g.phase==='roll'){
        const lot=G.owned(g,p.id).find(i=>g.lots[i].level<3 && p.cash>=G.tiles[i].cost/2);
        if(lot!=null && k%2===0)action(g,'upgrade',lot);
        const was=p.pos, cash=p.cash;
        action(g,'roll');
        rolls++;
        assert.ok(g.dice.every(n=>n>=1&&n<=6));
        const to=(was+g.dice[0]+g.dice[1])%28;
        const kind=G.tiles[to].type;
        events.add(kind);
        if(kind==='train'){
          assert.equal(G.tiles[p.pos].type,'train');
          assert.notEqual(to,p.pos);
          assert.equal(p.cash,cash+(was>to||to>p.pos?2000:0));
        } else assert.equal(p.pos,to);
        if(kind==='start')assert.equal(p.cash,cash+2000);
        if(kind==='gift')assert.ok(p.cash>=cash+500);
        continue;
      }
      if(g.phase==='offer'&&!g.lots[p.pos]&&p.cash>=G.tiles[p.pos].cost)action(g,'buy');
      else action(g,'end');
    }
    assert.ok(g.round===max||g.players.filter(p=>!p.out).length===1);
    for(const p of g.players){
      assert.ok(p.cash>=0&&Number.isInteger(p.cash));
      if(p.out)assert.equal(G.wealth(g,p),0);
      else assert.ok(G.wealth(g,p)>=p.cash);
    }
    assert.throws(()=>action(g,'roll'));
  }
  assert.deepEqual([...events].sort(),['chance','gift','land','start','train','treasure','vacation']);
  console.log(rolls+' 次掷骰，225 局');
});

test('资不抵债只转出可用现金，自动卖地后破产出局',()=>{
  let covered=false;
  for(let j=0;j<150&&!covered;j++){
    const g=start(), p=g.players[0];
    p.cash=20;g.lots[1]={id:0,level:1};
    G.tiles.forEach((t,i)=>{if(t.cost&&i>1)g.lots[i]={id:1,level:3};});
    action(g,'roll');
    if(!G.tiles[p.pos].cost)continue;
    assert.equal(p.cash,0);
    assert.equal(g.players[1].cash,12580);
    assert.equal(g.lots[1],null);
    assert.equal(g.phase,'over');
    assert.equal(G.ranking(g)[0].id,1);
    covered=true;
  }
  assert.ok(covered);
});

