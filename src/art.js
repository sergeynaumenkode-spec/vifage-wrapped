// An original, data-shaped sculpture. Rasterize a tube in software once per view;
// only its CSS transform moves on-screen. No external fonts, shaders or image calls.
const tau = Math.PI * 2;
const {sin, cos, pow, min, max, abs, sqrt} = Math;
const inks = [
  [[25,8,66],[64,29,220],[114,66,253],[202,163,255],[255,245,249]],
  [[65,4,36],[200,19,66],[255,83,56],[255,180,93],[255,250,208]],
  [[10,41,26],[4,145,116],[16,226,160],[169,255,124],[249,255,211]],
  [[10,24,76],[18,82,209],[44,181,240],[151,241,255],[248,247,233]],
  [[89,12,42],[250,77,27],[255,157,24],[255,228,103],[255,254,217]]
];

export function shapeSeed(data) {
  // Only aggregated counters affect the silhouette. No names or stable user identifiers.
  return (data.months || [data.activeDays || 0,data.cards?.received || 0])
    .reduce((n,v,i) => (n + (v ?? 0) * (i+3)) % 997, 0) / 997;
}

export function paintShape(canvas, {seed = 0, turn = 0, variant = 0, size = 520} = {}) {
  const N = Math.min(960,Math.max(120,Math.round(size)));
  canvas.width = canvas.height = N;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  const depth = new Float32Array(N*N);
  const image = ctx.createImageData(N,N);
  const color = inks[variant % inks.length];
  const samples = Math.ceil(N * 1.75);
  const points = [];
  let x0=10, y0=10, x1=-10, y1=-10;
  const tilt = 0.21 + sin(tau * seed) * 0.12 + turn * 0.29;
  const az = seed * 0.28 - 0.45 + turn * 0.75;
  for (let i=0; i<samples; i++) {
    const t = i / samples * tau;
    const wave = cos(t*3 + seed*0.7);
    const base = 1.82 + 0.80*wave;
    let x = base*cos(2*t), y = base*sin(2*t), z = 1.1*sin(3*t + seed*0.7);
    let r = 0.69 + 0.10*cos(t*4 + seed*tau) + 0.04*sin(t*9);
    if (variant === 1) {
      const petal = 1.78 + 0.76*cos(t*5);
      x=petal*cos(t); y=petal*sin(t); z=0.65*sin(t*5); r=0.72+0.12*sin(2*t);
    } else if (variant === 2) {
      x=2.28*sin(t); y=1.52*sin(2*t); z=cos(t)*1.6; r=0.75+0.11*cos(5*t);
    } else if (variant === 3) {
      x=2.03*cos(t); y=1.75*sin(t); z=1.08*sin(t*4+0.4); r=0.83+0.12*cos(3*t);
    } else if (variant === 4) {
      const petal = 1.91 + 0.62*cos(t*7);
      x=petal*cos(t); y=petal*sin(t); z=0.8*sin(t*7); r=0.56+0.07*sin(3*t);
    }
    const u = x*cos(tilt) - z*sin(tilt);
    const v = y*cos(tilt*0.58) + (z*cos(tilt)+x*sin(tilt))*sin(tilt*0.58);
    const w = (z*cos(tilt)+x*sin(tilt))*cos(tilt*0.58)-y*sin(tilt*0.58);
    x = u*cos(az) - v*sin(az);
    y = u*sin(az) + v*cos(az);
    points.push([x,y,w,r]);
    x0=min(x0,x-r); y0=min(y0,y-r); x1=max(x1,x+r); y1=max(y1,y+r);
  }
  const scale = (N-6)/max(x1-x0,y1-y0);
  for (let [x,y,z,r] of points) {
    x=(x-(x0+x1)/2)*scale+N/2;
    y=(y-(y0+y1)/2)*scale+N/2;
    z=(z+4)*scale;
    r*=scale;
    for (let j=Math.ceil(y-r);j<=y+r;j++) {
      const d=r*r-(j-y)*(j-y), dx=sqrt(max(d,0));
      for (let k=Math.ceil(x-dx);k<=x+dx;k++) {
        const pos=j*N+k, level=z+sqrt(max(0,d-(k-x)*(k-x)));
        if (depth[pos]<level) depth[pos]=level;
      }
    }
  }
  for (let pos=N;pos<N*N-N;pos++) {
    const z=depth[pos];
    if (!z) continue;
    const dx=(depth[pos-1]-depth[pos+1])/2;
    const dy=(depth[pos-N]-depth[pos+N])/2;
    const nz=1/sqrt(dx*dx+dy*dy+1), nx=dx*nz, ny=dy*nz;
    const rx=2*nx*nz, ry=2*ny*nz, rz=2*nz*nz-1;
    const light=0.49 - 0.25*nx - 0.33*ny;
    const line=abs(ry+0.32*rx-0.10*rz+0.47);
    const gleam=max(0,1-line*4.9);
    const spec=pow(max(0,0.42*rx-0.62*ry+0.66*rz),18);
    const edge=pow(1-nz,2);
    const band=(0.5+0.5*sin(7*rx-5*ry+rz+z/(scale*0.82)))*0.12;
    const amount=max(0,min(0.999,(light+band)*0.84+gleam*gleam*0.49+
      spec*0.54+edge*0.30+(z/scale-4.8)*0.052));
    const a=amount*4, i=Math.floor(a), f=a-i;
    const shine=pow(max(0,1-abs(rx-0.79+ry*0.48)*11),2);
    for(let k=0;k<3;k++) {
      image.data[pos*4+k]=color[i][k]*(1-f)+color[i+1][k]*f+
        shine*[84,112,81][k]+edge*[65,52,36][k];
    }
    image.data[pos*4+3]=255;
  }
  ctx.putImageData(image,0,0);
  return true;
}

export function paintPoster(snapshot,words) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080; canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const fill = (color,x,y,w,h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,w,h);
  };
  const print = (text,x,y,px,maxWidth,weight=800) => {
    ctx.fillStyle = '#171422';
    ctx.font = weight+' '+px+'px Arial, sans-serif';
    ctx.fillText(text,x,y,maxWidth);
  };
  fill('#ffe37e',0,0,1080,1350);
  print('vifage',64,92,56,320);
  print(snapshot.period.start+' / '+snapshot.period.end,550,88,36,470,600);
  print('Wrapped',52,285,205,970);
  const sculpture = document.createElement('canvas');
  const seed = snapshot.metrics.reduce((n,[,v]) => (n + v%997)%997,0)/997;
  paintShape(sculpture,{size:660,seed});
  ctx.drawImage(sculpture,238,326,604,604);
  fill('#191522',60,948,960,4);
  const count = snapshot.metrics.length;
  snapshot.metrics.forEach(([key,value],i) => {
    const x=64 + (i%2)*484, y=1056+(i>1?172:0);
    print(words.number(value),x,y,88,count===1?950:450);
    print(words.metrics[key],x,y+52,36,448,600);
  });
  return new Promise((resolve,reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG unavailable')), 'image/png');
  });
}
