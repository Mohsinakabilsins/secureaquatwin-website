/** The E-block in three.js: houses, streets, pipes and one example event from EPANET. Drawn by the home page and the pitch. */
import * as THREE from "three";

type Data = {
  t0: number; dt: number; n: number; size: [number, number]; nodes: [number, number][]; pipes: [number, number, number, number, [number, number][]][];
  houses: number[][]; context: number[][]; trees: number[][]; sources: [string, string, number][]; monitors: [string, number][]; top: number[]; first: [string, number]; conc: string;
};
type State = { yaw: number; pitch: number; w: number; h: number; tx: number; tz: number; xray: number; t: number; flow: number; mon: number; cand: number; sect: number; sx: number };

/** One camera and time setting per chapter. w and h: metres to keep in view. t: minutes after midnight. */
const chapters: State[] = [
  { yaw: -30, pitch: 33, w: 2230, h: 1330, tx: -10, tz: 40, xray: 0, t: 640, flow: 1, mon: 0, cand: 0, sect: 0, sx: 0.215 }, // 0 hero
  { yaw: -26, pitch: 38, w: 1480, h: 900, tx: -60, tz: -150, xray: 0, t: 735, flow: 1, mon: 0, cand: 0, sect: 1, sx: 0.23 }, // 1 problem
  { yaw: 0, pitch: 74, w: 1500, h: 1240, tx: -130, tz: -90, xray: 1, t: 640, flow: 0, mon: 0, cand: 0, sect: 1, sx: 0.18 }, // 2 map
  { yaw: 14, pitch: 48, w: 1350, h: 860, tx: -120, tz: -110, xray: 1, t: 640, flow: 1, mon: 0, cand: 0, sect: 0, sx: 0.18 }, // 3 model
  { yaw: -18, pitch: 44, w: 1280, h: 800, tx: -130, tz: -190, xray: 1, t: 735, flow: 1, mon: 0, cand: 0, sect: 0, sx: 0.18 }, // 4 contamination
  { yaw: 6, pitch: 52, w: 1330, h: 900, tx: -130, tz: -130, xray: 1, t: 735, flow: 1, mon: 1, cand: 0, sect: 0, sx: 0.18 }, // 5 monitors
  { yaw: 24, pitch: 36, w: 330, h: 215, tx: -318, tz: -545, xray: 1, t: 735, flow: 1, mon: 0, cand: 1, sect: 0, sx: 0.18 }, // 6 ranking
];
const MIST = new THREE.Color("#cbd9de"), NIGHT = new THREE.Color("#06262a"), clamp = THREE.MathUtils.clamp, mix = THREE.MathUtils.lerp, ease = (x: number) => { const k = clamp((x - 0.12) / 0.76, 0, 1); return k * k * (3 - 2 * k); };
const CONC = "uniform highp sampler2D uConc; uniform float uK; float concAt(float n){ int i=int(n+.5); float k=clamp(uK,0.,24.); int a=int(floor(k)); return mix(texelFetch(uConc,ivec2(i,a),0).r, texelFetch(uConc,ivec2(i,min(a+1,24)),0).r, fract(k)); }\n";

export class StoryScene {
  private r: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(32, 1, 20, 9000); private u: Record<string, THREE.IUniform>;
  private bg = new THREE.Color(); private pins: { g: THREE.Group; head: THREE.Mesh; node: number; id: string }[] = []; private beams: THREE.Mesh[] = []; private tags: { e: HTMLElement; p: THREE.Vector3; on: (s: State) => number }[] = [];
  private conc: Uint8Array; private p = 0; private goal = 0; private mouse = [0, 0]; private look = [0, 0]; private raf = 0; private last = 0; private live = true; private W = 1; private H = 1; private red = new THREE.Color("#ff3b1f"); private teal = new THREE.Color("#7fd6d2");

  constructor(private canvas: HTMLCanvasElement, private labels: HTMLElement, private d: Data, ground: THREE.Texture, private still: boolean) {
    const small = innerWidth < 760, bin = atob(d.conc); this.conc = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); this.r.setPixelRatio(Math.min(devicePixelRatio, small ? 1.6 : 1.75)); this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    const tex = new THREE.DataTexture(this.conc, d.nodes.length, d.n, THREE.RedFormat, THREE.UnsignedByteType); tex.unpackAlignment = 1; tex.needsUpdate = true;
    this.u = { uConc: { value: tex }, uK: { value: 0 }, uX: { value: 0 }, uTime: { value: 0 }, uFlow: { value: 1 }, uR: { value: 1 }, uFade: { value: 1 } };
    const sun = new THREE.DirectionalLight("#fff3df", 2.5); sun.position.set(-900, 1250, 700); sun.castShadow = true; const s = sun.shadow; s.mapSize.setScalar(small ? 1536 : 3072); Object.assign(s.camera, { left: -1150, right: 1150, top: 1000, bottom: -1000, near: 100, far: 3200 }); s.bias = -0.0008; s.normalBias = 1.2;
    this.scene.add(sun, new THREE.HemisphereLight("#dcecf5", "#b79f7c", 1.75));
    this.ground(ground); this.houses(d.houses, true); this.houses(d.context, false); this.trees(); this.wells(); this.pipes(); this.monitors(); this.candidates();
    for (const [n, x, z] of [["E-2", -370, -224], ["E-1", 285, -235], ["E-3", -158, 188]] as [string, number, number][]) this.tag(n, "sect", new THREE.Vector3(x, 14, z), (q) => q.sect);
    this.resize(); this.r.shadowMap.autoUpdate = false; this.r.shadowMap.needsUpdate = true;
  }

  /** lit material that fades to the night view and turns red where the water is contaminated */
  private lit(o: THREE.MeshLambertMaterialParameters, kind: "ground" | "house" | "plain") {
    const m = new THREE.MeshLambertMaterial(o); m.customProgramCacheKey = () => kind;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nuniform float uX; varying float vHit; varying float vTop;\n${kind === "house" ? CONC + "attribute float aNode;" : ""}`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>\nvTop = position.y; vHit = 0.;\n${kind === "house" ? "if(aNode>=0.) vHit = smoothstep(.22,.3,concAt(aNode));" : ""}${kind === "ground" ? "" : "\ntransformed.y *= mix(1.,.03,uX);"}`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uX; varying float vHit; varying float vTop;")
        .replace("#include <opaque_fragment>", kind === "ground" ? "float l=dot(diffuseColor.rgb,vec3(.33)); outgoingLight=mix(outgoingLight, vec3(.002,.02,.024)+vec3(.004,.03,.034)*l, uX);\n#include <opaque_fragment>"
          : `outgoingLight=mix(outgoingLight, outgoingLight*vec3(1.12,.20,.12)+vec3(.12,.012,.0), vHit*.86); outgoingLight=mix(outgoingLight, mix(vec3(.0045,.042,.047), vec3(.30,.028,.012), vHit), uX${kind === "plain" ? "" : ""});\n#include <opaque_fragment>`);
    };
    return m;
  }
  private ground(t: THREE.Texture) {
    const [w, h] = this.d.size; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const g = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), this.lit({ map: t }, "ground")); g.receiveShadow = true;
    const box = (y: number, hh: number, pad: number, c: string) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w + pad, hh, h + pad), this.lit({ color: c }, "ground")); b.position.y = y; this.scene.add(b); };
    this.scene.add(g); box(-15, 29, 0, "#a08a6a"); box(-37, 14, 22, "#39464b");
  }
  private houses(list: number[][], ours: boolean) {
    const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), im = new THREE.InstancedMesh(g, this.lit({}, "house"), list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), node = new Float32Array(list.length);
    const pal = ours ? ["#efe8db", "#e6dac5", "#f5f2ec", "#e2ccb0", "#d6a684", "#ebdfca"] : ["#e9e4da", "#ded8cc"]; let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    list.forEach((h, i) => { const k = ours ? 7 + rnd() * 3.4 + (h[2] * h[3] > 420 ? 1.5 : 0) : 6 + rnd() * 2; q.setFromAxisAngle(up, (-h[4] * Math.PI) / 180); m.compose(new THREE.Vector3(h[0], 0, h[1]), q, new THREE.Vector3(Math.max(4, h[2] - 1.8), k, Math.max(4, h[3] - 1.8))); im.setMatrixAt(i, m); im.setColorAt(i, c.set(pal[Math.floor(rnd() * pal.length)])); node[i] = ours ? h[5] : -1; });
    g.setAttribute("aNode", new THREE.InstancedBufferAttribute(node, 1)); im.castShadow = im.receiveShadow = true; this.scene.add(im);
  }
  private trees() {
    const g = new THREE.IcosahedronGeometry(5.5, 0).translate(0, 6, 0), im = new THREE.InstancedMesh(g, this.lit({ color: "#7d9c52", flatShading: true }, "plain"), this.d.trees.length), m = new THREE.Matrix4();
    this.d.trees.forEach((t, i) => { m.makeRotationY(i).scale(new THREE.Vector3(t[2], t[2], t[2])).setPosition(t[0], 0, t[1]); im.setMatrixAt(i, m); }); im.castShadow = true; this.scene.add(im);
  }
  private wells() {
    for (const [id, kind, n] of this.d.sources) {
      const [x, z] = this.d.nodes[n], g = new THREE.Group(), blue = new THREE.MeshLambertMaterial({ color: "#2f8fb0", emissive: "#14606f", emissiveIntensity: 0.6 }); g.position.set(x, 0, z);
      if (kind === "tank") { const b = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 9, 24), blue); b.position.y = 32; g.add(b); for (const [a, c] of [[5, 5], [-5, 5], [5, -5], [-5, -5]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.4, 28, 1.4), blue); l.position.set(a, 14, c); g.add(l); } } else { const b = new THREE.Mesh(new THREE.BoxGeometry(13, 9, 10), blue); b.position.y = 4.5; g.add(b); }
      this.scene.add(g); this.tag(kind === "tank" ? "Overhead tank" : id.replace("TW-", "Tube well "), "well", new THREE.Vector3(x, kind === "tank" ? 44 : 18, z), (q) => (q.xray > 0.9 && q.flow > 0.6 && q.t < 650 ? 1 : 0));
    }
  }
  private pipes() {
    const P: number[] = [], N: number[] = [], A: number[] = [], B: number[] = [], I: number[] = [], S = 6, a = new THREE.Vector3(), b = new THREE.Vector3(), dir = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (const [i, j, size, v, pts] of this.d.pipes) {
      let L = 0; for (let k = 1; k < pts.length; k++) L += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); let at = 0;
      for (let k = 1; k < pts.length; k++) {
        a.set(pts[k - 1][0], 0, pts[k - 1][1]); b.set(pts[k][0], 0, pts[k][1]); const l = a.distanceTo(b); if (l < 0.01) continue; dir.subVectors(b, a).normalize(); side.crossVectors(dir, up); const o = P.length / 3;
        for (const [q, e] of [[a, 0], [b, 1]] as [THREE.Vector3, number][]) for (let s = 0; s < S; s++) { const w = (s / S) * Math.PI * 2; P.push(q.x, 2.2, q.z); N.push(side.x * Math.cos(w), Math.sin(w), side.z * Math.cos(w)); const f = (at + e * l) / L; A.push(i, j, f); B.push(size, v, at + e * l); }
        for (let s = 0; s < S; s++) { const n = (s + 1) % S; I.push(o + s, o + S + s, o + n, o + n, o + S + s, o + S + n); } at += l;
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("aA", new THREE.Float32BufferAttribute(A, 3)); g.setAttribute("aB", new THREE.Float32BufferAttribute(B, 3)); g.setIndex(I);
    const vs = (k: string) => `${CONC}attribute vec3 aA; attribute vec3 aB; uniform float uR; varying float vC; varying vec3 vB; varying vec3 vN; varying vec3 vV; void main(){ vC=mix(concAt(aA.x),concAt(aA.y),aA.z); vB=aB; float r=(.75+aB.x*.42)*uR*${k}; vec3 p=position+normal*r; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(p,1.); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`;
    const ramp = "vec3 ramp(float c){ return c<.45 ? mix(vec3(1.,.62,.12),vec3(1.,.27,.05),c/.45) : mix(vec3(1.,.27,.05),vec3(.86,.05,.03),(c-.45)/.4); }";
    const core = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: vs("1."), fragmentShader: `uniform float uTime; uniform float uX; uniform float uFlow; varying float vC; varying vec3 vB; varying vec3 vN; varying vec3 vV; ${ramp}
      void main(){ float hit=smoothstep(.02,.12,vC); vec3 day=mix(vec3(.045,.30,.42),ramp(vC),hit), night=mix(vec3(.16,.62,.62),ramp(vC)*1.15,hit); vec3 c=mix(day*(.55+.6*max(vN.y,0.)),night,uX);
      float s=sign(vB.y), mv=step(.001,abs(vB.y))*uFlow; float w=fract((vB.z*s-uTime*(10.+abs(vB.y)*46.))/46.); float pulse=smoothstep(.0,.35,w)*smoothstep(1.,.55,w); c=mix(c*mix(1.,.55,uX*(1.-uFlow*.0)),mix(vec3(.80,.95,1.),mix(vec3(.85,1.,1.),vec3(1.,.93,.78),hit),uX),pulse*mv*.62);
      gl_FragColor=linearToOutputTexel(vec4(c,1.)); }` });
    const glow = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: vs("4.6"), fragmentShader: `uniform float uX; uniform float uFlow; varying float vC; varying vec3 vB; varying vec3 vN; varying vec3 vV; ${ramp}
      void main(){ float hit=smoothstep(.02,.12,vC), f=pow(max(dot(vN,vV),0.),2.4); gl_FragColor=vec4(mix(vec3(.04,.32,.34),ramp(vC)*.75,hit)*f*uX*(.35+.65*uFlow+hit*.4)*.55,1.); }` });
    const m1 = new THREE.Mesh(g, core), m2 = new THREE.Mesh(g, glow); m1.frustumCulled = m2.frustumCulled = false; m2.renderOrder = 2; this.scene.add(m1, m2);
  }
  private monitors() {
    for (const [id, n] of this.d.monitors) {
      const [x, z] = this.d.nodes[n], g = new THREE.Group(), stick = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 1, 8).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: "#d9f3f1" })), head = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 14), new THREE.MeshBasicMaterial({ color: "#7fd6d2" }));
      stick.scale.y = 62; head.position.y = 66; const part = (w: number, h: number, dd: number, y: number, c: string, tilt = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.35 })); b.position.y = y; b.rotation.x = tilt; g.add(b); }; part(13, 18, 8, 22, "#f1f6f6"); part(24, 1.6, 15, 48, "#2c6fa8", 0.5); g.add(stick, head); g.position.set(x, 0, z); this.scene.add(g); this.pins.push({ g, head, node: n, id }); this.tag(id === this.d.first[0] ? `${id}: first alarm` : id, id === this.d.first[0] ? "alarm" : "pin", new THREE.Vector3(x, 86, z), (q) => (q.mon > 0.85 ? 1 : 0));
    }
  }
  private candidates() {
    this.d.top.forEach((n, i) => {
      const [x, z] = this.d.nodes[n], src = i === 2, h = 78 - i * 10, m = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 1, 18, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: src ? "#ff4a2a" : "#ffab4d", transparent: true, opacity: 0.85, side: THREE.DoubleSide })); m.position.set(x, 0, z); m.userData.h = h; this.scene.add(m); this.beams.push(m);
      this.tag(`${i + 1}`, "rank", new THREE.Vector3(x, h + 2, z), (q) => (q.cand > 0.85 ? 1 : 0)); if (src) this.tag("True source", "alarm", new THREE.Vector3(x - 4, -13, z + 4), (q) => (q.cand > 0.85 ? 1 : 0));
    });
  }
  private tag(text: string, kind: string, p: THREE.Vector3, on: (s: State) => number) { const e = document.createElement("span"); e.textContent = text; e.className = `tag tag-${kind}`; this.labels.append(e); this.tags.push({ e, p, on }); }

  /** chapter position, for example 1.4 is 40% of the way from chapter 1 to 2 */
  to(p: number, jump = false) { this.goal = clamp(p, 0, chapters.length - 1); if (jump || Math.abs(this.goal - this.p) > 2.2) this.p = this.goal; if (this.still) { this.p = Math.round(this.goal); this.draw(0); } }
  point(x: number, y: number) { this.mouse = [x, y]; }
  resize() { const b = this.canvas.getBoundingClientRect(); this.W = Math.max(1, b.width); this.H = Math.max(1, b.height); this.r.setSize(this.W, this.H, false); this.cam.aspect = this.W / this.H; this.draw(0); }
  run(on: boolean) { this.live = on; cancelAnimationFrame(this.raf); if (on && !this.still) { this.last = performance.now(); const f = (n: number) => { if (!this.live) return; const ms = n - this.last; this.draw(Math.min(0.06, ms / 1000)); this.last = n; this.pace(ms); this.raf = requestAnimationFrame(f); }; this.raf = requestAnimationFrame(f); } }

  /** slower computers: draw fewer pixels until the motion is smooth */
  private slow = 0; private count = 0;
  private pace(ms: number) { if (ms > 200) return; this.slow += ms; if (++this.count < 45) return; const avg = this.slow / this.count, q = this.r.getPixelRatio(); this.slow = this.count = 0; if (avg > 24 && q > 0.8) { this.r.setPixelRatio(Math.max(0.8, q * 0.82)); this.r.setSize(this.W, this.H, false); } }

  private draw(dt: number) {
    this.p += (this.goal - this.p) * (1 - Math.exp(-dt * 5.5)); this.look[0] += (this.mouse[0] - this.look[0]) * (1 - Math.exp(-dt * 3)); this.look[1] += (this.mouse[1] - this.look[1]) * (1 - Math.exp(-dt * 3));
    const at = Math.max(0, this.p || 0), i = Math.min(chapters.length - 2, Math.floor(at)), f = ease(at - i), a = chapters[i], b = chapters[i + 1], s = {} as State; (Object.keys(a) as (keyof State)[]).forEach((k) => { s[k] = mix(a[k], b[k], f); });
    const wide = this.W >= 1024, tan = Math.tan((this.cam.fov * Math.PI) / 360), asp = this.W / this.H, dist = Math.max(s.h / (2 * tan) / (wide ? 0.98 : 0.62), s.w / (2 * tan * asp) / (wide ? 0.66 : 0.98)), yaw = ((s.yaw + this.look[0] * 5) * Math.PI) / 180, pitch = ((s.pitch - this.look[1] * 2.5) * Math.PI) / 180, T = new THREE.Vector3(s.tx, 0, s.tz);
    this.cam.position.set(T.x + Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, T.z + Math.cos(yaw) * Math.cos(pitch) * dist); this.cam.lookAt(T);
    const up = this.p < 1.5 ? -0.2 : 0.19; this.cam.setViewOffset(this.W, this.H, wide ? -s.sx * this.W : 0, wide ? (this.p < 0.6 ? -0.05 * this.H : 0) : up * this.H, this.W, this.H); this.cam.updateProjectionMatrix();
    const u = this.u; u.uK.value = (s.t - this.d.t0) / this.d.dt; u.uX.value = s.xray; u.uFlow.value = this.still ? 0 : s.flow; u.uTime.value += dt; u.uR.value = clamp(dist / 1500, 0.32, 2.1);
    this.scene.background = this.bg.copy(MIST).lerp(NIGHT, s.xray); const k = Math.round(clamp(u.uK.value, 0, 24));
    for (const q of this.pins) { q.g.visible = s.mon > 0.02; q.g.scale.setScalar(Math.max(0.001, s.mon)); (q.head.material as THREE.MeshBasicMaterial).color.copy(this.conc[k * this.d.nodes.length + q.node] > 64 ? this.red : this.teal); }
    for (const m of this.beams) { m.visible = s.cand > 0.02; m.scale.y = Math.max(0.01, m.userData.h * s.cand); }
    this.r.render(this.scene, this.cam);
    const v = new THREE.Vector3(); for (const t of this.tags) { v.copy(t.p).project(this.cam); const o = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 ? t.on(s) : 0; t.e.style.opacity = o.toFixed(2); t.e.style.transform = `translate(${((v.x + 1) / 2 * this.W).toFixed(1)}px,${((1 - v.y) / 2 * this.H).toFixed(1)}px) translate(-50%,-100%)`; }
  }
  dispose() { this.run(false); this.labels.replaceChildren(); this.r.dispose(); this.scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x?.dispose?.()); }); }
}
export async function createStory(canvas: HTMLCanvasElement, labels: HTMLElement, still: boolean) {
  const [d, t] = await Promise.all([fetch("/story.json").then((r) => { if (!r.ok) throw new Error("story data"); return r.json(); }), new THREE.TextureLoader().loadAsync("/images/ground.webp")]);
  return new StoryScene(canvas, labels, d as Data, t, still);
}
