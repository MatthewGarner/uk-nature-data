"""Effort-corrected frequency per species and period (Frescalo, Hill 2012, Methods Ecol. Evol. 3:195-205).
Usage: frescalo.py GRID.json RAW.json GROUP OUT.json [nboot]
1. Presence: species x 10 km square x period (from fetch_groups.py).
2. Neighbourhood of a square: the 100 most similar (Sorensen, all periods pooled) of its 200 nearest squares;
   weight = (1-(rank_dist-1)^2/200^2)^4 x (1-(rank_sim-1)^2/100^2)^4 (Hill's form).
3. f_ij = weighted local frequency. A multiplier a_i raises -ln(1-f) until the weighted mean frequency phi_i reaches PHI.
4. Benchmarks = species whose rank / expected richness in the square is below 0.27; s_it = share of them found in period t.
5. Time factor x_jt solves sum_i s-adjusted P = observed squares, P = 1-exp(-Q x), Q = -ln(1-s_it f_ij).
6. Displayed frequency: mean over the species' own likely squares, see freq().
7. 95% limits: resample 100 km blocks of squares with replacement."""
import json,sys,numpy as np
grid=json.load(open(sys.argv[1]))["rows"];raw=json.load(open(sys.argv[2]));grp=sys.argv[3];NB=int(sys.argv[5]) if len(sys.argv)>5 else 200
PER={"butterflies":[(1970,1989),(1990,1999),(2000,2009),(2010,2019)],"moths":[(1970,1989),(1990,1999),(2000,2009),(2010,2019)],
 "dragonflies":[(1970,1989),(1990,1999),(2000,2009),(2010,2019),(2020,2026)],"lichens":[(1970,1989),(1990,1999),(2000,2009),(2010,2019),(2020,2026)]}[grp]
E=np.array([r[1] for r in grid],float);N=np.array([r[2] for r in grid],float);S=raw["species"];nS,nI,nT=len(S),len(grid),len(PER)
Y=np.zeros((nT,nI,nS),bool)
for j,s in enumerate(S):
    for yr,d in raw["data"].get(str(s["key"]),{}).items():
        for t,(a,b) in enumerate(PER):
            if a<=int(yr)<=b:Y[t,[int(c) for c in d],j]=True
A=Y.any(0);rich=A.sum(1);ok=np.where(rich>=max(5,.05*np.percentile(rich,90)))[0]
A=A[ok].astype(float);Y=Y[:,ok];E,N=E[ok],N[ok];n=len(ok);K1,K2=min(200,n),min(100,n//2)
D=np.hypot(E[:,None]-E,N[:,None]-N);C=A@A.T;ri=A.sum(1);Sim=2*C/(ri[:,None]+ri)
W=np.zeros((n,n))
for i in range(n):
    near=np.argsort(D[i],kind="stable")[:K1];rd=np.arange(K1);o=np.argsort(-Sim[i,near],kind="stable")[:K2]
    W[i,near[o]]=(1-(rd[o]/K1)**2)**4*(1-(np.arange(K2)/K2)**2)**4
W/=W.sum(1,keepdims=True)
F=np.clip(W@A,0,.99999);L=-np.log1p(-F)
phi=lambda a:(lambda g:(g**2).sum(1)/g.sum(1))(1-np.exp(-L*a[:,None]))
p0=phi(np.ones(n));PHI=max(.74,float(np.percentile(p0,98.5)))
lo,hi=np.full(n,1e-3),np.full(n,1e4)
for _ in range(60):
    m=np.sqrt(lo*hi);g=phi(m)<PHI;lo=np.where(g,m,lo);hi=np.where(g,hi,m)
f=1-np.exp(-L*m[:,None]);R=f.sum(1);rk=np.argsort(np.argsort(-f,1),1)+1
def run(lim=.27):
    bm=(rk/R[:,None])<lim
    return np.stack([(Y[t]*bm).sum(1)/np.maximum(bm.sum(1),1) for t in range(nT)]),bm
s,bm=run()
def tf_fit(w,Sx,cols):
    X=np.zeros((nT,len(cols)))
    for t in range(nT):
        g=np.where(Sx[t]>=.0995)[0];ww=w[g][:,None];Q=-np.log1p(-np.clip(Sx[t,g][:,None]*f[g][:,cols],0,.98))
        ob=(ww*Y[t][g][:,cols]).sum(0);lo,hi=np.full(len(cols),1e-4),np.full(len(cols),50.)
        for _ in range(40):
            m=np.sqrt(lo*hi);b=(ww*(1-np.exp(-Q*m))).sum(0)<ob;lo=np.where(b,m,lo);hi=np.where(b,hi,m)
        X[t]=np.where(ob>0,m,0)
    return X
# 6. frequency at full effort: mean of 1-(1-f)^x over squares weighted by f (surroundings that suit the species)
def freq(X,w,cols):
    fw=f[:,cols];d=(w[:,None]*fw).sum(0)
    return np.stack([(w[:,None]*fw*(1-np.exp(np.log1p(-np.clip(fw,0,.98))*X[t]))).sum(0)/np.maximum(d,1e-9) for t in range(nT)])
al=np.arange(nS);w1=np.ones(n);X=tf_fit(w1,s,al);FR=freq(X,w1,al)
blk=(E//10).astype(int)*100+(N//10).astype(int);ub=np.unique(blk);rng=np.random.default_rng(1);B=[]
for _ in range(NB):
    c=dict(zip(*np.unique(rng.choice(ub,len(ub)),return_counts=True)));w=np.array([c.get(b,0) for b in blk],float)
    B.append(freq(tf_fit(w,s,al),w,al))
B=np.array(B);CI=np.percentile(B,[2.5,97.5],0);dq=np.percentile(B[:,-1]-B[:,0],[2.5,97.5],0)
# second method: share of squares searched about equally well in the first and last period (>=40% of benchmarks found in both, within 15 points) with the species
good=(s[0]>=.4)&(s[-1]>=.4)&(np.abs(s[0]-s[-1])<=.15)
naive=np.stack([Y[t][good].mean(0) for t in range(nT)]) if good.any() else np.zeros((nT,nS))
nq=[]
gi=np.where(good)[0]
for _ in range(NB):
    c=dict(zip(*np.unique(rng.choice(ub,len(ub)),return_counts=True)));w=np.array([c.get(b,0) for b in blk[gi]],float)
    if w.sum():nq.append((w[:,None]*(Y[-1][gi].astype(float)-Y[0][gi])).sum(0)/w.sum())
nq=np.percentile(np.array(nq),[2.5,97.5],0)
# variants: benchmark limit .20 and .35
V=[]
for lim in(.2,.35):
    sv,_=run(lim);fv=freq(tf_fit(w1,sv,al),w1,al);V.append(fv[-1]-fv[0])
V=np.array(V);ch=FR[-1]-FR[0];nd=naive[-1]-naive[0]
rob=(np.sign(dq[0])==np.sign(dq[1]))&(np.abs(ch)>=.05)&(np.sign(V)==np.sign(ch)).all(0)&(np.sign(nd)==np.sign(ch))&(Y.sum(1).max(0)>=30)
json.dump(dict(robust=rob.tolist(),var=np.round(V,3).tolist(),group=grp,per=PER,ok=ok.tolist(),PHI=PHI,ngood=int(good.sum()),s=np.round(s,3).tolist(),
 freq=np.round(FR,4).tolist(),lo=np.round(CI[0],4).tolist(),hi=np.round(CI[1],4).tolist(),dlo=dq[0].tolist(),dhi=dq[1].tolist(),
 naive=np.round(naive,4).tolist(),nlo=nq[0].tolist(),nhi=nq[1].tolist(),sq=Y.sum(1).tolist(),tf=np.round(X,4).tolist(),species=S),open(sys.argv[4],"w"))
print(grp,"squares used",n,"PHI",round(PHI,3),"start phi",np.percentile(p0,[5,50,95]).round(2),"well-searched both ends",int(good.sum()),"median benchmark share by period",np.median(s,1).round(2),"squares with share>=.1",(s>=.1).sum(1))
o=np.argsort(FR[-1]-FR[0])
print('robust gains',int((rob&(ch>0)).sum()),'losses',int((rob&(ch<0)).sum()),'of',nS)
for j in list(o[:14])+list(o[-14:]):
    print('*' if rob[j] else ' ',f"{S[j]['latin']:30s} {str(S[j]['english'][:1]):34s} freq",FR[:,j].round(2),"chg CI",round(dq[0][j],2),round(dq[1][j],2),"| direct",naive[:,j].round(2),"CI",round(nq[0][j],2),round(nq[1][j],2),"sq",Y[:,:,j].sum(1))
