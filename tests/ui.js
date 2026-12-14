const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const server=require('../server')();
const fs=require('node:fs');
const jsQR=require('jsqr');
const {PNG}=require('pngjs');
const Game=require('../game');
let url;
async function run(browser) {
  const problems=[];
  async function open(width) {
    const page=await browser.newPage({viewport:{width,height:800},reducedMotion:"reduce"});
    page.on("pageerror",e=>problems.push(e.message));
    page.on("console",e=>{if(e.type()==="error"||e.type()==="warning")console.log(e.text().slice(0,160))});
    page.setDefaultTimeout(9000);
    await page.goto(url);
    const f=page;
    await f.locator('.new').waitFor();
    return {f,page,click:(a)=>f.locator('[data-action="'+a+'"]').first().click(),q:s=>f.locator(s)};
  }
  const a=await open(1280), b=await open(390);
  try {
    await a.click('new');await a.click('online');
    await a.q('#nickname').fill('Alex'); await a.click('connect');
    const code=await a.q('.code strong').innerText();
    await a.click('avatars');
    await a.q('[data-action=pick][data-index="31"]').click();
    await a.q('.mini img[src="assets/31.webp"]').waitFor();
    console.log("created",code);
    const list=await (await fetch(url+'/api/addresses')).json();
    let joinURL=url+'/?join='+code;
    if(list.length){
      await a.q('#invite').waitFor();
      for(const i of list.length>1?[1,0]:[0]){
        await a.q('#addresses select').selectOption(String(i));
        await a.page.waitForFunction(()=>document.querySelector('#invite')?.naturalWidth>0);
        const {data,width,height}=PNG.sync.read(await a.q('#invite').screenshot());
        joinURL=jsQR(new Uint8ClampedArray(data),width,height)?.data;
        assert.equal(joinURL,list[i]+'/?join='+code);
      }
      await a.page.screenshot({path:'.test-output/invite.png'});
      console.log('识别邀请二维码和切换地址通过');
    }
    await b.page.goto(joinURL);
    assert.equal(await b.q('#join-code').inputValue(),code);
    await b.click('duel');
    assert.equal(await b.q('.roles [aria-pressed=true][data-action=cpu]').count(),3);
    await b.click('local');
    await b.click('online');
    await b.click('join');
    assert.equal(await b.q('#join-code').inputValue(),code);
    await b.q('#nickname').fill('Bo');
    await b.click('connect');
    await b.q('.code').waitFor();
    await b.q('.mini img[src="assets/31.webp"]').waitFor();
    assert.equal(await b.q('.edit-avatar').count(),1);
    await b.click('avatars');
    await b.q('[data-action=pick][data-index="44"]').click();
    await a.q('.mini img[src="assets/44.webp"]').waitFor();
    await b.click('avatars');
    await a.q('button[data-action="begin"]:enabled').waitFor();
    await a.click('begin');
    await b.q('#mode[data-action="room"]').waitFor();
    assert.equal(await b.q('dialog[open]').count(),0);
    for(const session of [a,b]){
      await session.q('[data-token="0"] img[src="assets/31.webp"]').waitFor();
      await session.q('[data-token="1"] img[src="assets/44.webp"]').waitFor();
    }
    for(const [cur,other] of [[a,b],[b,a]]){
      await cur.q('.roll').waitFor();
      assert.equal(await other.q('.roll').count(),0);
      await other.click('forecast');
      const seat=cur===a?0:1;
      assert.equal(await other.q('.origins [aria-pressed=true]').getAttribute('data-index'),String(1-seat));
      await other.q('.origins [data-index="'+seat+'"]').click();
      await cur.click('roll');
      await cur.q('.decision button').first().waitFor();
      await other.q('.decision').waitFor();
      assert.deepEqual(await cur.q('.where').allTextContents(),await other.q('.where').allTextContents());
      assert.equal(await cur.q('#marker').getAttribute('data-pos'),await other.q('#marker').getAttribute('data-pos'));
      const stop=Number(await cur.q('#marker').getAttribute('data-pos'));
      assert.ok((await other.q('.departure').innerText()).includes(Game.tiles[stop].name));
      assert.equal(await other.q('.forecast-row').first().getAttribute('data-index'),String((stop+2)%Game.tiles.length));
      await other.click('close');
      await cur.click('end');
      await other.q('.roll').waitFor();
      assert.equal(await cur.q('.roll').count(),0);
    }
    assert.equal(await b.q('#round b').innerText(),'2');
    await b.page.reload();
    await b.q('#mode[data-action="room"]').waitFor();
    await b.q('.portrait img[src="assets/44.webp"]').waitFor();
    assert.equal(await b.q('#round b').innerText(),'2');
    await a.click("room");await a.click("leave");await a.click("confirmLeave");
    await b.q('#mode[data-action="new"]').waitFor();
    assert.deepEqual(problems,[]);
  } catch(e){
    for (let t of [a,b])console.log((await t.q("body").innerText()).slice(-550));
    throw e;
  }
}
async function sameScreen(browser) {
  const p=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(5000);
  await p.goto(url);
  const q=s=>p.locator(s);
  const click=(a,index)=>q('[data-action="'+a+'"]'+(index!=null?'[data-index="'+index+'"]':'')).first().click();
  const check=async (a,b)=>assert.equal(await q(a).count(),b);
  await check('.tile',28);
  await check('.start .face',4);
  await check('.person',4);
  await click('rules');await click('close');
  await click('log');await click('close');
  await click('sound');assert.equal(await q('#sound').getAttribute('aria-pressed'),'false');
  await click('person',2);await click('close');
  await click('tile',1);await click('close');
  await click('new');await click('count',6);
  await click('avatars',5);
  await check('.avatar-grid button',Object.keys(Game.avatars).length);
  await q('.avatar-grid img').evaluateAll(list=>Promise.all(list.map(img=>img.decode())));
  for(const [width,height] of [[320,568],[390,844],[768,1024],[844,390],[1366,768]]){
    await p.setViewportSize({width,height});
    assert.ok(await q('#popup').evaluate(el=>el.scrollWidth<=el.clientWidth),'头像选择框过宽 '+width);
    assert.ok(await q('#popup').evaluate(el=>el.scrollHeight<=el.clientHeight+1),'头像选择框过高 '+width);
    await q('#popup').screenshot({path:'.test-output/avatars'+width+'.png',animations:'disabled'});
  }
  await p.keyboard.press('Escape');
  await q('.edit-avatar[data-index="5"] img[src="assets/26.webp"]').waitFor();
  await click('avatars',5);
  await click('pick',39);
  await click('count',2);await click('count',6);
  await check('.edit-avatar[data-index="5"] img[src="assets/39.webp"]',1);
  await p.screenshot({path:'.test-output/six-settings.png'});
  await click('start');
  await check('[data-token="5"] img[src="assets/39.webp"]',1);
  await click('ranks');
  await check('.rank-row img[src="assets/39.webp"]',1);
  await click('close');
  await check('.start .face',6);
  for(const [width,height] of [[1024,768],[768,1024],[375,812],[320,640],[844,390]]){
    await p.setViewportSize({width,height});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
    assert.ok(await p.evaluate(()=>document.querySelector('h1').offsetHeight<document.querySelector('header img').height*1.1),'header wrap '+width);
    assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.tile')].every(t=>t.scrollWidth<=t.clientWidth+1)),'tile overflow '+width);
    await p.screenshot({path:'.test-output/layout'+width+'.png',fullPage:true});
  }
  await p.setViewportSize({width:390,height:844});
  await click('new');await click('count',2);await click('rounds',10);
  await q('[data-name="0"]').fill('Apple');
  await q('[data-name="1"]').fill('Apple');
  await click('start');await q('#toast.show').waitFor();
  await q('[data-name="1"]').fill('Berry');
  await click('avatars',0);
  await click('pick',35);
  await click('start');await check('.person',2);
  await check('.turn img[src="assets/35.webp"]',1);
  await click('roll');await q('.decision').waitFor();
  await p.screenshot({path:'.test-output/decision.png',fullPage:true});
  const text=await q('.decision').innerText();
  await p.reload();
  assert.equal(await q('.decision').innerText(),text);
  await check('.portrait img[src="assets/35.webp"]',1);
  await p.emulateMedia({reducedMotion:'reduce'});
  let count=0, upgraded=false, purchased=false;
  while(!await q('dialog[open] [data-action="again"]').count()){
    assert.ok(++count<=41);
    if (await q('.roll').count()){
      if(!upgraded && await q('.taken').count()>0){
        await q('.taken').first().click();
        if(await q('dialog [data-action="upgrade"]:enabled').count()){
          await click('upgrade');upgraded=true;
        } else await click('close');
      }
      await click('roll');
    } else if(await q('.decision [data-action="buy"]:enabled').count()){
      await click('buy');purchased=true;
    } else await click('end');
  }
  assert.ok(purchased);
  assert.ok(upgraded);
  await p.screenshot({path:'.test-output/results.png',fullPage:true});
  await click('again');
  await check('.person',2);
  assert.equal(await q('#round b').innerText(),'1');
  assert.deepEqual(errors,[]);
  console.log('同屏流程、手机与平板布局、动画、重名、刷新、购买、升级、结算和重开通过');
}

async function positionAndDice(browser) {
  const p=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(6000);
  const q=s=>p.locator(s);
  await p.goto(url);
  await q('.where').nth(2).click();
  assert.equal(await q('.piece.located').getAttribute('data-token'),'2');
  assert.equal(await q('.map-label b').innerText(),Game.names[2]);
  await q('.tile.start').click();
  assert.equal(await q('.here .face').count(),4);
  await q('.close').click();
  await q('.roll').hover();
  await p.mouse.down();
  await q('.roll.shaking').waitFor();
  await p.mouse.up();
  await q('.rolling').waitFor();
  assert.equal(await q('#marker').getAttribute('data-pos'),'0');
  const dice=await q('canvas').evaluateAll(list=>list.map(c=>parseInt(c.getAttribute('aria-label'))));
  assert.equal(dice.length,2);
  await q('.progress').waitFor();
  await q('.decision').waitFor();
  const sum=dice[0]+dice[1];
  assert.ok((await q('.decision .summary').innerText()).includes(dice[0]+' + '+dice[1]+' = '+sum));
  const dest=Game.tiles[sum].type==='train'?Game.tiles.findIndex((t,i)=>t.type==='train'&&i!==sum):sum;
  assert.equal(await q('.occupied').getAttribute('data-index'),String(dest));
  assert.equal(await q('#marker').getAttribute('data-pos'),String(dest));
  assert.equal(await q('.where').first().innerText(),Game.tiles[dest].name);
  await q('[data-action="end"]').click();
  await q('#speed').click();
  assert.equal(await q('#speed').innerText(),'2×');
  await q('.dice').click();
  await q('.decision').waitFor();
  await q('[data-action="end"]').click();
  await p.keyboard.press('Space');
  await q('.decision').waitFor();
  await q('[data-action="end"]').click();
  assert.equal(await q('.active').getAttribute('data-seat'),'3');
  await p.emulateMedia({reducedMotion:'reduce'});
  const saved=Game.create(Game.names,20);
  saved.players.forEach((v,i)=>v.pos=[12,2,19,23,12,4][i]);
  saved.lots[12]={id:3,level:2};
  saved.round=3;
  await p.evaluate(state=>sessionStorage.setItem('bay-v1-match',JSON.stringify(state)),saved);
  await p.reload();
  assert.equal(await q('.occupied .piece').count(),2);
  assert.equal(await q('.occupied .badge').innerText(),'2');
  await p.screenshot({path:'.test-output/positions.png'});
  await p.setViewportSize({width:320,height:720});
  for(const [i,player] of saved.players.entries()){
    await q('.where').nth(i).click();
    assert.equal(await q('#marker').getAttribute('data-pos'),String(player.pos));
    assert.equal(await q('.piece.located').getAttribute('data-token'),String(i));
  }
  assert.deepEqual(errors,[]);
  console.log('同格定位、长按、双骰点数、停靠地名、两倍速、点击骰子及空格掷骰通过');
}

(async()=>{
  fs.mkdirSync('.test-output',{recursive:true});
  const browser=await chromium.launch({channel:'chrome'});
  try{
    await new Promise(r=>server.listen(0,'0.0.0.0',r));
    url='http://127.0.0.1:'+server.address().port;
    await sameScreen(browser);
    await positionAndDice(browser);
    await run(browser);
    console.log('联机建房、加入、开局、双端轮换、重连和解散通过');
  }finally{
    await browser.close();
    server.close();
  }
})();
