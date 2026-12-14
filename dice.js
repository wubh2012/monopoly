'use strict';

// 正交投影。局部坐标的正面是 1，右面是 3，下方是 5，各对面点数之和为 7。
const Dice = (() => {
  const pi = Math.PI, q = pi/2;
  const rest = [null,[0,0],[-q,0],[0,-q],[0,q],[q,0],[0,pi]];
  const dots = [[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
  const neg = a=>a.map(v=>-v);
  const v = (a,k)=>a.map(n=>n*k);
  function rotate(point, angles) {
    let [x,y,z] = point;
    for(const [i,a] of angles.entries()) {
      const s = Math.sin(a), c = Math.cos(a);
      if(i===0||i===3) [y,z]=[y*c-z*s,y*s+z*c];
      if(i===1||i===4) [x,z]=[x*c+z*s,z*c-x*s];
      if(i===2||i===5) [x,y]=[x*c-y*s,x*s+y*c];
    }
    return [x,y,z];
  }
  function pip(ctx,k,n) {
    const x = (k%3-1)*.526, y = (Math.floor(k/3)-1)*.526;
    const r = n===1?.252:.153;
    const red = n===1 || n===4;
    ctx.beginPath();
    ctx.arc(x,y,r,0,2*pi);
    const shade=ctx.createRadialGradient(x-.035,y+.085,.01,x,y,r);
    shade.addColorStop(0,red?'#ff6043':'#424f79');
    shade.addColorStop(.79,red?'#f43134':'#1d2549');
    shade.addColorStop(1,red?'#af1822':'#0b1030');
    ctx.strokeStyle='#ffffffce';
    ctx.lineWidth=.045;
    ctx.stroke();
    ctx.fillStyle=shade;
    ctx.fill();
  }
  function face(ctx,[normal,u,w,n]) {
    const [x,y,z]=normal;
    const light = .56*z - .44*y - .24*x;
    const mix = Math.min(1,Math.max(0,(light+.45)*.94));
    const tint = (dark,pale)=>Math.round(dark+(pale-dark)*mix);
    ctx.save();
    ctx.transform(u[0],u[1],w[0],w[1],x,y);
    const bg = ctx.createLinearGradient(-u[1],-w[1],u[1],w[1]);
    bg.addColorStop(0,`rgb(${tint(158,255)},${tint(184,255)},255)`);
    bg.addColorStop(1,`rgb(${tint(107,228)},${tint(141,238)},${tint(207,255)})`);
    ctx.fillStyle=bg;
    ctx.beginPath();
    ctx.roundRect(-.954,-.954,1.908,1.908,.32);
    ctx.fill();
    ctx.lineWidth=.035;
    ctx.strokeStyle='rgba(255,255,255,'+(mix*.67)+')';
    ctx.stroke();
    for (const k of dots[n]) pip(ctx,k,n);
    ctx.restore();
  }
  function paint(canvas,angles) {
    const ctx=canvas.getContext('2d');
    const half=canvas.width/2, scale=half/1.7;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(scale,0,0,scale,half,half);
    const [a,b,c]=[[1,0,0],[0,1,0],[0,0,1]].map(axis=>rotate(axis,angles));
    const faces=[[c,a,b,1],[neg(c),neg(a),b,6],[a,neg(c),b,3],
      [neg(a),c,b,4],[b,a,neg(c),5],[neg(b),a,c,2]]
      .filter(([n])=>n[2]>.001).sort((x,y)=>x[0][2]-y[0][2]);
    // 将缩小的立方体轮廓向外扩展，得到投影中的圆角和连接面。
    const edge=ctx.createLinearGradient(-.35,-1.2,.35,1.2);
    edge.addColorStop(0,'#fff');
    edge.addColorStop(.45,'#e1efff');
    edge.addColorStop(1,'#91abd6');
    ctx.fillStyle=ctx.strokeStyle=edge;
    ctx.lineJoin='round';
    ctx.lineWidth=.48;
    for(const [n,u,w] of faces){
      const [x,y]=v(n,.76);
      ctx.beginPath();
      for(const [i,j] of [[1,1],[1,-1],[-1,-1],[-1,1]]){
        ctx.lineTo(x+.76*(u[0]*i+w[0]*j),y+.76*(u[1]*i+w[1]*j));
      }
      ctx.closePath();
      ctx.fill();ctx.stroke();
    }
    for(const f of faces)face(ctx,f);
  }

  function pose(n,i) {
    return [...rest[n],0,-.26,i?.28:-.28,i?.19:-.22];
  }
  function markup(pair) {
    return '<div class="dice">'+pair.map(n=>
      '<span class="die"><canvas width="300" height="300" aria-label="'+n+' 点" role="img"></canvas></span>'
    ).join('')+'<i class="spark"></i><i class="spark b"></i><i class="spark c"></i></div>';
  }
  function settle(root,pair) {
    root.querySelectorAll('canvas').forEach((canvas,i)=>paint(canvas,pose(pair[i],i)));
  }
  function shake(root,elapsed) {
    const power=Math.min(1,elapsed/530);
    root.querySelectorAll('canvas').forEach((c,i)=>{
      const t=elapsed/86+i*pi;
      paint(c,[t,t*.7,t*.32,0,0,0]);
      c.style.transform=`translate(${Math.cos(t*2)*6*power}%,${Math.sin(t*2)*9*power}%)`;
    });
  }
  function toss(root,from,to,energy,speed,impact) {
    const start=performance.now();
    const throws=Array.from(root.querySelectorAll('canvas'),(canvas,i)=>({
      canvas, a:pose(from[i],i), b:pose(to[i],i),
      turns:(i?-1:1)*(Math.random()<.5?2:3),
      length:(740 + 120*energy + i*100 + Math.random()*80)/speed,
      height: .32 + Math.random()*.18 + energy*.18,
      spread:.12 + Math.random()*.22, last:0
    }));
    return new Promise(resolve=>{
      function frame(now){
        if(!root.isConnected||!root.contains(throws[0].canvas))return resolve();
        let done=true;
        for(const die of throws){
          const {canvas,a,b,turns,length,height,spread}=die;
          const t=Math.min(1,Math.max(0,(now-start)/length));
          if(t<1)done=false;
          const segment=t<.57?0:t<.84?1:2;
          const progress=(t-[0,.57,.84][segment])/[.57,.27,.16][segment];
          const h=4*progress*(1-progress)*[1,.225,.06][segment];
          const distance=(turns>0?-1:1)*Math.sin(pi*t)*spread;
          const spin=1-(1-t)**2.1;
          const angles=a.map((angle,k)=>angle+(b[k]-angle+2*pi*[turns,turns>0?-1:1,1,0,0,0][k])*spin);
          paint(canvas,angles);
          canvas.style.transform=`translate(${distance*100}%,${-height*h*100}%) scale(${1+.17*h})`;
          canvas.parentElement.style.setProperty('--air',h.toFixed(2));
          if(segment!==die.last){
            die.last=segment;
            impact(segment);
          }
        }
        if(done)resolve();
        else requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }
  return {markup,settle,shake,toss};
})();

