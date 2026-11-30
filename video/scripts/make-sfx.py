"""Synthesises the film's pick sounds into public/sfx/ (standard library only).

hold.wav    - the build-up while the eyes are closed (28 frames at 30 fps): ticks that speed up
              and rise in pitch over a noise swell that opens up, then stops dead.
confirm.wav - the pick: a crisp click with a low thump under it and a short bright two-note ring.
"""
import math, random, struct, wave, os

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "sfx")
random.seed(7)


def write(name, xs, peak=0.9):
    m = max(abs(x) for x in xs) or 1
    xs = [x / m * peak for x in xs]
    with wave.open(os.path.join(OUT, name), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, x)) * 32767)) for x in xs))


def bandpass(xs, f0s, q):
    """Two-pole resonant band-pass whose centre follows f0s (one value per sample)."""
    y1 = y2 = x1 = x2 = 0.0
    out = []
    for x, f0 in zip(xs, f0s):
        w0 = 2 * math.pi * f0 / SR
        a = math.sin(w0) / (2 * q)
        b0, b2 = a, -a
        a0, a1, a2 = 1 + a, -2 * math.cos(w0), 1 - a
        y = (b0 * x + b2 * x2 - a1 * y1 - a2 * y2) / a0
        x2, x1, y2, y1 = x1, x, y1, y
        out.append(y)
    return out


# ——— hold.wav: 28 frames ———
D = 28 / 30
N = int(D * SR)
hold = [0.0] * N
# 1) Ticks that speed up (gap 150 ms -> 32 ms) and climb in pitch (900 -> 2200 Hz), getting louder.
t = 0.02
while t < D - 0.025:
    u = t / D
    f = 900 * (2200 / 900) ** u
    amp = 0.35 + 0.65 * u ** 1.4
    s0 = int(t * SR)
    for i in range(int(0.018 * SR)):
        k = s0 + i
        if k >= N: break
        e = math.exp(-i / (0.0035 * SR))
        hold[k] += amp * e * (math.sin(2 * math.pi * f * i / SR) + 0.35 * math.sin(2 * math.pi * 2.01 * f * i / SR))
    t += 0.150 * (0.032 / 0.150) ** (u ** 0.8)
# 2) A breathy swell: noise through a band-pass sweeping 350 -> 4200 Hz, rising and opening.
noise = [random.uniform(-1, 1) for _ in range(N)]
f0s = [350 * (4200 / 350) ** ((i / N) ** 1.3) for i in range(N)]
swell = bandpass(noise, f0s, 3.2)
for i in range(N):
    u = i / N
    hold[i] += 0.9 * swell[i] * (u ** 2.2)
# 3) A low hum rising a fifth underneath, with a few harmonics so it isn't a plain sine.
ph = 0.0
for i in range(N):
    u = i / N
    f = 110 * 1.5 ** u
    ph += 2 * math.pi * f / SR
    hold[i] += 0.12 * (0.2 + 0.8 * u) * (math.sin(ph) + 0.5 * math.sin(2 * ph) + 0.25 * math.sin(3 * ph))
# Soft start, then a hard stop in the last 6 ms so the click lands in silence.
for i in range(N):
    hold[i] *= min(1, i / (0.01 * SR)) * min(1, (N - i) / (0.006 * SR))
write("hold.wav", hold, peak=0.7)

# ——— confirm.wav ———
D = 0.55
N = int(D * SR)
conf = [0.0] * N
# Click: 4 ms of bright noise, differentiated so it's crisp, not a thud.
prev = 0.0
for i in range(int(0.004 * SR)):
    n = random.uniform(-1, 1)
    conf[i] += 1.6 * (n - prev) * (1 - i / (0.004 * SR)) ** 2
    prev = n
# Thump: a sine dropping 180 -> 55 Hz over 70 ms.
ph = 0.0
for i in range(int(0.12 * SR)):
    tt = i / SR
    f = 55 + 125 * math.exp(-tt / 0.025)
    ph += 2 * math.pi * f / SR
    conf[i] += 0.9 * math.sin(ph) * math.exp(-tt / 0.045)
# Ring: 1320 then 1980 Hz (a fifth up), bell-ish partials, short decay.
for start, f, a in ((0.0, 1320, 0.32), (0.055, 1980, 0.36)):
    s0 = int(start * SR)
    for i in range(N - s0):
        tt = i / SR
        e = math.exp(-tt / 0.13) * min(1, i / (0.002 * SR))
        conf[s0 + i] += a * e * (math.sin(2 * math.pi * f * tt) + 0.3 * math.sin(2 * math.pi * 2.76 * f * tt) * math.exp(-tt / 0.04))
write("confirm.wav", conf, peak=0.95)
print("wrote hold.wav, confirm.wav")
