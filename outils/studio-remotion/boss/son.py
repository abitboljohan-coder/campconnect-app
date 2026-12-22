# Bande-son originale du « boss du camping », entièrement synthétisée (aucun son du commerce). python3 boss/son.py son.wav
import numpy as np, sys, wave
R=44100; N=int(20*R); o=np.zeros((N,2)); g=np.random.default_rng(4)
def pose(t,x,v=1,p=0):
    i=int(t*R); x=x[:N-i]; o[i:i+len(x),0]+=x*v*(1-max(0,p)); o[i:i+len(x),1]+=x*v*(1+min(0,p))
T=lambda d: np.arange(int(d*R))/R
def bas(x,f): 
    X=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/R); return np.fft.irfft(X/(1+(q/f)**4),len(x))
def bande(x,a,b): 
    X=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/R); return np.fft.irfft(X*np.exp(-((q-(a+b)/2)/(b-a))**2),len(x))
def boum(d=2.2,f=46): t=T(d); return np.sin(2*np.pi*(f*t+22*(1-np.exp(-t*16))/16*4))*np.exp(-t*2.4)+bas(g.normal(size=len(t)),260)*np.exp(-t*9)*2
def cuivre(fs,d,a=.03,f=900): t=T(d); x=sum(((f0*t*k2)%1*2-1) for f0 in fs for k2 in (.997,1.004)); e=np.minimum(t/a,1)*np.minimum((d-t)/.35,1); return bas(x/len(fs)/2,f)*e
def choeur(fs,d,a=.35):
    t=T(d); x=np.zeros(len(t))
    for f0 in fs:
        for k in range(4): x+=((f0*(1+g.normal()*.003)*t+.004*np.sin(2*np.pi*(4.6+k*.3)*t+k)*f0/40+g.random())%1*2-1)
    x=bande(x,500,900)*1.2+bande(x,950,1300)*.7+bas(x,320)*.35; return x/len(fs)/2*np.minimum(t/a,1)*np.minimum((d-t)/.6,1)
def pince(f,d=1.6): t=T(d); return sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(2.2+k*1.7))/k for k in range(1,7))*np.minimum(t/.004,1)
def cloche(f,d=1.8): t=T(d); return sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(2+k)) *a for k,a in((1,1),(2.76,.5),(5.4,.25)))
def humeur(f0,f1,d): # grognement interrogatif
    t=T(d); f=np.linspace(f0,f1,len(t)); x=(np.cumsum(f)/R%1*2-1); return bande(x,180,420)*np.sin(np.pi*np.minimum(t/d,1))**.5
# tension 0-6 s
t=T(4.5); pose(0,bas(sum((f*t)%1*2-1 for f in(41.2,41.5,61.7)),190)*(.8+.2*np.sin(2*np.pi*.7*t))*np.minimum((4.5-t)/.2,1),.22)
pose(0,boum(),.75); pose(0,cuivre([82.4,87.3,123.5],1.5),.42); pose(0,choeur([164.8,174.6,246.9],1.6,.08),.55)
pose(1.5,boum(1.6,52),.7); pose(1.5,cuivre([77.8,82.4,116.5],1.4),.4); pose(2.0,humeur(88,128,.45),1.5)
for x in(3.4,3.7,4.0): pose(x,pince(620,.12),.22)
pose(4.2,cloche(520,.7),.3); pose(4.2,boum(.6,60),.35)
for x in(4.55,4.72,5.02,5.19): pose(x,boum(.28,55),.55)
pose(5.28,humeur(105,190,.5),1.6)
# mort de honte
pose(6,boum(2.4,38),1.05); pose(6.12,choeur([110,116.5,164.8,233],1.75,.12),1.15); pose(6.12,cuivre([55,58.3],1.7,.1,420),.5)
# feu de camp
d=5.25; n=T(d); c=bas(g.normal(size=len(n)),500)*.10
for _ in range(120): i=g.integers(0,len(n)-900); c[i:i+700]+=g.normal(size=700)*np.exp(-np.arange(700)/g.integers(25,130))*g.random()*.35
pose(7.75,c*np.minimum((d-n)/.05,1),.9)
for i,f in enumerate((220,329.6,440,523.3,493.9,392)): pose(7.8+i*.25,pince(f),.17,(-1)**i*.3)
for i,f in enumerate((659.3,880,1108.7,1318.5)): pose(8.5+i*.09,cloche(f),.17,(-1)**i*.4)
for i,f in enumerate((293.7,440,587.3,698.5)): pose(9.25+i*.25,pince(f),.15,(-1)**i*.3)
pose(9.85,pince(900,.15),.4); pose(9.95,cloche(1318.5,1),.2)
for i in range(3): pose(10.5+i*.125,boum(.22,70+i*14),.35)
# copain obtenu
pose(11,boum(2,55),.8); pose(11,choeur([220,277.2,329.6,440],2.0,.06),1.05); pose(11,cuivre([110,164.8,220,277.2],1.9,.04,1500),.42)
for i,f in enumerate((880,1108.7,1318.5,1760)): pose(11+i*.125,cloche(f),.16,(-1)**i*.5)
for i in range(3):
    for k in range(4): pose(11.95+k*.13+i*.02,humeur(190+i*45,150+i*40,.1),.45,(i-1)*.5)
# boss suivant
pose(13,boum(1.5),1); pose(13,cuivre([82.4,87.3,123.5],1.45),.5); pose(13,choeur([164.8,174.6,246.9,349.2],1.45,.05),.8)
for x in np.arange(13.15,14.4,.17): pose(x,cloche(2600,.12),.07,.3)
# il ose, elle repond
t=T(1.6); pose(14.5,bas(sum((f*t)%1*2-1 for f in(41.2,61.7)),170)*np.minimum(t/.1,1)*np.minimum((1.6-t)/.2,1),.2)
for x in(14.6,14.78): pose(x,boum(.25,55),.5)
for i,f in enumerate((440,554.4,659.3)): pose(14.88+i*.1,pince(f),.24,(i-1)*.3)
pose(16.45,cloche(1318.5),.3); pose(16.5,humeur(230,330,.4),1.3); pose(16.45,choeur([220,277.2,329.6],1.2,.1),.5)
# solitude vaincue : accord final qui se pose
d=2.5; n=T(d); c=bas(g.normal(size=len(n)),500)*.10
for _ in range(60): i=g.integers(0,len(n)-900); c[i:i+700]+=g.normal(size=700)*np.exp(-np.arange(700)/g.integers(25,130))*g.random()*.35
pose(17.5,c,.9); pose(17.5,boum(2.2,55),.9); pose(17.5,choeur([146.8,220,293.7,370],1.0,.05),.9); pose(18.35,choeur([110,220,277.2,329.6,440],1.65,.12),1.1)
pose(17.5,cuivre([73.4,146.8,220,293.7],1.0,.04,1500),.4); pose(18.35,cuivre([110,164.8,220,277.2],1.65,.05,1500),.45); pose(18.35,boum(1.6,55),.7)
for i,f in enumerate((880,1108.7,1318.5,1760,2217.5)): pose(18.35+i*.11,cloche(f),.15,(-1)**i*.5)
# petite salle
L=o.copy()
for r,a in((.071,.28),(.113,.2),(.187,.14),(.29,.09)): k=int(r*R); o[k:,0]+=L[:-k,1]*a; o[k:,1]+=L[:-k,0]*a
o=np.tanh(o/np.percentile(np.abs(o),99.7)*1.15)*.88; o[-22000:]*=np.linspace(1,0,22000)[:,None]
w=wave.open(sys.argv[1],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((o*32767).astype('<i2').tobytes())
