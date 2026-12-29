"""Original stylized crow caw SFX; deterministic, no sampled recordings."""
import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
from pathlib import Path
sr=48000
rng=np.random.default_rng(27)
out=np.zeros(round(sr*2.6))
for start,dur,pitch,level in [(0.13,.50,385,1.0),(.91,.57,346,.84),(1.77,.47,365,.72)]:
    t=np.arange(round(sr*dur))/sr
    u=t/dur
    # Audible descending, irregular vocal pulse train with harsh bird-like resonances.
    pitchcurve=pitch*(1+.26*np.exp(-((u-.15)/.16)**2)-.32*u+.045*np.sin(2*np.pi*29*t))
    pitchcurve+=sosfilt(butter(2,90,fs=sr,output='sos'),rng.normal(size=t.size))*65
    phase=2*np.pi*np.cumsum(pitchcurve)/sr
    harmonic=sum((1/k**.53)*np.sin(k*phase+0.13*k*k) for k in range(1,12))
    noise=rng.normal(size=t.size)
    rough=(.45+.55*np.square(np.sin(phase*.5)))*noise
    excitation=.42*harmonic+.36*rough
    y=np.zeros_like(u)
    for (lo,hi,g) in [(320,720,.56),(750,1450,1),(1550,2850,.78),(3000,4700,.27)]:
        y+=g*sosfilt(butter(2,[lo,hi],btype='bandpass',fs=sr,output='sos'),excitation)
    envelope=np.minimum(1,u/.055)*np.minimum(1,(1-u)/.26)*(0.7+.30*np.sin(np.pi*u))
    envelope*=.8+.2*np.sin(2*np.pi*19*t+.7)
    y*=envelope*level
    begin=round(start*sr);out[begin:begin+len(y)]+=y
# Short room reflections without distracting reverberation.
dry=out.copy()
for delay,gain in [(.043,.12),(.081,.055)]:
    d=round(sr*delay);out[d:]+=gain*dry[:-d]
out=np.tanh(out*1.4)
out*=.79/max(np.max(np.abs(out)),1e-9)
write('/tmp/crow-v27.wav',sr,np.int16(out*32767))
