'use strict';

const Game = (() => {
  const names = ['小狐狸', '小哈奇', '小粉兔', '小棕熊', '小团子', '小橘猫'];
  const colors = ['#ff8055', '#55abff', '#ff84b4', '#52d6ad', '#b397ff', '#ffc046'];
  const faces = [20, 21, 22, 23, 24, 26];
  const avatars = {
    20:'狐狸', 21:'哈士奇', 22:'粉兔', 23:'棕熊', 24:'熊猫', 26:'橘猫',
    29:'狮子', 30:'青蛙', 31:'企鹅', 32:'考拉', 33:'小猪', 34:'小鸡', 35:'大象', 36:'猴子',
    37:'老虎', 38:'海豹', 39:'小龙', 40:'小鹿', 41:'奶牛', 42:'章鱼', 43:'金毛犬', 44:'小熊猫',
  };
  const validAvatar = id => Number.isInteger(id) && Object.hasOwn(avatars,id);
  const groups = ['#fb7975', '#ffad4e', '#3dc99e', '#54b7ff', '#a98bff', '#ff88bb'];
  const cash = 12000;
  const salary = 2000;
  const limits = [10, 20, 30];
  const land = (name, art, cost, group) => ({name, art, cost, group, type: 'land'});
  const special = (name, art, type, info) => ({name, art, type, info});
  const cards = {
    chance:[
      ['烟花节分红',10,1200], ['海上救援奖励',12,900], ['修缮码头',12,-800],
      ['缴纳观光税',5,-600], ['灯会大奖',13,1500], ['台风抢修',0,-1000],
      ['帆船赛夺冠',27,1600], ['海景照获奖',9,800], ['民宿满房',7,1400],
      ['风车售电收入',2,700], ['夜市摊位热卖',1,1100], ['电影借景费',14,1300],
      ['渔船满载而归',12,1000], ['灯塔值班津贴',8,600], ['错过末班车',18,-500],
      ['清理海滩',9,-400], ['更换钟楼齿轮',5,-900], ['温室玻璃破损',4,-700],
      ['游艇搁浅',12,-1100], ['支付展位费',11,-500], ['补缴停车费',3,-300],
      ['海湾寻宝赛',17,({steps})=>steps*150,'每点奖励 150'],
      ['快车补票',18,({steps})=>-steps*100,'每点补票 100'],
      ['街区维护费',0,({lots})=>-400-100*Math.min(lots,6),'400 加每处地产 100，上限 1,000'],
    ],
    gift:[
      ['贝壳纪念章',9,500], ['甜心坊礼券',1,600], ['椰子冰饮券',19,700],
      ['灯塔明信片',8,800], ['风车音乐盒',2,900], ['海豚纪念币',28,1000],
      ['樱花季礼包',13,1100], ['摩天轮套票',10,1200], ['度假岛双人券',9,1300],
      ['邮轮贵宾票',12,1400], ['沉船宝箱',17,1500], ['温室花篮',4,750],
      ['城堡晚宴邀请',14,1250], ['海景房体验券',7,1000],
      ['幸运双骰',25,({steps})=>300+steps*100,'基础 300，每点加 100'],
      ['双数惊喜',16,({steps})=>steps%2===0?1500:500,'偶数点送 1,500，奇数点送 500'],
      ['街坊谢礼',0,({lots})=>500+200*Math.min(lots,5),'500 加每处地产 200，上限 1,500'],
      ['旅途补给箱',18,({steps})=>1700-steps*100,'起始 1,700，每点减 100'],
    ],
  };
  const chance = i => special('机会 ' + i, 15, 'chance', '从 '+cards.chance.length+' 种机会中抽取一张，可能获奖或付款。全场抽完一轮才会重复。');
  const gift = i => special('礼物 ' + i, 16, 'gift', '从 '+cards.gift.length+' 种礼物中抽取一份，获得 500 至 1,500 金币。全场抽完一轮才会重复。');
  const train = special('星湾车站', 18, 'train', '免费搭乘快车，前进到另一座车站。途经起点照常领取奖金。');
  const tiles = [
    special('起点', 27, 'start', '每次经过或停在起点，领取 2,000 金币。'),
    land('枫叶街', 0, 800, 0), land('甜心坊', 1, 1000, 0), chance(1),
    land('风车镇', 2, 1200, 0), land('蓝顶湾', 3, 1200, 1), gift(1), land('花语庭', 4, 1400, 1), train,
    land('钟楼街', 5, 1600, 1), land('月牙湾', 6, 1600, 2), chance(2),
    land('紫藤庄', 7, 1800, 2), land('灯塔岬', 8, 2000, 2),
    special('度假岛', 19, 'vacation', '享受海岛假期，领取 800 金币度假补贴。'),
    land('椰林滩', 9, 2000, 3), land('摩天轮', 10, 2200, 3), gift(2), land('观海塔', 11, 2400, 3),
    land('邮轮港', 12, 2400, 4), chance(3), land('樱花阁', 13, 2600, 4),
    special('宝藏湾', 17, 'treasure', '打开海湾宝箱，领取 1,800 金币。'),
    land('星光堡', 14, 2800, 4), land('蓝山庄', 3, 2800, 5), {...train, name:'海风车站'},
    land('天空城', 11, 3000, 5), land('云顶宫', 14, 3200, 5),
  ];
  const money = n => n.toLocaleString('en-US');
  const random = n => Math.floor(Math.random() * n);
  const requireRule = (test, msg) => { if (!test) throw new Error(msg); };
  function clean(name) {
    requireRule(typeof name === 'string', '请填写玩家昵称');
    const result = name.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim();
    requireRule(result && result.length <= 8, '昵称需为 1 至 8 个字符');
    return result;
  }
  function log(g, who, text, type = 'normal') {
    const item={who,text,type,round:g.round};
    if(type==='rent')item.transfer=g.move.transfer;
    g.history.unshift(item);
    g.history.length = Math.min(100, g.history.length);
  }
  function create(labels, max, computers = [], portraits = faces) {
    requireRule(labels.length >= 2 && labels.length <= 6 && limits.includes(max), '请检查人数和轮数');
    const players = labels.map((name, id) => {
      const avatar = portraits[id];
      requireRule(validAvatar(avatar), '请选择有效头像');
      return {id, name:clean(name), avatar, pos:0, cash, out:false};
    });
    requireRule(new Set(players.map(p => p.name)).size === players.length, '请为玩家设置不同的昵称');
    for (const id of computers) {
      requireRule(Number.isInteger(id) && id>0 && id<players.length, '请检查电脑席位');
      players[id].computer = true;
    }
    const g = {
      max, players, turn:0, round:1, dice:null, phase:'roll', history:[], rev:0,
      lots:tiles.map(() => null), upgraded:false, notice:null, move:null,
    };
    log(g, null, '每位玩家获得 ' + money(cash) + ' 初始金币', 'gold');
    log(g, null, '游戏开始，共 ' + players.length + ' 位玩家参与', 'flag');
    return g;
  }
  const owned = (g, id) => g.lots.flatMap((o, i) => o?.id === id ? [i] : []);
  const value = (g, i) => tiles[i].cost * (1 + (g.lots[i].level - 1) / 2);
  const wealth = (g, p) => p.cash + owned(g, p.id).reduce((sum, i) => sum + value(g, i), 0);
  const district = group => tiles.flatMap((t,i)=>t.type==='land'&&t.group===group?[i]:[]);
  function standings(g) {
    const rows=g.players.map(p=>({p,total:wealth(g,p)}));
    const compare=(a,b)=>Number(a.p.out)-Number(b.p.out)||b.total-a.total||b.p.cash-a.p.cash;
    rows.sort(compare);
    rows.forEach((row,i)=>{
      row.place=i && !compare(row,rows[i-1])?rows[i-1].place:i+1;
    });
    return rows;
  }
  const ranking = g => standings(g).map(row=>row.p);
  function completesSet(g, i, id) {
    return tiles.every((t,j) => i === j || t.group !== tiles[i].group || g.lots[j]?.id === id);
  }
  function fullSet(g, i) {
    return !!g.lots[i] && completesSet(g,i,g.lots[i].id);
  }
  function rent(g, i, level) {
    return Math.round(tiles[i].cost * [0, .4, .75, 1.2][level] * (fullSet(g,i) ? 1.5 : 1));
  }
  function investment(g,i,id) {
    const lot=g.lots[i], t=tiles[i];
    if(!t?.cost || (lot && (lot.id!==id || lot.level>=3)))return null;
    const p=g.players[id], level=lot?.level||0;
    const cost=level?t.cost/2:t.cost;
    const before=level?rent(g,i,level):0;
    const completes=!level && completesSet(g,i,id);
    const after=rent(g,i,level+1)*(completes?1.5:1);
    const canAct=g.turn===id && !p.out && (
      (g.phase==='offer' && p.pos===i && (!lot || !g.upgraded)) ||
      (g.phase==='roll' && !!lot && !g.upgraded)
    );
    return {index:i,level,cost,before,after,gain:after-before,completes,canAct,balance:p.cash-cost};
  }
  function upgrades(g,id) {
    return owned(g,id).map(i=>investment(g,i,id)).filter(Boolean)
      .sort((a,b)=>Number(a.balance<0)-Number(b.balance<0)||b.gain-a.gain||a.cost-b.cost);
  }
  function route(from,steps) {
    const index=(from+steps)%tiles.length;
    const destination=tiles[index].type==='train'
      ?tiles.findIndex((t,i)=>t.type==='train'&&i!==index):index;
    const bonus=index<from||destination<index?salary:0;
    return {index,destination,bonus};
  }
  function landings(g,id) {
    const from=g.players[id].pos;
    return Array.from({length:11},(_,n)=>{
      const steps=n+2;
      const {index,destination,bonus}=route(from,steps);
      const lot=g.lots[index];
      const fee=lot&&lot.id!==id?rent(g,index,lot.level):0;
      return {steps,ways:6-Math.abs(7-steps),index,destination,bonus,fee,required:Math.max(0,fee-bonus)};
    });
  }
  function computerAction(g) {
    const p=g.players[g.turn],rev=g.rev;
    requireRule(g.phase!=='over' && p.computer && !p.out, '当前不是电脑回合');
    const pass={type:g.phase==='roll'?'roll':'end',rev};
    if (g.phase==='end'||(g.phase==='roll'&&g.upgraded)) return pass;
    const last=g.round===g.max;
    const opponents=g.players.filter(other=>!other.out&&other!==p&&(!last||other.id>p.id));
    if (!opponents.length) return pass;

    // 只用公开的地块和位置估算下一掷。预留可能支付的租金，升级前也留出买地资金。
    const ahead=landings(g,p.id);
    const reserve=Math.max(salary/2,...ahead.map(s=>s.required));
    if (g.phase==='offer') {
      const q=investment(g,p.pos,p.id);
      if (!q?.canAct||q.balance<0||(!last&&q.balance<reserve&&!q.completes)) return pass;
      return {type:q.level?'upgrade':'buy',index:p.pos,rev};
    }
    const budget=Math.max(reserve,...ahead.map(s=>!g.lots[s.index]&&tiles[s.index].cost
      ?tiles[s.index].cost-s.bonus:0));
    const choices=upgrades(g,p.id).filter(q=>q.canAct&&q.balance>=budget);
    if (!choices.length) return pass;
    const traffic=tiles.map(()=>0);
    for (const other of opponents) {
      for (const s of landings(g,other.id)) traffic[s.index]+=s.ways;
    }
    let best=pass,score=0;
    for (const q of choices) {
      const gain=q.gain*(traffic[q.index]+(last?0:1));
      if (gain<=score) continue;
      best={type:'upgrade',index:q.index,rev};
      score=gain;
    }
    return best;
  }
  function pay(g, p, amount, receiver) {
    // 缺钱时先出售低价地产，只转出实际能付的金额。
    const list = owned(g,p.id).sort((a,b) => value(g,a) - value(g,b));
    for (const i of list) {
      if (p.cash >= amount) break;
      const refund = Math.round(value(g,i) * .7);
      p.cash += refund;
      (g.move.sales??=[]).push({index:i,refund});
      g.lots[i] = null;
      log(g, p.id, '自动出售' + tiles[i].name + '，收回 ' + money(refund));
    }
    const paid = Math.min(p.cash, amount);
    p.cash -= paid;
    if (receiver) receiver.cash += paid;
    if (paid < amount) {
      p.out = true;
      log(g, p.id, '资金耗尽，破产出局');
    }
    return paid;
  }
  function finish(g) {
    g.phase = 'over';
    log(g, null, '游戏结束，已按总资产结算', 'flag');
  }
  function drawCard(g,p,type) {
    const deck=cards[type];
    g.drawn??={};
    const drawn=g.drawn[type]??=[];
    const last=drawn.at(-1);
    if(drawn.length===deck.length)drawn.length=0;
    const choices=deck.map((_,i)=>i).filter(i=>i!==last&&!drawn.includes(i));
    const index=choices[random(choices.length)];
    drawn.push(index);
    const [title,art,amount,rule]=deck[index];
    const delta=typeof amount==='number'?amount:amount({steps:g.move.steps,lots:owned(g,p.id).length});
    return {title,art,delta,rule};
  }
  function roll(g,p) {
    const dice = [random(6)+1, random(6)+1];
    g.dice = dice;
    const from = p.pos;
    const steps = dice[0]+dice[1];
    const {index:i,destination,bonus}=route(from,steps);
    p.pos=destination;
    if (bonus) {
      p.cash+=bonus;
      log(g,p.id,'经过起点，领取 '+money(bonus),'gold');
    }
    const t = tiles[i], lot = g.lots[i];
    g.move = {from, steps, to:i, player:p.id, rev:g.rev+1};
    log(g, p.id, '掷出 ' + steps + ' 点，到达' + t.name, 'dice');
    g.phase = 'end';
    const tell = (title, text) => {g.notice = {title, text, art:t.art};};
    if (t.type === 'land') {
      if (!lot || (lot.id === p.id && lot.level < 3 && !g.upgraded)) {
        g.phase = 'offer';
        tell(t.name, lot ? '可以升级自己的地产' : '可以购买这块地产');
        return;
      }
      if (lot.id === p.id) {
        tell(t.name, '回到自己的地产，无需付租');
        return;
      }
      const owner = g.players[lot.id];
      const paid = pay(g,p,rent(g,i,lot.level),owner);
      g.move.transfer={to:owner.id,amount:paid};
      const msg = '向' + owner.name + '支付租金 ' + money(paid);
      tell(t.name, msg);
      log(g,p.id,msg,'rent');
    } else if (t.type === 'train') {
      const msg = '搭乘快车前往' + tiles[destination].name;
      log(g,p.id,msg);
      tell(t.name,msg + (bonus ? '，途经起点 +'+money(bonus) : ''));
    } else if (t.type === 'start') {
      tell('回到起点','领取 ' + money(salary) + ' 金币');
    } else {
      const {title,art,delta,rule} = cards[t.type] ? drawCard(g,p,t.type)
        : {title:t.name,art:t.art,delta:t.type==='vacation'?800:1800};
      const amount = delta<0 ? pay(g,p,-delta,null) : delta;
      if(delta>0)p.cash+=delta;
      const msg = (delta<0?'支付 ':'获得 ') + money(amount) + ' 金币';
      g.notice={title,art,text:msg};
      if(rule)g.notice.rule=rule;
      log(g,p.id,title + '，' + msg, 'gold');
    }
    if (p.out) {
      g.notice.text += '，已破产出局';
      if (g.players.filter(v=>!v.out).length === 1) finish(g);
      else next(g);
    }
  }
  function next(g) {
    do {
      g.turn = (g.turn + 1) % g.players.length;
      if (!g.turn) {
        if (g.round >= g.max) return finish(g);
        g.round++;
      }
    } while (g.players[g.turn].out);
    g.phase = 'roll';
    g.notice = null;
    g.upgraded = false;
  }
  function act(g, id, cmd) {
    requireRule(g.phase !== 'over' && g.turn === id, '请等待自己的回合');
    requireRule(g.rev === cmd.rev, '对局已更新，请重新操作');
    const p = g.players[id], i = p.pos, t = tiles[i];
    switch(cmd.type) {
      case 'roll':
        requireRule(g.phase === 'roll','本回合已经掷过骰子');
        roll(g,p);
        break;
      case 'buy':
        requireRule(g.phase === 'offer' && !g.lots[i], '当前无法购买');
        requireRule(p.cash >= t.cost, '现金不足');
        p.cash -= t.cost;
        g.lots[i] = {id, level:1};
        log(g,id,'购买' + t.name + '，花费 ' + money(t.cost));
        if (fullSet(g,i)) log(g,id,'集齐同色地产，该组租金提高 50%');
        next(g);
        break;
      case 'upgrade': {
        const j = cmd.index;
        const quote = Number.isInteger(j) && investment(g,j,id);
        requireRule(quote?.level && quote.canAct, '当前无法升级');
        requireRule(quote.balance >= 0, '现金不足');
        p.cash = quote.balance;
        const lot = g.lots[j];
        lot.level++;
        g.upgraded = true;
        log(g,id,'将' + tiles[j].name + '升至 ' + lot.level + ' 级，花费 ' + money(quote.cost));
        if (g.phase === 'offer') next(g);
        break;
      }
      case 'end':
        requireRule(['offer','end'].includes(g.phase),'请先掷骰子');
        if (g.phase === 'offer') log(g,id,(g.lots[i]?'放弃升级':'放弃购买') + t.name);
        next(g);
        break;
      default: throw new Error('未知操作');
    }
    g.rev++;
  }
  function makeTable(code,key,name,max) {
    requireRule(limits.includes(max), '请检查轮数');
    return {code, keys:[key], names:[clean(name)], portraits:[faces[0]], max, rev:0, game:null};
  }
  function publicTable(t) {
    const {code,names,max,rev,game} = t;
    return {code,names,portraits:t.portraits ?? faces.slice(0,names.length),max,rev,game};
  }
  function command(t,key,c) {
    const id = t.keys.indexOf(key);
    t.portraits ??= faces.slice(0,t.names.length);
    if (c.type === 'join') {
      if (id !== -1) return id;
      requireRule(!t.game && t.keys.length < 6, '对局已开始或房间已满');
      const name = clean(c.name);
      requireRule(!t.names.includes(name), '昵称重复，请换一个昵称');
      t.keys.push(key);
      t.portraits.push(faces[t.names.length]);
      t.names.push(name);
      t.rev++;
      return t.keys.length - 1;
    }
    requireRule(id >= 0, '请重新加入房间');
    requireRule(t.rev === c.version, '房间已更新，请重试');
    if (c.type === 'avatar') {
      requireRule(!t.game, '请在开局前选择头像');
      requireRule(validAvatar(c.avatar), '请选择有效头像');
      t.portraits[id] = c.avatar;
    } else if (c.type === 'start') {
      requireRule(id === 0 && (!t.game || t.game.phase === 'over'), '需要房主开局');
      t.game = create(t.names,t.max,[],t.portraits);
    } else if (c.type === 'leave' || c.type === 'remove') {
      const i = c.type === 'leave' ? id : c.index;
      requireRule((!t.game || t.game.phase === 'over') && (c.type === 'leave' || id === 0) &&
        Number.isInteger(i) && i > 0 && i < t.keys.length, '对局中无法移除玩家');
      t.keys.splice(i,1);
      t.names.splice(i,1);
      t.portraits.splice(i,1);
      t.game = null;
    } else {
      requireRule(t.game, '请等待房主开局');
      act(t.game,id,c);
    }
    t.rev++;
    return id;
  }
  return {names, colors, faces, avatars, validAvatar, groups, cash, salary, limits, tiles, money, create, act, owned, value,
    wealth, ranking, standings, district, fullSet, completesSet, rent, investment, upgrades, landings, computerAction,
    makeTable, publicTable, command};
})();
if (typeof module !== 'undefined') module.exports = Game;

