/**
 * Calculations behind the SecureAquaTwin dashboard. Runs in a web worker, and in Node for tests.
 *   EPANET 2.2 (epanet-js)  flows, pressures and concentrations for two days; day 2 is shown
 *   trace.wasm              traces every reading backward through those flows (the C code of the ST-GNN kit)
 *   stgnn.onnx              the trained ST-GNN, three seeds together
 */
export const T = 289, STEP = 5, TEMP = 0.9, ALARM = 1, LIMIT = 0.5;                       // instants of day 2, minutes per instant, temperature from validation, mg/L
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.29.0/dist/', H = 48, K20 = 20;
const lse = a => { const m = Math.max(...a); return m + Math.log(a.reduce((s, x) => s + Math.exp(x - m), 0)); };
const rng = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2831853 * r());

export class Engine {
    /** @param get (file) => Promise<ArrayBuffer> */
    async init(get, say = () => {}, ortUrl = ORT, epanetUrl = './epanet.mjs') {
        this.get = get; this.say = say; this.ortUrl = ortUrl; const dec = new TextDecoder(); say('network');
        const [net, inp, wasm] = await Promise.all([get('network.json'), get('network.inp'), get('trace.wasm')]); const d = this.d = JSON.parse(dec.decode(net)); this.inp = dec.decode(inp); this.N = d.nodes.length; this.L = d.pipes.length; this.S = d.monitors.map(m => m[1]);
        this.w = (await WebAssembly.instantiate(wasm, {})).instance.exports; this.w._initialize?.(); say('epanet'); const m = await import(/* @vite-ignore */ /* webpackIgnore: true */ epanetUrl); this.lib = m; this.ws = new m.Workspace(); await this.ws.loadModule(); this.hyd = new Map(); this.prepare(); return this;
    }

    prepare() {                                                                          // distances along the pipes from every sensor and from the supply points
        const { N, L, d } = this, adj = Array.from({ length: N }, () => []); d.pipes.forEach(p => { adj[p[1]].push([p[2], p[4]]); adj[p[2]].push([p[1], p[4]]); }); this.adj = adj;
        this.dist = this.S.map(s => this.walk([s])); this.hops = this.S.map(s => this.walk([s], true)); this.toSource = this.walk(d.sources.map(s => s[2]));
        const G = this.G = new Float32Array(4 * L); d.pipes.forEach((p, i) => G.set([p[1], p[2], p[4], p[5]], 4 * i));
    }
    walk(from, hops = false) { const D = new Float32Array(this.N).fill(Infinity), Q = new Set(from); from.forEach(i => { D[i] = 0; }); while (Q.size) { let u = -1; for (const q of Q) if (u < 0 || D[q] < D[u]) u = q; Q.delete(u); for (const [v, l] of this.adj[u]) { const x = D[u] + (hops ? 1 : l); if (x < D[v]) { D[v] = x; Q.add(v); } } } return D; }

    /** EPANET input for this pump situation. off: tube wells that are not running. source: {node, start, dur, strength} in minutes of the shown day */
    build(off = [], demand = 1, source = null) {
        const on = t => this.d.supply.some(([a, b]) => t >= a && t < b), pat = (id, n, f) => { const o = []; for (let m = 0; m < n; m += 10) o.push(` ${id} ` + Array.from({ length: 10 }, (_, k) => f(m + k)).join(' ')); return o.join('\n') + '\n'; };
        let s = this.inp.replace('[PATTERNS]\n', '[PATTERNS]\n' + pat('resid', 1440, t => on(t) ? 3.2 : 0) + (source ? pat('inj', 2880, t => t - 1440 >= source.start && t - 1440 < source.start + source.dur ? 1 : 0) : '')).replace(/DEMAND MULTIPLIER 1\b/, `DEMAND MULTIPLIER ${demand}`);
        for (const w of off) s = s.replace(new RegExp(`^ ?Pump PU_${w} .*\\n`, 'gmi'), ''); if (source) s = s.replace('[SOURCES]\n', `[SOURCES]\n ${this.d.nodes[source.node][0]} FLOWPACED ${source.strength} inj\n`); return s;
    }
    run(off, demand, source) {
        const p = new this.lib.Project(this.ws), soft = f => { try { f(); } catch (e) { if (!/warning|Error [1-6]\b/i.test(String(e.message))) throw e; } };
        this.ws.writeFile('d.inp', this.build(off, demand, source)); soft(() => p.open('d.inp', 'd.rpt', 'd.bin')); soft(() => p.solveH()); soft(() => p.solveQ()); soft(() => p.close()); const u = this.ws.readFile('d.bin', 'binary'), fs = this.ws._FS;
        try { for (const f of fs.readdir('/')) if (/^en[A-Za-z0-9]{6}$/.test(f)) fs.unlink('/' + f); } catch { /* other version */ }
        const buf = u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength), [, , nn, nt, nl, np] = new Int32Array(buf, 0, 15), dec = new TextDecoder(), str = o => dec.decode(new Uint8Array(buf, o, 32)).split('\0')[0]; let o = 60 + 240 + 520 + 64; const nid = {}, lid = {};
        for (let i = 0; i < nn; i++) nid[str(o + 32 * i)] = i; o += 32 * nn; for (let i = 0; i < nl; i++) lid[str(o + 32 * i)] = i; o += 32 * nl + 12 * nl + 8 * nt + 4 * nn + 8 * nl + 28 * np + 4;
        const F = new Float32Array(buf, o, Math.floor((buf.byteLength - o - 28) / 4)), per = 4 * nn + 8 * nl; if (F.length < per * 577) throw new Error('EPANET stopped before the end of the day.'); return { F, nn, nl, per, ni: this.d.nodes.map(n => nid[n[0]]), li: this.d.pipes.map(q => lid[q[0]]), tank: nid['T_OHT-E3'], pumps: Object.keys(lid).filter(k => k.startsWith('PU_')).map(k => [k.slice(3), lid[k]]) };
    }
    /** flows and pressures over both days [577, ...] */
    hydraulics(off = [], demand = 1) {
        const key = off.slice().sort().join() + '|' + demand; if (this.hyd.has(key)) return this.hyd.get(key); const r = this.run(off, demand, null), { N, L } = this, P = new Float32Array(577 * N), Q = new Float32Array(577 * L), tank = new Float32Array(T), demandNow = new Float32Array(T), pumps = {}; r.pumps.forEach(([k]) => { pumps[k] = new Float32Array(T); });
        for (let t = 0; t < 577; t++) { const b = t * r.per; for (let i = 0; i < N; i++) P[t * N + i] = r.F[b + 2 * r.nn + r.ni[i]]; for (let i = 0; i < L; i++) Q[t * L + i] = r.F[b + 4 * r.nn + r.li[i]]; if (t >= 288) { tank[t - 288] = r.F[b + 2 * r.nn + r.tank]; let s = 0; for (let i = 0; i < N; i++) s += r.F[b + r.ni[i]]; demandNow[t - 288] = s; r.pumps.forEach(([k, j]) => { pumps[k][t - 288] = Math.abs(r.F[b + 4 * r.nn + j]); }); } }
        const act = new Uint8Array(T * N); for (let t = 0; t < T; t++) { const f = new Float32Array(N), b = (t + 288) * L; this.d.pipes.forEach((p, e) => { const q = Math.abs(Q[b + e]); f[p[1]] += q; f[p[2]] += q; }); for (let i = 0; i < N; i++) act[t * N + i] = f[i] > 2e-3 ? 1 : 0; }
        const h = { P, Q, act, tank, demand: demandNow, pumps, off, key }; this.hyd.set(key, h); return h;
    }
    /** concentration at every junction over the shown day [289, N] when this source releases */
    spread(source, off = [], demand = 1) { const r = this.run(off, demand, source), { N } = this, C = new Float32Array(T * N); for (let t = 0; t < T; t++) { const b = (t + 288) * r.per + 3 * r.nn; for (let i = 0; i < N; i++) { const c = r.F[b + r.ni[i]]; C[t * N + i] = c > 1e-3 ? c : 0; } } return C; }
    /** what the sensors show: 5 % random error, nothing below 0.5 mg/L */
    read(C, seed = 1, noise = .05) { const r = rng(seed), K = this.S.length, y = new Float32Array(T * K); for (let t = 0; t < T; t++) for (let k = 0; k < K; k++) { const v = C[t * this.N + this.S[k]] * (1 + noise * gauss(r)); y[t * K + k] = v < LIMIT ? 0 : v; } return y; }

    put(a) { const p = this.w.alloc(a.byteLength); new Uint8Array(this.w.memory.buffer, p, a.byteLength).set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); return p; }

    async loadModel() {
        if (this.model) return; this.say('model'); const o = this.ort = await import(/* @vite-ignore */ /* webpackIgnore: true */ this.ortUrl + 'ort.wasm.min.mjs'); if (/^https?:/.test(this.ortUrl)) o.env.wasm.wasmPaths = this.ortUrl; o.env.wasm.numThreads = 1; o.env.logLevel = 'error'; this.model = await o.InferenceSession.create(await this.get('stgnn.onnx'), { executionProviders: ['wasm'] });
    }

    /** readings y [289, K], NaN = none, up to instant now. Returns null while no reading is above the alarm limit. */
    async rank({ y, now, off = [], alarm = ALARM, limit = LIMIT }) {
        const { N, L, w } = this, K = this.S.length, X = new Float32Array(T * K), M = new Uint8Array(T * K); let ra = -1, first = -1;
        for (let t = 0; t <= Math.min(now, T - 1); t++) for (let k = 0; k < K; k++) { const v = y[t * K + k]; if (Number.isNaN(v)) continue; M[t * K + k] = 1; X[t * K + k] = v < limit ? 0 : v; if (v > alarm && ra < 0) { ra = t; first = k; } }
        if (ra < 0) return null; if (now > ra + 71) for (let t = ra + 72; t < T; t++) for (let k = 0; k < K; k++) { M[t * K + k] = 0; X[t * K + k] = 0; }
        await this.loadModel();
        this.say('trace'); const nominal = this.hydraulics(off, 1), blocks = 48, Y = new Float32Array(K * blocks), W = new Float32Array(K * blocks);
        const fill = still => { let any = false; Y.fill(0); W.fill(0); for (let q = 0; q < 144; q++) { const r = ra - 72 + q; if (r < 1 || r > 288) continue; for (let k = 0; k < K; k++) if (M[r * K + k] && (still || nominal.act[r * N + this.S[k]])) { const i = k * blocks + (q / 3 | 0); Y[i] += X[r * K + k]; W[i]++; } } for (let i = 0; i < Y.length; i++) { if (W[i]) { Y[i] /= W[i]; W[i] = 1; if (Y[i] > 1) any = true; } } return any; };
        if (!fill(false)) fill(true);
        const res = [], pG = this.put(this.G), pS = this.put(Int32Array.from(this.S)), pY = this.put(Y), pW = this.put(W), out = [N * H, N * H, N * H, N * 8].map(n => [w.alloc(4 * n), n]);
        const key = ra + '|' + off.slice().sort().join(); if (this.libs?.key !== key) {                 // the tracing depends on the alarm time only, so later updates reuse it
            this.libs?.list.forEach(l => w.lib_free(l)); this.libs = { key, list: [1, .87, 1.13].map(q => { const h = this.hydraulics(off, q), pP = this.put(h.P), pQ = this.put(h.Q), l = w.trace(pP, pQ, pG, N, L, K, pS, Math.max(1, ra - 72), Math.min(288, ra + 71)); w.release(pP); w.release(pQ); return l; }) };
        }
        for (const lib of this.libs.list) { w.match(lib, K, N, blocks, pY, pW, ra, limit, .06, ...out.map(o => o[0])); res.push(out.map(([p, n]) => new Float32Array(w.memory.buffer, p, n).slice())); }
        [pG, pS, pY, pW, ...out.map(o => o[0])].forEach(p => w.release(p));
        const pri = [Math.log(.5), Math.log(.25), Math.log(.25)], prof = new Float32Array(N * H).fill(-Infinity), [, pos, vis] = res[0], ev = new Float32Array(N * 8);
        for (let i = 0; i < N * H; i++) for (let q = 0; q < 3; q++) prof[i] = Math.max(prof[i], res[q][0][i] + pri[q]);
        for (let j = 0; j < N; j++) { let b = 0; for (let q = 1; q < 3; q++) if (res[q][3][j * 8 + 1] + pri[q] > res[b][3][j * 8 + 1] + pri[b]) b = q; for (let c = 0; c < 8; c++) ev[j * 8 + c] = res[b][3][j * 8 + c]; ev[j * 8] = 4 * lse(res.map((r, q) => r[3][j * 8] / 4 + pri[q])); ev[j * 8 + 1] = res[b][3][j * 8 + 1] + pri[b]; ev[j * 8 + 5] = res[0][3][j * 8 + 5]; }
        /* model inputs, as in data.py */
        const hist = new Float32Array(N * 5 * H), e = new Float32Array(N * 8), stat = new Float32Array(N * 6), obs = new Float32Array(K20 * 2 * 72), cols = new BigInt64Array(K20).fill(-1n), ef = new Float32Array(2 * L * 5), top = prof.reduce((a, b) => Math.max(a, b), -Infinity); let m0 = -Infinity, m1 = -Infinity; for (let j = 0; j < N; j++) { m0 = Math.max(m0, ev[j * 8]); m1 = Math.max(m1, ev[j * 8 + 1]); }
        const clip = v => Math.min(0, Math.max(-60, v)); for (let j = 0; j < N; j++) for (let h = 0; h < H; h++) { const p = clip(prof[j * H + h] - top), o = j * 5 * H; hist[o + h] = p / 20; hist[o + H + h] = Math.exp(p / 2); hist[o + 2 * H + h] = Math.exp(p / 8); hist[o + 3 * H + h] = Math.log1p(pos[j * H + h]); hist[o + 4 * H + h] = Math.log1p(vis[j * H + h]); }
        const D = this.d; for (let j = 0; j < N; j++) { const o = j * 8; e[o] = clip(ev[o] - m0) / 10; e[o + 1] = clip(ev[o + 1] - m1) / 10; e[o + 2] = ev[o + 2] / 24; e[o + 3] = ev[o + 3] / 3; e[o + 4] = ev[o + 4] / 3; e[o + 5] = Math.max(ev[o + 5], -2); e[o + 6] = ev[o + 6]; e[o + 7] = ev[o + 7]; stat.set([Math.log1p(D.nodes[j][3]), D.nodes[j][4] / 4, this.toSource[j] / 500, this.dist[first][j] / 500, Math.min(...this.dist.map(x => x[j])) / 300, this.hops[first][j] / 20], j * 6); }
        for (let k = 0; k < K; k++) { cols[k] = BigInt(this.S[k]); for (let q = 0; q < 72 && ra + q < T; q++) { obs[k * 144 + q] = Math.log1p(X[(ra + q) * K + k]); obs[k * 144 + 72 + q] = M[(ra + q) * K + k]; } }
        const t1 = 288 + ra; for (let i = 0; i < L; i++) { let a = 0, b = 0; for (let t = t1 - 72; t < t1; t++) { const q = nominal.Q[t * L + i]; if (q > 0) a += q; else b -= q; } a /= 72; b /= 72; const p = D.pipes[i], l = Math.log(p[4]) / 4, dm = p[5] / 100, la = Math.log1p(a * 10) / 3, lb = Math.log1p(b * 10) / 3; ef.set([l, dm, la, lb, a > b ? 1 : 0], i * 5); ef.set([l, dm, lb, la, b > a ? 1 : 0], (L + i) * 5); }
        this.say('rank'); const f = (a, s) => new this.ort.Tensor('float32', a, s), feeds = { hist: f(hist, [1, N, 5, H]), ev: f(e, [1, N, 8]), stat: f(stat, [1, N, 6]), obs: f(obs, [1, K20, 2, 72]), cols: new this.ort.Tensor('int64', cols, [1, K20]), ef: f(ef, [1, 2 * L, 5]) }, z = Array.from((await this.model.run(feeds)).logp.data, v => v / TEMP), Z = lse(z), p = Float32Array.from(z, v => Math.exp(v - Z));
        /* best explanation per junction: when and how much. Used for the spread forecast */
        const est = new Int16Array(N * 3); for (let j = 0; j < N; j++) est.set([Math.max(0, Math.round((ra - ev[j * 8 + 2] * 3) * STEP)), [30, 60, 120, 180][ev[j * 8 + 3]], [20, 50, 100, 200][ev[j * 8 + 4]]], j * 3); this.last = { hist, ev: e, stat, obs, ef };
        return { ra, first, p, est };
    }
}
