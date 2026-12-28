// Clear water seen from straight above, lit by a hard equatorial sun.
// 1. a small wave simulation holds what fingers and drops do to the surface
// 2. a light grid is bent through that surface and lands on the floor: the caustics
// 3. the floor (a painted canvas) is seen through the same bent surface
// No library; needs WebGL2 with half-float targets, otherwise the caller keeps its still image.

const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+17.;a*=.5;}return s;}`;

// Slope of the surface: slow swell written as formula + simulated ripples read from the texture.
const SURFACE = `
uniform sampler2D uSim; uniform float uTime, uAspect, uSwell; uniform vec2 uTexel;
vec2 swell(vec2 p){
 vec2 g=vec2(0); float a=1.; 
 for(int i=0;i<7;i++){ float fi=float(i);
  float th=fi*2.399+.6; vec2 d=vec2(cos(th),sin(th)); float k=4.2*pow(1.36,fi), w=.95*sqrt(k)*(i%2==0?1.:-1.);
  float ph=dot(d,p)*k+w*uTime+sin(dot(d.yx,p)*k*.37+fi)*.9;
  g+=d*cos(ph)*a; a*=.86; }
 return g*uSwell;}
vec2 slope(vec2 uv){
 float l=texture(uSim,uv-vec2(uTexel.x,0)).r, r=texture(uSim,uv+vec2(uTexel.x,0)).r;
 float b=texture(uSim,uv-vec2(0,uTexel.y)).r, t=texture(uSim,uv+vec2(0,uTexel.y)).r;
 return swell(uv*vec2(uAspect,1.))+vec2(r-l,t-b)*5.;}`;

const QUAD_VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){uv=p*.5+.5;gl_Position=vec4(p,0,1);}`;

const SIM_FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uSim; uniform vec2 uTexel; uniform vec4 uDrop; uniform float uAspect;
void main(){ vec4 s=texture(uSim,uv);
 float n=texture(uSim,uv+vec2(uTexel.x,0)).r+texture(uSim,uv-vec2(uTexel.x,0)).r+texture(uSim,uv+vec2(0,uTexel.y)).r+texture(uSim,uv-vec2(0,uTexel.y)).r;
 s.g+=(n*.25-s.r)*1.7; s.g*=.985; s.r+=s.g; s.r*=.997;
 if(uDrop.w!=0.){ float d=length((uv-uDrop.xy)*vec2(uAspect,1.))/uDrop.z; s.r+=uDrop.w*exp(-d*d*3.); }
 o=s; }`;

// Brightness = how much the bent light sheet was squeezed, worked out per vertex so the mesh never shows.
const CAUST_VS = `#version 300 es
precision highp float; in vec2 g; out float vl; uniform float uFocus;
${SURFACE}
vec2 land(vec2 uv){ return uv*vec2(uAspect,1.)-slope(clamp(uv,0.,1.))*uFocus; }
void main(){ float e=.004; vec2 q=land(g), x=(land(g+vec2(e/uAspect,0))-land(g-vec2(e/uAspect,0)))/(2.*e), y=(land(g+vec2(0,e))-land(g-vec2(0,e)))/(2.*e);
 vl=min(1./max(abs(x.x*y.y-x.y*y.x),.11),9.); gl_Position=vec4(q/vec2(uAspect,1.)*2.-1.,0,1);} `;
const CAUST_FS = `#version 300 es
precision highp float; in float vl; out vec4 o; void main(){ o=vec4(vl*.16,0,0,1); }`;

const VIEW_FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D uFloor,uCaust,uBeauty,uNormal; uniform float uDepth,uMurk,uHasBottle,uUv; uniform vec4 uPose; uniform vec2 uPoseSize; uniform vec3 uMurkCol;
${SURFACE}${NOISE}
vec2 toBottle(vec2 p){ vec2 d=(p-uPose.xy)*vec2(uAspect,1.); float c=cos(uPose.z),s=sin(uPose.z); d=vec2(c*d.x+s*d.y,-s*d.x+c*d.y); return d/uPoseSize+.5; }
float inside(vec2 b){ vec2 e=step(vec2(0),b)*step(b,vec2(1)); return e.x*e.y; }
vec3 floorLit(vec2 p){
 float c=texture(uCaust,p).r/.16;
 vec3 f=texture(uFloor,vec2(p.x,1.-p.y)).rgb;
 float sh=0.; if(uHasBottle>.5){ vec2 b=toBottle(p+vec2(-.030/uAspect,.055)); sh=textureLod(uBeauty,vec2(b.x,1.-b.y),4.5).a*inside(b); sh=smoothstep(.05,.75,sh)*.42; }
 vec3 lit=f*(.80+.22*min(c,1.8)*(1.-sh)); lit*=1.-sh*.75;
 lit+=vec3(.16,.21,.17)*smoothstep(1.15,3.6,c)*1.5*(1.-sh);
 return lit; }
void main(){
 vec2 s=slope(uv); vec2 bend=-s*uDepth*.62*vec2(1./uAspect,1.);
 vec3 n=normalize(vec3(-s*1.6,1.));
 vec2 fp=uv+bend; float gloss=0.; vec4 be=vec4(0); float glass=0.;
 if(uHasBottle>.5){
  vec2 b=toBottle(uv+bend*.18); float in_=inside(b); vec2 tb=vec2(b.x,1.-b.y);
  if(in_>.5){ be=texture(uBeauty,tb); vec3 bn=texture(uNormal,tb,1.).rgb*2.-1.; glass=smoothstep(.04,.6,be.a);
   float c=cos(uPose.z),sn=sin(uPose.z); vec2 k=vec2(c*bn.x-sn*bn.z,sn*bn.x+c*bn.z); k/=max(1.,length(k)/.8);
   fp=mix(fp,uv+bend-k*vec2(1./uAspect,1.)*.085*(1.+dot(k,k)),glass); }
 }
 vec3 col=vec3(floorLit(fp).r, floorLit(fp+bend*.018).g, floorLit(fp+bend*.036).b);
 col*=vec3(.93,.985,1.);
 float m=uMurk; if(m>.001){
  float cloud=fbm(uv*vec2(uAspect,1.)*3.+vec2(uTime*.05,-uTime*.03)+s*.35), grit=noise(uv*vec2(uAspect,1.)*330.+uTime*.5);
  float vis=exp(-m*(2.2+5.2*cloud)); vec3 mc=uMurkCol*(.72+.55*cloud+.10*s.x);
  mc+=vec3(.10,.09,.06)*smoothstep(.62,.95,grit); col=mix(mc,col,vis); }
 float spec=pow(max(dot(n,normalize(vec3(-.42,.50,.76))),0.),90.);
 float sky=pow(1.-n.z,1.5)*.55; col=mix(col,vec3(.80,.94,1.),clamp(sky,0.,.35)); col+=spec*.85;
 if(uHasBottle>.5){ float solid=smoothstep(.86,.985,be.a); vec3 lab=be.rgb/max(be.a,.001);
  float hl=smoothstep(.62,1.,max(max(lab.r,lab.g),lab.b))*(1.-solid)*glass;
  col=mix(col,col*1.05+vec3(.02,.04,.05),glass*(1.-solid)); col+=hl*vec3(.75,.9,1.)*.75; 
  float cl=texture(uCaust,uv).r/.16; col=mix(col,lab*(.86+.12*cl),solid); }
 if(uUv>.001){ col=mix(col,col*vec3(.62,.70,1.18)+vec3(.05,.02,.20),uUv); }
 o=vec4(clamp(col,0.,1.),1); }`;

function program(gl, vs, fs, attr) {
  const p = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, attr); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
  return { p, u };
}
const loadImage = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export class Water {
  /** opts.paintFloor(ctx,w,h) draws the floor. opts.bottle={beauty,normal,pose(w,h)->{x,y,angle,height}} */
  constructor(canvas, opts) {
    this.c = canvas; this.o = { depth: 0.05, focus: 0.24, swell: 0.17, murk: 0, maxPixels: 1.5e6, ...opts };
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl || !gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("no webgl2 float");
    this.gl = gl; this.murk = this.o.murk; this.uv = 0; this.drops = []; this.time = 20; this.running = false; this.scale = 1; this.slow = 0;
    this.sim = program(gl, QUAD_VS, SIM_FS, "p"); this.cau = program(gl, CAUST_VS, CAUST_FS, "g"); this.view = program(gl, QUAD_VS, VIEW_FS, "p");
    this.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.floorCanvas = document.createElement("canvas"); this.floorTex = this.tex(gl.LINEAR); this.empty = this.tex(gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    this.resize();
  }
  tex(f) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
  target(w, h) { const gl = this.gl, t = this.tex(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f, w, h }; }
  async loadBottle() { if (!this.o.bottle) return; const gl = this.gl; const [b, n] = await Promise.all([loadImage(this.o.bottle.beauty), loadImage(this.o.bottle.normal)]);
    this.ratio = b.width / b.height;
    const up = (img, mip) => { const t = this.tex(gl.LINEAR); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, mip); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t; };
    this.beauty = up(b, true); this.normal = up(n, false); }
  resize() {
    const gl = this.gl, r = this.c.getBoundingClientRect(); const cw = Math.max(2, r.width), ch = Math.max(2, r.height);
    let d = Math.min(window.devicePixelRatio || 1, 2) * this.scale; d = Math.min(d, Math.sqrt(this.o.maxPixels / (cw * ch)));
    const w = Math.round(cw * d), h = Math.round(ch * d); if (w === this.w && h === this.h && !this.dirty) return;
    this.w = w; this.h = h; this.dirty = false; this.c.width = w; this.c.height = h; this.aspect = w / h;
    for (const t of [this.a, this.b, this.ct]) if (t) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); }
    const sh = this.aspect > 1 ? 150 : 230, sw = Math.round(sh * this.aspect); this.a = this.target(sw, sh); this.b = this.target(sw, sh);
    const k = Math.min(1, 760 / Math.max(w, h)); this.ct = this.target(Math.round(w * k), Math.round(h * k));
    const gx = this.aspect > 1 ? 200 : 110, gy = this.aspect > 1 ? 120 : 200; const v = new Float32Array((gx + 1) * (gy + 1) * 2), ix = new Uint32Array(gx * gy * 6);
    let q = 0; for (let y = 0; y <= gy; y++) for (let x = 0; x <= gx; x++) { v[q++] = x / gx * 1.16 - .08; v[q++] = y / gy * 1.16 - .08; }
    q = 0; for (let y = 0; y < gy; y++) for (let x = 0; x < gx; x++) { const a = y * (gx + 1) + x; ix.set([a, a + 1, a + gx + 1, a + 1, a + gx + 2, a + gx + 1], q); q += 6; }
    this.gb ??= gl.createBuffer(); this.gi ??= gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.gb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.gi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); this.gn = ix.length;
    this.paint();
  }
  paint() { const gl = this.gl, f = this.floorCanvas; f.width = this.w; f.height = this.h; this.o.paintFloor(f.getContext("2d"), this.w, this.h);
    gl.bindTexture(gl.TEXTURE_2D, this.floorTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f); }
  /** x,y in 0..1 from the top-left of the canvas */
  drop(x, y, radius = .035, strength = .05) { if (this.drops.length < 12) this.drops.push([x, 1 - y, radius, strength]); }
  use(pr, tex) { const gl = this.gl; gl.useProgram(pr.p); const u = pr.u; let i = 0;
    for (const [n, t] of Object.entries(tex)) if (u[n]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[n], i++); }
    if (u.uTexel) gl.uniform2f(u.uTexel, 1 / this.a.w, 1 / this.a.h); if (u.uAspect) gl.uniform1f(u.uAspect, this.aspect); if (u.uTime) gl.uniform1f(u.uTime, this.time);
    if (u.uSwell) gl.uniform1f(u.uSwell, this.o.swell); if (u.uDepth) gl.uniform1f(u.uDepth, this.o.depth); if (u.uFocus) gl.uniform1f(u.uFocus, this.o.focus); return u; }
  draw(dst, buf, count, indexed) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : this.w, dst ? dst.h : this.h);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    if (indexed) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.gi); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0); } else gl.drawArrays(gl.TRIANGLES, 0, count); }
  frame(dt) {
    const gl = this.gl; this.time += dt;
    const steps = Math.min(4, Math.max(1, Math.round(dt * 90)));
    for (let i = 0; i < steps; i++) { const u = this.use(this.sim, { uSim: this.a.t }); const d = this.drops.shift() || [0, 0, 1, 0]; gl.uniform4f(u.uDrop, ...d); this.draw(this.b, this.quad, 3); [this.a, this.b] = [this.b, this.a]; }
    this.use(this.cau, { uSim: this.a.t }); gl.bindFramebuffer(gl.FRAMEBUFFER, this.ct.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); this.draw(this.ct, this.gb, this.gn, true); gl.disable(gl.BLEND);
    const has = !!this.beauty; const u = this.use(this.view, { uSim: this.a.t, uFloor: this.floorTex, uCaust: this.ct.t, uBeauty: this.beauty || this.empty, uNormal: this.normal || this.empty });
    gl.uniform1f(u.uHasBottle, has ? 1 : 0); gl.uniform1f(u.uMurk, this.murk); gl.uniform1f(u.uUv, this.uv); gl.uniform3f(u.uMurkCol, .47, .40, .25);
    if (has) { const p = this.o.bottle.pose(this.c.clientWidth, this.c.clientHeight, this.time); gl.uniform4f(u.uPose, p.x, 1 - p.y, p.angle, 0); gl.uniform2f(u.uPoseSize, p.height * this.ratio, p.height); }
    this.draw(null, this.quad, 3);
  }
  start() { if (this.running) return; this.running = true; let last = performance.now();
    const tick = (t) => { if (!this.running) return; const ms = t - last; last = t; this.o.onFrame?.(this, t); this.frame(Math.min(.05, ms / 1000));
      // cheap phones: drop the resolution instead of the frame rate
      this.slow = ms > 26 ? this.slow + 1 : Math.max(0, this.slow - 1); if (this.slow > 24 && this.scale > .45) { this.scale *= .78; this.slow = 0; this.dirty = true; this.resize(); }
      this.raf = requestAnimationFrame(tick); }; this.raf = requestAnimationFrame(tick); }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }
}
