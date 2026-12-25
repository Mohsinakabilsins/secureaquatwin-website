"""ST-GNN that ranks the likely source junction from the 12 sensors.

time   : each sensor's day (145 steps of 10 minutes) goes through 1-D convolutions, then one vector per sensor
space  : the 12 vectors are placed on the pipe graph and spread over it with graph convolutions of several reaches (1, 4 and 16 pipes)
output : one score per junction (448). Softmax gives the probabilities.
Plain PyTorch, no extra graph library, so it exports to ONNX and runs in the browser.
"""
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F

T, S = 145, 12
MAX = 1000.0      # mg/L, the top of the sensor range. EPANET goes far higher when a release meets almost still water


def hops(edges, n, reach=(1, 4, 16)):
    a = np.zeros((n, n), np.float32); a[edges[0], edges[1]] = a[edges[1], edges[0]] = 1; np.fill_diagonal(a, 1); p = a / a.sum(1, keepdims=True)
    out, cur, k = [], np.eye(n, dtype=np.float32), 0
    for r in reach:
        while k < r: cur = cur @ p; k += 1
        out.append(cur.copy())
    return np.stack(out).astype(np.float32)          # row-normalised random walk of 1, 4 and 16 steps


class GraphConv(nn.Module):
    def __init__(self, d, k, drop):
        super().__init__(); self.w = nn.Linear(d * k, d); self.me = nn.Linear(d, d); self.n = nn.LayerNorm(d); self.drop = nn.Dropout(drop); self.k = k

    def forward(self, x, A):                          # x [B, N, d], A [k, N, N]
        m = torch.cat([torch.matmul(A[i], x) for i in range(self.k)], -1)
        return self.n(x + self.drop(F.gelu(self.w(m) + self.me(x))))


class STGNN(nn.Module):
    def __init__(self, graph, d=96, layers=3, drop=0.1):
        super().__init__(); n = len(graph["xy"]); self.n = n
        self.register_buffer("A", torch.tensor(hops(graph["edges"], n))); xy = graph["xy"]; xy = (xy - xy.mean(0)) / xy.std()
        dist = np.exp(-graph["sensor_dist"] / 250.0)      # closeness of each junction to each sensor along the pipes
        self.register_buffer("static", torch.tensor(np.concatenate([xy, dist, np.log1p(graph["plots"])[:, None], graph["degree"][:, None] / 4], 1).astype(np.float32)))
        place = np.zeros((n, S), np.float32); place[graph["sensors"], np.arange(S)] = 1; self.register_buffer("place", torch.tensor(place))
        t = np.arange(T) / T; self.register_buffer("clock", torch.tensor(np.stack([np.sin(2 * np.pi * t), np.cos(2 * np.pi * t), graph["supply"]], 0).astype(np.float32)))
        self.time = nn.Sequential(nn.Conv1d(6, 48, 5, padding=2), nn.GELU(), nn.Conv1d(48, 48, 5, padding=4, dilation=2), nn.GELU(), nn.Conv1d(48, 24, 5, padding=8, dilation=4), nn.GELU())
        self.flat = nn.Sequential(nn.Linear(24 * T, d), nn.LayerNorm(d), nn.GELU(), nn.Dropout(drop)); self.which = nn.Parameter(torch.randn(S, d) * 0.02)
        self.mix = nn.Sequential(nn.Linear(S * d, 256), nn.GELU(), nn.Dropout(drop), nn.Linear(256, d))
        self.node = nn.Sequential(nn.Linear(self.static.shape[1], d), nn.GELU(), nn.Linear(d, d)); self.own = nn.Parameter(torch.randn(n, d) * 0.02)
        self.gnn = nn.ModuleList([GraphConv(d, 3, drop) for _ in range(layers)]); self.out = nn.Linear(d, d); self.bias = nn.Linear(d, 1)

    def forward(self, readings, mask):                # [B, T, S]
        B = readings.shape[0]; y = readings.clamp(0, MAX) * mask
        x = torch.stack([torch.log1p(y * 10) / 3, mask, torch.sigmoid((y - 0.1) * 20)], 2).permute(0, 3, 2, 1).reshape(B * S, 3, T)
        h = self.time(torch.cat([x, self.clock.unsqueeze(0).expand(B * S, -1, -1)], 1)).reshape(B * S, -1)
        h = self.flat(h).reshape(B, S, -1) + self.which; z = self.mix(h.reshape(B, -1))
        v = self.node(self.static) + self.own; q = v.unsqueeze(0) + torch.matmul(self.place, h) + z.unsqueeze(1)
        for g in self.gnn: q = g(q, self.A)
        return (self.out(q) * z.unsqueeze(1)).sum(-1) / 10 + self.bias(q).squeeze(-1)
