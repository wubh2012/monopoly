'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const serve=require('../server');

test('HTTP 房间管理、用户权限及并发操作',async t=>{
  const server=serve();
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  t.after(()=>server.close());
  const url='http://127.0.0.1:'+server.address().port;
  let code='123456';
  const send=async (id,type,rest={})=>{
    const res=await fetch(url+'/api',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({code,key:String(id).repeat(32),cmd:{type,...rest}})});
    return res.json();
  };
  assert.equal((await fetch(url+'/server.js')).status,404);
  assert.equal((await send(1,'join',{name:'A'})).closed,true);
  const a=await send(1,'create',{name:'A',max:10});
  assert.equal(a.seat,0);
  assert.ok(!('keys' in a.table));
  code=a.table.code;
  assert.match(code,/^\d{6}$/);
  assert.ok((await send(1,'start',{version:0})).error);
  assert.ok((await send(2,'join',{name:'A'})).error);
  for(let id=2;id<=6;id++)assert.equal((await send(id,'join',{name:'p'+id})).seat,id-1);
  assert.ok((await send(7,'join',{name:'G'})).error);
  assert.ok((await send(3,'remove',{index:1,version:5})).error);
  assert.ok((await send(3,'start',{version:5})).error);
  assert.equal((await send(1,'start',{version:5})).table.game.turn,0);
  assert.ok((await send(2,'roll',{version:6,rev:0})).error);
  const pair=await Promise.all([send(1,'roll',{version:6,rev:0}),send(1,'roll',{version:6,rev:0})]);
  assert.equal(pair.filter(r=>r.error).length,1);
  const snap=await send(2,'sync');
  assert.equal(snap.table.game.rev,1);
  assert.equal((await send(1,'end',{version:7,rev:1})).table.game.turn,1);
  assert.equal((await send(2,'join',{name:'p2'})).seat,1);
  assert.equal((await send(1,'close')).closed,true);
  assert.equal((await send(2,'sync')).closed,true);
});

