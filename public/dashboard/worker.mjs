import { Engine } from './engine.mjs';
const e = new Engine(); let q = Promise.resolve();
const get = async f => { const r = await fetch(new URL(f, import.meta.url)); if (!r.ok) throw new Error(`Could not load ${f}.`); return r.arrayBuffer(); };
const call = {
    init: async () => { await e.init(get, s => postMessage({ say: s })); return { net: e.d, dist: e.dist }; },
    day: ({ off }) => { const h = e.hydraulics(off), N = e.N, L = e.L; return { pressure: h.P.slice(288 * N), flow: h.Q.slice(288 * L), tank: h.tank, demand: h.demand, pumps: h.pumps }; },
    /** gets the slow parts ready while the user reads the page */
    warm: async ({ off }) => { e.hydraulics(off, .87); e.hydraulics(off, 1.13); await e.loadModel(); return true; },
    drill: ({ source, off, seed }) => { const conc = e.spread(source, off); return { conc, readings: e.read(conc, seed) }; },
    /** a random release that the working sensors notice */
    practice: ({ off, on }) => {
        const pick = a => a[Math.floor(Math.random() * a.length)];
        for (let q = 0; q < 25; q++) { const [a, b] = pick(e.d.supply), source = { node: Math.floor(Math.random() * e.N), start: a + 5 * Math.floor(Math.random() * (b - a - 60) / 5), dur: pick([60, 120, 180]), strength: pick([50, 100, 200]) }, conc = e.spread(source, off), readings = e.read(conc, 1 + Math.floor(Math.random() * 1e6)); for (let t = 0; t < 270 * 12; t++) if (on[t % 12] && readings[t] > 2) return { source, conc, readings }; }
        throw new Error('The working sensors saw none of 25 practice releases. Switch more sensors on.');
    },
    spread: ({ source, off }) => e.spread(source, off),
    rank: a => e.rank(a),
};
onmessage = ({ data: { id, fn, arg } }) => { q = q.then(async () => { try { postMessage({ id, ok: await call[fn](arg) }); } catch (x) { postMessage({ id, err: String(x?.message || x) }); } }); };
