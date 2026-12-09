# 檢查破音字：node render.mjs list.json out/ 念出幾個版本，再用
#   python tone.py d 原本.mp3 換成A字.mp3 換成B字.mp3   （距離小的那個就是實際念法）
#   python tone.py f0 a.mp3 b.mp3                      （印出音高曲線）
import sys, subprocess, numpy as np
SR=16000
def load(p):
    raw=subprocess.run(['ffmpeg','-v','quiet','-i',p,'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout
    x=np.frombuffer(raw,np.int16).astype(np.float32)/32768
    # 去頭尾靜音
    e=np.convolve(x*x,np.ones(400)/400,'same'); idx=np.where(e>1e-4)[0]
    return x[idx[0]:idx[-1]] if len(idx) else x
def mfcc(x,n=13):
    hop,win=160,400; fr=np.lib.stride_tricks.sliding_window_view(np.pad(x,(0,win)),win)[::hop]*np.hamming(win)
    sp=np.abs(np.fft.rfft(fr,512))**2
    mel=lambda f:2595*np.log10(1+f/700); imel=lambda m:700*(10**(m/2595)-1)
    pts=imel(np.linspace(mel(60),mel(7600),28)); bins=np.floor(513*pts/SR).astype(int)
    fb=np.zeros((26,257))
    for i in range(26):
        a,b,c=bins[i],bins[i+1],bins[i+2]
        fb[i,a:b]=(np.arange(a,b)-a)/max(b-a,1); fb[i,b:c]=(c-np.arange(b,c))/max(c-b,1)
    l=np.log(sp@fb.T+1e-8); k=np.arange(26)
    d=np.cos(np.pi*np.outer(np.arange(n),2*k+1)/52)
    m=l@d.T; return (m-m.mean(0))/ (m.std(0)+1e-6)
def f0(x):
    hop,win=160,640; out=[]
    for s in range(0,len(x)-win,hop):
        f=x[s:s+win]; f=f-f.mean()
        if (f*f).mean()<3e-4: out.append(0); continue
        ac=np.correlate(f,f,'full')[win-1:]; lo,hi=SR//450,SR//120
        lag=lo+np.argmax(ac[lo:hi]); out.append(SR/lag if ac[lag]>.35*ac[0] else 0)
    return np.array(out)
def dtw(a,b):
    D=np.full((len(a)+1,len(b)+1),np.inf); D[0,0]=0
    C=np.sqrt(((a[:,None,:]-b[None,:,:])**2).sum(-1))
    for i in range(1,len(a)+1):
        D[i,1:]=C[i-1]+np.minimum(D[i-1,1:],D[i-1,:-1])
        for j in range(1,len(b)+1): D[i,j]=min(D[i,j],C[i-1,j-1]+D[i,j-1])
    return D[-1,-1]/(len(a)+len(b))
if __name__=='__main__':
    mode=sys.argv[1]
    if mode=='f0':
        for p in sys.argv[2:]:
            c=f0(load(p)); v=c[c>0]
            print(p.split('/')[-1].ljust(22),' '.join(f'{int(t):3d}' if t else '  .' for t in c[:70]))
    else:
        ref=sys.argv[2]; R=mfcc(load(ref))
        for p in sys.argv[3:]: print(f'{dtw(R,mfcc(load(p))):.3f}',p.split('/')[-1])
