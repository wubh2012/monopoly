'use strict';

const $ = s => document.querySelector(s);
const {tiles, colors, faces, money} = Game;
const icons = {
  edit:'M15 5l4 4M4 20l4-1L21 6l-4-4L4 15z',
  check:'m4 12 5 5L20 6',
  warning:'M12 3 2 21h20ZM12 9v5m0 3v.1',
  robot:'M12 3v4M10 3h4M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM8 12v2m8-2v2M1 12v3m22-3v3',
  pause:'M5 4h4v16H5zM15 4h4v16h-4z',
  skip:'m3 5 8 7-8 7zm9 0 8 7-8 7zm9 0v14',
  cup:'M6 3h12v5a6 6 0 1 1-12 0ZM6 5H2v2a5 5 0 0 0 5 5M18 5h4v2a5 5 0 0 1-5 5M12 15v5m-5 1h10',
  crown:'M2 6l5 4 5-7 5 7 5-4-3 12H5ZM6 21h12',
  blocks:'m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17',
  rise:'m4 16 7-7 4 4 6-8M14 5h7v7M4 21h16',
  back:'m14 5-7 7 7 7',
  pin:'M20 10c0 5.5-8 12-8 12S4 15.5 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  book:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14',
  plus:'M12 4v16M4 12h16',
  sound:'M11 4 5 9H2v6h3l6 5ZM15 8q4 4 0 8M18 5q7 7 0 14',
  mute:'M11 4 5 9H2v6h3l6 5ZM16 9l6 6m0-6-6 6',
  people:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM16 3.5a4 4 0 0 1 0 7.3M17 14a5 5 0 0 1 5 5v2',
  list:'M5 4H3v17h18V4h-2M8 2h8v5H8zM8 12h8M8 16h5',
  next:'m9 5 7 7-7 7',down:'m6 9 6 6 6-6',arrow:'M2 12h19m-7-7 7 7-7 7',
  close:'M6 6l12 12M6 18 18 6',wifi:'M2 8c5-5 15-5 20 0M5 12c4-4 10-4 14 0M9 16q3-3 6 0M12 20h.01',
  house:'M2 11 12 2l10 9-2 .2V21h-6v-7h-4v7H4V11Z',
  flag:'M5 22V3c5-4 9 4 16 0v11c-7 4-11-4-16 0',
  dice:'M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM8 9h.1M16 16h.1M12 12h.1',
  roll:'M9 9V5a2 2 0 0 1 2-2h9q2 0 2 2v9q0 2-2 2h-5M4 9h9q2 0 2 2v9q0 2-2 2H4q-2 0-2-2v-9q0-2 2-2ZM6 13h.18M11 18h.18M18 7h.18M18 12h.18M13 7h.18',
  copy:'M9 9h12v12H9zM15 5V3H3v12h2',play:'m6 4 13 8-13 8Z',
};
const icon = k => `<svg class="ico" viewBox="0 0 24 24" fill="${k==='house'?'currentColor':'none'}" stroke="currentColor" stroke-width="${k==='roll'?2.15:1.9}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const coin = `<svg class="coin" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11.7" r="10" fill="#d87e10"/><circle cx="11" cy="10.5" r="10" fill="#ffcf36"/><circle cx="11" cy="10.5" r="7.85" fill="#fcae13" stroke="#fff285" stroke-width="1.25"/><path fill="#ffeb6d" d="M11 4.5 13 8.4 17 9 14 12 14.5 16 11 14 7.3 16 8 12 5 9 9 8.4Z"/></svg>`;
const art = (i,cls='') => `<img class="${cls}" src="assets/${i}.webp" alt="" draggable="false">`;
const seatAvatar = (i,id) => Game.validAvatar(id) ? id : faces[i];
const playerAvatar = i => seatAvatar(i,g.players[i]?.avatar);
const face = (i,avatar=playerAvatar(i)) => `<span style="--player:${colors[i]}" class="face">${art(avatar)}</span>`;
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const btn = (action,label,cls='',index='',disabled=false)=>`<button type="button" class="${cls}" data-action="${action}" data-index="${index}" ${disabled?'disabled':''}>${label}</button>`;
const funds = n=>`<span class="funds">${coin}${money(n)}</span>`;
const estates=estateViews({icon,face,art,coin,btn,esc,funds});
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const popup = $('#popup');
const stage = $('#stage');
const delay = ms => new Promise(r=>setTimeout(r,ms));
let local = Store.get('match') || Game.create(Game.names.slice(0,4),20);
let g = local;
let busy = false, animating = false, animationId = 0, toastTimer, audio, view = '', offline = false;
let sound = Store.get('sound') ?? true;
let speed = Store.get('speed')===2?2:1;
let form = null;
const net = network(updateRoom,resetRoom,status);
const player = () => g.players[g.turn];
const computerTurn = () => !net.table && g.phase!=='over' && !!player().computer;
const mine = () => net.table ? net.seat===g.turn : !computerTurn();
const computerSeats = game => game.players.filter(p=>p.computer).map(p=>p.id);
let computerTimer, ready=false;

function sky() {
  let dots='',skyline='';
  let seed=107;
  const rand=()=> (seed = seed * 16807 % 2147483647)/2147483647;
  for (let i=0;i<235;i++){
    const x=rand()*1600,y=rand()*1000,s=rand()*1.4+.3;
    dots += `<circle cx="${x}" cy="${y}" r="${s}" fill="white" opacity="${rand()*.42+.13}"/>`;
    if(i%11===0) dots+=`<path d="M${x} ${y-5}l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" fill="#bbdfff" opacity=".6"/>`;
  }
  for(let layer=0;layer<2;layer++){
    for (let x=-10;x<1610;){
      const w=rand()*48+20,h=(85+rand()*250)*(1-layer*.44)*(.2+Math.pow(Math.abs(x-800)/800,5));
      skyline+=`<g fill="${layer?'#090f2b':'#283967'}"><rect x="${x}" y="${1000-h}" width="${w}" height="${h}"/><rect x="${x+w/4}" y="${987-h}" width="${w/2}" height="15"/></g>`;
      for(let i=0;i<w-13;i+=11)for(let j=13;j<h;j+=17)if(rand()>.65)skyline+=`<rect x="${x+i+6}" y="${1000-h+j}" width="4" height="7" fill="${rand()>.8?'#e6b689':'#7790d5'}" opacity=".47" />`;
      x+=w+rand()*4;
    }
  }
  $('#sky').innerHTML=`<svg viewBox="0 0 1600 1000" preserveAspectRatio="none">${dots}<g opacity=".5">${skyline}</g></svg>`;
}

let focusTimer;
const cell = i=>$('.tile[data-index="'+i+'"]');
const seatRow = id=>$('.person[data-seat="'+id+'"]');
const stopName = p=>p.out?'已出局':tiles[p.pos].name;
const peopleAt = (positions,i)=>positions.filter(p=>!p.out&&p.pos===i);

function mark(p,selected) {
  const marker=$('#marker');
  marker.classList.toggle('in-motion',animating);
  marker.removeAttribute('data-pos');
  if(!p||p.out){
    marker.innerHTML='';
    return;
  }
  const n=p.pos;
  const horizontal=n<=8||n>=14&&n<=22;
  const reverse=n>=14;
  const side=horizontal?(reverse?'bottom':'top'):(reverse?'left':'right');
  const step=horizontal?(reverse?22-n:n):(reverse?28-n:n-8);
  const edge=step===0?'first':step===8?'last':'';
  marker.dataset.pos=String(n);
  marker.innerHTML=`<div class="map-label ${side} ${edge} ${selected?'selected':''}" style="--player:${colors[p.id]};--at:${(step-.5)*100/(horizontal?7:5)}%">
    <i></i>${icon('pin')}<b>${esc(p.name)}</b></div>`;
}
function resetFocus(){
  clearTimeout(focusTimer);
  $('.board').classList.remove('inspect');
  document.querySelectorAll('.spotlight').forEach(el=>el.classList.remove('spotlight'));
  document.querySelectorAll('.located').forEach(el=>el.classList.remove('located'));
  if(!animating)mark(g.phase==='over'?null:player(),false);
}
function locate(id) {
  if(animating)return;
  const target=g.players[id];
  if(!target||target.out)return;
  resetFocus();
  const tile=cell(target.pos);
  tile.classList.add('located');
  tile.querySelector('[data-token="'+id+'"]')?.classList.add('located');
  seatRow(id).classList.add('located');
  mark(target,true);
  const r=tile.getBoundingClientRect();
  if(r.top<0||r.bottom>innerHeight)tile.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
  focusTimer=setTimeout(resetFocus,2900);
}
function showOnBoard(id){
  const indices=Game.owned(g,id);
  if(!indices.length)return;
  closePopup();
  resetFocus();
  const board=$('.board');
  board.classList.add('inspect');
  indices.forEach(i=>cell(i).classList.add('spotlight'));
  seatRow(id).classList.add('located');
  const top=board.getBoundingClientRect().top;
  if(top<0)board.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
  notify(g.players[id].name+' 持有 '+indices.length+' 处地产');
  focusTimer=setTimeout(resetFocus,3400);
}
function tileMarkup(t,i,positions) {
  const [x,y]=i<=8?[i+1,1]:i<=14?[9,i-7]:i<=22?[23-i,7]:[1,29-i];
  const at=peopleAt(positions,i);
  const occupant=g.phase==='over'?null:at.find(p=>p.id===g.turn);
  const lot=g.lots[i];
  const amount=lot?Game.rent(g,i,lot.level):t.cost;
  const complete=!!lot&&Game.fullSet(g,i);
  const title=t.name+(t.cost?(lot?'，'+g.players[lot.id].name+'的 '+lot.level+' 级地产，租金 ':'，售价 ')+money(amount):'')+
    (at.length?'，'+at.map(p=>p.name).join('、')+'在此':'');
  const tokens=at.length?`<span class="tokens" data-size="${at.length}" style="--cols:${Math.min(at.length,at.length===4?2:3)}">
    ${at.map(p=>`<span data-token="${p.id}" class="piece ${p===occupant?'current':''}" style="--player:${colors[p.id]}">${face(p.id)}</span>`).join('')}
    </span>`:'';
  return `<button class="tile ${t.type} ${lot?'taken':''} ${complete?'bonus':''} ${occupant?'occupied':''}" data-action="tile" data-index="${i}" aria-label="${esc(title)}" title="${esc(title)}" style="grid-area:${y}/${x};--stripe:${Game.groups[t.group]||'transparent'};--owner:${colors[lot?.id]||'transparent'};--player:${colors[g.turn]}">
    ${tokens||art(t.art,'art')}<strong>${t.name}${i===0?icon('arrow'):''}</strong>
    ${amount?`<span class="price">${lot?'<small>租</small>':coin}${money(amount)}</span>`:''}
    ${lot?`<span class="badge">${icon(complete?'crown':'house')}${lot.level}</span>`:''}</button>`;
}
function track(positions) {
  $('#track').innerHTML=tiles.map((t,i)=>tileMarkup(t,i,positions)).join('');
}
function historyMarkup(all) {
  const rows=g.history.slice();
  const status=g.paused?'的回合已暂停':g.phase==='roll'?'的回合，等待掷骰':'正在行动';
  if(g.phase!=='over')rows.unshift({who:g.turn,text:status,round:g.round});
  return rows.slice(0,all?100:12).map(item=>{
    const {who,text,type}=item;
    const prefix=who===null?(type==='gold'?coin:icon('flag')):`<span class="dot"></span>`;
    return `<div class="line" style="--player:${colors[who]||'#cfdbfa'}">${prefix}<span>${who!==null?`<b>${esc(g.players[who].name)}</b>`:''}${esc(text)}</span>${all?`<small class="push">第 ${item.round} 轮</small>`:''}</div>`;
  }).join('');
}
function sidebar() {
  $('#round').innerHTML=`第 <b>${g.round}</b> / ${g.max} 轮`;
  const controls=$('#computer-controls');
  controls.hidden=!computerTurn();
  if(!controls.hidden){
    controls.querySelector('[data-action=pause]').innerHTML=g.paused?icon('play')+'继续':icon('pause')+'暂停';
    const humans=g.players.filter(p=>!p.out&&!p.computer).length;
    controls.querySelector('[data-action=skip]').innerHTML=icon('skip')+(!humans?'快进至结算':humans===1?'快进到我':'下一位真人');
  }
  $('.shortcuts [data-action=forecast]').hidden=g.phase==='over';
  $('.roster').classList.toggle('many',g.players.length>4);
  const {first,winners}=estates.rankSummary(g);
  const leader=winners.length===1?first.p.id:-1;
  $('#players').innerHTML=g.players.map(p=>{
    const active=p.id===g.turn&&g.phase!=='over';
    const tag = active?`<span class="tag">${g.paused?icon('pause')+'已暂停':icon('play')+'行动中'}</span>`:p.out?'<span class="tag">出局</span>':'';
    return `<div class="person ${active?'active':''} ${p.out?'out':''}" data-seat="${p.id}" style="--player:${colors[p.id]}">
      <button class="details" data-action="person" data-index="${p.id}" title="查看${esc(p.name)}的资产">
        <span class="portrait">${face(p.id)}${p.id===leader?`<span class="leader" aria-label="总资产领先">${icon('crown')}</span>`:''}${p.computer?`<span class="cpu-badge" role="img" aria-label="电脑">${icon('robot')}</span>`:''}</span><span class="identity"><span class="player-name"><b>${esc(p.name)}${net.seat===p.id?'（我）':''}</b>${tag}</span>${funds(p.cash)}</span>
      </button>
      <button class="count" data-action="person" data-index="${p.id}" title="管理地产" aria-label="查看${esc(p.name)}的地产">${icon('house')}${Game.owned(g,p.id).length}${icon('next')}</button>
      ${p.out?'':`<button class="where" data-action="locate" data-index="${p.id}" aria-label="定位${esc(p.name)}，${stopName(p)}" title="点击定位${esc(p.name)}">${icon('pin')}<span>${stopName(p)}</span></button>`}
    </div>`;
  }).join('');
  $('#log').innerHTML=historyMarkup(false);
  $('#log').scrollTop=0;
}
function turnBar(p) {
  return `<div class="turn">${face(p.id)}<b>${esc(p.name)}的回合</b><span class="turn-place">${icon('pin')}${stopName(p)}</span></div>`;
}
function computerMessage() {
  if(g.paused)return icon('pause')+'电脑回合已暂停';
  const {type,index}=Game.computerAction(g);
  if(type==='roll')return icon('robot')+(g.upgraded?'已升级，准备掷骰':'电脑准备掷骰');
  if(type==='end')return icon('robot')+(g.phase==='end'?'电脑结束回合':g.lots[player().pos]?'放弃升级':'放弃购买');
  const q=Game.investment(g,index,g.turn);
  return icon('robot')+(q.level?'升级':'购买')+tiles[index].name+' · '+money(q.cost);
}
function renderStage() {
  const p=player(), name=esc(p.name);
  if(g.phase==='over') {
    stage.innerHTML=`<div class="decision">${art(17,'landing-art')}<h3>本局结束</h3><p>${esc(estates.rankSummary(g).headline)}获胜</p><div class="actions">${btn('result','查看结算','gold')}</div></div>`;
    return;
  }
  if(g.phase==='roll') {
    const label=mine()?btn('roll',icon('roll')+'掷骰子','gold roll'):`<div class="motion">${computerTurn()?computerMessage():'等待 '+name+' 掷骰子'}</div>`;
    const pair=g.dice||[5,3];
    const options=mine()&&!g.upgraded?Game.upgrades(g,p.id).filter(q=>q.balance>=0).length:0;
    const hint=options?btn('person',icon('rise')+'升级地产 · '+options+' 处可选'+icon('next'),'invest-now',p.id):
      mine()?'<span class="roll-help">长按摇骰，松手掷出</span>':'';
    stage.innerHTML=`<div class="play">${turnBar(p)}${Dice.markup(pair)}${label}
      ${hint}</div>`;
    Dice.settle(stage,pair);
    return;
  }
  const i=p.pos, t=tiles[i], offer=g.phase==='offer';
  const [a,b]=g.dice;
  let info=`<p>${esc(g.notice.text)}</p>`;
  if(g.notice.rule)info=`<p>${esc(g.notice.rule)}</p>`+info;
  let actions=btn('end','结束回合','gold');
  let title=esc(g.notice.title);
  if(offer) ({info,actions}=estates.decision(g));
  if(t.type==='train')title='抵达'+t.name;
  if(g.move.transfer){
    const transfer=g.move.transfer;
    const owner=g.players[transfer.to];
    info=`<div class="transfer">${face(p.id)}${icon('arrow')}${funds(transfer.amount)}${icon('arrow')}${face(owner.id)}</div>
      <p>向 ${esc(owner.name)} 支付租金</p>`;
  }
  if(g.move.sales?.length){
    const refund=g.move.sales.reduce((sum,s)=>sum+s.refund,0);
    info+=`<p class="sale-note">自动出售 ${g.move.sales.length} 处地产，收回 ${money(refund)}</p>`;
  }
  const route=[g.move.from,g.move.to,i].filter((x,j,arr)=>!j||arr[j-1]!==x).map(n=>tiles[n].name);
  stage.innerHTML=`<div class="decision landed ${offer?'offer':''}">
    <div class="summary">${face(p.id)}<span>${name}</span><b>${a} + ${b} = ${a+b} 点</b></div>
    <div class="route">${route.join(icon('arrow'))}</div>
    <h3>${art(g.notice.art,'landing-art')}${title}</h3>${info}
    ${mine()?`<div class="actions">${actions}</div>`:`<p class="waiting">${computerTurn()?computerMessage():'等待对方确认'}</p>`}</div>`;
}
function render() {
  cancelShake();
  const mode=$('#mode');
  const localLabel=computerSeats(g).length?icon('robot')+'人机':icon('people')+'同屏';
  mode.innerHTML=net.table?icon('wifi')+(offline?'重连中':'房间 '+net.table.code)+icon('down'):localLabel+' · '+g.players.length+' 人'+icon('down');
  mode.dataset.action=net.table?'room':'new';
  track(g.players);
  resetFocus();
  sidebar();
  renderStage();
  if(popup.open&&sheetViews.includes(view))refreshSheet();
  scheduleComputer();
}

function notify(message) {
  const toast=$('#toast');
  (popup.open?popup:document.body).append(toast);
  toast.textContent=message;
  toast.className='show';
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toast.className='',3200);
}
function updateSpeed() {
  const control=$('#speed');
  control.textContent=speed+'×';
  control.title=speed===1?'切换为两倍速动画':'恢复正常动画速度';
  control.setAttribute('aria-pressed',String(speed===2));
  control.hidden=reduced.matches;
}
reduced.addEventListener('change',updateSpeed);
function updateSound() {
  $('#sound').innerHTML=icon(sound?'sound':'mute');
  $('#sound').title=sound?'关闭音效':'开启音效';
  $('#sound').setAttribute('aria-pressed',String(sound));
}
function tone(freq,length=.09,offset=0) {
  if(!sound || !audio || audio.state!=='running') return;
  const osc=audio.createOscillator(),vol=audio.createGain(),start=audio.currentTime+offset;
  osc.frequency.value=freq;
  osc.type='sine';
  osc.connect(vol).connect(audio.destination);
  vol.gain.setValueAtTime(.06,start);
  vol.gain.exponentialRampToValueAtTime(.0001,start+length);
  osc.start(start);osc.stop(start+length);
}
function clack(strength) {
  if(!sound||audio?.state!=='running')return;
  const dur=.062;
  const buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*dur),audio.sampleRate);
  const samples=buffer.getChannelData(0);
  const pitch=540+Math.random()*390;
  for(let j=0;j<samples.length;j++){
    const t=j/audio.sampleRate;
    samples[j]=strength*(Math.sin(2*Math.PI*pitch*t)*.09+Math.sin(5.4*Math.PI*pitch*t)*.05
      +(Math.random()-.5)*.34)*Math.exp(-t*100);
  }
  const soundNode=audio.createBufferSource();
  soundNode.buffer=buffer;
  soundNode.connect(audio.destination);
  soundNode.start();
}
let hold=null, power=0;
function cancelShake(){
  if(!hold)return;
  cancelAnimationFrame(hold.frame);
  hold=null;
}
function shakeFrame(now) {
  const elapsed=now-hold.start;
  if(elapsed>150){
    hold.shaking=true;
    if(!reduced.matches)Dice.shake(stage,elapsed);
    const energy=Math.min(1,(elapsed-150)/620);
    hold.power=energy;
    const button=$('.roll');
    button.classList.add('shaking');
    button.style.setProperty('--power',(energy*100)+'%');
    const hint=$('.roll-help')||$('.invest-now');
    if(hint)hint.textContent='松手掷出';
    if(now-hold.last>155-energy*70){
      clack(.35+energy*.23);
      hold.last=now;
    }
  }
  hold.frame=requestAnimationFrame(shakeFrame);
}
function startShake(e) {
  if(!e.isPrimary||e.button!==0||!e.target.closest('.roll')||busy||animating||hold)return;
  enableAudio();
  e.target.closest('.roll').setPointerCapture(e.pointerId);
  hold={pointer:e.pointerId,start:performance.now(),last:0,shaking:false,power:0};
  hold.frame=requestAnimationFrame(shakeFrame);
}
function stopShake(e) {
  if(!hold||hold.pointer!==e.pointerId)return;
  const {shaking,power:energy}=hold;
  cancelShake();
  if(!shaking)return;
  if(e.type!=='pointerup'){
    renderStage();
    return;
  }
  power=energy;
  dispatch('roll');
}
stage.addEventListener('pointerdown',startShake);
stage.addEventListener('click',e=>{
  if(e.target.closest('.dice')&&stage.querySelector('.roll'))dispatch('roll');
});
for(const type of ['pointercancel','pointerup','lostpointercapture'])stage.addEventListener(type,stopShake);
window.addEventListener('blur',()=>{
  if(!hold)return;
  cancelShake();
  renderStage();
});

function transient(parent,markup,className,frames,timing){
  const particle=document.createElement('span');
  particle.className='effect '+className;
  particle.setAttribute('aria-hidden','true');
  particle.innerHTML=markup;
  parent.append(particle);
  const animation=particle.animate(frames,timing);
  animation.onfinish=animation.oncancel=()=>particle.remove();
}
function coinFlight(from,to){
  const layer=$('#players');
  const a=seatRow(from).querySelector('.portrait').getBoundingClientRect();
  const b=seatRow(to).querySelector('.portrait').getBoundingClientRect();
  const bounds=layer.getBoundingClientRect();
  const dx=b.x-a.x,dy=b.y-a.y;
  for(let i=0;i<5;i++){
    const frames=Array.from({length:15},(_,n)=>{
      const t=n/14,h=4*t*(1-t);
      const x=a.x-bounds.x+a.width/2+t*dx+(Math.abs(dy)>Math.abs(dx)?a.width*h*.87:0);
      const y=a.y-bounds.y+a.height/2+t*dy-h*a.height*.55;
      return {transform:`translate(${x}px,${y}px) translate(-50%,-50%) scale(${.68+.4*h}) rotate(${t*325}deg)`,opacity:Math.min(1,8*t,8*(1-t))};
    });
    transient(layer,coin,'coin-flight',frames,{duration:550/speed,delay:i*64/speed});
  }
}
function shine(i) {
  const tile=cell(i);
  tile.querySelector('.badge')?.animate([
    {transform:'scale(.5)'},{transform:'scale(1.52) rotate(9deg)'},{transform:'scale(1)'}
  ],{duration:470/speed,easing:'ease-out'});
  for(let n=0;n<9;n++){
    const angle=Math.PI*2*n/9;
    const size=tile.clientWidth*(.48+.17*(n%2));
    transient(tile,'','glint',[
      {transform:'scale(.2)',opacity:0},
      {opacity:1,offset:.24},
      {transform:`translate(${Math.cos(angle)*size}px,${Math.sin(angle)*size}px) rotate(120deg) scale(.6)`,opacity:0}
    ],{duration:650/speed,easing:'ease-out'});
  }
}
function victory(){
  const banner=popup.querySelector('.finished');
  if(!banner||reduced.matches)return;
  [523,659,784,1047].forEach((note,i)=>tone(note,.4,i*.115));
  for(let n=0;n<34;n++){
    const dx=(Math.random()-.5)*banner.clientWidth*1.27;
    const lift=35+Math.random()*98;
    const frames=Array.from({length:16},(_,k)=>{
      const t=k/15;
      return {transform:`translate(${dx*t}px,${155*t*t-lift*t*2}px) rotate(${(n+3)*35*t}deg) scaleX(${Math.cos(t*14)})`,
        opacity:Math.min(.92,7*t,3*(1-t))};
    });
    transient(banner,'','ribbon',frames,{duration:1200+Math.random()*480,delay:Math.random()*225});
  }
}
function changedCash(previous) {
  const move=g.move;
  if(move?.rev===g.rev&&move.transfer?.amount){
    if(!reduced.matches)coinFlight(move.player,move.transfer.to);
    tone(520,.13);tone(395,.22,.11);
  }
  const altered=g.lots.findIndex((lot,i)=>lot&&lot.level!==previous.lots[i]?.level);
  if(altered>=0){
    const set=Game.fullSet(g,altered)&&!Game.fullSet(previous,altered);
    if(!reduced.matches){
      const group=set?Game.district(tiles[altered].group):[altered];
      group.forEach(shine);
    }
    tone(650,.2);tone(950,.26,.12);
    if(set){
      tone(1300,.33,.24);
      notify(g.players[g.lots[altered].id].name+' 集齐同色地产，整组租金提高 50%');
    }
  }
  for(const p of g.players){
    const old=previous.players[p.id];
    const diff=p.cash-old.cash;
    if(!diff)continue;
    const row=seatRow(p.id);
    const delta=document.createElement('span');
    delta.className='change '+(diff>0?'gain':'loss');
    delta.textContent=(diff>0?'+':'−')+money(Math.abs(diff));
    row.append(delta);
    setTimeout(()=>delta.remove(),1250);
  }
}
function jump(piece,target,duration){
  const a=piece.getBoundingClientRect(), b=target.getBoundingClientRect();
  const dx=(b.left+b.right-a.left-a.right)/2;
  const dy=(b.top+b.bottom-a.top-a.bottom)/2;
  const up=Math.min(27,a.height*.26);
  return piece.animate([
    {transform:'translate(0,0)'},
    {transform:`translate(${dx*.5}px,${dy*.5-up}px) scale(1.12)`},
    {transform:`translate(${dx}px,${dy}px)`}
  ],{duration,easing:'ease-in-out'}).finished;
}
async function moving(previous,seq) {
  const {from,steps,player:id,to}=g.move;
  const pos=previous.players.map(p=>({...p}));
  const p=pos[id];
  const energy=power, rate=speed*(p.computer?2:1);
  power=0;
  animating=true;
  resetFocus();
  mark(p,false);
  const label=seatRow(id).querySelector('.where span');
  const movePiece=async (tile,duration)=>{
    const prev=p.pos;
    const src=cell(prev),dst=cell(tile);
    const chip=src.querySelector('[data-token="'+id+'"]');
    src.classList.add('launch');
    dst.classList.add('travelling');
    await jump(chip,dst.querySelector('.tokens,.art'),duration/rate);
    if(seq!==animationId)return;
    p.pos=tile;
    src.outerHTML=tileMarkup(tiles[prev],prev,pos);
    dst.outerHTML=tileMarkup(tiles[tile],tile,pos);
    cell(prev).classList.add('trail');
    label.textContent=tiles[tile].name;
    mark(p,false);
  };
  const [a,b]=g.dice;
  const same=a===b;
  stage.innerHTML=`<div class="play rolling">${turnBar(p)}${Dice.markup(g.dice)}<div class="motion">掷骰中…</div></div>`;
  clack(.88);
  await Dice.toss(stage,previous.dice||[5,3],g.dice,energy,rate,segment=>clack(segment===1?1.4:.75));
  if(seq!==animationId)return;
  $('.rolling').className='play rolled';
  const message=$('.motion');
  message.innerHTML=`<b>${same?'双骰同点':a+' + '+b}</b>前进 <strong>${steps}</strong> 格`;
  tone(660,.15);tone(same?1108:880,.2,.08);
  if(same)tone(1320,.24,.16);
  await delay(350/rate);
  if(seq!==animationId)return;
  const place=$('.turn-place');
  const dots=Array.from({length:steps},()=>'<i></i>').join('');
  message.innerHTML=`<span class="progress">${dots}</span><b>0 / ${steps} 格</b>`;
  for(let step=1;step<=steps;step++){
    const tile=(from+step)%tiles.length;
    await movePiece(tile,steps>8?122:153);
    if(seq!==animationId)return;
    message.querySelector('b').textContent=step+' / '+steps+' 格';
    message.querySelector('i:not(.done)').classList.add('done');
    place.innerHTML=icon('pin')+tiles[tile].name;
    tone(tile===0?988:390*2**(step/14),.095);
  }
  if(g.players[id].pos!==to) {
    message.textContent='搭乘快车前往'+tiles[g.players[id].pos].name;
    tone(554,.17);tone(740,.25,.14);
    await movePiece(g.players[id].pos,540);
    if(seq!==animationId)return;
    place.innerHTML=icon('pin')+tiles[p.pos].name;
  }
  mark(p,false);
  cell(p.pos).classList.add('arrived');
  tone(780,.16);tone(1040,.23,.105);
  await delay(340/rate);
  if(seq!==animationId)return;
  animating=false;
  render();
  changedCash(previous);
  if(g.players[id].out)notify(p.name+' 破产出局');
  if(g.phase==='over'){result();victory();}
}
function displayMatch(next) {
  const previous=g;
  g=next;
  const seq=++animationId;
  animating=false;
  cancelShake();
  const consecutive=previous.rev+1===g.rev&&g.players.length===previous.players.length
    &&g.players.every((p,i)=>p.name===previous.players[i].name);
  if(consecutive&&g.move?.rev===g.rev&&g.move.from===previous.players[g.move.player].pos&&!reduced.matches) {
    moving(previous,seq).catch(e=>{
      if(seq!==animationId)return;
      console.error(e);
      animating=false;render();
      notify('动画中断，已显示最新位置');
    });
    return;
  }
  power=0;
  render();
  if(consecutive)changedCash(previous);
  if(g.phase==='over'){result();if(consecutive)victory();}
}
async function act(type,index) {
  if(!mine()||animating)return;
  const cmd={type,rev:g.rev};
  if(type==='upgrade')cmd.index=index;
  if(net.table)await net.send(cmd);
  else playLocal(cmd);
  if(['buy','upgrade'].includes(type)&&view==='tile')closePopup();
}

function playLocal(cmd) {
  const updated=structuredClone(local);
  Game.act(updated,updated.turn,cmd);
  local=updated;
  Store.set('match',local);
  displayMatch(local);
}
function canAdvance() {
  return ready&&computerTurn()&&!g.paused&&!popup.open&&!document.hidden&&!animating;
}
function scheduleComputer() {
  clearTimeout(computerTimer);
  if(!canAdvance())return;
  const current=g;
  const wait=g.phase==='roll'?(g.upgraded?680:480):1250;
  computerTimer=setTimeout(()=>{
    if(current!==g||!canAdvance())return;
    try { playLocal(Game.computerAction(g)); }
    catch(error){
      console.error(error);
      setPaused(true);
      notify('电脑回合已暂停，'+error.message);
    }
  },wait/speed);
}
function setPaused(paused) {
  local=g={...local,paused};
  Store.set('match',local);
  render();
}
function skipComputers() {
  const next=structuredClone(local);
  next.paused=false;
  while(next.phase!=='over'&&next.players[next.turn].computer){
    Game.act(next,next.turn,Game.computerAction(next));
  }
  local=next;
  Store.set('match',next);
  g=next;
  render();
  if(g.phase==='over'){
    result();
    victory();
    return;
  }
  // 快进可能发生在付款动画中，统计整段电脑回合的实际转账。
  let earned=0;
  for(const item of g.history){
    if(!g.players[item.who]?.computer)break;
    if(item.transfer?.to===g.turn)earned+=item.transfer.amount;
  }
  notify('轮到 '+player().name+' 掷骰'+(earned?'，收租 +'+money(earned):''));
}
popup.addEventListener('close',scheduleComputer);
document.addEventListener('visibilitychange',scheduleComputer);

function closePopup() {
  if(popup.open)popup.close();
  view='';
}
function dialog(title,body,kind,locked=false) {
  clearTimeout(computerTimer);
  document.body.append($('#toast'));
  $('#toast').className='';
  view=kind;
  popup.dataset.view=kind;
  popup.innerHTML=`<div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2>${locked?'':`<button class="close" data-action="close" aria-label="关闭">${icon('close')}</button>`}</div>${body}`;
  if(!popup.open)popup.showModal();
  popup.scrollTop=0;
}
function rules() {
  dialog('玩法说明',`<ol class="rules">
    <li><b>人机对战。</b>在“新游戏”选择“人机对战”。带机器人标记的玩家会自行掷骰、买地和升级。电脑行动时可以暂停或快进，打开详情或切换到后台时会暂停后续操作。</li>
    <li><b>落点预览。</b>点头像切换出发位置，查看双骰各点数的概率、经过起点的奖励和可能支付的租金。实际费用以落地时的地产状态为准。</li>
    <li><b>查看位置。</b>金色描边和名字标出当前玩家。点击玩家旁的地名定位棋子，点地块可查看同格的所有玩家。</li>
    <li><b>轮流掷骰。</b>单击或长按摇骰后松手。摇骰力度只改变动画。每人以 12,000 金币起步，顺时针走两枚骰子的点数之和。经过或停在起点领取 2,000。电脑上可按空格键掷骰。</li>
    <li><b>购买地产。</b>停在空地可以购买或跳过。无主地标下显示售价，有主后显示租金。途经不收费，停在对方地产自动付租。</li>
    <li><b>升级与收租。</b>掷骰前点自己的地块可升级，落在自己的地块也可升级。每回合最多一次，费用为原价的一半。三级租金分别为原价的 40%、75%、120%。集齐同色条的三块地产，该组租金再加 50%。</li>
    <li><b>查看资产。</b>带“租”的价格是当前租金。地产角标的颜色对应业主，数字表示等级，皇冠表示同色已集齐。点“地产总览”查看业主，点“资产排行”比较总资产。玩家头像上的皇冠标出独自领先者。</li>
    <li><b>特殊地块。</b>机会格随机奖罚，礼物格必得金币。全场共用两副牌，各自抽完再洗牌。部分金额取决于本次骰子点数或名下地产数。宝箱和度假岛送金币，车站直达另一站。</li>
    <li><b>结算。</b>现金不足以付款时，按价值从低到高自动七折出售地产，仍不足则破产。剩一人或轮数用尽时结算。总资产为现金加买地和升级投入，同分时现金多者优先，完全相同则并列。</li>
    <li><b>多人游戏。</b>点“新游戏”设置 2–6 人同屏或联机。每位玩家完成一次回合计一轮。联机中请记住房间码，断线后用原昵称重新加入。</li>
  </ol>${btn('close','知道了','primary','')}`,'rules');
}
const sheetViews=['market','ranks','person','tile','result','forecast'];
let path=[];
function showSheet(kind,id) {
  if(!popup.open||!sheetViews.includes(view)||kind==='result')path=[];
  if(path.length)path.at(-1).scroll=popup.scrollTop;
  if(view==='tile'&&kind==='tile')path.pop();
  path.push({kind,id,scroll:0});
  refreshSheet();
}
function refreshSheet(){
  const current=path.at(-1);
  if(!current)return;
  const {kind,id}=current;
  let body,title;
  if(kind==='forecast'){
    if(g.players[id].out)current.id=g.turn;
    title='落点预览';
    body=estates.forecast(g,current.id);
  }else if(kind==='market'){
    title='地产总览';
    body=estates.market(g);
  }else if(kind==='tile'){
    const t=tiles[id];
    title=t.name;
    const at=peopleAt(g.players,id);
    const here=at.length?`<div class="here">停在这里${at.map(p=>`<span>${face(p.id)}${esc(p.name)}</span>`).join('')}</div>`:'';
    body=(t.type==='land'?estates.detail(g,id,mine()):art(t.art,'big-art')+`<p>${t.info}</p>`)+here;
  }else if(kind==='person'){
    title=g.players[id].name+'的资产';
    body=estates.portfolio(g,id,mine());
  }else{
    const final=kind==='result';
    title=final?'本局结算':'资产排行';
    body=estates.ranks(g,final);
    if(final) body+=`<div class="actions">${net.table?btn('room','房间详情','secondary'):btn('new','新游戏','secondary')}${!net.table||net.seat===0?btn('again','再来一局','gold'):btn('close','查看棋盘','secondary')}</div>`;
    else body+='<p class="sub">按总资产排名，同分时现金多者优先。点玩家查看名下地产。</p>';
  }
  if(popup.open&&view===kind)current.scroll=popup.scrollTop;
  dialog(title,body,kind);
  if(path.length>1)popup.querySelector('.dialog-head').insertAdjacentHTML('afterbegin','<button class="return" data-action="back" aria-label="返回">'+icon('back')+'</button>');
  popup.scrollTop=current.scroll;
}
function result() {
  showSheet('result',0);
}
function newLocal(names,limit,computers,portraits) {
  const match=Game.create(names,limit,computers,portraits);
  closePopup();
  local=g=match;
  Store.set('match',local);
  render();
  tone(640,.21);
}
function choices(action,options,chosen,unit) {
  return `<div class="choices">${options.map(n=>btn(action,n+unit,n===chosen?'selected':'',n)).join('')}</div>`;
}
function openSettings(code) {
  const duel=computerSeats(g).length>0;
  form={n:g.players.length,max:g.max,names:Game.names.map((s,i)=>g.players[i]?.name??s),
    portraits:faces.map((_,i)=>playerAvatar(i)),
    computers:Game.names.map((_,i)=>i>0&&(!duel||!g.players[i]||!!g.players[i].computer)),nick:'',code};
  settings(code?'join':duel?'duel':'local');
}
function avatarButton(i,avatar) {
  return `<button type="button" class="edit-avatar" data-action="avatars" data-index="${i}"
    aria-label="更换玩家 ${i+1} 的头像，当前为${Game.avatars[avatar]}" title="更换头像">
    ${face(i,avatar)}${icon('edit')}</button>`;
}
let avatarSeat, avatarScroll;
function chooseAvatar(i) {
  avatarSeat=i;
  avatarScroll=popup.scrollTop;
  const source=net.table||form;
  const current=seatAvatar(i,source.portraits?.[i]);
  const name=source.names[i].trim()||`玩家 ${i+1}`;
  const options=Object.entries(Game.avatars).map(([id,label])=>{
    const selected=Number(id)===current;
    return `<button data-action="pick" data-index="${id}" aria-pressed="${selected}">
      ${art(id)}${label}${selected?icon('check'):''}</button>`;
  }).join('');
  dialog('选择头像',`<div class="avatar-grid">${options}</div>`,'avatars');
  popup.querySelector('.close').insertAdjacentHTML('beforebegin',`<div class="avatar-owner">${face(i,current)}<b>${esc(name)}</b></div>`);
  popup.querySelector('[aria-pressed=true]').focus();
}
function returnFromAvatars() {
  if(net.table)roomDialog();
  else settings(form.tab);
  popup.scrollTop=avatarScroll;
  popup.querySelector(`.edit-avatar[data-index="${net.table?net.seat:avatarSeat}"]`)?.focus({preventScroll:true});
}
function seats(vsComputer) {
  const names=form.names.slice(0,form.n);
  const count=names.filter((_,i)=>form.computers[i]).length;
  const title=vsComputer?`<div class="seat-label label">玩家席位<small>${names.length-count} 位真人 · ${count} 位电脑</small></div>`:'<div class="seat-label label">玩家昵称<small>点头像更换</small></div>';
  return title+`<div class="name-grid ${vsComputer?'duel':''}">${names.map((s,i)=>{
    const label=`<div class="seat-name">${avatarButton(i,form.portraits[i])}<input aria-label="玩家 ${i+1} 昵称" autocomplete="off" maxlength="8" data-name="${i}" value="${esc(s)}"></div>`;
    if(!vsComputer)return label;
    const roles=i===0?`<span class="first-seat">${icon('people')}真人 · 先手</span>`:
      `<div class="roles" role="group" aria-label="玩家 ${i+1} 身份">
        ${['真人','电脑'].map((name,n)=>`<button data-action="${n?'cpu':'human'}" data-index="${i}" aria-pressed="${form.computers[i]===!!n}">${n?icon('robot'):''}${name}</button>`).join('')}
      </div>`;
    return `<div class="seat">${label}${roles}</div>`;
  }).join('')}</div>`;
}
function settings(tab) {
  form.tab=tab;
  const localMode=tab==='local'||tab==='duel';
  const tabs=`<div class="tabs">${btn('local','同屏对战',tab==='local'?'selected':'')}${btn('duel','人机对战',tab==='duel'?'selected':'')}${btn('online','联机对战',localMode?'':'selected')}</div>`;
  const rounds=`<span class="label">对局轮数</span>${choices('rounds',Game.limits,form.max,' 轮')}`;
  let body;
  if(localMode){
    body=`<span class="label">玩家人数</span>${choices('count',[2,3,4,5,6],form.n,' 人')}
      ${seats(tab==='duel')}
      ${rounds}${local.rev&&local.phase!=='over'?'<p class="sub">开始新游戏将替换当前对局。</p>':''}
      <div class="actions">${btn('start','开始游戏','gold')}</div>`;
  } else if (net.mode==='offline'||net.mode==='guest'){
    body=`<div class="tab-body"><p>${net.mode==='guest'?'请登录共享页面后刷新，连接房间服务。':'请在游戏目录双击“启动联机.cmd”，然后从打开的局域网页面创建房间。其他玩家可用同一网络的设备加入。'}</p></div>`;
  } else {
    const create=tab==='create';
    body=`<div class="tab-body">${net.mayHost?`<div class="tabs">${btn('create','创建房间',create?'selected':'')}${btn('join','加入房间',create?'':'selected')}</div>`:''}
      <label for="nickname">我的昵称</label><input id="nickname" maxlength="8" placeholder="请输入昵称" value="${esc(form.nick)}" autocomplete="off">
      ${create?rounds:`<label for="join-code">房间码</label><input id="join-code" inputmode="numeric" placeholder="输入 6 位数字" value="${esc(form.code)}" maxlength="6" autocomplete="off">`}
      <p class="sub">${net.mode==='lan'?'请连接同一局域网，通过房主电脑上的联机地址进入。':'由页面所有者开房。其他玩家登录同一分享链接后，输入房间码加入。房主刷新后也可用原昵称和房间码重新加入。'}每个房间可容纳 2–6 人。</p>
      <div class="actions">${btn('connect',create?'创建房间':'加入房间','gold')}</div></div>`;
  }
  const scroll=view==='setup'&&popup.open?popup.scrollTop:0;
  const focus=popup.querySelector('button:focus');
  dialog('新游戏',tabs+body,'setup');
  if(focus){
    popup.scrollTop=scroll;
    const buttons=popup.querySelectorAll('button');
    const same=[...buttons].find(b=>b.dataset.action===focus.dataset.action&&b.dataset.index===focus.dataset.index);
    same?.focus({preventScroll:true});
  }
}
let inviteAddress='';
async function showInvite(code) {
  const box=$('#addresses');
  try {
    const list=await (await fetch('/api/addresses')).json();
    if (!list.length) {
      box.textContent='当前没有可用的局域网地址，请检查网络连接。';
      return;
    }
    box.innerHTML=`<img id="invite" alt="扫码加入房间">
      <div><b>同一网络下扫码加入</b>
        <select aria-label="邀请地址">${list.map((address,i)=>`<option value="${i}">${esc(address)}</option>`).join('')}</select>
        <p>若打不开，请切换地址重试。</p></div>`;
    const select=box.querySelector('select');
    if(list.includes(inviteAddress))select.value=String(list.indexOf(inviteAddress));
    const refresh=()=>{
      inviteAddress=list[Number(select.value)];
      box.querySelector('img').src='/api/invite/'+code+'/'+select.value+'.svg';
    };
    select.addEventListener('change',refresh);
    refresh();
  } catch(e) {
    box.textContent='获取局域网地址失败，请检查服务窗口。';
    console.error(e);
  }
}
function roomDialog() {
  const t=net.table, host=net.seat===0, lobby=!t.game;
  const canChange=lobby||t.game.phase==='over';
  const list=t.names.map((n,i)=>{
    const avatar=seatAvatar(i,t.portraits?.[i]);
    const portrait=lobby&&i===net.seat?avatarButton(i,avatar):face(i,avatar);
    return `<div class="mini">${portrait}<b>${esc(n)}</b>${i===net.seat?'（我）':''}<div class="push">${i===0?'房主':host&&canChange?btn('remove','移除','link',i):''}</div></div>`;
  }).join('');
  const how=net.mode==='lan'?'也可打开上方地址，点“新游戏 → 联机对战 → 加入房间”，输入房间码。':'请用页面的分享功能发送链接。好友登录后点“新游戏 → 联机对战”，输入房间码。房主需保持页面在线。';
  dialog('联机房间',`<div class="code"><strong>${t.code}</strong>${btn('copy',icon('copy')+'复制房间码')}</div>
    ${lobby&&host?`<div id="addresses"></div><p class="sub">${how}</p>`:''}
    <div class="seat-label label">成员 ${t.names.length} / 6　·　${t.max} 轮${lobby?'<small>点自己的头像更换</small>':''}</div>${list}
    ${lobby?`<p class="sub">${host?(t.names.length<2?'等待至少一位好友加入':'准备好后即可开始'):'等待房主开始游戏'}</p>`:''}
    <div class="actions">${btn('leave',host?'解散房间':'退出房间','secondary')}
    ${host&&canChange?btn('begin',lobby?'开始游戏':'再来一局','gold','',t.names.length<2):lobby?'':btn('close','返回棋盘','primary')}</div>`,'room',lobby);
  if(lobby&&host&&net.mode==='lan')showInvite(t.code);
}
function updateRoom(t) {
  if (!t.game) {
    if(view!=='avatars')roomDialog();
    return;
  }
  if(['setup','room','result','leave','avatars'].includes(view))closePopup();
  displayMatch(t.game);
}
function resetRoom(reason) {
  animationId++;
  animating=false;
  offline=false;
  g=local;
  closePopup();
  render();
  if(reason)notify(reason);
}
function status(up) {
  if(!net.table||offline===!up)return;
  offline=!up;
  if(!animating)render();
  notify(up?'已重新连接':'连接中断，正在重试');
}
async function handle(action,i) {
  switch(action){
    case 'pause':if(computerTurn())setPaused(!g.paused);return;
    case 'skip':if(computerTurn())skipComputers();return;
    case 'roll':case 'buy':case 'end':case 'upgrade':return act(action,i);
    case 'close':return view==='avatars'?returnFromAvatars():closePopup();
    case 'avatars':return chooseAvatar(i);
    case 'pick':
      if(net.table)await net.send({type:'avatar',avatar:i});
      else form.portraits[avatarSeat]=i;
      if(view==='avatars')returnFromAvatars();
      return;
    case 'forecast':return showSheet('forecast',net.table&&!g.players[net.seat].out?net.seat:g.turn);
    case 'from':
      path.at(-1).id=i;
      refreshSheet();
      popup.querySelector('[data-action=from][aria-pressed=true]').focus({preventScroll:true});
      return;
    case 'market':case 'ranks':case 'tile':case 'person':return showSheet(action,i);
    case 'back':path.pop();return refreshSheet();
    case 'highlight':return showOnBoard(i);
    case 'locate':if(popup.open)closePopup();return locate(i);
    case 'log':return dialog('对局记录',historyMarkup(true),'log');
    case 'rules':return rules();
    case 'result':return result();
    case 'speed':
      speed=speed===1?2:1;
      Store.set('speed',speed);
      updateSpeed();
      scheduleComputer();
      notify(speed===2?'已开启两倍速动画':'已恢复正常动画速度');
      return;
    case 'sound':
      sound=!sound;Store.set('sound',sound);updateSound();tone(700,.21);return;
    case 'new':
      if(net.table)return roomDialog();
      await net.ready;
      return openSettings('');
    case 'human':case 'cpu':
      form.computers[i]=action==='cpu';
      return settings('duel');
    case 'count':form.n=i;return settings(form.tab);
    case 'rounds':form.max=i;return settings(form.tab);
    case 'online':return settings(net.mayHost?'create':'join');
    case 'local':case 'duel':case 'join':case 'create':return settings(action);
    case 'start':{
      const ids=form.tab==='duel'?form.computers.slice(0,form.n).flatMap((cpu,id)=>cpu?[id]:[]):[];
      if(form.tab==='duel'&&!ids.length)throw new Error('请选择至少一位电脑对手，或切换至同屏对战');
      return newLocal(form.names.slice(0,form.n),form.max,ids,form.portraits);
    }
    case 'connect':
      if(!form.nick.trim())throw new Error('请输入昵称');
      return net.enter({type:form.tab,name:form.nick,max:form.max,code:form.code.trim()});
    case 'room':return roomDialog();
    case 'remove':return net.send({type:'remove',index:i});
    case 'again':if(!net.table)return newLocal(g.players.map(p=>p.name),g.max,computerSeats(g),g.players.map(p=>playerAvatar(p.id)));
    // 联机重开时保留房间和座位。
    case 'begin':return net.send({type:'start'});
    case 'copy':
      try { await navigator.clipboard.writeText(net.table.code);notify('已复制房间码'); }
      catch { notify('请长按或选中房间码复制'); }
      return;
    case 'leave':{
      const host=net.seat===0;
      const mid=net.table.game&&g.phase!=='over';
      const label=host?'解散房间':'退出房间';
      return dialog(label,`<p>${host?'所有玩家将离开房间，联机对局会结束。':mid?'退出后轮到你时对局将暂停。用原昵称和房间码在此标签页重新加入可继续。':'确认离开并返回同屏模式？'}</p><div class="actions">${btn('room','取消','secondary')}${btn('confirmLeave',label,'danger')}</div>`,'leave',true);
    }
    case 'confirmLeave':return net.exit();
  }
}
function enableAudio(action) {
  if (window.AudioContext && (sound||action==='sound')) {
    audio ||= new AudioContext();
    if(audio.state==='suspended')audio.resume().catch(e=>console.warn('音频不可用',e));
  }
}
async function dispatch(action,i) {
  if(busy||hold)return;
  if(animating&&!['sound','speed','close','back'].includes(action)){
    if(!computerTurn())return;
    // 骰点和落地结算已写入存档，停止播放即可查看或暂停。
    animationId++;
    animating=false;
    render();
  }
  enableAudio(action);
  busy=true;
  try{await handle(action,i);}
  catch (e){if(action==='roll'){power=0;renderStage();}notify(e.message==='Failed to fetch'?'无法连接房间，请检查网络':e.message);}
  finally{busy=false;}
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button[data-action]');
  if(el&&!el.disabled)dispatch(el.dataset.action,Number(el.dataset.index));
});
popup.addEventListener('input',e=>{
  if(e.target.dataset.name!=null)form.names[Number(e.target.dataset.name)]=e.target.value;
  if(e.target.id==='nickname')form.nick=e.target.value;
  if(e.target.id==='join-code')form.code=e.target.value;
});
popup.addEventListener('cancel',e=>{
  if(view==='avatars'){
    e.preventDefault();
    if(!busy)returnFromAvatars();
    return;
  }
  if(busy||view==='leave'||(net.table&&!net.table.game))e.preventDefault();
  else view='';
});
popup.addEventListener('click',e=>{
  if(e.target!==popup||!popup.querySelector('.close')||busy)return;
  const rect=popup.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dispatch('close');
});
document.addEventListener('keydown',e=>{
  if(e.code!=='Space'||popup.open||e.repeat||e.target.closest('button,input,select'))return;
  e.preventDefault();
  if(mine()&&g.phase==='roll')dispatch('roll');
});
sky();
document.querySelectorAll('[data-icon]').forEach(s=>s.innerHTML=icon(s.dataset.icon));
updateSound();
updateSpeed();
render();
net.resume().then(saved=>{
  if(saved && !net.table && !local.rev && !view && !animating){
    g=local=saved;
    render();
  }
  const invite=new URLSearchParams(location.search).get('join');
  if(net.mode==='lan'&&!net.table&&/^\d{6}$/.test(invite)){
    window.history.replaceState(null,'',location.pathname);
    openSettings(invite);
  }
}).catch(e=>notify('读取存档失败，'+e.message)).finally(()=>{
  ready=true;
  scheduleComputer();
});

