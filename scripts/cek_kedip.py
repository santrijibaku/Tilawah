#!/usr/bin/env python3
# Cek kedip: cari frame yang tiba-tiba beda dari frame sebelum DAN sesudahnya (sedangkan sebelum ~ sesudah).
# Pakai: python3 kit-3d/scripts/cek_kedip.py video.mp4 | awk '$3>500'   (kolom: frame, detik, jumlah piksel, area y, area x)
# Lonjakan di frame transisi sapuan cahaya itu wajar.
import subprocess,numpy as np,sys
f=sys.argv[1]; w,h=270,480
raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'scale={w}:{h},format=gray','-f','rawvideo','-'],capture_output=True).stdout
a=np.frombuffer(raw,np.uint8).reshape(-1,h,w).astype(np.int16)
# spike: frame i berbeda dari i-1 dan i+1, tapi i-1 ~ i+1
for i in range(1,len(a)-1):
    d1=np.abs(a[i]-a[i-1]); d2=np.abs(a[i]-a[i+1]); d0=np.abs(a[i+1]-a[i-1])
    m=(d1>25)&(d2>25)&(d0<10)
    n=m.sum()
    if n>40:
        ys,xs=np.nonzero(m)
        print(i, round(i/30,2), n, 'y',ys.min()*4,ys.max()*4,'x',xs.min()*4,xs.max()*4)
