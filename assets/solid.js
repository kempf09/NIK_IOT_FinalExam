// Solid: a small 3D renderer for figures (WebGL, no library). Z is up, lengths are free units (mm in the robot topics).
// One hidden WebGL canvas draws every figure and is copied into the figure's own 2D canvas, so the number of figures is not limited.
//
// A figure ("spec"): { label, ratio, cam: { yaw, pitch, at: [x, y, z], r }, build(b, state), play?: { secs, at(u) -> state, text(u) }, cap? }
//   build() adds parts with b.rod, b.drum, b.beam, b.block, b.ball, b.arrow, b.turn, b.tube, b.surface and names points with b.label.
//   b.over = true: the parts that follow are seen through everything (coordinate frames). picks: [[text, state]] adds a row of buttons.
// Solid.view(host, spec, sketch) -> { set(state), draw(), stop() }: `sketch` is the plain drawing shown by the "Vázlat" button.
// Solid.mount(root, specs) turns every [data-solid="name"] in root into a view; the drawing already inside becomes its sketch.
(function () {
  "use strict";
  const D = Math.PI / 180, FOV = 24 * D;
  // ---------- vectors ----------
  const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const side = (z) => unit(cross(Math.abs(z[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], z)); // some direction at right angles to z

  // ---------- geometry: flat arrays of triangles (position, normal) ----------
  function Tris() { this.p = []; this.n = []; }
  Tris.prototype.tri = function (a, b, c, na, nb, nc) { this.p.push(...a, ...b, ...c); this.n.push(...na, ...nb, ...nc); };
  Tris.prototype.quad = function (a, b, c, d, na, nb, nc, nd) { this.tri(a, b, c, na, nb, nc); this.tri(a, c, d, na, nc, nd); };
  Tris.prototype.done = function () { return { p: new Float32Array(this.p), n: new Float32Array(this.n), k: this.p.length / 3 }; };

  // Surface of revolution about Z. prof: [[radius, z], …] with the outside on the right of the direction of travel.
  function lathe(prof, seg) {
    const T = new Tris(), N = [];
    for (let i = 0; i + 1 < prof.length; i++) { const dr = prof[i + 1][0] - prof[i][0], dz = prof[i + 1][1] - prof[i][1], l = Math.hypot(dr, dz) || 1; N.push([dz / l, -dr / l]); }
    const at = (i, j) => { // normal at point j of piece i: smooth across small bends, sharp at edges
      const o = N[j > i ? i + 1 : i - 1], n = N[i];
      if (!o || o[0] * n[0] + o[1] * n[1] < 0.8) return n;
      const x = o[0] + n[0], y = o[1] + n[1], l = Math.hypot(x, y); return [x / l, y / l];
    };
    for (let i = 0; i < N.length; i++) {
      const A = prof[i], B = prof[i + 1], na = at(i, i), nb = at(i, i + 1);
      for (let s = 0; s < seg; s++) {
        const u = s / seg * 2 * Math.PI, v = (s + 1) / seg * 2 * Math.PI, cu = Math.cos(u), su = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v);
        T.quad([A[0] * cu, A[0] * su, A[1]], [A[0] * cv, A[0] * sv, A[1]], [B[0] * cv, B[0] * sv, B[1]], [B[0] * cu, B[0] * su, B[1]],
          [na[0] * cu, na[0] * su, na[1]], [na[0] * cv, na[0] * sv, na[1]], [nb[0] * cv, nb[0] * sv, nb[1]], [nb[0] * cu, nb[0] * su, nb[1]]);
      }
    }
    return T.done();
  }
  // Convex outline [[x, y, nx, ny], …] made into a plate of thickness t along Z, edges chamfered by c.
  function plate(o, t, c) {
    const T = new Tris(), h = t / 2, n = o.length, up = [0, 0, 1], dn = [0, 0, -1], q = Math.SQRT1_2;
    const P = (i, z, k) => [o[i % n][0] - o[i % n][2] * k, o[i % n][1] - o[i % n][3] * k, z], M = (i, s, z) => [o[i % n][2] * s, o[i % n][3] * s, z];
    for (let i = 0; i < n; i++) {
      const j = i + 1;
      T.quad(P(i, -h + c, 0), P(j, -h + c, 0), P(j, h - c, 0), P(i, h - c, 0), M(i, 1, 0), M(j, 1, 0), M(j, 1, 0), M(i, 1, 0));
      T.quad(P(i, h - c, 0), P(j, h - c, 0), P(j, h, c), P(i, h, c), M(i, q, q), M(j, q, q), M(j, q, q), M(i, q, q));
      T.quad(P(i, -h, c), P(j, -h, c), P(j, -h + c, 0), P(i, -h + c, 0), M(i, q, -q), M(j, q, -q), M(j, q, -q), M(i, q, -q));
      T.tri(P(0, h, c), P(i, h, c), P(j, h, c), up, up, up); T.tri(P(0, -h, c), P(j, -h, c), P(i, -h, c), dn, dn, dn);
    }
    return T.done();
  }
  function arcPts(cx, cy, r, a0, a1, n) { const o = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * D; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a)]); } return o; }
  // Piece of a ring about Z with a tip at its end (and at its start if both).
  function turnGeo(R, r, a0, a1, both) {
    const T = new Tris(), n = Math.max(8, Math.round(Math.abs(a1 - a0) / 7)), m = 8, tip = r * 5.5 / R / D, s0 = both ? a0 + tip : a0, s1 = a1 - tip;
    const at = (a, f) => { const c = Math.cos(a * D), s = Math.sin(a * D), x = Math.cos(f), z = Math.sin(f); return [[(R + r * x) * c, (R + r * x) * s, r * z], [x * c, x * s, z]]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const A = s0 + (s1 - s0) * i / n, B = s0 + (s1 - s0) * (i + 1) / n, f = j / m * 2 * Math.PI, g = (j + 1) / m * 2 * Math.PI, a = at(A, f), b = at(B, f), c = at(B, g), d = at(A, g);
      T.quad(a[0], b[0], c[0], d[0], a[1], b[1], c[1], d[1]);
    }
    (both ? [[s1, a1], [s0, a0]] : [[s1, a1]]).forEach(([b, e]) => {
      const w = r * 2.7, E = [R * Math.cos(e * D), R * Math.sin(e * D), 0], c = Math.cos(b * D), s = Math.sin(b * D);
      const P = (f) => [(R + w * Math.cos(f)) * c, (R + w * Math.cos(f)) * s, w * Math.sin(f)], N = (f) => [Math.cos(f) * c, Math.cos(f) * s, Math.sin(f)], bk = unit(sub([R * c, R * s, 0], E));
      for (let j = 0; j < 14; j++) { const f = j / 14 * 2 * Math.PI, g = (j + 1) / 14 * 2 * Math.PI; T.tri(P(f), P(g), E, N(f), N(g), N(f)); T.tri([R * c, R * s, 0], P(g), P(f), bk, bk, bk); }
    });
    return T.done();
  }
  const cache = new Map();
  const geo = (key, make) => { let g = cache.get(key); if (!g) { g = make(); cache.set(key, g); } return g; };
  const ROD = () => geo("rod", () => lathe([[0, 0], [1, 0], [1, 1], [0, 1]], 28));
  const CONE = () => geo("cone", () => lathe([[0, 0], [1, 0], [0, 1]], 24));
  const BALL = () => geo("ball", () => lathe(Array.from({ length: 15 }, (_, i) => [Math.cos((i / 14 - 0.5) * Math.PI), Math.sin((i / 14 - 0.5) * Math.PI)]), 24));

  // ---------- scene builder ----------
  function Builder(col) { this.parts = []; this.labels = []; this.c = col; this.f = (p) => p; this.fd = (v) => v; }
  Object.assign(Builder.prototype, {
    // everything added afterwards is turned about the Z axis by this angle
    spin(deg) { const c = Math.cos(deg * D), s = Math.sin(deg * D), f = (p) => [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; this.f = f; this.fd = f; },
    shift(v) { this.f = (p) => add(p, v, 1); this.fd = (d) => d; },
    put(g, o, x, y, z, s, col, a) { // geometry g with axes x, y, z (unit, right-handed) scaled by s
      o = this.f(o); x = this.fd(x); y = this.fd(y); z = this.fd(z);
      this.parts.push({ g, a: a === undefined ? 1 : a, col, over: !!this.over, air: !!(this.over || this.air), m: [x[0] * s[0], x[1] * s[0], x[2] * s[0], 0, y[0] * s[1], y[1] * s[1], y[2] * s[1], 0, z[0] * s[2], z[1] * s[2], z[2] * s[2], 0, o[0], o[1], o[2], 1],
        n: [x[0] / s[0], x[1] / s[0], x[2] / s[0], y[0] / s[1], y[1] / s[1], y[2] / s[1], z[0] / s[2], z[1] / s[2], z[2] / s[2]] });
    },
    rod(p, q, r, col, a) { const v = sub(q, p), l = len(v); if (l < 0.5) return; const z = unit(v), x = side(z); this.put(ROD(), p, x, cross(z, x), z, [r, r, l], col, a); },
    // round housing about an axis, centred on p; prof is rounded at both ends
    drum(p, ax, r, l, col, a) {
      const b = Math.min(r, l) * 0.16, z = unit(ax), x = side(z);
      this.put(geo("d" + r + "|" + l, () => lathe([[0, -l / 2], [r - b, -l / 2], [r - b * 0.3, -l / 2 + b * 0.3], [r, -l / 2 + b], [r, l / 2 - b], [r - b * 0.3, l / 2 - b * 0.3], [r - b, l / 2], [0, l / 2]], 36)), p, x, cross(z, x), z, [1, 1, 1], col, a);
    },
    cone(p, q, r1, r2, col, a) { // tapered tube
      const v = sub(q, p), l = Math.round(len(v)), z = unit(v), x = side(z);
      this.put(geo("t" + r1 + "|" + r2 + "|" + l, () => lathe([[0, 0], [r1, 0], [r2, l], [0, l]], 32)), p, x, cross(z, x), z, [1, 1, 1], col, a);
    },
    // arm piece between two parallel joints: rounded ends w1, w2 (half widths), thickness t along the joint axis
    beam(p, q, ax, w1, w2, t, col, a) {
      const v = sub(q, p), l = Math.round(len(v)), x = unit(v), z = unit(ax), f = Math.acos((w1 - w2) / l) / D;
      this.put(geo("b" + [l, w1, w2, t], () => plate(arcPts(l, 0, w2, -f, f, 14).concat(arcPts(0, 0, w1, f, 360 - f, 14)), t, t * 0.14)), p, x, cross(z, x), z, [1, 1, 1], col, a);
    },
    // block centred on p; x and z: directions of its sides, s: sizes
    block(p, x, z, s, col, a, c) {
      c = c === undefined ? Math.min(s[0], s[1], s[2]) * 0.12 : c;
      const w = s[0] / 2, h = s[1] / 2, r = c;
      this.put(geo("k" + s + "|" + c, () => plate([].concat(arcPts(w - r, -h + r, r, -90, 0, 3), arcPts(w - r, h - r, r, 0, 90, 3), arcPts(-w + r, h - r, r, 90, 180, 3), arcPts(-w + r, -h + r, r, 180, 270, 3)), s[2], c)), p, unit(x), cross(unit(z), unit(x)), unit(z), [1, 1, 1], col, a);
    },
    ball(p, r, col, a) { this.put(BALL(), p, [1, 0, 0], [0, 1, 0], [0, 0, 1], [r, r, r], col, a); },
    arrow(p, q, r, col, both) {
      const v = sub(q, p), l = len(v), z = unit(v), x = side(z), y = cross(z, x), t = Math.min(r * 5, l * 0.45);
      this.rod(both ? add(p, z, t) : p, add(q, z, -t), r, col);
      this.put(CONE(), add(q, z, -t), x, y, z, [r * 2.6, r * 2.6, t], col);
      if (both) this.put(CONE(), add(p, z, t), x, cross([-z[0], -z[1], -z[2]], x), [-z[0], -z[1], -z[2]], [r * 2.6, r * 2.6, t], col);
    },
    // turning arrow about an axis; from: direction of angle 0
    turn(p, ax, R, r, a0, a1, col, from, both) {
      const z = unit(ax); let x = from ? unit(sub(from, z.map((k) => k * dot(from, z)))) : side(z);
      this.put(geo("a" + [R, r, a0, a1, !!both], () => turnGeo(R, r, a0, a1, both)), p, x, cross(z, x), z, [1, 1, 1], col);
    },
    // tube along points, for paths; dash: length of one piece when broken. Casts no shadow.
    tube(pts, r, col, dash, a) {
      const T = new Tris(), m = 8, air = this.air, run = (L) => {
        if (L.length < 2) return;
        const ring = L.map((p, i) => { const z = unit(sub(L[Math.min(i + 1, L.length - 1)], L[Math.max(i - 1, 0)])), x = side(z), y = cross(z, x); return Array.from({ length: m }, (_, j) => { const f = j / m * 2 * Math.PI, n = [0, 1, 2].map((k) => x[k] * Math.cos(f) + y[k] * Math.sin(f)); return [add(p, n, r), n]; }); });
        for (let i = 0; i + 1 < ring.length; i++) for (let j = 0; j < m; j++) { const k = (j + 1) % m, A = ring[i], B = ring[i + 1]; T.quad(A[j][0], A[k][0], B[k][0], B[j][0], A[j][1], A[k][1], B[k][1], B[j][1]); }
      };
      const Q = pts.filter((p, i) => !i || len(sub(p, pts[i - 1])) > 1e-6);
      if (!dash) run(Q); else {
        let cur = [Q[0]], left = dash, on = true;
        for (let i = 1; i < Q.length; i++) {
          let p = Q[i - 1], d = len(sub(Q[i], p)); const u = unit(sub(Q[i], p));
          while (d > left) { p = add(p, u, left); d -= left; if (on) { cur.push(p); run(cur); } cur = [p]; on = !on; left = dash * (on ? 1 : 0.7); }
          left -= d; if (on) cur.push(Q[i]);
        }
        if (on) run(cur);
      }
      if (!T.p.length) return;
      this.air = true; this.put(Object.assign(T.done(), { once: true }), [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 1], col, a); this.air = air;
    },
    // free surface: list of quads [a, b, c, d]; normals are flat
    surface(quads, col, a) {
      const T = new Tris();
      quads.forEach((q) => { let n = cross(sub(q[1], q[0]), sub(q[2], q[0])); if (len(n) < 1e-6) n = cross(sub(q[2], q[0]), sub(q[3], q[0])); n = unit(n); T.quad(q[0], q[1], q[2], q[3], n, n, n, n); });
      this.put(Object.assign(T.done(), { once: true }), [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 1], col, a);
    },
    // kind: "R" circle, "T" square (joint symbols), "tcp", "" plain text; dx, dy: shift on the screen in px
    label(p, text, kind, dx, dy, on) { this.labels.push({ p: this.f(p), text, kind: kind || "", dx: dx || 0, dy: dy || 0, on: !!on }); },
  });

  // ---------- WebGL ----------
  const VS = "attribute vec3 p,n;uniform mat4 V,M;uniform mat3 N;varying vec3 w,k;void main(){vec4 q=M*vec4(p,1.);w=q.xyz;k=N*n;gl_Position=V*q;}";
  const FS = "#extension GL_OES_standard_derivatives : enable\nprecision highp float;varying vec3 w,k;uniform vec4 c;uniform vec3 e;uniform float mode,size;" +
    "void main(){if(mode>1.5){vec2 g=w.xy/size*5.;vec2 d=abs(fract(g-.5)-.5)/fwidth(g);float l=1.-min(min(d.x,d.y),1.);float f=1.-smoothstep(.55,1.,length(w.xy-e.xy)/size);gl_FragColor=vec4(c.rgb,1.)*(c.a*f*(l*.75+.12));return;}" +
    "if(mode>.5){gl_FragColor=vec4(c.rgb*c.a,c.a);return;}" +
    "vec3 n=normalize(k),v=normalize(e-w);if(dot(n,v)<0.)n=-n;vec3 L=normalize(vec3(-.35,-.55,.9)),L2=normalize(vec3(.8,.3,.35));" +
    "float a=.42+.2*n.z,s=max(dot(n,L),0.),s2=max(dot(n,L2),0.),h=pow(max(dot(n,normalize(L+v)),0.),42.);vec3 r=c.rgb*(a+.5*s+.14*s2)+vec3(.2*h*step(.99,c.a));gl_FragColor=vec4(r*c.a,c.a);}";
  let gl = null, glc = null, U = null, A = null, dead = false;
  function start() {
    if (gl || dead) return !!gl;
    try {
      glc = document.createElement("canvas");
      gl = glc.getContext("webgl", { antialias: true, alpha: true, stencil: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
      if (!gl) throw new Error("no WebGL");
      gl.getExtension("OES_standard_derivatives");
      const P = gl.createProgram();
      [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(P, s); });
      gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P));
      gl.useProgram(P);
      U = {}; ["V", "M", "N", "c", "e", "mode", "size"].forEach((k) => { U[k] = gl.getUniformLocation(P, k); });
      A = { p: gl.getAttribLocation(P, "p"), n: gl.getAttribLocation(P, "n") }; gl.enableVertexAttribArray(A.p); gl.enableVertexAttribArray(A.n);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      glc.addEventListener("webglcontextlost", (e) => { e.preventDefault(); gl = null; cache.clear(); setTimeout(() => views.forEach((v) => v.draw()), 300); });
    } catch (e) { console.warn("3D figures are off:", e.message); gl = null; dead = true; }
    return !!gl;
  }
  function bind(g) {
    if (!g.b) { g.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g.b); const d = new Float32Array(g.p.length * 2); d.set(g.p); d.set(g.n, g.p.length); gl.bufferData(gl.ARRAY_BUFFER, d, g.once ? gl.STREAM_DRAW : gl.STATIC_DRAW); } else gl.bindBuffer(gl.ARRAY_BUFFER, g.b);
    gl.vertexAttribPointer(A.p, 3, gl.FLOAT, false, 0, 0); gl.vertexAttribPointer(A.n, 3, gl.FLOAT, false, 0, g.p.length * 4);
  }
  const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  function camera(C, asp) {
    const cy = Math.cos(C.yaw * D), sy = Math.sin(C.yaw * D), cp = Math.cos(C.pitch * D), sp = Math.sin(C.pitch * D);
    const back = [cy * cp, sy * cp, sp], right = [-sy, cy, 0], up = cross(back, right), f = 1 / Math.tan(FOV / 2), dist = C.r / Math.sin(FOV / 2) * Math.max(1, 1 / asp), eye = add(C.at, back, dist), n = dist - C.r * 2.6, far = dist + C.r * 4;
    const near = Math.max(dist * 0.05, n), view = [right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0, -dot(right, eye), -dot(up, eye), -dot(back, eye), 1];
    return { eye, m: mul([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0], view) };
  }
  const LIGHT = [-0.28, -0.4, 1]; // direction of the sun, for the shadow on the floor
  const FLOOR = { p: new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]), n: new Float32Array(18).fill(0), k: 6 };
  function render(B, K, w, h, col, floor) {
    if (glc.width < w || glc.height < h) { glc.width = Math.max(glc.width, w); glc.height = Math.max(glc.height, h); }
    gl.viewport(0, glc.height - h, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.uniformMatrix4fv(U.V, false, K.m); gl.uniform3fv(U.e, K.eye);
    const one = (P, m, c, a) => { bind(P.g); gl.uniformMatrix4fv(U.M, false, m); gl.uniformMatrix3fv(U.N, false, P.n); gl.uniform4f(U.c, c[0], c[1], c[2], a); gl.drawArrays(gl.TRIANGLES, 0, P.g.k); };
    const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    if (floor) {
      const R = floor.r, z = floor.z || 0; gl.uniform1f(U.mode, 2); gl.uniform1f(U.size, R); gl.uniform3f(U.e, floor.at[0], floor.at[1], 0); gl.depthMask(false);
      one({ g: FLOOR, n: I3 }, [R, 0, 0, 0, 0, R, 0, 0, 0, 0, 1, 0, floor.at[0], floor.at[1], z - 1, 1], col.grid, 1);
      gl.uniform3fv(U.e, K.eye); gl.uniform1f(U.mode, 1); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
      const S = [1, 0, 0, 0, 0, 1, 0, 0, -LIGHT[0] / LIGHT[2], -LIGHT[1] / LIGHT[2], 0, 0, LIGHT[0] / LIGHT[2] * z, LIGHT[1] / LIGHT[2] * z, z, 1];
      B.parts.forEach((P) => { if (P.a === 1 && !P.air) one(P, mul(S, P.m), col.shade, col.shade[3]); });
      gl.disable(gl.STENCIL_TEST); gl.depthMask(true);
    }
    gl.uniform1f(U.mode, 0);
    B.parts.forEach((P) => { if (P.a === 1 && !P.over) one(P, P.m, P.col, 1); });
    gl.depthMask(false); B.parts.forEach((P) => { if (P.a < 1 && !P.over) one(P, P.m, P.col, P.a); }); gl.depthMask(true);
    if (B.parts.some((P) => P.over)) { gl.clear(gl.DEPTH_BUFFER_BIT); B.parts.forEach((P) => { if (P.over) one(P, P.m, P.col, 1); }); } // coordinate frames: seen through the bodies
    B.parts.forEach((P) => { if (P.g.once && P.g.b) { gl.deleteBuffer(P.g.b); P.g.b = null; } });
  }

  // ---------- colours: from the site's own variables, so both themes work ----------
  let colours = null;
  function palette() {
    if (colours) return colours;
    const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true }), st = getComputedStyle(document.documentElement);
    const get = (v) => { c.clearRect(0, 0, 1, 1); c.fillStyle = st.getPropertyValue(v) || v; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; return [d[0] / 255, d[1] / 255, d[2] / 255, 1]; };
    const dark = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches, hex = (x) => get(x);
    colours = { body: hex(dark ? "#b4bfcc" : "#d9dfe7"), dark: hex(dark ? "#5d6a79" : "#6b7785"), steel: hex(dark ? "#8f9cab" : "#a9b4c0"), line: hex(dark ? "#b7c2cf" : "#5b6673"), R: get("--sig1"), T: get("--sig2"), G: get("--sig3"), tcp: get("--sig4"), good: get("--good"), bad: get("--bad"), text: get("--text"), warn: get("--warn"),
      grid: hex(dark ? "#7c8a9c" : "#8b97a5"), shade: dark ? [0, 0, 0, 0.42] : [0.1, 0.14, 0.2, 0.17] };
    return colours;
  }
  const views = new Set();
  if (window.matchMedia) { const q = matchMedia("(prefers-color-scheme: dark)"); if (q.addEventListener) q.addEventListener("change", () => { colours = null; views.forEach((v) => v.draw(true)); }); }

  // ---------- one figure ----------
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const calm = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function view(host, spec, sketch, onUse) {
    if (!start()) return null;
    host.classList.add("solid");
    const stage = mk("div", "solid-stage"), cv = mk("canvas"), tags = mk("div", "solid-tags"), bar = mk("div", "solid-bar"), say = mk("p", "solid-say"), ctx = cv.getContext("2d");
    stage.tabIndex = 0; stage.setAttribute("role", "img"); tags.setAttribute("aria-hidden", "true"); say.setAttribute("aria-live", "polite");
    stage.style.aspectRatio = String(spec.ratio || 1.25); host.style.setProperty("--ratio", spec.ratio || 1.25);
    const hint = mk("span", "solid-hint", "↔ húzd, és körbefordul"); stage.append(cv, tags, hint);
    host.prepend(stage, say, bar); say.hidden = true;
    let state = spec.state, C = Object.assign({}, spec.cam), B = null, raf = 0, u = 0, last = 0, dirty = true, queued = 0, flat = false;
    const used = () => { hint.hidden = true; if (onUse) onUse(); };
    function draw(rebuild) {
      if (rebuild) dirty = true;
      if (!queued) queued = requestAnimationFrame(paint);
    }
    function paint() {
      queued = 0;
      const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || flat || !start()) return;
      const px = Math.min(2, window.devicePixelRatio || 1), W = Math.round(w * px), H = Math.round(h * px);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      if (dirty || !B) { B = new Builder(palette()); spec.build(B, state); dirty = false; }
      const cam = Object.assign({}, C, B.at ? { at: B.at } : null), K = camera(cam, w / h);
      render(B, K, W, H, palette(), spec.floor === false ? null : Object.assign({ at: C.at, r: C.r * 1.7 }, spec.floor));
      ctx.clearRect(0, 0, W, H); ctx.drawImage(glc, 0, 0, W, H, 0, 0, W, H);
      place(K, w, h);
    }
    function place(K, w, h) {
      while (tags.children.length < B.labels.length) tags.append(mk("span"));
      while (tags.children.length > B.labels.length) tags.lastChild.remove();
      const L = B.labels.map((l, i) => {
        const p = l.p, m = K.m, q = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15], e = tags.children[i], cls = "solid-tag is-" + (l.kind || "text") + (l.on ? " is-on" : "") + (l.col ? " is-" + l.col : "");
        if (e.className !== cls) e.className = cls; if (e.textContent !== l.text) e.textContent = l.text;
        return { x: ((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / q + 1) / 2 * w + l.dx, y: (1 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / q) / 2 * h + l.dy, e };
      });
      L.forEach((l) => { l.w = l.e.offsetWidth / 2 + 1; l.h = l.e.offsetHeight / 2 + 1; });
      for (let k = 0; k < 14; k++) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { // push overlapping labels apart
        const a = L[i], b = L[j], ox = a.w + b.w - Math.abs(a.x - b.x), oy = a.h + b.h - Math.abs(a.y - b.y);
        if (ox > 0 && oy > 0) { if (oy < ox) { const s = (a.y <= b.y ? -1 : 1) * oy / 2; a.y += s; b.y -= s; } else { const s = (a.x <= b.x ? -1 : 1) * ox / 2; a.x += s; b.x -= s; } }
      }
      const hw = hint.hidden ? 0 : hint.offsetWidth + 14; // the hint in the corner stays readable
      L.forEach((l) => { l.x = Math.max(l.w, Math.min(w - l.w, l.x)); l.y = Math.max(l.h, Math.min(h - l.h, l.y)); if (hw && l.x - l.w < hw && l.y + l.h > h - 26) l.y = h - 26 - l.h; l.e.style.transform = "translate(" + (l.x - l.w + 1).toFixed(1) + "px," + (l.y - l.h + 1).toFixed(1) + "px)"; });
    }
    // turning by hand: sideways always; up and down with a mouse (on a phone that scrolls the page)
    let drag = null;
    stage.addEventListener("pointerdown", (e) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY }; try { stage.setPointerCapture(e.pointerId); } catch (x) { /* synthetic event */ } });
    stage.addEventListener("pointermove", (e) => { if (!drag) return; C.yaw -= (e.clientX - drag.x) * 0.5; C.pitch = Math.max(3, Math.min(88, C.pitch + (e.clientY - drag.y) * 0.4)); drag = { x: e.clientX, y: e.clientY }; mark(); used(); draw(); });
    ["pointerup", "pointercancel"].forEach((t) => stage.addEventListener(t, () => { drag = null; }));
    stage.addEventListener("keydown", (e) => { const k = { ArrowLeft: [10, 0], ArrowRight: [-10, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key]; if (!k) return; e.preventDefault(); C.yaw += k[0]; C.pitch = Math.max(3, Math.min(88, C.pitch + k[1])); mark(); used(); draw(); });
    // buttons: views, movement, sketch
    const V = [["Térben", spec.cam], ["Oldalról", { yaw: spec.sideYaw === undefined ? -90 : spec.sideYaw, pitch: 4 }], ["Felülről", { yaw: spec.topYaw === undefined ? spec.sideYaw === undefined ? -90 : spec.sideYaw : spec.topYaw, pitch: 88 }]], vb = [];
    function mark(i) { vb.forEach((b, k) => b.setAttribute("aria-pressed", String(!flat && k === i))); if (sk) sk.setAttribute("aria-pressed", String(flat)); }
    function show2d(on) { flat = on; stage.hidden = on; if (sketch) sketch.toggleAttribute("hidden", !on); if (cap) cap.textContent = on ? cap0 : spec.cap; if (!on) draw(); }
    const cap = spec.cap && host.querySelector("[data-cap]"), cap0 = cap && cap.textContent;
    if (spec.views !== false) V.forEach(([t, c], i) => { const b = mk("button", "", t); b.type = "button"; b.addEventListener("click", () => { used(); C.yaw = c.yaw; C.pitch = c.pitch; show2d(false); mark(i); }); vb.push(b); bar.append(b); });
    let sk = null, pl = null;
    if (spec.picks) { // several states of one figure: [[button text, state], …]
      const row = mk("div", "solid-bar solid-picks"), pb = spec.picks.map(([t, st]) => { const b = mk("button", "", t); b.type = "button"; b.addEventListener("click", () => { used(); if (flat) { show2d(false); mark(0); } state = st; press(b); draw(true); }); row.append(b); return b; });
      const press = (b) => pb.forEach((k) => k.setAttribute("aria-pressed", String(k === b)));
      host.prepend(row); press(pb[0]); state = spec.picks[0][1];
    }
    if (sketch) { sk = mk("button", "", "Vázlat"); sk.type = "button"; sk.addEventListener("click", () => { used(); halt(); show2d(!flat); mark(flat ? -1 : 0); }); bar.append(sk); }
    function halt() { cancelAnimationFrame(raf); raf = 0; if (pl) pl.textContent = "▶ Mozgás"; }
    function tick(t) {
      if (last) u += Math.min(80, t - last) / 1000 / spec.play.secs; last = t;
      if (u >= 1) { u = 0; halt(); }
      state = spec.play.at(u); say.textContent = raf ? spec.play.text(u) : ""; draw(true); if (raf) raf = requestAnimationFrame(tick); else say.hidden = true;
    }
    if (spec.play) {
      pl = mk("button", "solid-play", "▶ Mozgás"); pl.type = "button"; bar.prepend(pl);
      pl.addEventListener("click", () => {
        used(); if (flat) { show2d(false); mark(0); }
        if (calm()) { u = (Math.floor(u * spec.play.steps + 0.5) + 1) / spec.play.steps; if (u > 1) u = 0; state = spec.play.at(Math.min(u, 0.999)); say.hidden = false; say.textContent = spec.play.text(Math.min(u, 0.999)); draw(true); return; }
        if (raf) { halt(); return; }
        last = 0; say.hidden = false; pl.textContent = "⏸ Szünet"; raf = requestAnimationFrame(tick);
      });
    }
    stage.setAttribute("aria-label", spec.label + " Térbeli ábra, a nyilakkal forgatható.");
    if (sketch) sketch.toggleAttribute("hidden", true); if (cap) cap.textContent = spec.cap; mark(0);
    const ro = window.ResizeObserver ? new ResizeObserver(() => draw()) : null; if (ro) ro.observe(stage);
    const me = { draw, set(s) { state = s; draw(true); }, stop() { halt(); cancelAnimationFrame(queued); if (ro) ro.disconnect(); views.delete(me); }, look(c) { Object.assign(C, c); draw(); }, label(t) { stage.setAttribute("aria-label", t); } };
    views.add(me); draw(true);
    return me;
  }
  function mount(root, specs) {
    const L = [];
    root.querySelectorAll("[data-solid]").forEach((host) => {
      const spec = (specs || {})[host.dataset.solid]; if (!spec) return;
      const v = view(host, spec, host.querySelector("svg")); if (v) L.push(v);
    });
    return () => L.forEach((v) => v.stop());
  }
  window.Solid = { view, mount, ok: start, add, unit, cross };
})();
