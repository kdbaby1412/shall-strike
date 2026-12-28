// Living Ultra cards. Each card is the painted picture plus a map: red = sways, green = glows, blue = near.
// ULTRA.draw(canvas, id, t, tilt) paints one frame of the picture, ULTRA.fx(...) paints what flies in front of it, also past the frame.
const ULTRA = (() => {
  const V = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  const F = `precision highp float;varying vec2 v;uniform sampler2D I,K;uniform float t,kind;uniform vec2 tilt,A;uniform vec4 E[2];uniform vec3 G[2];uniform vec3 aura;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
vec3 hue(float x){return clamp(abs(mod(x*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}
// eyelid: above the lash line the skin is stretched down, below it the eye is squeezed shut
float lash=0.;
vec2 lid(vec2 uv,vec4 e,vec3 g){vec2 q=(uv-e.xy)*vec2(1.,1.5);float c=cos(g.x),s=sin(g.x);vec2 l=vec2(c*q.x+s*q.y,-s*q.x+c*q.y)/e.zw;if(abs(l.x)>1.||abs(l.y)>1.)return uv;
float x2=l.x*l.x,k=g.z*(1.-x2*x2),z=.5-.55*x2,L=mix(g.y,z,k);lash=max(lash,smoothstep(.55,1.,g.z)*smoothstep(1.,.75,abs(l.x))*smoothstep(1.,.45,abs(l.y-z)/(.155-.07*x2)));float y=l.y<L?-1.+(l.y+1.)*(g.y+1.)/(L+1.):mix(mix(g.y,z,k*k),1.,(l.y-L)/(1.-L));l.y=y;l*=e.zw;q=vec2(c*l.x-s*l.y,s*l.x+c*l.y);return e.xy+q/vec2(1.,1.5);}
void main(){vec2 uv=v,p=v*vec2(1.,1.5);vec4 m=texture2D(K,uv);
uv+=tilt*(m.b-.45)*vec2(.02,.014);uv.y+=m.b*sin(t*1.6)*.0016*(1.-v.y);
vec2 d=p-A;float r=length(d)+.001,a=atan(d.y,d.x);vec2 N=vec2(-d.y,d.x)/r;m=texture2D(K,uv);
float w=sin(r*8.5-t*2.3+sin(a*2.)*1.2)*.62+sin(r*15.-t*3.4+a*3.)*.26+sin(t*.9+a*2.)*.3;uv+=(N*w*.0135+d/r*sin(r*11.-t*2.9)*.003)*m.r*vec2(1.,.667);
if(kind<.5){float q=smoothstep(.752,.765,v.y)*(1.-smoothstep(.815,.84,v.y))*smoothstep(.3,.4,v.x)*(1.-smoothstep(.82,.9,v.x))*(1.-m.b);uv.x+=q*sin(v.y*420.-t*4.+sin(v.x*20.))*.0035;}
else if(kind<1.5){float g=smoothstep(.1,.7,m.g)*(1.-smoothstep(.24,.3,v.y));uv+=g*(vec2(n(p*7.+vec2(t*.9,0.)),n(p*7.+vec2(9.,t*.8)))-.5)*vec2(.026,.016)*(1.-smoothstep(.55,.8,v.x)*.65);}
uv=lid(uv,E[0],G[0]);uv=lid(uv,E[1],G[1]);
vec3 c=mix(texture2D(I,uv).rgb,vec3(.16,.05,.09),lash);m=texture2D(K,uv);float lum=dot(c,vec3(.3,.59,.11)),bg=1.-m.b;
float e=m.b*bg*4.;c+=aura*e*(.18+.55*n(vec2(a*5.,r*9.-t*1.7)))*.55;
if(kind<.5){vec2 q=p-vec2(.845,.31);float b=atan(q.y,q.x),l=length(q);float y=pow(.5+.5*sin(b*13.+t*.35)*sin(b*7.-t*.22),2.5);c+=vec3(1.,.72,.38)*y*exp(-l*1.7)*(bg*.75+.08);c+=c*m.g*(.28+.2*sin(t*1.7)+.18*n(vec2(t*5.,v.x*3.)));c+=vec3(1.,.8,.45)*smoothstep(.745,.77,v.y)*(1.-smoothstep(.8,.83,v.y))*bg*pow(n(vec2(v.x*60.,v.y*300.-t*3.)),7.)*1.6;}
else if(kind<1.5){float f=n(p*5.+vec2(t*.8,-t*.3)),b=.5+.5*sin(t*1.5);c+=vec3(.3,.55,1.)*m.g*(.1+.75*f*f+.28*b)*(.35+lum);c+=vec3(.8,.92,1.)*m.g*pow(max(0.,1.-abs(fract(r*.55-t*.22)-.5)*7.),2.)*.5*lum;
vec2 q=p-vec2(1.02,-.12);float y=atan(q.x,q.y);c+=vec3(1.,.8,.5)*pow(.5+.5*sin(y*22.+t*.3)*sin(y*13.-t*.23),3.)*exp(-length(q)*1.5)*(bg*.8+.06);
float x=mix(.722,.765,(v.y-.42)/.36),z=smoothstep(.066,.045,abs(v.x-x))*smoothstep(.43,.5,v.y)*smoothstep(.79,.74,v.y),s=fract(t*.19)*2.4-.4;c+=vec3(1.,.95,.8)*z*exp(-pow((v.y-.42-s*.36+(v.x-x)*.35)*24.,2.))*.85;}
else{vec2 q=p-vec2(.728,.186);float l=length(q),k=.5+.5*sin(l*24.-t*3.4),b=atan(q.x,q.y);c+=c*m.g*(.15+.8*k*k);c+=vec3(1.,.16,.2)*pow(.5+.5*sin(b*15.+t*.3)*sin(b*8.-t*.2),2.5)*exp(-l*1.8)*step(0.,q.y+.2)*(bg*.6+.1);c+=vec3(1.,.5,.2)*m.g*step(.5,v.y)*(.3+.6*n(vec2(t*7.,v.x*30.)));}
float T=smoothstep(.62,.85,lum)*step(.815,v.y)*step(v.y,.975)*step(.18,v.x)*step(v.x,.83);c+=T*exp(-pow((p.x-p.y*.25-fract(t*.17)*2.6+.9)*8.,2.))*vec3(1.,.75,.9)*.9;
float o=p.x+p.y*.55-tilt.x*.5-tilt.y*.3-fract(t*.085)*3.2+.7;c+=hue(o*1.3+.1)*exp(-o*o*22.)*.16*(.6+lum);
gl_FragColor=vec4(c,1.);}`;
  // eyes: [middle x, y, half width, half height] and [angle, where the lash line is]
  const C = {
    dawn: { kind: 0, A: [490 / 1024, 400 / 1024], aura: [1, .72, .32], eyes: [[504, 262, 23, 21, -.36, -.25], [547, 240, 18, 21, -.42, -.3]] },
    crown: { kind: 1, A: [430 / 1024, 330 / 1024], aura: [.35, .6, 1], eyes: [[493, 274, 30, 22, -.2, -.3]] },
    requiem: { kind: 2, A: [330 / 1024, 300 / 1024], aura: [1, .12, .22], eyes: [[416, 344, 46, 24, -.42, -.1], [502, 316, 17, 17, -.2, -.1]] },
  };
  const gc = document.createElement('canvas'), U = {}; let g = null, ok = false, on = false;
  function start() { // the graphics part is only woken up when the first Ultra card is shown
    if (on) return; on = true; g = gc.getContext('webgl', { preserveDrawingBuffer: true, antialias: false }); ok = !!g; if (!g) return; gc.addEventListener('webglcontextlost', () => { ok = false });
    const sh = (k, s) => { const o = g.createShader(k); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) { ok = false; console.error(g.getShaderInfoLog(o)) } return o };
    const P = g.createProgram(); g.attachShader(P, sh(g.VERTEX_SHADER, V)); g.attachShader(P, sh(g.FRAGMENT_SHADER, F)); g.linkProgram(P); g.useProgram(P);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(P, 0, 'a'); g.vertexAttribPointer(g.getAttribLocation(P, 'a'), 2, g.FLOAT, false, 0, 0);
    for (const k of ['I', 'K', 't', 'kind', 'tilt', 'A', 'E', 'G', 'aura']) U[k] = g.getUniformLocation(P, k); g.uniform1i(U.I, 0); g.uniform1i(U.K, 1);
  }
  const tex = im => { const x = g.createTexture(); g.bindTexture(g.TEXTURE_2D, x); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im); for (const [k, q] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, q); return x };
  const pic = s => new Promise((y, n) => { const i = new Image; i.onload = () => y(i); i.onerror = n; i.src = s });
  const load = id => C[id].p ||= Promise.all([pic(`art/ultra/${id}.webp`), pic(`art/ultra/${id}_m.png`)]).then(([a, b]) => { start(); C[id].im = a; if (ok) try { C[id].I = tex(a); C[id].K = tex(b) } catch { ok = false } });
  // a blink every four seconds or so, sometimes a double one
  const shut = t => { const n = Math.floor(t / 4.3), o = t % 4.3 - 1.4 - Math.sin(n * 7.7) * .9, b = x => x < 0 || x > .26 ? 0 : Math.min(1, x < .1 ? x / .09 : (.26 - x) / .13); return Math.max(b(o), n % 3 === 1 ? b(o - .34) : 0) };
  function draw(cv, id, t, tilt = [0, 0], crop) {
    const c = C[id], x = cv.getContext('2d'); if (!c.im) return; if (!ok) { x.drawImage(c.im, 0, 0, cv.width, cv.height); return }
    const w = Math.min(800, crop ? Math.round(cv.width * 1.16) : cv.width), H = Math.round(w * 1.5); if (gc.width < w || gc.height < H) { gc.width = w; gc.height = H } g.viewport(0, gc.height - H, w, H);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, c.I); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, c.K);
    const E = [], G = [], b = shut(t); for (let i = 0; i < 2; i++) { const e = c.eyes[i] || [-900, 0, 1, 1, 0, 0]; E.push(e[0] / 1024, e[1] / 1536, e[2] / 1024, e[3] / 1024); G.push(e[4], e[5], b) }
    g.uniform1f(U.t, t); g.uniform1f(U.kind, c.kind); g.uniform2fv(U.tilt, tilt); g.uniform2fv(U.A, c.A); g.uniform4fv(U.E, E); g.uniform3fv(U.G, G); g.uniform3fv(U.aura, c.aura); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    if (crop) { const k = w / 1024; x.drawImage(gc, 69 * k, 0, 886 * k, 1240 * k, 0, 0, cv.width, cv.height) } else x.drawImage(gc, 0, 0, w, H, 0, 0, cv.width, cv.height);
  }

  // ---- what flies in front. Every place is worked out from the time alone, so it can be stopped and started.
  const R = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s) }, { sin, cos, PI } = Math;
  const petal = (x, s) => { x.beginPath(); x.moveTo(0, -s); x.bezierCurveTo(s * .95, -s * .7, s * .75, s * .7, 0, s); x.bezierCurveTo(-s * .75, s * .7, -s * .95, -s * .7, 0, -s); x.fill() };
  const maple = (x, s) => { x.beginPath(); for (let i = 0; i <= 10; i++) { const a = -PI / 2 + (i - 5) * PI / 5.6, r = i % 2 ? s * 1.15 : s * .45; x.lineTo(cos(a) * r, sin(a) * r) } x.lineTo(0, s * .9); x.closePath(); x.fill() };
  const spark = (x, X, Y, r, col, a) => { const q = x.createRadialGradient(X, Y, 0, X, Y, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(.25, `rgba(${col},${a * .8})`); q.addColorStop(1, `rgba(${col},0)`); x.fillStyle = q; x.fillRect(X - r, Y - r, r * 2, r * 2) };
  const bat = (x, s, f) => { x.beginPath(); x.moveTo(0, -s * .25); for (const d of [1, -1]) { const w = d * s, y = -f * s * .7; if (d < 0) x.moveTo(0, -s * .25); x.quadraticCurveTo(w * .5, y - s * .35, w * 1.5, y); x.quadraticCurveTo(w * 1.15, y * .5 + s * .02, w * 1.05, y * .4 + s * .3); x.quadraticCurveTo(w * .8, s * .05, w * .55, s * .32); x.quadraticCurveTo(w * .3, s * .1, 0, s * .45) } x.fill(); x.beginPath(); x.ellipse(0, 0, s * .17, s * .38, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(-s * .17, -s * .25); x.lineTo(-s * .13, -s * .6); x.lineTo(0, -s * .34); x.lineTo(s * .13, -s * .6); x.lineTo(s * .17, -s * .25); x.fill() };
  function falling(x, w, t, n, kinds, sz) { // petals and leaves turn in the air; every sixth is close to the eye, big and soft
    for (let i = 0; i < n; i++) { const near = i % 6 === 5, T = near ? 5.5 : 8 + R(i, 1) * 6, u = (t / T + R(i, 2)) % 1, y = (-.14 + u * 1.78) * w, X = (-.25 + R(i, 3) * 1.25 + u * .34 + sin(t * .9 + i) * .035) * w, s = w * sz * (near ? 2.5 : .65 + R(i, 4) * .7), [f, ...col] = kinds[i % kinds.length];
      x.save(); x.translate(X, y); x.rotate(t * (.5 + R(i, 5)) + i); x.scale(1, .25 + .75 * Math.abs(cos(t * (1.1 + R(i, 6)) + i))); x.globalAlpha = Math.min(1, u * 8, (1 - u) * 8) * (near ? .62 : .95); if (near) x.filter = `blur(${w * .006}px)`; x.fillStyle = cos(t * 1.4 + i) > 0 ? col[0] : col[1]; f(x, s); x.restore() }
  }
  function rising(x, w, t, n, x0, x1, y0, y1, col, sz, k) { x.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const T = 3 + R(i, k) * 4, u = (t / T + R(i, k + 1)) % 1, X = x0 + (x1 - x0) * R(i, k + 2) + sin(t * 1.3 + i * 2) * .03, Y = y0 + (y1 - y0) * u; spark(x, X * w, Y * w, w * sz * (.4 + R(i, k + 3)) * (1 - u * .5), col, sin(u * PI) * (.65 + .35 * sin(t * 9 + i * 5))) } x.globalCompositeOperation = 'source-over' }
  const FX = {
    dawn(x, w, t) { rising(x, w, t, 34, -.06, 1.06, 1.5, .1, '255,205,96', .016, 20);
      x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const a = t * .55 + i * PI / 2, X = (.48 + cos(a) * .6) * w, Y = (.62 + sin(a) * .16 + sin(t * 1.7 + i) * .03) * w, b = sin(a) > -.35 ? 1 : .3; for (let j = 7; j >= 0; j--) spark(x, X - cos(a + PI / 2) * j * w * .012 + sin(t * 8 + j) * w * .002, Y - j * w * .013, w * (.045 - j * .0045), j < 3 ? '255,170,60' : '255,70,40', b * (.75 - j * .08)) } x.globalCompositeOperation = 'source-over'; // fox fire
      falling(x, w, t, 24, [[petal, '#ffc4dc', '#ff8fbd'], [petal, '#ffe3ee', '#ffb0cf'], [maple, '#ff4a34', '#c81e22']], .014) },
    crown(x, w, t) { rising(x, w, t, 34, .02, .85, .42, -.12, '96,165,255', .02, 40); rising(x, w, t, 26, .66, .88, 1.18, .55, '255,196,96', .014, 60); falling(x, w, t, 13, [[petal, '#e0142f', '#8d0a1e']], .013) },
    requiem(x, w, t) {
      const B = u => { const v = 1 - u; return [(v * v * v * .7 + 3 * v * v * u * .8 + 3 * v * u * u * .82 + u * u * u * 1.17) * w, (v * v * v * .47 + 3 * v * v * u * .3 + 3 * v * u * u * .16 + u * u * u * .2) * w + sin(u * 9 - t * 2.2) * w * .026 * u] };
      x.globalCompositeOperation = 'lighter'; x.lineWidth = w * .0022; for (let l = 0; l < 5; l++) { for (let s = 0; s < 26; s++) { const u = s / 26, a = B(u), b = B(u + 1 / 26), o = (l - 2) * w * .014 * (.35 + u); x.strokeStyle = `rgba(255,214,130,${sin(Math.min(1, u * 1.04) * PI) * .75})`; x.beginPath(); x.moveTo(a[0], a[1] + o); x.lineTo(b[0], b[1] + o); x.stroke() } } x.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 6; i++) { const u = (t * .13 + i / 6) % 1, [X, Y] = B(u), s = w * .013 * (.55 + u); x.save(); x.translate(X, Y + (i % 5 - 2) * w * .012 * (.35 + u)); x.rotate(sin(t * 2 + i) * .15); x.globalAlpha = sin(u * PI) ** .6; x.fillStyle = x.strokeStyle = '#ffe9b0'; x.shadowColor = '#ff9d3c'; x.shadowBlur = w * .02; x.lineWidth = s * .28; x.beginPath(); x.ellipse(0, 0, s, s * .72, -.4, 0, 7); x.fill(); x.beginPath(); x.moveTo(s * .88, -s * .2); x.lineTo(s * .88, -s * 3.2); x.quadraticCurveTo(s * 1.1, -s * 2.3, s * 2, -s * 1.9); x.stroke(); x.restore() }
      for (let i = 0; i < 4; i++) { const u = (t / (9 + i * 1.7) + i * .29) % 1; x.save(); x.translate((1.2 - u * 1.45) * w, (.1 + i * .075 + sin(u * 11 + i * 2) * .05) * w); x.rotate(-.12 + sin(u * 11 + i * 2 + 1.5) * .2); x.fillStyle = '#1a0610'; bat(x, w * (.026 + i * .006), sin(t * (9 + i) + i)); x.restore() }
      falling(x, w, t, 24, [[petal, '#f0193c', '#7d0820'], [petal, '#c50f2e', '#5c0618']], .017) },
  };
  const fx = (cv, id, t, pad) => { const x = cv.getContext('2d'), w = cv.width / (1 + pad * 2); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.translate(w * pad, w * pad); FX[id](x, w, t) };

  // ---- in the game: the big card (#ucard) and the small ones in the album
  const $ = i => document.getElementById(i), small = []; let big = null, t = 2, last = 0, turn = 0, tx = 0, ty = 0, held = false, x = 0, y = 0, q = 1, slow = 0;
  const has = id => !!C[id];
  function size() { const w = $('ucard').offsetWidth; if (!w) return; const d = Math.min(devicePixelRatio || 1, 2) * q, p = $('upic'), o = $('uover'), e = Math.min(d, 1.5); p.width = Math.min(800, Math.round(w * d)); p.height = Math.round(p.width * 1.5); o.width = Math.round(w * 1.32 * e); o.height = Math.round(w * 1.82 * e) }
  function open(id, won) { big = id; held = false; $('zlive').hidden = false; $('zoom').style.setProperty('--g', `rgb(${C[id].aura.map(v => Math.round(v * 255))})`); size(); const z = $('zoom'); z.classList.remove('won'); if (won) { void z.offsetWidth; z.classList.add('won') } }
  function close() { big = null; $('zlive').hidden = true; $('zoom').classList.remove('won') }
  function thumb(box, id) { load(id).then(() => { if (!ok) return; const c = document.createElement('canvas'); c.width = 200; c.height = 280; draw(c, id, t, [0, 0], true); box.append(c); small.push({ c, id }) }).catch(() => {}) }
  function tick(now) {
    const ms = now - last; last = now; for (let i = small.length; i--;) if (!small[i].c.isConnected) small.splice(i, 1); if (!big && !small.length) return; t += Math.min(.05, ms / 1000);
    if (!big) { const s = small[turn++ % small.length], r = s.c.getBoundingClientRect(); if (r.width && r.bottom > 0 && r.top < innerHeight) draw(s.c, s.id, t + s.id.length, [0, 0], true); return }
    if (ms > 30 && ms < 400) { if (++slow > 45 && q > .45) { q *= .75; slow = 0; size() } } else slow = Math.max(0, slow - 1); // a slow phone gets a coarser picture, not a jerky one
    if (!held) { tx = sin(t * .7) * .45; ty = cos(t * .53) * .3 } x += (tx - x) * .08; y += (ty - y) * .08;
    $('ucard').style.transform = `rotateY(${(x * 11).toFixed(2)}deg) rotateX(${(-y * 8).toFixed(2)}deg)`; $('uface').style.setProperty('--a', (t * 40 % 360).toFixed(1) + 'deg'); draw($('upic'), big, t, [x, y]); fx($('uover'), big, t, .16);
  }
  $('zlive').addEventListener('pointermove', e => { const r = $('zlive').getBoundingClientRect(), k = v => Math.max(-1, Math.min(1, v * 1.6)); tx = k((e.clientX - r.left) / r.width - .5); ty = k((e.clientY - r.top) / r.height - .5); held = true }); for (const e of ['pointerleave', 'pointercancel', 'pointerup']) $('zlive').addEventListener(e, () => { held = false }); addEventListener('resize', () => big && size());
  return { ids: Object.keys(C), has, im: id => C[id].im, load, draw, fx, shut, open, close, thumb, tick, get live() { return ok }, get big() { return big } };
})();
