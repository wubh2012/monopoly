'use strict';

const Store = {
  personal:null,
  queue:Promise.resolve(),
  async bind(db,user) {
    const uid = await user?.id();
    if (!uid || !db || !await user.can('data.write')) return;
    this.personal = db.doc('data/users/'+uid+'/starbay');
    const snap = await this.personal.get();
    return snap.data();
  },
  get(key) {
    if (window.claude?.use) return null;
    try { return JSON.parse(sessionStorage.getItem('bay-v1-' + key)); }
    catch (err) { console.warn('存档读取失败',err); return null; }
  },
  set(key,value) {
    if (window.claude?.use) {
      if (this.personal && key === 'match') {
        const doc = this.personal;
        this.queue = this.queue.then(()=>doc.set(value)).catch(err=>{
          console.error(err);
          notify('存档暂时无法同步，请保持页面打开');
        });
      }
      return;
    }
    try { sessionStorage.setItem('bay-v1-' + key,JSON.stringify(value)); }
    catch (err) { console.warn('存档写入失败',err); }
  }
};

function network(onTable,onClose,onStatus) {
  const nonce = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  const key = Store.get('key') || nonce();
  Store.set('key',key);
  const lan = document.querySelector('meta[name="transport"]').content === 'lan';
  let mode = lan ? 'lan' : 'offline';
  let db, channel, room, ref, off, timer, host, isOwner, offMove, offReply, user;
  let table = null, seat = -1, code = '', nickname = '';
  let committing = false;
  const waiting = new Map();
  const ready = (async () => {
    if (lan || !window.claude?.use) return;
    try {
      user = await claude.use('user');
      isOwner = await user?.isOwner();
      db = await claude.use('db');
      channel = await claude.use('room');
      mode = db && channel ? 'shared' : 'guest';
    } catch (err) { console.warn('房间服务不可用',err); mode = 'guest'; }
  })();

  function accept(data) {
    if (!code || data.code !== code || (table && table.rev >= data.rev)) return;
    const i = data.names.indexOf(nickname);
    if (i === -1) return reset('你已离开房间');
    seat = i;
    table = data;
    Store.set('room',{code,nickname,host});
    onTable(table);
  }
  function reset(reason) {
    clearInterval(timer);
    off?.(); offMove?.(); offReply?.();
    room?.leave();
    off = offMove = offReply = room = ref = host = table = null;
    code = nickname = '';
    seat = -1;
    Store.set('room',null);
    onClose(reason);
  }

  async function request(cmd) {
    const res = await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({key,code,cmd}),signal:AbortSignal.timeout(6000)});
    const data = await res.json();
    if (data.error) {
      if (data.closed && table) reset(data.error);
      throw new Error(data.error);
    }
    return data;
  }
  function poll() {
    let pending = false;
    timer = setInterval(async () => {
      if (pending || !code) return;
      pending = true;
      try {
        const data = await request({type:'sync',version:table?.rev});
        if (data.table) accept(data.table);
        onStatus(true);
      } catch (e) {
        if (code) onStatus(false);
      } finally { pending = false; }
    },700);
  }

  // 只有房主写入共享快照，其他玩家只把意图发给房主。
  async function publish(next) {
    if (!host || next.names.length !== host.names.length || !next.rev) {
      await db.doc('seats/'+code).set({keys:next.keys});
    }
    await ref.set(Game.publicTable(next));
  }
  async function commit(who,cmd) {
    if (committing) throw new Error('正在同步房间，请重试');
    committing = true;
    try {
      const next = structuredClone(host);
      Game.command(next,who,cmd);
      const view = Game.publicTable(next);
      await publish(next);
      host = next;
      accept(view);
    } finally { committing = false; }
  }
  async function ask(cmd) {
    const id = nonce();
    const reply = new Promise((resolve,reject) => {
      const timeout = setTimeout(() => {
        waiting.delete(id);
        reject(new Error('房主未响应，请确认房主在线后重试'));
      }, 7000);
      waiting.set(id, error => {
        clearTimeout(timeout);
        waiting.delete(id);
        if (error) reject(new Error(error)); else resolve();
      });
    });
    room.emit('move',{nickname,cmd,id}).catch(err => waiting.get(id)?.(err.message));
    return reply;
  }
  async function connectShared(action) {
    if (action.type === 'create') {
      if (!isOwner) throw new Error('请由页面所有者创建房间');
      do {
        code = String(100000 + Math.floor(Math.random()*900000));
        ref = db.doc('tables/'+code);
      } while ((await ref.get()).exists);
      host = Game.makeTable(code,key,nickname,action.max);
      await publish(host);
    } else {
      ref = db.doc('tables/'+code);
      const snap = await ref.get();
      if (!snap.exists) throw new Error('房间不存在或已解散');
      if (isOwner && snap.data().names[0] === nickname) {
        const seats = await db.doc('seats/'+code).get();
        if (!seats.exists) throw new Error('房间无法恢复');
        const keys = [...seats.data().keys];
        keys[0] = key;
        host = {...snap.data(),keys};
      }
    }
    room = await channel.join('bay'+code);
    if (host) {
      offMove = room.on('move',async m => {
        const {cmd,nickname:sender,id} = m.data || {};
        if (!m.by || typeof sender !== 'string' || sender.length>8 || typeof id !== 'string' || !cmd) return;
        if (cmd.type==='join' && cmd.name !== sender) return;
        let error = '';
        try { await commit(JSON.stringify([m.by,sender]),cmd); }
        catch (e) { error = e.message; }
        await room.emit('result',{id,error});
      });
      accept(Game.publicTable(host));
      return;
    }
    offReply = room.on('result', m => waiting.get(m.data?.id)?.(m.data.error));
    await ask({type:'join',name:nickname});
    const initial = await ref.get();
    if (!initial.exists || !initial.data().names.includes(nickname)) throw new Error('房间已更新，请重新加入');
    accept(initial.data());
    off = ref.onSnapshot(s => {
      if (!s.exists) reset('房间已解散');
      else accept(s.data());
    },()=>onStatus(false));
  }
  async function enter(action,saved) {
    await ready;
    nickname = action.name.trim();
    code = action.code || '';
    if (action.type !== 'create' && !/^\d{6}$/.test(code)) throw new Error('请输入 6 位数字房间码');
    try {
      if (lan) {
        const data = await request(action);
        code = data.table.code;
        nickname = data.table.names[data.seat];
        accept(data.table);
        poll();
      } else if (mode === 'shared') await connectShared(action);
      else throw new Error('当前页面未连接房间服务');
    } catch (e) {
      offReply?.();
      room?.leave();
      room = host = null;
      code = '';
      if (saved) Store.set('room',null);
      throw e;
    }
  }
  async function send(cmd) {
    const action = {...cmd,version:table.rev};
    if (lan) {
      const data = await request(action);
      if (action.type !== 'leave' && data.table) accept(data.table);
    } else if (host) await commit(key,action);
    else await ask(action);
  }
  async function exit() {
    if (seat === 0) {
      if (lan) await send({type:'close'});
      else {
        await ref.delete();
        await db.doc('seats/'+code).delete();
      }
    } else if (!table.game || table.game.phase === 'over') {
      await send({type:'leave'});
    }
    if (code) reset('');
  }
  async function resume() {
    await ready;
    if (mode === 'shared') return Store.bind(db,user);
    const saved = Store.get('room');
    if (saved) await enter({type:'join',code:saved.code,name:saved.nickname},saved);
  }
  return {ready, enter, exit, send, resume, get table(){return table;}, get seat(){return seat;},
    get mode(){return mode;}, get mayHost(){return lan || isOwner;}};
}

