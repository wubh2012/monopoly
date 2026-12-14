'use strict';
const http = require('node:http');
const os = require('node:os');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {randomInt} = require('node:crypto');
const qrCode = require('qrcode-generator');
const Game = require('./game');

function addresses(port) {
  const virtual = /vmware|virtual|vEthernet|vpn|virtualbox|docker|tailscale/i;
  return Object.entries(os.networkInterfaces())
    .sort(([a],[b])=>Number(virtual.test(a))-Number(virtual.test(b)))
    .flatMap(([,list])=>list)
    .filter(n => n.family === 'IPv4' && !n.internal && !n.address.startsWith('169.254.'))
    .map(n => 'http://' + n.address + ':' + port);
}
function serve() {
  const rooms = new Map();
  const formats = {html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',webp:'image/webp'};
  const server = http.createServer(async (req, res) => {
    function json(data, status = 200) {
      res.writeHead(status, {'Content-Type':'application/json', 'Cache-Control':'no-store'});
      res.end(JSON.stringify(data));
    }
    try {
      if (req.method === 'GET') {
        const path = req.url.split('?')[0];
        if (path === '/api/addresses') return json(addresses(server.address().port));
        const invite = path.match(/^\/api\/invite\/(\d{6})\/(\d+)\.svg$/);
        if (invite) {
          const base = addresses(server.address().port)[Number(invite[2])];
          if (!base || !rooms.has(invite[1])) return json({},404);
          const code = qrCode(0,'M');
          code.addData(base+'/?join='+invite[1]);
          code.make();
          res.writeHead(200, {'Content-Type':'image/svg+xml','Cache-Control':'no-store'});
          return res.end(code.createSvgTag({cellSize:4}));
        }
        const file = path === '/' ? 'index.html' : path.slice(1);
        if (!/^(index\.html|style\.css|(?:network|game|client|dice|estates)\.js|assets\/(?:bay|[0-9]{1,2})\.webp)$/.test(file)) return json({},404);
        const data = readFileSync(join(__dirname,file));
        res.writeHead(200, {'Content-Type':formats[file.split('.').pop()], 'Cache-Control':file.endsWith('webp')?'max-age=3600':'no-cache'});
        res.end(file === 'index.html' ? data.toString().replace('content="offline"', 'content="lan"') : data);
        return;
      }
      if (req.method !== 'POST' || req.url !== '/api' ||
          !req.headers['content-type']?.startsWith('application/json') ||
          (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)) return json({},403);
      let body = '';
      req.setEncoding('utf8');
      for await (const part of req) {
        body += part;
        if (body.length > 2048) return json({error:'请求过长'},413);
      }
      const {key, code, cmd} = JSON.parse(body);
      if (typeof key !== 'string' || !/^[a-f0-9]{32}$/.test(key) || !cmd || typeof cmd.type !== 'string') return json({error:'请求格式错误'},400);
      let table = rooms.get(code);
      let seat;
      if (cmd.type === 'create') {
        let id;
        do { id = String(randomInt(100000,1000000)); } while (rooms.has(id));
        table = Game.makeTable(id,key,cmd.name,cmd.max);
        rooms.set(id,table);
        seat = 0;
      } else {
        if (!table) return json({error:'房间不存在或已解散', closed:true},cmd.type==='sync'?200:404);
        seat = table.keys.indexOf(key);
        if (cmd.type === 'sync') {
          if (seat < 0) return json({error:'你已离开房间',closed:true},403);
          if (cmd.version === table.rev) return json({same:true});
        } else if (cmd.type === 'close' && seat === 0) {
          rooms.delete(code);
          return json({closed:true});
        } else seat = Game.command(table,key,cmd);
      }
      table.touched = Date.now();
      json({seat, table:Game.publicTable(table)});
    } catch (err) {
      if (err.code === 'ENOENT') return json({},404);
      json({error:err instanceof SyntaxError ? '请求格式错误' : err.message}, 400);
    }
  });
  const timer = setInterval(() => {
    for (const [code,t] of rooms) if (Date.now()-t.touched > 12*3600000) rooms.delete(code);
  },3600000);
  timer.unref();
  server.on('close',()=>clearInterval(timer));
  return server;
}
if (require.main === module) {
  const port = Number(process.env.PORT || 39127);
  serve().listen(port, '0.0.0.0', () => {
    console.log('星湾大亨  http://localhost:' + port);
    console.log('同一局域网的其他设备可打开以下地址加入，游戏期间请保留此窗口。');
    console.log(addresses(port).join('\n'));
    if (process.platform === 'win32' && process.argv.includes('--open')) {
      require('node:child_process').spawn('explorer.exe',['http://localhost:'+port],{windowsHide:true});
    }
  });
}
module.exports = serve;

