# Ambil rekaman gerak (Mixamo, dari contoh three.js Xbot.glb) -> kurva sederhana untuk kerangka tokoh kita.
# Keluaran JSON: per frame (30 fps) posisi relatif pergelangan tangan thd bahu, kaki thd pinggul, naik-turun dan putar pinggul, condong badan, arah kepala.
import json, struct, sys
import numpy as np
P, OUT = sys.argv[1], sys.argv[2]
b = open(P, 'rb').read()
jl = struct.unpack('<I', b[12:16])[0]
g = json.loads(b[20:20 + jl])
binoff = 20 + jl + 8
BIN = b[binoff:]
CT = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(i):
    a = g['accessors'][i]; bv = g['bufferViews'][a['bufferView']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    n = a['count'] * NC[a['type']]
    arr = np.frombuffer(BIN, CT[a['componentType']], n, off).astype(np.float64)
    return arr.reshape(a['count'], NC[a['type']]) if NC[a['type']] > 1 else arr
nodes = g['nodes']
nama = {n.get('name', f'n{i}'): i for i, n in enumerate(nodes)}
induk = {}
for i, n in enumerate(nodes):
    for c in n.get('children', []): induk[c] = i
def qmat(q):
    x, y, z, w = q
    return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
def trs(t, r, s):
    M = np.eye(4); M[:3, :3] = qmat(r) * np.array(s)[None, :]; M[:3, 3] = t; return M
rest = [(np.array(n.get('translation', [0, 0, 0])), np.array(n.get('rotation', [0, 0, 0, 1])), np.array(n.get('scale', [1, 1, 1]))) for n in nodes]
def slerp(a, b, t):
    d = np.dot(a, b)
    if d < 0: b = -b; d = -d
    if d > 0.9995: q = a + t * (b - a); return q / np.linalg.norm(q)
    th = np.arccos(d); return (np.sin((1 - t) * th) * a + np.sin(t * th) * b) / np.sin(th)
def sampel(anim, t):
    pose = {}
    for ch in anim['channels']:
        sm = anim['samplers'][ch['sampler']]; ti = acc(sm['input']); vo = acc(sm['output'])
        k = int(np.clip(np.searchsorted(ti, t) - 1, 0, len(ti) - 2)); u = np.clip((t - ti[k]) / max(1e-9, ti[k + 1] - ti[k]), 0, 1)
        path = ch['target']['path']; nd = ch['target']['node']
        v = slerp(vo[k], vo[k + 1], u) if path == 'rotation' else vo[k] * (1 - u) + vo[k + 1] * u
        pose.setdefault(nd, {})[path] = v
    return pose
def dunia(pose):
    W = {}
    def m(i):
        if i in W: return W[i]
        t, r, s = rest[i]; p = pose.get(i, {})
        L = trs(p.get('translation', t), p.get('rotation', r), p.get('scale', s))
        W[i] = (m(induk[i]) @ L) if i in induk else L
        return W[i]
    return m
B = lambda k: nama['mixamorig:' + k]
def pos(m, k): return m(B(k))[:3, 3]
def ambil(anim, fps=30):
    ti = np.concatenate([acc(s['input']) for s in anim['samplers']]); T = ti.max()
    n = int(round(T * fps)); hasil = []
    for f in range(n):
        m = dunia(sampel(anim, f / fps))
        hasil.append({k: pos(m, k) for k in ['Hips', 'Spine2', 'Neck', 'Head', 'HeadTop_End', 'LeftArm', 'LeftHand', 'RightArm', 'RightHand', 'LeftUpLeg', 'RightUpLeg', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase']} | {'hipR': m(B('Hips'))[:3, :3], 'headR': m(B('Head'))[:3, :3], 'chestR': m(B('Spine2'))[:3, :3]})
    return hasil, T
# tinggi rangka saat diam (rest)
m0 = dunia({})
tinggi = pos(m0, 'HeadTop_End')[1] - min(pos(m0, 'LeftToeBase')[1], pos(m0, 'LeftFoot')[1])
lenganP = np.linalg.norm(pos(m0, 'LeftHand') - pos(m0, 'LeftArm'))
print('tinggi rangka', tinggi, 'panjang lengan', lenganP)
ANIM = {a['name']: a for a in g['animations']}
out = {}
for nm in ['walk', 'idle', 'agree', 'headShake']:
    H, T = ambil(ANIM[nm])
    hipY = np.array([h['Hips'][1] for h in H]) / tinggi
    def yaw(R): f = R[:, 2]; return float(np.arctan2(f[0], f[2]))
    def pitch(R): f = R[:, 2]; return float(np.arctan2(-f[1], np.hypot(f[0], f[2])))
    hipYaw = np.array([yaw(h['hipR']) for h in H]); hipYaw -= hipYaw.mean()
    # condong: arah tulang punggung (pinggul -> leher) terhadap tegak, maju (+z) positif
    cond = np.array([np.arctan2(*(lambda v: (v[2], v[1]))(h['Neck'] - h['Hips'])) for h in H])
    # kepala relatif dada: yaw (menoleh) dan pitch (menunduk)
    kep = [h['chestR'].T @ h['headR'] for h in H]
    toleh = np.array([yaw(R) for R in kep]); tunduk = np.array([pitch(R) for R in kep])
    # pergelangan relatif bahu, dalam satuan panjang lengan
    def rel(h, a, w):
        Rh = h['hipR']; # ruang badan: hilangkan putaran yaw pinggul supaya relatif badan
        return ((h[w] - h[a])) / lenganP
    tl = np.array([rel(h, 'LeftArm', 'LeftHand') for h in H]); tr = np.array([rel(h, 'RightArm', 'RightHand') for h in H])
    # kaki relatif pinggul (xz) dan tinggi angkat (y) dalam satuan tinggi badan
    def kaki(h, k):
        v = h[k] - h['Hips']; return np.array([v[0], h[k][1], v[2]]) / tinggi
    kl = np.array([kaki(h, 'LeftFoot') for h in H]); kr = np.array([kaki(h, 'RightFoot') for h in H])
    for kk in (kl, kr): kk[:, 1] -= min(kl[:, 1].min(), kr[:, 1].min())
    r = lambda a, d=4: np.round(a, d).tolist()
    out[nm] = {'n': len(H), 'detik': round(T, 3), 'pinggulY': r(hipY - hipY.mean()), 'putar': r(hipYaw), 'condong': r(cond - (cond.mean() if nm != 'walk' else 0)), 'toleh': r(toleh - toleh.mean()), 'tunduk': r(tunduk - tunduk.mean()),
               'tanganKiri': r(tl), 'tanganKanan': r(tr), 'kakiKiri': r(kl), 'kakiKanan': r(kr)}
    print(nm, len(H), 'frame', round(T, 2), 's', 'bob', round(float(np.ptp(hipY)), 4), 'putar', round(float(np.ptp(hipYaw)), 3), 'kaki z ptp', round(float(np.ptp(kl[:, 2])), 3), 'angkat', round(float(kl[:, 1].max()), 3), 'condong rata', round(float(cond.mean()), 3))
json.dump(out, open(OUT, 'w'))
