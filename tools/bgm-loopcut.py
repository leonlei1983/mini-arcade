# 背景音樂循環段：找節拍對齊、接縫最像的一段（至少 55 秒），切出來並在接縫做 40ms 交叉淡化；由 tools/make-bgm.sh 呼叫
# 用法：python loopcut.py in.flac out.wav
import sys, numpy as np, librosa, soundfile as sf
y, sr = sf.read(sys.argv[1], always_2d=True)
mono = y.mean(axis=1)
tempo, beats = librosa.beat.beat_track(y=mono, sr=sr, units='samples')
hop = 512
chroma = librosa.feature.chroma_cqt(y=mono, sr=sr, hop_length=hop)
rms = librosa.feature.rms(y=mono, hop_length=hop)[0]
def feat(s):   # 接縫前 1 秒的特徵
    a, b = (s - sr) // hop, s // hop
    c = chroma[:, a:b].mean(axis=1); r = rms[a:b].mean()
    return np.concatenate([c / (np.linalg.norm(c) + 1e-9), [r * 5]])
xf = int(0.04 * sr)
dur = len(mono)
best = None
for i, bs in enumerate(beats):
    if bs < sr * 1.0 or bs > sr * 10: continue
    for j in range(i + 4, len(beats), 4):
        be = beats[j]
        if be + xf >= dur - 10: break
        L = (be - bs) / sr
        if L < 55: continue
        fa, fb = feat(bs), feat(be)
        score = float(np.dot(fa, fb) / (np.linalg.norm(fa) * np.linalg.norm(fb)))
        # rms 也要接近（避免一邊大聲一邊小聲）
        ra, rb = rms[bs // hop:(bs + sr) // hop].mean(), rms[be // hop:(be + sr // 4) // hop].mean() if be + sr // 4 < dur else rms[-10:].mean()
        score -= abs(np.log((ra + 1e-6) / (rb + 1e-6))) * 0.3
        score += L / 1000
        if not best or score > best[0]: best = (score, bs, be, L)
score, bs, be, L = best
print(f'tempo {float(np.atleast_1d(tempo)[0]):.1f} start {bs/sr:.3f}s end {be/sr:.3f}s len {L:.3f}s score {score:.3f}')
seg = y[bs:be].copy()
fade = np.linspace(0, 1, xf)[:, None]
seg[:xf] = seg[:xf] * fade + y[be:be + xf] * (1 - fade)
sf.write(sys.argv[2], seg, sr)
print('samples', len(seg), 'seconds', len(seg) / sr)
