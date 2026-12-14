'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const G=require('../game');
const url=pathToFileURL(path.resolve(__dirname,'../index.html')).href;

function makeSnapshot() {
  const game=G.create(G.names.slice(0,4),30);
  game.round=12;
  game.players.forEach((p,i)=>{
    p.pos=[18,5,9,23][i];
    p.cash=[4100,6100,8700,9600][i];
  });
  for(const [index,id,level] of [
    [1,0,1],[2,0,1],[4,0,2],[5,2,1],[7,2,3],[9,3,2],
    [10,1,2],[12,1,1],[15,3,1],[16,1,2],[18,2,2],[21,0,1],[23,0,1],[24,3,1],[26,1,1]
  ])game.lots[index]={id,level};
  return game;
}

async function run(browser,width,height) {
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(3500);
  const q=s=>page.locator(s);
  const click=async (action,i)=>{
    const el=q('[data-action="'+action+'"]'+(i==null?'':'[data-index="'+i+'"]'));
    await el.first().click();
  };
  const save=async game=>{
    await page.evaluate(s=>sessionStorage.setItem('bay-v1-match',JSON.stringify(s)),game);
    await page.reload();
    await q('.tile.start').waitFor();
  };
  const shot=async name=>{
    const metrics=await page.evaluate(()=>{
      const d=document.querySelector('dialog');
      return [document.documentElement.scrollWidth-innerWidth,d.open?d.scrollWidth-d.clientWidth:0];
    });
    assert.ok(metrics.every(v=>v<=1),name+' 横向溢出 '+metrics);
    await page.screenshot({path:'.test-output/'+name+width+'.png',fullPage:true});
  };
  await page.goto(url);
  const game=makeSnapshot();
  await save(game);
  await shot('late');
  assert.equal(await q('.leader').count(),1);
  assert.equal(await q('.bonus').count(),3);
  await click('market');
  await shot('market');
  assert.equal(await q('.deed').count(),18);
  assert.equal(await q('.district.complete').count(),1);
  await q('.deed[data-index="4"]').click();
  assert.equal(await q('.current-rent b').innerText(),'1,350');
  await shot('deed');
  await click('back');
  assert.equal(await q('.district').count(),6);
  await click('close');
  await click('ranks');
  assert.equal(await q('.rank-row').first().getAttribute('data-index'),String(G.ranking(game)[0].id));
  await shot('ranking');
  await q('.rank-row').first().click();
  await click('highlight');
  assert.equal(await q('.spotlight').count(),G.owned(game,G.ranking(game)[0].id).length);
  await q('.invest-now').click();
  await shot('portfolio');
  const best=G.upgrades(game,0)[0];
  assert.equal(await q('.holding').first().getAttribute('data-index'),String(best.index));
  await q('.holding').first().click();
  await q('.deal-check [data-action=upgrade]').click();
  const after=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('bay-v1-match')));
  assert.equal(after.players[0].cash,best.balance);
  assert.equal(after.lots[best.index].level,best.level+1);
  assert.equal(await q('.invest-now').count(),0);
  await click('tile',1);
  assert.equal(await q('.deal-check').count(),0);
  await click('close');

  const offer=makeSnapshot();
  offer.players[0].pos=19;
  offer.lots[19]=null;
  Object.assign(offer,{phase:'offer',dice:[4,3],move:{from:12,to:19,steps:7,player:0,rev:4},rev:4,
    notice:{title:G.tiles[19].name,text:'',art:G.tiles[19].art}});
  await save(offer);
  await shot('offer');
  assert.ok((await q('.deal-note').innerText()).includes('50%'));
  assert.equal(await q('.deal-numbers b').first().innerText(),'1,440');
  await click('tile',19);
  assert.equal(await q('.level-table b').first().innerText(),'1,440');
  await click('close');
  await click('buy');
  assert.equal(await q('.bonus').count(),6);
  assert.equal(await q('.active').getAttribute('data-seat'),'1');
  offer.players[0].cash=1;
  await save(offer);
  assert.ok(await q('.decision [data-action=buy]').isDisabled());
  await click('end');
  assert.equal(await q('.active').getAttribute('data-seat'),'1');
  const tied=G.create(G.names,10);
  tied.players.forEach((p,i)=>p.name='长昵称测试玩家'+i);
  await save(tied);
  await click('ranks');
  assert.equal(await q('.leading').count(),6);
  await shot('ties');
  if(width===375){
    const rent=G.create(['房东','旅客'],10);
    rent.turn=1;
    rent.round=10;
    rent.players[0].pos=27;
    G.tiles.forEach((s,i)=>{if(s.cost)rent.lots[i]={id:0,level:1};});
    for(let n=0;n<50;n++){
      await save(rent);
      await click('roll');
      if(await q('.transfer').count())break;
    }
    const paid=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('bay-v1-match')));
    assert.ok(paid.move.transfer.amount>0);
    assert.equal(paid.players[1].cash,G.cash-paid.move.transfer.amount);
    assert.equal(paid.players[0].cash,G.cash+paid.move.transfer.amount);
    await shot('paid');
    await page.emulateMedia({reducedMotion:'no-preference'});
    await click('end');
    assert.equal(await q('.ribbon').count(),34);
    await q('.ranking').waitFor();
    assert.equal(await q('.leading').first().getAttribute('data-index'),'0');
    await q('.rank-row').first().click();
    await click('back');
    await click('again');
    assert.equal(await q('.leader').count(),0);
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(width+'px 地产总览、排行、升级、购买预览、现金不足和并列验证通过');
}

(async()=>{
  fs.mkdirSync('.test-output',{recursive:true});
  const browser=await chromium.launch({channel:'chrome'});
  try {
    for(const [w,h] of [[1366,790],[375,812],[320,640]])await run(browser,w,h);
  } finally {await browser.close();}
})();

