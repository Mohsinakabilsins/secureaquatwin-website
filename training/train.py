"""Train, test and export the source-ranking model.

  python train.py                                  # about 40 epochs, writes model/stgnn.onnx and model/report.csv
  python train.py --background my_dataset.csv      # trains with the real noise and gaps of your own sensors
  python train.py --epochs 2 --limit 1000          # quick check that everything runs

Training events come from EPANET, because nobody has labelled contamination events for this network. Your own sensor dataset adds
what EPANET cannot know: how the real sensors drift, jump and drop out. Test events are never used for training.
"""
import argparse, csv, json, math, pathlib, re, time
import numpy as np, torch, torch.nn.functional as F
from model import STGNN, T, S
D = pathlib.Path(__file__).parent; ALARM = 0.1


def graph():
    g = np.load(D / "data/graph.npz", allow_pickle=False); return {k: g[k] for k in g.files}


def load_background(path, ids):
    """your dataset -> list of day arrays [145, 12]: reading minus that sensor's median (mg/L), NaN where there is no reading"""
    rows = [r for r in csv.reader(l for l in open(path, encoding="utf-8-sig") if l.strip() and l[0] != "#")]; h = [c.strip().lower() for c in rows[0]]
    ts, sn = h.index("timestamp"), h.index("sensor"); v = h.index("tds_mg_l") if "tds_mg_l" in h else h.index("tracer_mg_l"); days, all_ = {}, [[] for _ in ids]
    for r in rows[1:]:
        if len(r) <= v or not r[v].strip(): continue
        m = re.match(r"(\d{4}-\d\d-\d\d)[ T](\d\d?):(\d\d)", r[ts].strip()); k = ids.index(r[sn].strip().upper()); q = min(144, round((int(m[2]) * 60 + int(m[3])) / 10)); x = float(r[v]); all_[k].append(x)
        days.setdefault(m[1], np.full((T, S), np.nan, np.float32))[q, k] = x
    med = np.array([np.median(a) if a else 0 for a in all_], np.float32); out = [a - med for a in days.values()]
    print(f"background: {len(out)} days, spread {np.nanstd(np.concatenate(out)):.3f} mg/L, {np.mean([np.isnan(a).mean() for a in out]) * 100:.0f}% of readings missing"); return out


def batches(Y, src, size, rng, background, train=True):
    """clean EPANET readings -> what the sensors would show up to a random moment after the first alarm"""
    order = rng.permutation(len(Y))
    for i in range(0, len(order) - size + 1, size):
        y = Y[order[i:i + size]].copy(); n = len(y); m = np.ones_like(y); y *= rng.uniform(0.6, 1.6, (n, 1, 1)) if train else 1     # the amount released does not change where it came from
        if background:
            b = np.stack([background[k] for k in rng.integers(len(background), size=n)]); m[np.isnan(b)] = 0; y = y * (1 + 0.05 * rng.standard_normal(y.shape)) + np.nan_to_num(b)
        else: y = y * (1 + 0.05 * rng.standard_normal(y.shape)) + 0.02 * rng.standard_normal(y.shape)
        y = np.maximum(0, y).astype(np.float32); off = rng.random((n, 1, S)) < 0.12 * rng.random((n, 1, 1)) * 2; m = m * ~off; hit = ((y * m) > ALARM).any(2)
        first = np.where(hit.any(1), hit.argmax(1), -1); ok = first >= 0; now = np.minimum(144, first + rng.integers(0, 60, n) ** 1 * (rng.random(n) < .8) + (rng.random(n) >= .8) * 144)
        m = m * (np.arange(T)[None, :, None] <= now[:, None, None]); yield (y * m)[ok].astype(np.float32), m[ok].astype(np.float32), src[order[i:i + size]][ok]


def wilson(k, n):
    z, p = 1.96, k / n; q = 1 + z * z / n; m = (p + z * z / 2 / n) / q; h = z * math.sqrt(p * (1 - p) / n + z * z / 4 / n / n) / q; return m - h, m + h


def evaluate(net, name, when, g):
    """same 500 test events, sensor errors and moments as the baseline in the digital twin"""
    d = np.load(D / f"data/{name}.npz"); Y, src, alarm = d["y"], d["source"], d["alarm"]; rank, dist, cover = [], [], []; net.eval()
    with torch.no_grad():
        for i in range(len(Y)):
            if alarm[i] < 0: continue
            now = min(144, int((alarm[i] + when) // 10)); y = Y[i, :now + 1]
            if not np.nanmax(np.nan_to_num(y)) > ALARM: continue
            r = np.zeros((1, T, S), np.float32); m = np.zeros_like(r); m[0, :now + 1] = ~np.isnan(y); r[0, :now + 1] = np.nan_to_num(y); p = net(torch.tensor(r), torch.tensor(m))[0].softmax(0).numpy(); o = np.argsort(-p)
            k = int(np.where(o == src[i])[0][0]); rank.append(k + 1); dist.append(g["dist"][src[i], o[0]]); cover.append(k <= int(np.searchsorted(np.cumsum(p[o]), 0.9)))
    rank = np.array(rank); n = len(rank); net.train(); return dict(test=name, minutes_after_alarm=when, events=n, top1=(rank <= 1).mean(), top5=(rank <= 5).mean(), top5_low=wilson((rank <= 5).sum(), n)[0], top5_high=wilson((rank <= 5).sum(), n)[1], top10=(rank <= 10).mean(), median_distance_m=float(np.median(dist)), cover90=float(np.mean(cover)))


def main():
    a = argparse.ArgumentParser(); a.add_argument("--epochs", type=int, default=40); a.add_argument("--limit", type=int, default=0); a.add_argument("--batch", type=int, default=64); a.add_argument("--lr", type=float, default=1.5e-3); a.add_argument("--seed", type=int, default=1); a.add_argument("--background"); a.add_argument("--out", default="model"); a = a.parse_args()
    torch.manual_seed(a.seed); rng = np.random.default_rng(a.seed); g = graph(); dev = "cuda" if torch.cuda.is_available() else "cpu"; ids = [str(x) for x in g["sensor_ids"]]; bg = load_background(a.background, ids) if a.background else None
    d = np.load(D / "data/train.npz"); Y, src = d["y"].astype(np.float32), d["source"]; seen = Y.max((1, 2)) > ALARM; Y, src = Y[seen], src[seen]
    if a.limit: Y, src = Y[:a.limit], src[:a.limit]
    nv = max(64, len(Y) // 12); Yv, sv, Y, src = Y[:nv], src[:nv], Y[nv:], src[nv:]; near = torch.tensor(np.exp(-g["dist"] / 40.0).astype(np.float32)); near = (near / near.sum(1, keepdim=True)).to(dev)   # a junction next door is nearly right
    net = STGNN(g).to(dev); opt = torch.optim.AdamW(net.parameters(), a.lr, weight_decay=0.05); steps = a.epochs * (len(Y) // a.batch); sch = torch.optim.lr_scheduler.OneCycleLR(opt, a.lr, total_steps=max(1, steps), pct_start=0.15); best, keep = 1e9, None
    print(f"{len(Y)} training events, {nv} for checking, {sum(p.numel() for p in net.parameters()) / 1e3:.0f}k weights, {dev}")
    for ep in range(a.epochs):
        t0, tot, c = time.time(), 0, 0; net.train()
        for r, m, s in batches(Y, src, a.batch, rng, bg):
            z = net(torch.tensor(r, device=dev), torch.tensor(m, device=dev)).log_softmax(1); s = torch.tensor(s, device=dev).long(); loss = 0.7 * F.nll_loss(z, s) - 0.3 * (near[s] * z).sum(1).mean(); opt.zero_grad(); loss.backward(); torch.nn.utils.clip_grad_norm_(net.parameters(), 1.0); opt.step(); sch.step(); tot += loss.item(); c += 1
        net.eval(); v = [], []
        with torch.no_grad():
            for r, m, s in batches(Yv, sv, nv, np.random.default_rng(0), bg, False): z = net(torch.tensor(r, device=dev), torch.tensor(m, device=dev)).log_softmax(1).cpu(); s = torch.tensor(s).long(); nll = F.nll_loss(z, s).item(); t5 = (z.topk(5).indices == s[:, None]).any(1).float().mean().item()
        if nll < best: best, keep = nll, {k: x.detach().cpu().clone() for k, x in net.state_dict().items()}
        print(f"epoch {ep + 1:3d}  loss {tot / max(1, c):.3f}  check {nll:.3f}  top5 {t5 * 100:.1f}%  {time.time() - t0:.0f}s", flush=True)
    net.cpu().load_state_dict(keep); out = D / a.out; out.mkdir(exist_ok=True); torch.save(keep, out / "stgnn.pt"); rows = [evaluate(net, n, w, g) for n in ("test_same", "test_all") for w in (30, 60)]
    base = {(r["condition"], r["minutes"]): r for r in json.load(open(D / "data/baseline.json"))}
    with open(out / "report.csv", "w", newline="") as f:
        w = csv.DictWriter(f, list(rows[0]) + ["baseline_top1", "baseline_top5", "baseline_top10", "baseline_median_distance_m", "baseline_cover90"]); w.writeheader()
        for r in rows:
            b = base[(r["test"].split("_")[1], r["minutes_after_alarm"])]; w.writerow({**{k: round(v, 4) if isinstance(v, float) else v for k, v in r.items()}, **{"baseline_" + k: round(b[k], 4) for k in ("top1", "top5", "top10", "median_distance_m", "cover90")}})
            print(f"{r['test']:10s} {r['minutes_after_alarm']} min  model top5 {r['top5'] * 100:.1f}% ({r['top5_low'] * 100:.1f} to {r['top5_high'] * 100:.1f}), {r['median_distance_m']:.0f} m, 90% set {r['cover90'] * 100:.0f}%   baseline top5 {b['top5'] * 100:.1f}%, {b['median_distance_m']:.0f} m")
    net.eval(); x = torch.zeros(1, T, S); torch.onnx.export(net, (x, x + 1), str(out / "stgnn.onnx"), input_names=["readings", "mask"], output_names=["logits"], opset_version=17, dynamo=False); print("saved", out / "stgnn.onnx", f"{(out / 'stgnn.onnx').stat().st_size / 1e6:.1f} MB: load it in the digital twin under Sensors")


if __name__ == "__main__": main()
