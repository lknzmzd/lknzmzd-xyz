// Static projected mesh. Repaints on size changes only.
export function drawTerrain(canvas) {
  const ctx = canvas?.getContext("2d");
  if (!ctx) return;
  let last = "", frame;
  function paint() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const key = [width,height,dpr].join("/");
    if (last === key) return;
    last = key;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(canvas.width / 1024, 0, 0, canvas.height / 330, 0, 0);
    let seed = 7949;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const { exp, cos, sin, pow } = Math;
    const mound = (v, s) => exp(-((v / s) ** 2));
    function halo(x,y,r,colour,power=1) {
      const g = ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0, 'rgba('+colour+','+power+')');
      g.addColorStop(0.35,'rgba('+colour+','+(power*.30)+')');
      g.addColorStop(1,'rgba('+colour+',0)');
      ctx.fillStyle=g;
      ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    function line(x,y,x2,y2,stroke,w=1) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(x2,y2);
      ctx.stroke();
    }
    function dot(x,y,r,tint) {
      ctx.fillStyle = tint;
      ctx.beginPath();
      ctx.arc(x,y,r,0,Math.PI*2);
      ctx.fill();
    }
    halo(628,130,320,"0,98,125",.30);
    halo(843,166,320,"0,64,126",.34);
    for(let i=0;i<650;i++) {
      const x=random()*1024, y=random()*330, strength=pow(random(),3);
      dot(x,y,0.22+strength*.8,"rgba(95,227,255,"+(.15+strength*.60)+")");
      if(strength>.957) halo(x,y,7,"20,210,255",.36);
    }
    // A ridge, two foothills, and a rolling foreground. Far rows render first.
    const point = (u, t) => {
      const x=600+(u-600)*(1+.40*t)-106*t;
      const a=604-97*(t-.35);
      const h1=151*mound(x-a,94)*mound(t-.35,.15);
      const h2=90*mound(x-(775+120*t),116)*mound(t-.24,.21);
      const h3=108*mound(x-(341+145*t),109)*mound(t-.57,.20);
      const h4=99*mound(x-(853-113*t),142)*mound(t-.734,.23);
      const h5=78*mound(x-1050,121)*mound(t-.60,.19);
      const h6=73*mound(x-345,189)*mound(t-.85,.19);
      const noise=sin(x*.033+12*t)*5+sin(x*.057-24*t)*3.2+cos(x*.084+22*t)*1.9+cos(x*.012+14*t)*11;
      const elevation = h1+h2+h3+h4+h5+h6+noise;
      const y=141+157*t+60*t*t-elevation;
      return {x,y,elevation};
    };
    let lastRow;
    const nodes=[];
    for (let j=0;j<=76;j++) {
      const t=j/76;
      const row=[];
      for(let i=0;i<=143;i++) {
        const u=(i+random()*.24)*8-36;
        const p=point(u,t+(random()-.5)*.004);
        row.push(p);
      }
      if(lastRow) {
        ctx.beginPath();
        ctx.moveTo(lastRow[0].x,lastRow[0].y);
        for (const p of lastRow) ctx.lineTo(p.x,p.y);
        for (let i=row.length-1;i>=0;i--) ctx.lineTo(row[i].x,row[i].y);
        ctx.closePath();
        ctx.fillStyle="rgba(5,19,32,.75)";
        ctx.fill();
      }
      for(let i=1;i<row.length;i++) {
        const p=row[i], q=row[i-1];
        const z=Math.min(1,Math.max(.05,(p.elevation+10)/140));
        const light=.15+.85*pow(z,.94);
        const hue= Math.min(1,Math.max(0, (p.x-630)/185 + (t-.35)*1.35));
        const rgb=Math.floor(12+35*light)+","+Math.floor(181+68*light-hue*56)+",255";
        line(q.x,q.y,p.x,p.y,"rgba("+rgb+","+(light*.83+.03)+")",.86);
        if(lastRow) {
          const r=lastRow[i];
          line(p.x,p.y,r.x,r.y,"rgba("+rgb+","+(light*.58)+")",.7);
          const s=lastRow[i-1];
          if (j%2===0 || i%3===0) line(p.x,p.y,s.x,s.y,"rgba("+rgb+","+(light*.31)+")",.54);
        }
        const shine=random();
        dot(p.x,p.y,(shine>.955 ? 1.53 : .50+shine*.55)*(.67+z*.55),"rgba("+(shine>.84?"149,252,255":rgb)+","+(.24+light*.69)+")");
        if(shine>.977) nodes.push(p);
      }
      lastRow=row;
    }
    for (const p of nodes) {
      if(p.y<80 || p.y>315 || random()<.72) continue;
      halo(p.x,p.y,8,"12,221,255",.62);
      dot(p.x,p.y,1.3,"#b2f6ff");
    }
    const beacons=[[300,.55],[444,.62],[565,.33],[685,.56],[816,.24],[938,.64]];
    for (const [u,t] of beacons) {
      const {x,y}=point(u,t);
      const top=y-26-random()*42;
      const to=Math.max(16,top);
      line(x,to,x,y,"rgba(83,234,255,.55)",.75);
      line(x-3,to,x+3,to,"#74eafa",1);
      halo(x,y,35,"14,206,255",.55);
      halo(x,y,11,"75,249,255",.94);
      dot(x,y,2.4,"#e3ffff");
      ctx.beginPath();
      ctx.arc(x,y,6,0,2*Math.PI);
      ctx.strokeStyle="rgba(98,248,255,.65)";
      ctx.lineWidth=.85;
      ctx.stroke();
    }
  }
  paint();
  const schedule = () => { cancelAnimationFrame(frame); frame=requestAnimationFrame(paint); };
  if ("ResizeObserver" in window) new ResizeObserver(schedule).observe(canvas);
  else window.addEventListener("resize",schedule);
}
