'use strict';

function estateViews({icon,face,art,coin,btn,esc,funds}) {
  const {money,tiles,colors,groups}=Game;
  const districts=groups.map((_,index)=>Game.district(index));
  const percent=ways=>Number((ways*100/36).toFixed(1))+'%';
  const shortage=(list,balance)=>list.reduce((sum,s)=>sum+(s.required>balance?s.ways:0),0);

  function investmentWarning(game,q) {
    if(q.balance<0||game.round===game.max&&game.phase==='offer')return '';
    const ways=shortage(Game.landings(game,game.turn),q.balance);
    if(!ways)return '';
    return `<span class="cash-warning">${icon('warning')}下次掷骰有 ${percent(ways)} 概率需卖地付租</span>`;
  }

  function forecast(game,id) {
    const p=game.players[id];
    const list=Game.landings(game,id);
    const risk=list.reduce((sum,s)=>sum+(s.fee?s.ways:0),0);
    const short=shortage(list,p.cash);
    const max=Math.max(...list.map(s=>s.fee));
    const flag=icon('flag');
    const seats=game.players.filter(v=>!v.out).map(v=>
      `<button data-action="from" data-index="${v.id}" aria-label="从${esc(v.name)}的位置出发" aria-pressed="${v.id===id}">${face(v.id)}</button>`).join('');
    const rows=list.map(({steps,ways,index,destination,bonus,fee,required})=>{
      const t=tiles[index];
      let effect;
      if(t.type==='land'){
        effect=fee?'付租 '+money(fee):game.lots[index]?'自有地产':'售价 '+money(t.cost);
      }else if(t.type==='train')effect='转至'+tiles[destination].name;
      else effect={chance:'随机奖罚',gift:'+500～1,500',start:'起点奖励',vacation:'+800',treasure:'+1,800'}[t.type];
      const warning=required>p.cash?`<span role="img" aria-label="现金不足">${icon('warning')}</span>`:'';
      return btn('tile',`<b>${steps}</b><span class="landing-name">${art(t.art)}${t.name}${bonus?flag:''}</span>
        <span class="outcome">${warning}${effect}</span><span class="odds">${percent(ways)}<i style="width:${ways/6*100}%"></i></span>${icon('next')}`,
        'forecast-row'+(fee?' payable':''),index);
    }).join('');
    return `<div class="origins">${seats}</div>
      <div class="departure"><strong>${esc(p.name)}</strong>${icon('pin')}${tiles[p.pos].name}出发</div>
      <div class="risk-summary"><span>付租概率 <b>${percent(risk)}</b></span><span>最高租金 <b>${money(max)}</b></span></div>
      ${short?`<span class="cash-warning">${icon('warning')}有 ${percent(short)} 概率现金不足以付租</span>`:''}
      <div class="forecast-head"><span>点数</span><span>落点</span><span>预计结果</span><span>概率</span></div>
      ${rows}
      <p class="forecast-note">${list.some(s=>s.bonus)?flag+' 过起点 +'+money(Game.salary)+'　':''}点头像换人，点地块看详情。</p>`;
  }

  function mapBlock(game,group,current) {
    const list=districts[group];
    const full=Game.fullSet(game,list[0]);
    return `<div class="district ${full?'complete':''}" style="--group:${groups[group]}">
      ${list.map(i=>{
        const lot=game.lots[i];
        const t=tiles[i];
        const price=lot?Game.rent(game,i,lot.level):t.cost;
        const label=lot?`<span class="deed-owner" style="--owner:${colors[lot.id]}"><b>${esc(game.players[lot.id].name)}</b> ${lot.level}级</span>`:'<span class="for-sale">待售</span>';
        return btn('tile',`<span class="estate-title">${art(t.art)}<b>${t.name}</b></span>
          ${label}<small>${lot?'租金':'售价'} ${money(price)}</small>`,
          'deed'+(i===current?' picked':''),i);
      }).join('')}
      ${full?'<span class="district-bonus">全组租金 +50%</span>':''}
    </div>`;
  }

  function market(game) {
    const lots=game.lots.filter(Boolean);
    const count=districts.filter(list=>Game.fullSet(game,list[0])).length;
    return `<div class="market-meta"><span>已售 <b>${lots.length} / ${districts.flat().length}</b></span>
      <span>已集齐 <b>${count} / ${districts.length} 组</b></span></div>
      <div class="districts">${districts.map((_,group)=>mapBlock(game,group,null)).join('')}</div>
      <p class="sub">每行是一组。集齐同色的三块地，该组租金提高 50%。点地块查看详情。</p>`;
  }

  function rankSummary(game) {
    const rows=Game.standings(game);
    const first=rows[0], winners=rows.filter(row=>row.place===1);
    const gap=first.total-rows[1].total;
    const headline=winners.map(row=>row.p.name).join('、')+(winners.length===1?'':'并列');
    return {rows,first,winners,gap,headline};
  }

  function ranks(game,final) {
    const {rows,first,winners,gap,headline}=rankSummary(game);
    const allTied=winners.length===game.players.length;
    const title=allTied?'全员并列第一':esc(headline)+(final?'获胜':'领先');
    const subtitle=winners.length>1?'总资产和现金相同':rows[1].p.out?'其余玩家已破产':gap>0?'领先第二名 '+money(gap)+' 金币':'总资产相同，现金更多';
    return `<div class="leaders ${final?'finished':''}">
      <div class="podium">${allTied?icon('cup'):winners.map(({p})=>face(p.id)).join('')}</div>
      <div><h3>${title}</h3><p>第 ${game.round} 轮　${subtitle}</p></div>
    </div>
    <div class="rank-key"><span>总资产</span><span>现金</span><span>地产价值</span></div>
    <div class="ranking">${rows.map(({p,total,place})=>{
      const max=Math.max(1,first.total),cash=p.cash*100/max,estate=(total-p.cash)*100/max;
      return btn('person',`<strong class="place">${place}</strong>${face(p.id)}
        <span class="rank-content"><span class="rank-head"><b>${esc(p.name)}</b>${funds(total)}</span>
        <span class="worth-bar"><i style="width:${cash}%"></i><i style="width:${estate}%"></i></span>
        <span class="rank-values">${p.out?'破产出局':`现金 ${money(p.cash)}　地产 ${money(total-p.cash)}`}</span>
        </span>${icon('next')}`,'rank-row'+(p.out?' out':'')+(place===1?' leading':''),p.id);
    }).join('')}</div>`;
  }

  function portfolio(game,id,mayAct) {
    const p=game.players[id],total=Game.wealth(game,p),list=Game.owned(game,id);
    const quotes=Game.upgrades(game,id);
    const order=quotes.map(q=>q.index).concat(list.filter(i=>game.lots[i].level===3));
    const can=mayAct&&game.turn===id&&game.phase==='roll'&&!game.upgraded;
    const explanation=!list.length?'':!quotes.length?'所有地产都已满级。':game.turn===id&&game.upgraded?
      '本回合已经升级过地产。':can?'每回合可升级一处。可负担的地产按每次多收的租金排序。':'点地块查看租金、升级费用和同组情况。';
    const location=p.out?'已出局':btn('locate',icon('pin')+tiles[p.pos].name+icon('next'),'loc-link',id);
    return `<div class="balance-book">
      <div>${face(id)}<div><small>总资产</small>${funds(total)}</div><div class="push">${location}</div></div>
      <div class="split-sum"><span>现金 <b>${money(p.cash)}</b></span><span>地产价值 <b>${money(total-p.cash)}</b></span></div>
    </div>
    <div class="book-head">持有地产（${list.length}）${list.length?btn('highlight',icon('blocks')+'在棋盘上查看','link',id):''}</div>
    ${list.length?`<p class="book-tip">${explanation}</p>`:'<p>暂无地产。停在待售地块时可以购买。</p>'}
    <div class="holdings">${order.map(i=>{
      const t=tiles[i],lot=game.lots[i];
      const quote=Game.investment(game,i,id);
      const preview=quote?`<span class="yield ${quote.balance<0?'short':''}"><b>租金 +${money(quote.gain)}</b><small>${quote.balance<0?'还差 '+money(-quote.balance):'升级 '+money(quote.cost)}</small></span>`:'<span class="yield">已满级</span>';
      return btn('tile',`<span class="swatch" style="--group:${groups[t.group]}"></span>${art(t.art)}
        <span class="holding-title"><b>${t.name} · ${lot.level} 级</b><small>租金 ${money(Game.rent(game,i,lot.level))}</small></span>
        ${preview}${icon('next')}`,'holding',i);
    }).join('')}</div>`;
  }

  function detail(game,i,mayAct) {
    const lot=game.lots[i],t=tiles[i],p=game.players[game.turn];
    const quote=Game.investment(game,i,p.id);
    const showAction=mayAct&&quote?.canAct;
    const holder=lot?game.players[lot.id]:null;
    const status=holder?`<div>${face(holder.id)}<b>${esc(holder.name)}</b> · ${lot.level} 级</div>`:'<div>待售地产</div>';
    const bonus=Game.fullSet(game,i);
    const own=holder?.id===p.id&&mayAct;
    const levels=[1,2,3].map(n=>`<div class="${lot?.level===n?'current-rent':''}"><small>${n} 级${lot?.level===n?' · 当前':''}</small><b>${money(Game.rent(game,i,n)*(quote?.completes?1.5:1))}</b></div>`).join('');
    let action='';
    if(showAction){
      const cost=quote.cost, buying=!lot;
      const summary=quote.balance<0?'现金还差 '+money(-quote.balance):`${buying?'购买':'升级'}后余额 ${money(quote.balance)}　${buying?'租金 ':'每次多收 '}${money(quote.gain)}`;
      action=`<div class="deal-check"><p>${summary}${investmentWarning(game,quote)}</p>${btn(buying?'buy':'upgrade',(buying?'购买 ':'升级至 '+(lot.level+1)+' 级 ')+coin+money(cost),'gold',i,quote.balance<0)}</div>`;
    } else if(own && game.upgraded && lot.level<3) action='<p class="sub">本回合已经升级过地产。</p>';
    return `<div class="deed-detail" style="--group:${groups[t.group]}">
      ${art(t.art)}<div>${status}<small>${lot?'地产价值':'售价'}</small>${funds(lot?Game.value(game,i):t.cost)}</div>
    </div>
    <div class="book-head">${quote?.completes?'购入后各级租金':'各级租金'}<small>${lot?.level===3?'已满级':'每次升级 '+money(t.cost/2)}</small></div>
    <div class="level-table">${levels}</div>
    <div class="book-head">同色地产<small>${bonus?'整组租金已提高 50%':quote?.completes?'买下即可集齐，租金 +50%':'集齐后租金 +50%'}</small></div>
    ${mapBlock(game,t.group,i)}${action}`;
  }

  function decision(game) {
    const p=game.players[game.turn],i=p.pos;
    const q=Game.investment(game,i,p.id);
    const buying=!q.level;
    const same=districts[tiles[i].group];
    const owned=same.filter(j=>game.lots[j]?.id===p.id).length;
    const rentLabel=buying?'购入后租金':'升级后租金';
    const info=`<div class="deal-numbers"><span>${rentLabel}<b>${coin}${money(q.after)}</b></span>
      <span class="${q.balance<0?'deficit':''}">${q.balance<0?'现金还差':'剩余现金'}<b>${coin}${money(Math.abs(q.balance))}</b></span></div>
      <div class="deal-note">${buying?`<span class="set-dots" style="--group:${groups[tiles[i].group]}">${same.map(j=>`<i class="${j===i?'pending':game.lots[j]?.id===p.id?'filled':''}"></i>`).join('')}</span>
        ${q.completes?'购入后集齐，整组租金 +50%':'同色已持有 '+owned+' / 3'}`:'每次收租多得 '+money(q.gain)+' 金币'}</div>${investmentWarning(game,q)}`;
    const actions=btn('end','跳过','secondary')+btn(buying?'buy':'upgrade',(buying?'购买 ':'升级 ')+money(q.cost),'gold',i,q.balance<0);
    return {info,actions};
  }
  return {market,ranks,rankSummary,portfolio,detail,decision,forecast};
}

