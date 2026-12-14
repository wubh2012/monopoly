'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const G=require('../game');
const url=pathToFileURL(path.resolve(__dirname,'../index.html')).href;

async function run(browser) {
  const page=await browser.newPage({viewport:{width:1366,height:790},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text());});
  page.setDefaultTimeout(6000);
  const q=s=>page.locator(s);
  const click=(action,id)=>q('[data-action="'+action+'"]'+(id==null?'':'[data-index="'+id+'"]')).first().click();
  const saved=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('bay-v1-match')));
  const load=async game=>{
    await page.evaluate(s=>sessionStorage.setItem('bay-v1-match',JSON.stringify(s)),game);
    await page.reload();
    await q('.tile.start').waitFor();
  };
  const shot=async name=>{
    const issues=await page.evaluate(()=>{
      const found=[];
      if(document.documentElement.scrollWidth>innerWidth)found.push('页面过宽');
      for(const el of document.querySelectorAll('dialog[open],dialog[open] button,.tile,.shortcuts button,#computer-controls,.section-title')){
        if(el.scrollWidth>el.clientWidth+1)found.push(el.outerHTML.slice(0,80));
      }
      return found;
    });
    assert.deepEqual(issues,[],name+' '+issues.join(' '));
    await page.screenshot({path:'.test-output/'+name+'.png',fullPage:true,animations:'disabled'});
  };
  await page.goto(url);
  assert.equal(await q('.cpu-badge').count(),0);
  await click('new');
  await click('duel');
  await click('count',2);
  await click('human',1);
  await click('start');
  assert.match(await q('#toast').innerText(),/至少一位电脑/);
  await click('cpu',1);
  await click('count',6);
  await click('human',3);
  await click('rounds',10);
  await q('[data-name="0"]').fill('旅行者');
  await click('avatars',1);
  await click('pick',30);
  assert.equal(await q('[data-name="0"]').inputValue(),'旅行者');
  await shot('duel-settings');
  await page.setViewportSize({width:320,height:640});
  await shot('duel-settings320');
  assert.ok(await q('dialog').evaluate(el=>el.scrollHeight<=el.clientHeight+1));
  await click('start');
  assert.equal(await q('.cpu-badge').count(),4);
  assert.equal(await q('.portrait:has(.cpu-badge) img[src="assets/30.webp"]').count(),1);
  assert.match(await q('#mode').innerText(),/人机/);
  await click('roll');
  await click('end');
  await click('pause');
  const paused=await saved();
  assert.equal(paused.paused,true);
  assert.equal(paused.turn,1);
  await q('.brand').click();
  await page.keyboard.press('Space');
  assert.deepEqual(await saved(),paused);
  await page.reload();
  await q('#computer-controls:visible').waitFor();
  assert.match(await q('[data-action=pause]').innerText(),/继续/);
  assert.match(await q('#log .line').first().innerText(),/暂停/);
  assert.equal(await q('.roll').count(),0);
  await shot('paused320');
  await click('pause');
  await click('market');
  await page.waitForTimeout(750);
  assert.equal((await saved()).rev,paused.rev);
  await page.keyboard.press('Escape');
  await q('.landed').waitFor();
  assert.equal(await q('.landed button').count(),0);
  await click('skip');
  const next=await saved();
  assert.equal(next.turn,3);
  assert.equal(next.round,1);
  assert.equal(next.phase,'roll');
  await click('roll');
  await click('end');
  await click('skip');
  assert.equal((await saved()).turn,0);
  assert.equal((await saved()).round,2);
  console.log('混合席位、暂停存档、弹窗暂停、Esc 恢复和快进轮换通过');

  const snap=G.create(G.names,10,[1,2,3,4,5]);
  snap.players[2].avatar=41;
  delete snap.players[3].avatar;
  snap.players[0].pos=19;
  snap.players[1].pos=25;
  snap.players[2].name='小小星湾旅行家';
  for(const i of G.district(5))snap.lots[i]={id:1,level:3};
  snap.lots[2]={id:0,level:1};
  await load(snap);
  assert.equal(await q('[data-token="3"] img[src="assets/23.webp"]').count(),1);
  await click('forecast');
  assert.equal(await q('.origins img[src="assets/41.webp"]').count(),1);
  assert.equal(await q('.forecast-row').count(),11);
  assert.equal(await q('.payable').count(),3);
  assert.equal(await q('.forecast-row .landing-name .ico').count(),5);
  assert.equal(await q('.risk-summary b').last().innerText(),'5,760');
  assert.equal(await q('.risk-summary b').first().innerText(),'41.7%');
  assert.match(await q('.forecast-row[data-index="25"]').innerText(),/星湾车站/);
  for(const [width,height] of [[320,640],[390,844],[768,1024],[844,390],[1366,790]]){
    await page.setViewportSize({width,height});
    await shot('forecast'+width);
  }
  await click('from',1);
  assert.equal(await q('.payable').count(),1);
  await q('.forecast-row[data-index="2"]').click();
  assert.match(await q('#dialog-title').innerText(),/甜心坊/);
  await click('back');
  assert.equal(await q('.origins [aria-pressed=true]').getAttribute('data-index'),'1');
  await click('close');
  await shot('duel-board');

  const rent=G.create(['收租人','电脑对手'],10,[1]);
  rent.turn=1;
  G.tiles.forEach((t,i)=>{if(t.cost)rent.lots[i]={id:0,level:1};});
  let paid;
  for(let n=0;n<60;n++){
    paid=structuredClone(rent);
    G.act(paid,1,{type:'roll',rev:0});
    if(paid.move.transfer)break;
  }
  assert.ok(paid.move.transfer);
  paid.paused=true;
  await load(paid);
  await click('skip');
  assert.ok((await q('#toast.show').innerText()).includes('收租 +'+G.money(paid.move.transfer.amount)));
  assert.equal((await saved()).players[0].cash,G.cash+paid.move.transfer.amount);

  const offer=G.create(['小狐狸','小熊'],10);
  Object.assign(offer,{phase:'offer',dice:[4,3],move:{from:12,to:19,steps:7,player:0,rev:4},rev:4,
    notice:{title:G.tiles[19].name,text:'',art:G.tiles[19].art}});
  offer.players[0].pos=19;
  offer.players[0].cash=3000;
  offer.lots[26]={id:1,level:1};
  offer.lots[1]={id:1,level:3};
  await page.setViewportSize({width:320,height:640});
  await load(offer);
  assert.match(await q('.offer .cash-warning').innerText(),/16.7%/);
  await shot('forecast-offer320');
  await click('tile',19);
  assert.match(await q('.deal-check .cash-warning').innerText(),/16.7%/);
  await click('close');
  await click('buy');
  await click('forecast');
  await click('from',0);
  assert.match(await q('dialog .cash-warning').innerText(),/16.7%/);
  assert.equal(await q('.forecast-row [aria-label="现金不足"]').count(),1);
  await shot('forecast-risk320');
  assert.ok(await q('dialog').evaluate(el=>el.scrollHeight<=el.clientHeight+1));
  offer.players[0].cash=3600;
  await load(offer);
  assert.equal(await q('.cash-warning').count(),0);
  offer.players[0].cash=3000;
  offer.round=offer.max;
  await load(offer);
  assert.equal(await q('.cash-warning').count(),0);
  await page.setViewportSize({width:1366,height:790});
  console.log('快进收租、付租风险、恰好够付、起点奖励和末轮提示通过');

  const action=G.create(['玩家','电脑对手'],10,[1]);
  action.turn=1;
  action.lots[7]={id:1,level:1};
  await page.emulateMedia({reducedMotion:'no-preference'});
  await load(action);
  await q('.rolling').waitFor();
  await click('pause');
  const landing=await saved();
  assert.equal(landing.lots[7].level,2);
  assert.equal(landing.rev,2);
  assert.equal(landing.paused,true);
  await shot('paused-landing');
  await page.reload();
  await click('pause');
  await q('.roll').waitFor();
  assert.equal((await saved()).turn,0);
  assert.equal((await saved()).rev,3);
  await load(action);
  await q('.progress').waitFor();
  await click('skip');
  await q('.roll').waitFor();
  await page.waitForTimeout(900);
  assert.equal((await saved()).rev,3);
  await load(action);
  await q('.roll').waitFor();
  assert.equal((await saved()).rev,3);
  console.log('电脑升级、动画中暂停和快进、落地恢复、自动交还控制权通过');

  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:375,height:812});
  await load(snap);
  for(let round=1;round<=10;round++){
    if(await q('dialog[open] [data-action=again]').count())break;
    const state=await saved();
    if(!state.players[0].out){
      assert.equal(state.turn,0);
      await click('roll');
      if(await q('.landed [data-action=end]').count())await click('end');
    }
    if(await q('#computer-controls:visible').count())await click('skip');
  }
  await q('dialog[open] [data-action=again]').waitFor();
  await click('again');
  assert.equal((await saved()).rev,0);
  assert.equal(await q('.cpu-badge').count(),5);
  assert.equal((await saved()).players[2].name,snap.players[2].name);
  assert.equal((await saved()).players[2].avatar,41);
  assert.equal((await saved()).players[3].avatar,23);
  snap.players[0].out=true;
  snap.players[0].cash=0;
  snap.lots[2]=null;
  snap.turn=1;
  snap.paused=true;
  await load(snap);
  assert.match(await q('[data-action=skip]').innerText(),/结算/);
  await click('skip');
  await q('.finished').waitFor();
  assert.equal((await saved()).phase,'over');
  await click('again');
  await click('new');
  await click('local');
  await click('start');
  assert.equal(await q('.cpu-badge').count(),0);
  assert.deepEqual(errors,[]);
  console.log('五档屏幕落点概率、转车、六人整局、出局后快进结算和保留设置重开通过');
}

(async()=>{
  fs.mkdirSync('.test-output',{recursive:true});
  const browser=await chromium.launch({channel:'chrome'});
  try {await run(browser);}finally{await browser.close();}
})();
