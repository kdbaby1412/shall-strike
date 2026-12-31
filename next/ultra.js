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
else if(kind>2.5&&kind<3.5){float g=smoothstep(.1,.6,m.g)*(1.-smoothstep(.27,.31,v.y));uv+=g*(vec2(n(p*8.+vec2(t*.7,t*.9)),n(p*8.+vec2(9.,t*1.2)))-.5)*vec2(.014,.014)*(1.-smoothstep(.75,.78,v.x)*(1.-smoothstep(.87,.9,v.x))*(1.-smoothstep(.09,.11,v.y))*.8);}
uv=lid(uv,E[0],G[0]);uv=lid(uv,E[1],G[1]);
vec3 c=mix(texture2D(I,uv).rgb,vec3(.16,.05,.09),lash);m=texture2D(K,uv);float lum=dot(c,vec3(.3,.59,.11)),bg=1.-m.b;
float e=m.b*bg*4.;c+=aura*e*(.18+.55*n(vec2(a*5.,r*9.-t*1.7)))*.55;
if(kind<.5){vec2 q=p-vec2(.845,.31);float b=atan(q.y,q.x),l=length(q);float y=pow(.5+.5*sin(b*13.+t*.35)*sin(b*7.-t*.22),2.5);c+=vec3(1.,.72,.38)*y*exp(-l*1.7)*(bg*.75+.08);c+=c*m.g*(.28+.2*sin(t*1.7)+.18*n(vec2(t*5.,v.x*3.)));c+=vec3(1.,.8,.45)*smoothstep(.745,.77,v.y)*(1.-smoothstep(.8,.83,v.y))*bg*pow(n(vec2(v.x*60.,v.y*300.-t*3.)),7.)*1.6;}
else if(kind<1.5){float f=n(p*5.+vec2(t*.8,-t*.3)),b=.5+.5*sin(t*1.5);c+=vec3(.3,.55,1.)*m.g*(.1+.75*f*f+.28*b)*(.35+lum);c+=vec3(.8,.92,1.)*m.g*pow(max(0.,1.-abs(fract(r*.55-t*.22)-.5)*7.),2.)*.5*lum;
vec2 q=p-vec2(1.02,-.12);float y=atan(q.x,q.y);c+=vec3(1.,.8,.5)*pow(.5+.5*sin(y*22.+t*.3)*sin(y*13.-t*.23),3.)*exp(-length(q)*1.5)*(bg*.8+.06);
float x=mix(.722,.765,(v.y-.42)/.36),z=smoothstep(.066,.045,abs(v.x-x))*smoothstep(.43,.5,v.y)*smoothstep(.79,.74,v.y),s=fract(t*.19)*2.4-.4;c+=vec3(1.,.95,.8)*z*exp(-pow((v.y-.42-s*.36+(v.x-x)*.35)*24.,2.))*.85;}
else if(kind<2.5){vec2 q=p-vec2(.728,.186);float l=length(q),k=.5+.5*sin(l*24.-t*3.4),b=atan(q.x,q.y);c+=c*m.g*(.15+.8*k*k);c+=vec3(1.,.16,.2)*pow(.5+.5*sin(b*15.+t*.3)*sin(b*8.-t*.2),2.5)*exp(-l*1.8)*step(0.,q.y+.2)*(bg*.6+.1);c+=vec3(1.,.5,.2)*m.g*step(.5,v.y)*(.3+.6*n(vec2(t*7.,v.x*30.)));}
else if(kind<3.5){float up=1.-smoothstep(.27,.31,v.y),f=n(p*7.+vec2(t*.5,t*1.5)),k=max(0.,1.-abs(fract(length(p-vec2(.5,.16))*1.5-t*.3)-.5)*5.);
c+=vec3(1.,.5,.12)*m.g*up*(.05+.8*f*f+.55*k*k)*(.25+lum);c+=vec3(1.,.9,.6)*m.g*up*pow(n(p*34.+vec2(0.,t*3.)),6.)*1.3;c+=c*m.g*(1.-up)*(.22+.2*sin(t*1.8)+.3*n(vec2(t*5.,v.x*9.)));
vec2 q=p-vec2(.848,.467);float b=atan(q.y,q.x),l=length(q);c+=vec3(1.,.62,.32)*pow(.5+.5*sin(b*13.+t*.3)*sin(b*8.-t*.2),2.5)*exp(-l*3.2)*bg*.8;}
else if(kind>5.5){vec2 q=p-vec2(.527,.127);float l=length(q),b=atan(q.y,q.x),k=pow(.5+.5*sin(p.x*7.-p.y*9.+t*3.4),3.);c+=vec3(.3,1.,.62)*pow(.5+.5*sin(b*12.-t*.4),5.)*exp(-l*3.2)*bg*.55;c+=vec3(.2,1.,.55)*m.g*(.05+.62*k)*(.25+lum);}
else if(kind>4.5){vec2 q=p-vec2(.533,.047);float l=length(q),b=atan(q.y,q.x),k=pow(.5+.5*sin(p.x*9.+p.y*5.-t*3.2),3.),o=pow(max(0.,1.-abs(fract(l*1.3-t*.2)-.5)*6.),2.);c+=vec3(1.,.76,.36)*pow(.5+.5*sin(b*12.+t*.25)*sin(b*7.-t*.18),2.5)*exp(-l*2.6)*bg*.7;c+=vec3(1.,.72,.3)*m.g*(.06+.55*k+.35*o*bg)*(.25+lum);}
else{vec2 q=p-vec2(.752,.142);float l=length(q);vec2 u=q/(l+.001);float s=n(u*5.+t*.12)*.6+n(u*13.-t*.2)*.4;c+=vec3(.72,.78,1.)*bg*smoothstep(.113,.122,l)*(pow(s,2.)*2.2*exp(-(l-.117)*13.)+exp(-(l-.117)*55.)*.7);
float z=t*.35;vec2 w2=q-vec2(cos(z),sin(z))*.117;float o2=dot(w2,w2);c+=vec3(1.,.96,.9)*bg*(exp(-o2*2600.)*1.5+exp(-o2*160.)*.45+exp(-abs(w2.y)*160.)*exp(-abs(w2.x)*13.)*.6);
c+=vec3(1.,.72,.36)*m.g*step(.25,l)*(c.r>c.b?1.:.35)*(.1+.65*n(vec2(t*6.,floor(v.x*26.))));
vec2 j=p*46.,i=floor(j),k=fract(j)-.5;float r2=h(i),y=pow(max(0.,sin(t*(1.2+r2*2.)+r2*90.)),6.);k-=(vec2(h(i+3.),h(i+7.))-.5)*.5;c+=vec3(.85,.9,1.)*step(.8,r2)*y*smoothstep(.0,.25,c.b-c.r)*step(.5,v.y)*(exp(-dot(k,k)*90.)+exp(-abs(k.x*k.y)*900.)*exp(-dot(k,k)*16.)*.7)*1.2;}
float T=smoothstep(.62,.85,lum)*step(.815,v.y)*step(v.y,.975)*step(.18,v.x)*step(v.x,.83);c+=T*exp(-pow((p.x-p.y*.25-fract(t*.17)*2.6+.9)*8.,2.))*vec3(1.,.75,.9)*.9;
float o=p.x+p.y*.55-tilt.x*.5-tilt.y*.3-fract(t*.085)*3.2+.7;c+=hue(o*1.3+.1)*exp(-o*o*22.)*.16*(.6+lum);
gl_FragColor=vec4(c,1.);}`;
  // eyes: [middle x, y, half width, half height] and [angle, where the lash line is]
  const C = {
    dawn: { kind: 0, A: [490 / 1024, 400 / 1024], aura: [1, .72, .32], eyes: [[504, 262, 23, 21, -.36, -.25], [547, 240, 18, 21, -.42, -.3]] },
    astral: { kind: 5, A: [500 / 1024, 210 / 1024], aura: [.62, .52, 1], eyes: [[468, 322, 31, 16, -.34, -.3], [564, 286, 29, 15, -.38, -.3]] },
    crown: { kind: 1, A: [430 / 1024, 330 / 1024], aura: [.35, .6, 1], eyes: [[493, 274, 30, 22, -.2, -.3]] },
    phoenix: { kind: 3, A: [520 / 1024, 400 / 1024], aura: [1, .48, .16], eyes: [[469, 414, 45, 20, -.2, -.35], [600, 391, 41, 20, -.2, -.35]] },
    maestro: { kind: 5, A: [560 / 1024, 200 / 1024], aura: [1, .74, .32], eyes: [[579, 250, 25, 15, .36, -.25], [660, 283, 19, 14, .36, -.25]] },
    dance: { kind: 6, A: [540 / 1024, 130 / 1024], aura: [.3, 1, .65], eyes: [[538, 258, 24, 15, -.5, -.25], [608, 214, 23, 15, -.5, -.25]] },
    eclipse: { kind: 4, A: [420 / 1024, 330 / 1024], aura: [.5, .58, 1], eyes: [[494, 337, 45, 24, -.45, -.3], [588, 278, 23, 24, -.5, -.3]] },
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
  const sheet = (x, s) => { x.fillRect(-s * .8, -s * 1.1, s * 1.6, s * 2.2); x.fillStyle = '#8a6a3a'; for (let i = 0; i < 6; i++) x.fillRect(-s * .6, (-.8 + i * .3) * s, s * 1.2, s * .05) };
  const maple = (x, s) => { x.beginPath(); for (let i = 0; i <= 10; i++) { const a = -PI / 2 + (i - 5) * PI / 5.6, r = i % 2 ? s * 1.15 : s * .45; x.lineTo(cos(a) * r, sin(a) * r) } x.lineTo(0, s * .9); x.closePath(); x.fill() };
  const spark = (x, X, Y, r, col, a) => { const q = x.createRadialGradient(X, Y, 0, X, Y, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(.25, `rgba(${col},${a * .8})`); q.addColorStop(1, `rgba(${col},0)`); x.fillStyle = q; x.fillRect(X - r, Y - r, r * 2, r * 2) };
  const bat = (x, s, f) => { x.beginPath(); x.moveTo(0, -s * .25); for (const d of [1, -1]) { const w = d * s, y = -f * s * .7; if (d < 0) x.moveTo(0, -s * .25); x.quadraticCurveTo(w * .5, y - s * .35, w * 1.5, y); x.quadraticCurveTo(w * 1.15, y * .5 + s * .02, w * 1.05, y * .4 + s * .3); x.quadraticCurveTo(w * .8, s * .05, w * .55, s * .32); x.quadraticCurveTo(w * .3, s * .1, 0, s * .45) } x.fill(); x.beginPath(); x.ellipse(0, 0, s * .17, s * .38, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(-s * .17, -s * .25); x.lineTo(-s * .13, -s * .6); x.lineTo(0, -s * .34); x.lineTo(s * .13, -s * .6); x.lineTo(s * .17, -s * .25); x.fill() };
  function falling(x, w, t, n, kinds, sz) { // petals and leaves turn in the air; every sixth is close to the eye, big and soft
    for (let i = 0; i < n; i++) { const near = i % 6 === 5, T = near ? 5.5 : 8 + R(i, 1) * 6, u = (t / T + R(i, 2)) % 1, y = (-.14 + u * 1.78) * w, X = (-.25 + R(i, 3) * 1.25 + u * .34 + sin(t * .9 + i) * .035) * w, s = w * sz * (near ? 2.5 : .65 + R(i, 4) * .7), [f, ...col] = kinds[i % kinds.length];
      x.save(); x.translate(X, y); x.rotate(t * (.5 + R(i, 5)) + i); x.scale(1, .25 + .75 * Math.abs(cos(t * (1.1 + R(i, 6)) + i))); x.globalAlpha = Math.min(1, u * 8, (1 - u) * 8) * (near ? .62 : .95); if (near) x.filter = `blur(${w * .006}px)`; x.fillStyle = cos(t * 1.4 + i) > 0 ? col[0] : col[1]; f(x, s); x.restore() }
  }
  function rising(x, w, t, n, x0, x1, y0, y1, col, sz, k) { x.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const T = 3 + R(i, k) * 4, u = (t / T + R(i, k + 1)) % 1, X = x0 + (x1 - x0) * R(i, k + 2) + sin(t * 1.3 + i * 2) * .03, Y = y0 + (y1 - y0) * u; spark(x, X * w, Y * w, w * sz * (.4 + R(i, k + 3)) * (1 - u * .5), col, sin(u * PI) * (.65 + .35 * sin(t * 9 + i * 5))) } x.globalCompositeOperation = 'source-over' }
  const feather = (x, s) => { x.beginPath(); x.moveTo(0, -s * 1.7); x.bezierCurveTo(s * .75, -s * .9, s * .6, s * .7, 0, s * 1.3); x.bezierCurveTo(-s * .6, s * .7, -s * .75, -s * .9, 0, -s * 1.7); x.fill(); x.fillStyle = '#fff3c4'; x.fillRect(-s * .06, -s * 1.2, s * .12, s * 3.1) };
  const fly = (x, s, f, a = 1) => { // a glowing butterfly; f: how open the wings are
    for (const d of [1, -1]) { x.save(); x.scale(d * (.42 + .58 * f), 1); const q = x.createRadialGradient(0, 0, 0, s * .4, -s * .3, s * 1.5); q.addColorStop(0, `rgba(240,250,255,${a})`); q.addColorStop(.5, `rgba(120,175,255,${a})`); q.addColorStop(1, `rgba(40,50,150,${a})`); x.fillStyle = q; x.strokeStyle = `rgba(20,18,60,${a})`; x.lineWidth = s * .09; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(s * .3, -s * 1.2, s * 1.4, -s * 1.4, s * 1.35, -s * .7); x.bezierCurveTo(s * 1.3, -s * .2, s * .6, 0, 0, s * .1); x.bezierCurveTo(s * .7, s * .1, s * 1, s * .5, s * .75, s * .85); x.bezierCurveTo(s * .5, s * 1.1, s * .1, s * .6, 0, s * .1); x.fill(); x.stroke(); x.restore() } x.fillStyle = `rgba(24,18,60,${a})`; x.beginPath(); x.ellipse(0, 0, s * .08, s * .5, 0, 0, 7); x.fill() };
  const twinkle = (x, s) => { x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? s * .28 : s * 1.3; x.lineTo(cos(a) * r, sin(a) * r) } x.closePath(); x.fill() };
  const FX = {
    astral(x, w, t) { rising(x, w, t, 44, -.06, 1.06, 1.55, -.02, '255,214,130', .013, 130); falling(x, w, t, 20, [[twinkle, '#ffe7a0', '#ffb93c'], [twinkle, '#e6e8ff', '#8f8cff'], [twinkle, '#fff6d8', '#ffd76a']], .017); // small stars ride on two golden orbits
      for (const [R1, R2, y, v, n] of [[.62, .13, .5, .5, 5], [.6, .17, 1.05, -.38, 6]]) for (let i = 0; i < n; i++) { const a = t * v + i * PI * 2 / n, b = sin(a) > -.3 ? 1 : .3, X = (.5 + cos(a) * R1) * w, Y = (y + sin(a) * R2 + cos(a) * .09) * w, s = w * (.017 + .007 * (i % 3)); for (let j = 9; j > 0; j--) { const c = a - j * .035 * Math.sign(v); spark(x, (.5 + cos(c) * R1) * w, (y + sin(c) * R2 + cos(c) * .09) * w, s * (1.5 - j * .12), '255,206,110', b * (.5 - j * .05)) } spark(x, X, Y, s * 2.8, i % 2 ? '150,140,255' : '255,206,110', .55 * b); x.save(); x.translate(X, Y); x.rotate(t * .8 + i); x.globalAlpha = b; x.fillStyle = i % 2 ? '#dfe0ff' : '#ffeeb8'; twinkle(x, s); x.restore() } },
    phoenix(x, w, t) { rising(x, w, t, 46, -.08, 1.08, 1.55, -.05, '255,150,50', .017, 80);
      const P = u => [(.5 + cos(u) * .68) * w, (.78 + sin(u) * .5 + sin(u * 2) * .12) * w], u = t * .75, a = sin(u) > -.2 ? 1 : .75; x.globalCompositeOperation = 'lighter'; // a small fire bird circles the card with a tail of flame
      for (let j = 34; j >= 0; j--) { const [X, Y] = P(u - j * .034); spark(x, X + sin(j * 1.3 + t * 7) * w * .006 * j * .12, Y + cos(j * 1.7 + t * 6) * w * .006 * j * .1, w * (.05 - j * .0011), j < 9 ? '255,190,80' : j < 20 ? '255,120,40' : '230,40,40', a * (.6 - j * .016)) }
      const [X, Y] = P(u), [X2, Y2] = P(u + .03), s = w * .036, fl = sin(t * 11) * .75; x.save(); x.translate(X, Y); x.rotate(Math.atan2(Y2 - Y, X2 - X)); x.globalAlpha = a; x.shadowColor = '#ff7a1e'; x.shadowBlur = s * .9; const wg = x.createRadialGradient(0, 0, 0, 0, 0, s * 2.3); wg.addColorStop(0, '#fffbe0'); wg.addColorStop(.35, '#ffc83c'); wg.addColorStop(.75, '#ff6a1a'); wg.addColorStop(1, '#d6200e'); x.globalCompositeOperation = 'source-over'; x.fillStyle = wg; for (const d of [1, -1]) { x.beginPath(); x.moveTo(s * .5, 0); x.quadraticCurveTo(s * .2, d * s * (1.1 + fl * .4), -s * .9, d * s * (1.9 + fl * .5)); x.quadraticCurveTo(-s * .5, d * s * .8, -s * .7, 0); x.fill() } x.beginPath(); x.ellipse(s * .1, 0, s * .95, s * .27, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(s * .9, -s * .2); x.lineTo(s * 1.6, 0); x.lineTo(s * .9, s * .2); x.fill(); x.restore(); x.globalCompositeOperation = 'source-over';
      falling(x, w, t, 18, [[feather, '#ff9a2e', '#e0401c'], [petal, '#ff5a3c', '#a5121f'], [petal, '#ffcf6a', '#f07a22']], .013) },
    eclipse(x, w, t) { rising(x, w, t, 40, -.06, 1.06, 1.55, .05, '165,190,255', .013, 110); falling(x, w, t, 14, [[petal, '#a9b4ff', '#6a6fdc'], [petal, '#dfe4ff', '#8f9af0']], .012);
      for (let i = 0; i < 7; i++) { const v = .32 + R(i, 7) * .2, a = t * v + i * 2.4, X = (.5 + cos(a) * (.5 + R(i, 8) * .16)) * w, Y = (.75 + sin(a * 1.3 + i) * .6 + sin(t * 3 + i) * .02) * w, s = w * (.028 + R(i, 9) * .024) * (1 + .25 * sin(a)); spark(x, X, Y, s * 2.6, '110,150,255', .28); x.save(); x.translate(X, Y); x.rotate(sin(a * 2) * .4 + (sin(a) > 0 ? -.35 : .35)); fly(x, s, .5 + .5 * sin(t * (8 + i) + i), .96); x.restore() } },
    maestro(x, w, t) { rising(x, w, t, 40, -.06, 1.06, 1.55, .0, '255,200,110', .014, 90); falling(x, w, t, 12, [[sheet, '#fff6df', '#e2cfa6'], [sheet, '#fffaf0', '#cdb98f']], .024); // a staff winds around the card and the notes swim along it
      for (const [P, n, d] of [[u => [(-.2 + u * 1.45) * w, (1.32 - sin(u * PI) * .16 + sin(u * 8 - t * 1.6) * .03) * w], 7, 1], [u => [(1.2 - u * .5) * w, (.95 - u * 1.05 + sin(u * 7 - t * 1.4) * .03) * w], 4, 0]]) { x.globalCompositeOperation = 'lighter'; x.lineWidth = w * .0024; for (let l = 0; l < 5; l++) for (let s = 0; s < 30; s++) { const u = s / 30, a = P(u), b = P(u + 1 / 30), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = (l - 2) * w * .015, nx = -(b[1] - a[1]) / L * o, ny = (b[0] - a[0]) / L * o; x.strokeStyle = `rgba(255,206,110,${sin(u * PI) * .7})`; x.beginPath(); x.moveTo(a[0] + nx, a[1] + ny); x.lineTo(b[0] + nx, b[1] + ny); x.stroke() } x.globalCompositeOperation = 'source-over';
        for (let i = 0; i < n; i++) { const u = (t * .11 + i / n) % 1, [X, Y] = P(u), s = w * (.017 + (i % 3) * .004); x.save(); x.translate(X, Y + (i % 5 - 2) * w * .01); x.rotate(sin(t * 1.8 + i) * .16); x.globalAlpha = sin(u * PI) ** .5; x.fillStyle = x.strokeStyle = '#ffedb8'; x.shadowColor = '#ff9d2c'; x.shadowBlur = w * .025; x.lineWidth = s * .3; x.beginPath(); x.ellipse(0, 0, s, s * .72, -.4, 0, 7); x.fill(); x.beginPath(); x.moveTo(s * .88, -s * .2); x.lineTo(s * .88, -s * 3.2); if (i % 2) x.quadraticCurveTo(s * 1.1, -s * 2.3, s * 2, -s * 1.9); else { x.lineTo(s * 3, -s * 3.6); x.lineTo(s * 3, -s * .6) } x.stroke(); if (!(i % 2)) { x.beginPath(); x.ellipse(s * 2.12, -s * .4, s, s * .72, -.4, 0, 7); x.fill() } x.restore() } } },
    dance(x, w, t) { rising(x, w, t, 40, -.06, 1.06, 1.55, .0, '110,255,180', .014, 90); falling(x, w, t, 14, [[petal, '#f4fff8', '#bfe8d0'], [petal, '#7dffc0', '#1b9a62']], .013);
      for (const [P, n] of [[u => [(-.2 + u * 1.45) * w, (1.32 - sin(u * PI) * .16 + sin(u * 8 - t * 1.6) * .03) * w], 6], [u => [(1.2 - u * .5) * w, (.95 - u * 1.05 + sin(u * 7 - t * 1.4) * .03) * w], 4]]) { x.globalCompositeOperation = 'lighter'; for (const [lw, a, c] of [[.012, .22, '60,255,160'], [.0035, .95, '215,255,235']]) { x.lineWidth = w * lw; for (let s = 0; s < 30; s++) { const u = s / 30, p = P(u), q = P(u + 1 / 30); x.strokeStyle = `rgba(${c},${sin(u * PI) * a})`; x.beginPath(); x.moveTo(...p); x.lineTo(...q); x.stroke() } } x.globalCompositeOperation = 'source-over';
        for (let i = 0; i < n; i++) { const u = (t * .1 + i / n) % 1, [X, Y] = P(u), s = w * (.02 + (i % 3) * .005); x.save(); x.translate(X, Y); x.rotate(sin(t * 1.6 + i) * .5); x.globalAlpha = sin(u * PI) ** .5; x.shadowColor = '#1effa0'; x.shadowBlur = w * .025; x.fillStyle = '#12a867'; x.beginPath(); for (const [a, b] of [[0, -2], [.9, -.6], [.7, 1], [0, 2], [-.7, 1], [-.9, -.6]]) x.lineTo(a * s, b * s); x.fill(); x.shadowBlur = 0; x.fillStyle = '#b8ffdc'; x.beginPath(); for (const [a, b] of [[0, -2], [-.9, -.6], [-.1, 0]]) x.lineTo(a * s, b * s); x.fill(); x.fillStyle = '#4ff0a6'; x.beginPath(); for (const [a, b] of [[0, -2], [.9, -.6], [-.1, 0]]) x.lineTo(a * s, b * s); x.fill(); x.restore() } } },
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
  // the big card in 3D (scene.js). While it loads, or where it cannot run, the flat living card above is shown
  let no3 = false, on3 = false, s3 = -1, wait3 = 0, wake = null, down = [0, 0];
  const prep = async id => { if (no3 || typeof SCENE === 'undefined' || SCENE.lost) throw 0; SCENE.path = 'art/ultra3d/'; if (!await (wake ||= SCENE.start($('u3d')))) { no3 = true; throw 0 } await SCENE.load(id); if (big && big !== id) { SCENE.drop(id); throw 0 } for (const k of SCENE.ids) if (k !== id) SCENE.drop(k) };
  const ready = id => Promise.race([prep(id), new Promise(y => setTimeout(y, 2500))]).catch(() => {});
  const place = () => { const r = $('ucard').getBoundingClientRect(); SCENE.box = { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height } };
  function show3(id, won) { if (big !== id || on3 || SCENE.lost || !SCENE.has(id)) return; on3 = true; s3 = -1; wait3 = won ? .12 : .8; $('u3d').hidden = $('zplay').hidden = false; $('zoom').classList.add('in3d'); $('ucard').style.transform = 'none'; place(); SCENE.size() }
  function hide3() { on3 = false; $('u3d').hidden = $('zplay').hidden = true; $('zoom').classList.remove('in3d') }
  function play() { if (on3 && s3 < 0) { s3 = 0; wait3 = 0; $('zplay').disabled = true; api.sound?.() } }
  function tick3(ms) { const d = Math.min(.05, ms / 1000); t += d; if (SCENE.lost) { hide3(); size(); return }
    if (s3 >= 0) { s3 += d; if (s3 > SCENE.LONG) s3 = -1 } else if (wait3 > 0 && (wait3 -= d) <= 0) play(); $('zplay').disabled = s3 >= 0;
    if (ms > 30 && ms < 400) { if (++slow > 40 && SCENE.q > .5) { SCENE.q *= .75; slow = 0; SCENE.size() } } else slow = Math.max(0, slow - 1);
    if (!held) { tx = sin(t * .6) * .45; ty = cos(t * .47) * .3 } x += (tx - x) * .07; y += (ty - y) * .07; place(); SCENE.draw(big, t, s3, [x, y]) }
  function open(id, won) { hide3(); big = id; held = false; $('zlive').hidden = false; $('zoom').style.setProperty('--g', `rgb(${C[id].aura.map(v => Math.round(v * 255))})`); size(); const z = $('zoom'); z.classList.remove('won'); if (won) { void z.offsetWidth; z.classList.add('won') } const T0 = performance.now(); prep(id).then(() => won ? setTimeout(() => show3(id, won), Math.max(0, 1080 - performance.now() + T0)) : show3(id)).catch(() => {}) }
  function close() { big = null; hide3(); $('zlive').hidden = true; $('zoom').classList.remove('won') }
  function thumb(box, id) { load(id).then(() => { if (!ok) return; const c = document.createElement('canvas'); c.width = 200; c.height = 280; draw(c, id, t, [0, 0], true); box.append(c); small.push({ c, id }) }).catch(() => {}) }
  function tick(now) {
    const ms = now - last; last = now; for (let i = small.length; i--;) if (!small[i].c.isConnected) small.splice(i, 1); if (!big && !small.length) return; t += Math.min(.05, ms / 1000);
    if (!big) { const s = small[turn++ % small.length], r = s.c.getBoundingClientRect(); if (r.width && r.bottom > 0 && r.top < innerHeight) draw(s.c, s.id, t + s.id.length, [0, 0], true); return }
    if (on3) { tick3(ms); return }
    if (ms > 30 && ms < 400) { if (++slow > 45 && q > .45) { q *= .75; slow = 0; size() } } else slow = Math.max(0, slow - 1); // a slow phone gets a coarser picture, not a jerky one
    if (!held) { tx = sin(t * .7) * .45; ty = cos(t * .53) * .3 } x += (tx - x) * .08; y += (ty - y) * .08;
    $('ucard').style.transform = `rotateY(${(x * 11).toFixed(2)}deg) rotateX(${(-y * 8).toFixed(2)}deg)`; $('uface').style.setProperty('--a', (t * 40 % 360).toFixed(1) + 'deg'); draw($('upic'), big, t, [x, y]); fx($('uover'), big, t, .16);
  }
  $('zlive').addEventListener('pointermove', e => { const r = $('zlive').getBoundingClientRect(), k = v => Math.max(-1, Math.min(1, v * 1.6)); tx = k((e.clientX - r.left) / r.width - .5); ty = k((e.clientY - r.top) / r.height - .5); held = true }); for (const e of ['pointerleave', 'pointercancel', 'pointerup']) $('zlive').addEventListener(e, () => { held = false }); addEventListener('resize', () => { if (big) size(); if (on3) SCENE.size() });
  // in 3D the whole screen steers, a click or tap on the card plays the effects
  $('zoom').addEventListener('pointermove', e => { if (!on3) return; const k = v => Math.max(-1, Math.min(1, v)); tx = k((e.clientX / innerWidth - .5) * 2.2); ty = k((e.clientY / innerHeight - .5) * 2); held = true }); for (const e of ['pointerleave', 'pointercancel', 'pointerup']) $('zoom').addEventListener(e, v => { if (e !== 'pointerup' || v.pointerType !== 'mouse') held = false });
  $('zlive').addEventListener('pointerdown', e => { down = [e.clientX, e.clientY] }); $('zlive').addEventListener('click', e => { if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 12) play() }); $('zplay').addEventListener('click', play);
  const api = { ids: Object.keys(C), has, im: id => C[id].im, load, draw, fx, shut, open, close, ready, play, get solid() { return on3 }, get act() { return s3 }, thumb, tick, get live() { return ok }, get big() { return big } };
  return api;
})();
